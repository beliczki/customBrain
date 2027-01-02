import { google } from 'googleapis';
import crypto from 'node:crypto';
import { payloadFieldRows } from './qdrant.js';
import { topicNames } from './names.js';

let cachedContext = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getOAuth2Client() {
  const oauth2 = new google.auth.OAuth2(
    process.env.GOOGLE_DRIVE_CLIENT_ID,
    process.env.GOOGLE_DRIVE_CLIENT_SECRET
  );
  oauth2.setCredentials({ refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN });
  return oauth2;
}

// Vault reads used to go through a service account, because the OAuth2 token
// only carried `drive.file` and therefore saw nothing the app hadn't created —
// hand-made dossiers (Me.md, the whole Topics folder) were invisible. Since
// 0.39.0 the OAuth2 client holds the full `drive` scope, so the SA is gone.
// No fallback on purpose: a missing refresh token must fail loudly rather than
// silently degrade to an identity that may not exist.
export function getDrive() {
  if (!process.env.GOOGLE_DRIVE_REFRESH_TOKEN) {
    throw new Error('GOOGLE_DRIVE_REFRESH_TOKEN is not set — Drive access unavailable');
  }
  return google.drive({ version: 'v3', auth: getOAuth2Client() });
}

export function getGmail() {
  return google.gmail({ version: 'v1', auth: getOAuth2Client() });
}

export function getCalendar() {
  return google.calendar({ version: 'v3', auth: getOAuth2Client() });
}

export function getYouTube() {
  return google.youtube({ version: 'v3', auth: getOAuth2Client() });
}


/**
 * Parse Obsidian-style YAML frontmatter from a Markdown file.
 *
 * Returns { frontmatter, body } when a frontmatter block is present
 * (file starts with `---\n…\n---`), otherwise null. The frontmatter
 * parser handles the subset Obsidian Properties actually writes:
 *   key: scalar
 *   key:
 *     - item1
 *     - item2
 *   key: [inline, array]
 *
 * Quote stripping handles both single and double quotes plus `[[wikilink]]`
 * wrappers (Obsidian wraps cross-vault references that way).
 */
