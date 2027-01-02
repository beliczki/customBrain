// Stored entries get one spelling per topic — the retro half of canonicalTopics,
// which capture and chunking run on every text. Topics that differ only in case,
// accents or separators become one; the aliases in Topics/ apply too.
//
// Dry run by default: prints what would merge, with a code for that list, and
// writes nothing. --apply <code> stops unless the list is still the same. It re-reads
// each entry, appends its old and new topics to state/topic-spellings-<time>.jsonl,
// then writes only `topics`. --undo <file> puts the old topics back on every entry
// that still has the new ones, so it also works after an interrupted run. Both
// skip an entry whose topics are something else by now and print its id. Run it
// with the server stopped and no cron running: the re-read and the write are two
// calls. `updated_at` stays, so reviewed entries don't return as commitment
// candidates. No model call.
//
// Usage: node scripts/merge-topic-spellings.js [--apply <code> | --undo <file>]
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { appendFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { applySettingsToEnv } from '../server/config.js';
import { canonicalTopics, topicConflicts } from '../server/names.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(ROOT, '.env') });
applySettingsToEnv();
// Imported after the settings: the Qdrant client reads QDRANT_URL when it loads.
const { getById, payloadFieldRows, updatePayload } = await import('../server/qdrant.js');
const { getVaultContext } = await import('../server/drive-context.js');

const [mode, arg, ...rest] = process.argv.slice(2);
if (rest.length || !(mode === undefined || ((mode === '--apply' || mode === '--undo') && arg))) {
  throw new Error('usage: merge-topic-spellings.js [--apply <code> | --undo <file>]');
}

// Each change is { id, from, to }; an entry whose topics are not `from` is left alone.
async function writeAll(changes, log = () => {}) {
  const skipped = [];
  for (const { id, from, to } of changes) {
    const stored = await getById(id);
    if (!stored || !isDeepStrictEqual(stored.topics, from)) { skipped.push(id); continue; }
    log({ id, from, to });
    await updatePayload(id, { topics: to });
  }
  console.log(`Written ${changes.length - skipped.length}/${changes.length}`);
  if (skipped.length) {
    console.log(`Skipped, the topics are not the expected ones: ${skipped.join(', ')}`);
    process.exitCode = 1;
  }
}

if (mode === '--undo') {
  // A line is complete only with its newline. A cut-off last one belongs to an
  // entry that was never written: the line goes to the file before the write.
  const lines = readFileSync(arg, 'utf8').split('\n').slice(0, -1).map((l) => JSON.parse(l));
  await writeAll(lines.map(({ id, from, to }) => ({ id, from: to, to: from })));
  process.exit();
}

const vault = await getVaultContext();
// getVaultContext goes on when Drive fails; with a name or an alias missing the
// wrong spelling could win.
if (!vault.topicCanonicals.length || vault.topicsUnread.length) {
  throw new Error(`Topics/ was not read completely from Drive: ${vault.topicsUnread.join(', ') || 'no names'}`);
}
const conflicts = topicConflicts(vault);
if (conflicts.length) throw new Error(`Topics/ names or aliases claim the same topic: ${conflicts.map((c) => c.join(' / ')).join('; ')}`);

const rows = await payloadFieldRows(['topics', 'status']);
const changes = [];
const merged = new Map(); // old spelling → { to, count }
for (const [id, [from, status]] of rows) {
  if (!from) continue;
  const to = canonicalTopics(from, vault.topicNames);
  if (isDeepStrictEqual(from, to)) continue;
  changes.push({ id, status, from, to });
  for (const t of from) {
    const [name] = canonicalTopics([t], vault.topicNames);
    if (name !== t) merged.set(t, { to: name, count: (merged.get(t)?.count || 0) + 1 });
  }
}

const distinct = (lists) => new Set(lists.flatMap((t) => t || [])).size;
const changedTo = new Map(changes.map((c) => [c.id, c.to]));
console.log(`topic spellings: ${rows.length} entries scanned, ${changes.length} to change${mode ? '' : ' (dry run)'}`);
console.log(`  archived among them: ${changes.filter((c) => c.status === 'archived').length}`);
console.log(`  distinct topics ${distinct(rows.map(([, [t]]) => t))} → ${distinct(rows.map(([id, [t]]) => changedTo.get(id) || t))}`);
for (const [t, { to, count }] of [...merged].sort((a, b) => b[1].count - a[1].count)) console.log(`  ${count}× ${t} → ${to}`);

const code = createHash('sha256').update(JSON.stringify(changes.map(({ id, from, to }) => [id, from, to]))).digest('hex').slice(0, 12);
console.log(`  code of this list: ${code}`);

if (mode !== '--apply') process.exit(0);
if (arg !== code) throw new Error('the list is not the reviewed one, nothing written: read it again');

const undoFile = join(ROOT, 'state', `topic-spellings-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
console.log(`Undo file: ${undoFile}`);
await writeAll(changes, (line) => appendFileSync(undoFile, `${JSON.stringify(line)}\n`, { mode: 0o600 }));
