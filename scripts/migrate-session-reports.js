// Stored session reports get type `session-report` and lose the session-report
// topics (0.79.0) — the retro half of markSessionReport, which capture now runs
// on every text. The 18 BEX and confAi2 reports below also get their project
// (Robi, 2027-01-02); general reports without a project stay without one.
//
// Dry run by default: prints the counts and writes nothing. --apply re-reads each
// entry, appends its old and new values to state/session-reports-<time>.jsonl,
// writes only the changed fields, and appends that the write succeeded. --undo
// <file> takes the confirmed writes back and lists the unconfirmed ones (at most
// the last entry of an interrupted run) to check by hand.
// Both skip an entry that was edited in the meantime and print its id. Run it
// with the server stopped and no cron running: the re-read and the write are two
// calls. `updated_at` stays, so reviewed entries don't return as commitment
// candidates. No model call; text, title, dates and vectors are not touched.
//
// Usage: node scripts/migrate-session-reports.js [--apply | --undo <file>]
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { appendFileSync, readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { applySettingsToEnv } from '../server/config.js';
import { changedFields, planChange, planUndo } from '../server/session-report.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(ROOT, '.env') });
applySettingsToEnv();
// Imported after the settings: the Qdrant client reads QDRANT_URL when it loads.
const { getById, payloadFieldRows, updatePayload } = await import('../server/qdrant.js');

const PROJECT_FIXES = {
  Nexus: [ // first line says "bex"; 15 had no project, 45788f25 had customBrain
    '3661c048-65a5-41a4-aef2-87a5c65d0417', '25592d33-0b8b-45a7-869f-ed982ab44ea8',
    '4174d807-c6bb-4eda-a1a3-63b5699a3899', 'a569a8c6-6d45-4601-ad83-d5d060063a55',
    '5d16e609-a8ce-48bd-ab21-78fc92f18a1f', '45788f25-4d31-4292-8171-58a0b1cfea69',
    '65ef75a3-30fd-4a7a-bbe3-8f7d1636d727', '0fc61d9d-c95f-4e50-a98f-dbbf2e587ac7',
    '2fa2d76c-09f6-4a4d-8afb-68748575f29d', '09159dcc-0fdc-4d25-9687-a8312de084c3',
    '3b384c55-2f60-46ba-931a-d32b0c088bcd', '31c5dbec-feff-4d91-964b-517f3426e3b2',
    '4967b3c6-9d6b-4274-84be-610664579cb3', 'b908a0a6-6f8d-4712-a5a0-005c59c86aa7',
    '098c0a78-fbe8-4784-ad05-ed61a72d85c4', 'ce054c11-613a-4e0c-bc02-6041bdb42abc',
  ],
  ConfAI: ['ceab0ed5-9148-4925-b1e2-fbc6d8798ad9', '65244e24-765d-4e9d-be11-6f2765de2ebf'],
};
const WRONG_PROJECT = new Map([['45788f25-4d31-4292-8171-58a0b1cfea69', ['customBrain']]]);
const fixFor = new Map(Object.entries(PROJECT_FIXES)
  .flatMap(([name, ids]) => ids.map((id) => [id, { from: WRONG_PROJECT.get(id) || [], to: [name] }])));

// `plan(stored, entry)` gives the change to make on the entry as it is now, or null.
async function writeAll(entries, plan, log = () => {}) {
  const skipped = [];
  for (const e of entries) {
    const stored = await getById(e.id);
    const change = stored && plan(stored, e);
    if (!change) { skipped.push(e.id); continue; }
    log({ id: e.id, ...change });
    await updatePayload(e.id, changedFields(change.before, change.after));
    log({ id: e.id, written: true });
  }
  console.log(`Written ${entries.length - skipped.length}/${entries.length}`);
  if (skipped.length) console.log(`Skipped, edited or deleted in the meantime: ${skipped.join(', ')}`);
}

const [mode, file] = process.argv.slice(2);
if (mode && mode !== '--apply' && !(mode === '--undo' && file)) {
  throw new Error('usage: migrate-session-reports.js [--apply | --undo <file>]');
}

if (mode === '--undo') {
  const lines = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const written = new Set(lines.filter((l) => l.written).map((l) => l.id));
  const entries = lines.filter((l) => l.before);
  const unconfirmed = entries.filter((e) => !written.has(e.id));
  if (unconfirmed.length) console.log(`Not confirmed as written, check by hand: ${unconfirmed.map((e) => e.id).join(', ')}`);
  await writeAll(entries.filter((e) => written.has(e.id)), planUndo);
  process.exit(0);
}

const FIELDS = ['text', 'type', 'topics', 'projects', 'title', 'status', 'has_v2_summary', 'has_auto_summary'];
const rows = await payloadFieldRows(FIELDS);
const changes = [];
for (const [id, values] of rows) {
  const payload = Object.fromEntries(FIELDS.map((f, i) => [f, values[i]]));
  const fix = fixFor.get(id);
  if (fix && ![fix.from, fix.to].some((p) => isDeepStrictEqual(p, payload.projects))) {
    console.log(`project left as it is, edited since the plan: [${(payload.projects || []).join(', ')}]  ${id}`);
  }
  const change = planChange(payload, fix);
  if (change) changes.push({ id, title: payload.title, status: payload.status, ...change });
}

const found = new Set(rows.map(([id]) => id));
const missing = [...fixFor.keys()].filter((id) => !found.has(id));
if (missing.length) console.log(`listed for a project fix but not in the store: ${missing.join(', ')}`);

const differs = (field) => changes.filter((c) => !isDeepStrictEqual(c.before[field], c.after[field]));
console.log(`session reports: ${rows.length} entries scanned, ${changes.length} to change${mode ? '' : ' (dry run)'}`);
console.log(`  archived among them: ${changes.filter((c) => c.status === 'archived').length}`);
console.log(`  type ${differs('type').length}, topics ${differs('topics').length}, projects ${differs('projects').length}`);
for (const c of changes) if (c.before.type !== 'note') console.log(`  type was ${c.before.type}: ${c.title}`);
console.log(`  left without a topic: ${changes.filter((c) => !c.after.topics.length).length}`);
const dropped = new Map();
for (const c of changes) for (const t of c.before.topics) if (!c.after.topics.includes(t)) dropped.set(t, (dropped.get(t) || 0) + 1);
for (const [t, n] of dropped) console.log(`  topic removed ${n}×: ${t}`);
for (const c of differs('projects')) console.log(`  project [${c.before.projects.join(', ')}] → [${c.after.projects.join(', ')}]  ${c.title}`);

if (mode !== '--apply') process.exit(0);

const undoFile = join(ROOT, 'state', `session-reports-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
console.log(`Undo file: ${undoFile}`);
await writeAll(
  changes,
  (stored, planned) => {
    const change = planChange(stored, fixFor.get(stored.id));
    return isDeepStrictEqual(change, { before: planned.before, after: planned.after }) ? change : null;
  },
  (line) => appendFileSync(undoFile, `${JSON.stringify(line)}\n`, { mode: 0o600 }),
);