function parseFrontmatter(text) {
  if (!text.startsWith('---\n') && !text.startsWith('---\r\n')) return null;
  const startLen = text.startsWith('---\r\n') ? 5 : 4;
  // Find closing `---` on its own line
  const closing = text.slice(startLen).match(/\r?\n---\r?\n|\r?\n---\s*$/);
  if (!closing) return null;
  const endIdx = startLen + closing.index;
  const yamlBlock = text.slice(startLen, endIdx);
  const body = text.slice(endIdx + closing[0].length);

  // Strip only surrounding quotes. Wikilink wrappers (`[[…]]`) are kept on
  // raw values; callers that consume aliases strip them at use-time so other
  // fields like `projects: [[Telekom]]` preserve their link form.
  const stripQuotes = (v) => v.replace(/^["']|["']$/g, '');

  const out = {};
  const lines = yamlBlock.split(/\r?\n/);
  let currentArrayKey = null;
  for (const raw of lines) {
    if (!raw.trim()) continue;
    const arrayItem = raw.match(/^\s+-\s+(.+)$/);
    if (arrayItem && currentArrayKey) {
      out[currentArrayKey].push(stripQuotes(arrayItem[1].trim()));
      continue;
    }
    const kv = raw.match(/^([a-zA-Z_][a-zA-Z0-9_-]*)\s*:\s*(.*)$/);
    if (!kv) { currentArrayKey = null; continue; }
    const [, key, valRaw] = kv;
    const val = valRaw.trim();
    if (val === '') {
      out[key] = [];
      currentArrayKey = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      out[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => stripQuotes(s.trim()))
        .filter(Boolean);
      currentArrayKey = null;
    } else {
      out[key] = stripQuotes(val);
      currentArrayKey = null;
    }
  }
  return { frontmatter: out, body };
}

/**
 * List *.md files in a Drive folder and parse alias / email metadata
 * from each file. Returns canonical names (filename without .md), an
 * alias → canonical map, and an email → canonical map.
 *
 * Primary source: Obsidian YAML frontmatter `aliases:` and `email:` /
 * `emails:` fields — this is how Obsidian's Properties UI manages them.
 *
 * Legacy fallback: per-line `alias: X` and `email: X` in the body. Kept
 * so files predating the frontmatter migration still resolve. New writes
 * should always use frontmatter.
 *
 * Used for both People/ and Projects/ folders. `email:` is only meaningful
 * for People (drives outbound-mail auto-labeling) but parsed for both
 * uniformly; Projects-folder emails simply go unused today.
 */
/**
 * List EVERY .md file in a Drive folder, following nextPageToken to the end.
 *
 * Both readers in this file used to take a single page and stop. `listWithAliases`
 * asked for 100 — and People holds 274, so 174 people's aliases never reached the
 * capture-time Haiku prompt and their names never normalised to canonical form.
 * `listDossierFiles` asked for 1000, which happens to cover today's 311 dossiers,
 * so it looked fine while carrying the same bug.
 *
 * Route every folder listing through here: the page cap then belongs to the
 * codebase rather than to whoever remembers it at the call site.
 */
async function listAllMdFiles(drive, folderId, fileFields) {
  const files = [];
  let pageToken = null;
  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and name contains '.md' and trashed=false`,
      fields: `nextPageToken, files(${fileFields})`,
      pageSize: 100,
      includeItemsFromAllDrives: true,
      supportsAllDrives: true,
      ...(pageToken ? { pageToken } : {}),
    });
    files.push(...(res.data.files || []));
    pageToken = res.data.nextPageToken || null;
  } while (pageToken);
  return files;
}

async function listWithAliases(drive, folderId, { withDocuments = false } = {}) {
  // No catch-all (0.67.0): a failed folder listing must fail the load, so the
  // stale-while-revalidate cache keeps the last good context instead of
  // swapping in an empty name list. Single-file read errors are still skipped.
  {
    const res = { data: { files: await listAllMdFiles(drive, folderId, 'id, name') } };
    const names = [];
    const aliases = {};
    const emails = {};
    const claims = []; // every [alias, file] pair; `aliases` keeps only the last file that claims one
    const unread = []; // listed, but the file could not be read: its aliases are missing
    const documents = withDocuments ? {} : null;

    // Fetch all file contents in parallel batches. Sequential 144 Drive
    // `files.get` calls took 60s+ in production; concurrency=10 brings it
    // to ~5-8s and keeps Drive happy below its per-user throttle.
    const PARALLEL = 10;
    const fileEntries = res.data.files;
    const fetched = new Array(fileEntries.length);
    for (let i = 0; i < fileEntries.length; i += PARALLEL) {
      const batch = fileEntries.slice(i, i + PARALLEL);
      const results = await Promise.all(batch.map(async (file) => {
        try {
          const content = await drive.files.get(
            { fileId: file.id, alt: 'media' },
            { responseType: 'text' }
          );
          return { file, text: typeof content.data === 'string' ? content.data : '' };
        } catch (err) {
          console.error(`drive-context: failed to fetch ${file.name}: ${err.message}`);
          return { file, text: '', error: err };
        }
      }));
      for (let j = 0; j < results.length; j++) {
        fetched[i + j] = results[j];
      }
    }

    for (const { file, text, error } of fetched) {
      const canonical = file.name.replace('.md', '');
      names.push(canonical);
      if (error) { unread.push(canonical); continue; }
      try {
        if (withDocuments) documents[canonical] = text;

        // Primary: YAML frontmatter (Obsidian Properties native format)
        const fm = parseFrontmatter(text);
        const bodyForLegacy = fm ? fm.body : text;
        const stripWikilink = (a) => String(a).trim().replace(/^\[\[(?:[^|\]]*\|)?|]]$/g, '');
        if (fm) {
          const fa = fm.frontmatter.aliases;
          if (Array.isArray(fa)) {
            for (const rawAlias of fa) {
              const alias = stripWikilink(rawAlias);
              if (alias && alias !== canonical) { aliases[alias] = canonical; claims.push([alias, canonical]); }
            }
          }
          const collectEmails = (val) => {
            if (!val) return;
            const arr = Array.isArray(val) ? val : [val];
            for (const e of arr) {
              const lower = String(e).trim().toLowerCase();
              if (lower.includes('@')) emails[lower] = canonical;
            }
          };
          collectEmails(fm.frontmatter.email);
          collectEmails(fm.frontmatter.emails);
        }

        // Legacy fallback: `alias: X` / `email: X` body lines (pre-frontmatter
        // migration files). Merges with frontmatter values rather than
        // replacing — both can coexist during the transition.
        for (const line of bodyForLegacy.split('\n')) {
          const aliasMatch = line.match(/^alias:\s*(.+)/i);
          if (aliasMatch) {
            const values = aliasMatch[1]
              .split(',')
              .map((v) => v.trim().replace(/^\[\[|]]$/g, ''))
              .filter(Boolean);
            for (const alias of values) {
              if (alias !== canonical) { aliases[alias] = canonical; claims.push([alias, canonical]); }
            }
            continue;
          }
          const emailMatch = line.match(/^email:\s*(.+)/i);
          if (emailMatch) {
            const values = emailMatch[1]
              .split(',')
              .map((v) => v.trim().toLowerCase())
              .filter((v) => v.includes('@'));
            for (const email of values) {
              emails[email] = canonical;
            }
          }
        }
      } catch (err) {
        console.error(`drive-context: failed to parse ${file.name}: ${err.message}`);
      }
    }
    // Detect and break circular alias loops (A→B and B→A). Keeps the direction
    // toward the earlier-alphabetical canonical (deterministic tie-breaker).
    // If only one of the two names is actually a filename in this folder, the
    // filename wins; the other direction is removed.
    const namesSet = new Set(names);
    for (const [alias, canonical] of Object.entries(aliases)) {
      const reverse = aliases[canonical];
      if (reverse === alias) {
        const aliasIsFile = namesSet.has(alias);
        const canonicalIsFile = namesSet.has(canonical);
        let drop;
        if (aliasIsFile && !canonicalIsFile) drop = alias;
        else if (canonicalIsFile && !aliasIsFile) drop = canonical;
        else drop = [alias, canonical].sort()[1];
        const kept = drop === alias ? canonical : alias;
        delete aliases[drop];
        console.warn(`Alias loop broken: "${alias}" ↔ "${canonical}" — kept canonical "${kept}"`);
      }
    }
    return { names, aliases, emails, claims, unread, ...(documents && { documents }) };
  }
}

/**
 * Read every dossier `.md` in a canonical folder, returning per-file records
 * for the retrieval index: full body text, aliases (from frontmatter), Drive
 * modifiedTime, and a content hash for change detection. Distinct from
 * listWithAliases (which only builds alias/name maps for capture-time metadata)
 * — this returns the raw material the dossier-index embeds and upserts.
 */
async function listDossierFiles(drive, folderId, folderLabel, type) {
  const files = await listAllMdFiles(drive, folderId, 'id, name, modifiedTime');
  const out = [];
  // Content fetches that threw. Folder membership and successful downloads are
  // two different facts: a file that failed to download still EXISTS on Drive.
  // Conflating them let one transient 5xx look like a deletion to the reconcile.
  const failures = [];
  const PARALLEL = 10;
  for (let i = 0; i < files.length; i += PARALLEL) {
    const batch = files.slice(i, i + PARALLEL);
    const results = await Promise.all(batch.map(async (file) => {
      try {
        const content = await drive.files.get(
          { fileId: file.id, alt: 'media' },
          { responseType: 'text' },
        );
        const text = typeof content.data === 'string' ? content.data : '';
        return { file, text };
      } catch (err) {
        console.error(`dossier fetch failed ${file.name}: ${err.message}`);
        return { file, failed: true };
      }
    }));
    for (const r of results) {
      if (r.failed) { failures.push(`${folderLabel}/${r.file.name.replace(/\.md$/, '')}`); continue; }
      const name = r.file.name.replace(/\.md$/, '');
      const fm = parseFrontmatter(r.text);
      const aliases = [];
      if (fm && Array.isArray(fm.frontmatter.aliases)) {
        for (const a of fm.frontmatter.aliases) {
          const alias = String(a).trim().replace(/^\[\[(?:[^|\]]*\|)?|]]$/g, '');
          if (alias) aliases.push(alias);
        }
      }
      out.push({
        type,
        name,
        path: `${folderLabel}/${name}`,
        aliases,
        body: r.text,
        modifiedTime: r.file.modifiedTime,
        hash: crypto.createHash('md5').update(r.text).digest('hex'),
      });
    }
  }
  return { files: out, failures };
}

/**
 * Only the Repos/ dossiers — the repo-status cron needs their `repo:` links,
 * not the 300 People files fetchDossiers would download alongside.
 */
export async function fetchRepoDossiers() {
  if (!process.env.GOOGLE_DRIVE_REPOS_FOLDER_ID) throw new Error('GOOGLE_DRIVE_REPOS_FOLDER_ID is not set');
  return listDossierFiles(getDrive(), process.env.GOOGLE_DRIVE_REPOS_FOLDER_ID, 'Repos', 'repo');
}

/**
 * Fetch all canonical dossiers (People/Projects/Topics) as records for the
 * retrieval index. Missing folder-ID env vars are skipped.
 */
export async function fetchDossiers() {
  const drive = getDrive();
  const specs = [
    { folderId: process.env.GOOGLE_DRIVE_PEOPLE_FOLDER_ID, label: 'People', type: 'person' },
    { folderId: process.env.GOOGLE_DRIVE_PROJECTS_FOLDER_ID, label: 'Projects', type: 'project' },
    { folderId: process.env.GOOGLE_DRIVE_TOPICS_ALIASES_FOLDER_ID, label: 'Topics', type: 'topic' },
    // 0.41.0: Files/ (delivered/received document descriptions — what a file
    // is, where it lives on Drive, which task it belongs to) and Repos/
    // (per-repo context). Hand/session-authored dossiers; index-only — they
    // do NOT feed the capture-time Haiku prompt.
    { folderId: process.env.GOOGLE_DRIVE_FILES_FOLDER_ID, label: 'Files', type: 'file' },
    { folderId: process.env.GOOGLE_DRIVE_REPOS_FOLDER_ID, label: 'Repos', type: 'repo' },
  ];
  const all = [];
  const failures = [];
  for (const s of specs) {
    if (!s.folderId) continue;
    const res = await listDossierFiles(drive, s.folderId, s.label, s.type);
    all.push(...res.files);
    failures.push(...res.failures);
  }
  // `complete` is the caller's licence to treat this list as the full truth of
  // what is on Drive. Reconcile deletes index points for anything missing from
  // it — that inference is only sound when nothing was dropped on the way.
  return { dossiers: all, complete: failures.length === 0, failures };
}

// Stale-while-revalidate (0.67.0). A full load reads every People/Projects
// dossier from Drive (~20–30 s at ~240 files). With a plain 5-minute TTL the
// first request after expiry waited for all of it — map, spider and capture
// alike. Now only the very first load is awaited (the server warms it at
// start); after that an expired context is served as-is while one background
// reload replaces it. A failed reload keeps the last good context.
let reloading = null;

function reload() {
  if (!reloading) {
    reloading = loadVaultContext()
      .then((ctx) => { cachedContext = ctx; cacheTime = Date.now(); return ctx; })
      .finally(() => { reloading = null; });
  }
  return reloading;
}

export async function getVaultContext() {
  if (cachedContext) {
    if (Date.now() - cacheTime >= CACHE_TTL) {
      reload().catch((err) => console.error('Vault context reload failed, serving the previous one:', err.message));
    }
    return cachedContext;
  }
  try {
    return await reload();
  } catch (err) {
    console.error('Failed to load vault context:', err.message, '\n', err.stack);
    return { people: [], projects: [], aliases: {}, projectAliases: {}, peopleEmails: {}, projectDocs: {}, topicCanonicals: [], topicAliases: {}, topicClaims: [], topicsUnread: [], topicNames: new Map() };
  }
}

async function loadVaultContext() {
  const drive = getDrive();
  const peopleFolderId = process.env.GOOGLE_DRIVE_PEOPLE_FOLDER_ID;
  const projectsFolderId = process.env.GOOGLE_DRIVE_PROJECTS_FOLDER_ID;
  // 0.27.0: optional _meta/topics/ folder for topic canonicalization. One .md
  // per canonical topic, frontmatter `aliases: [variant1, variant2]`. Missing
  // env var or empty folder → empty alias map → capture behaves as before.
  const topicsFolderId = process.env.GOOGLE_DRIVE_TOPICS_ALIASES_FOLDER_ID;

  const peopleResult = peopleFolderId
    ? await listWithAliases(drive, peopleFolderId)
    : { names: [], aliases: {} };
  const projectsResult = projectsFolderId
    ? await listWithAliases(drive, projectsFolderId, { withDocuments: true })
    : { names: [], aliases: {}, documents: {} };
  const topicsResult = topicsFolderId
    ? await listWithAliases(drive, topicsFolderId)
    : { names: [], aliases: {}, claims: [], unread: [] };

  // How the stored entries spell their topics, so a new one reuses the spelling.
  const topicRows = await payloadFieldRows(['topics']);

  console.log(
    `Vault context loaded: ${peopleResult.names.length} people (${Object.keys(peopleResult.aliases).length} aliases, ${Object.keys(peopleResult.emails).length} emails), ${projectsResult.names.length} projects (${Object.keys(projectsResult.aliases).length} aliases), ${topicsResult.names.length} canonical topics (${Object.keys(topicsResult.aliases).length} aliases)`,
  );
  return {
    people: peopleResult.names,
    aliases: peopleResult.aliases,
    peopleEmails: peopleResult.emails,
    projects: projectsResult.names,
    projectAliases: projectsResult.aliases,
    projectDocs: projectsResult.documents || {},
    topicCanonicals: topicsResult.names,
    topicAliases: topicsResult.aliases,
    topicClaims: topicsResult.claims,
    topicsUnread: topicsResult.unread,
    topicNames: topicNames(topicRows.map(([, [topics]]) => topics), {
      topicCanonicals: topicsResult.names, topicAliases: topicsResult.aliases,
    }),
  };
}
