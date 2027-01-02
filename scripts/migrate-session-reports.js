// Stored session reports get type `session-report` and lose the session-report
// topics (0.79.0) — the retro half of markSessionReport, which capture now runs
// on every text. The 18 BEX and confAi2 reports below also get their project
// (Robi, 2027-01-02); general reports without a project stay without one.
//
// Dry run by default: prints the counts and writes nothing. --apply first saves
// the old and new type/topics/projects of every entry to
// state/session-reports-<time>.json, then writes. --undo <file> writes the old
// values back. Both skip an entry that changed in the meantime and print its id.
// `updated_at` stays, so reviewed entries don't return as commitment candidates.
// No model call; text, title, dates and vectors are not touched.
//
// Usage: node scripts/migrate-session-reports.js [--apply | --undo <file>]
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { applySettingsToEnv } from '../server/config.js';
import { getById, payloadFieldRows, updatePayload } from '../server/qdrant.js';
import { planChange, planUndo } from '../server/session-report.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(ROOT, '.env') });
applySettingsToEnv();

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
const projectsFor = new Map(Object.entries(PROJECT_FIXES).flatMap(([name, ids]) => ids.map((id) => [id, [name]])));

// Writes one field set per entry, re-reading it right before the write.
async function writeAll(changes, valuesFor) {
  const skipped = [];
  for (const c of changes) {
    const now = await getById(c.id);
    const values = now && valuesFor(now, c);
    if (values) await updatePayload(c.id, values);
    else skipped.push(c.id);
  }
  console.log(`Written ${changes.length - skipped.length}/${changes.length}`);
  if (skipped.length) console.log(`Skipped, changed or deleted in the meantime: ${skipped.join(', ')}`);
}

const [mode, file] = process.argv.slice(2);
if (mode && mode !== '--apply' && !(mode === '--undo' && file)) {
  throw new Error('usage: migrate-session-reports.js [--apply | --undo <file>]');
}

if (mode === '--undo') {
  await writeAll(JSON.parse(readFileSync(file, 'utf8')), planUndo);
  process.exit(0);
}

const rows = await payloadFieldRows(['text', 'type', 'topics', 'projects', 'title', 'status', 'has_v2_summary', 'has_auto_summary']);
const changes = [];
for (const [id, [text, type, topics, projects, title, status, has_v2_summary, has_auto_summary]] of rows) {
  const change = planChange({ text, type, topics, projects, has_v2_summary, has_auto_summary }, projectsFor.get(id));
  if (change) changes.push({ id, title, status, ...change });
}

const differs = (field) => changes.filter((c) => !isDeepStrictEqual(c.before[field], c.after[field]));
console.log(`session reports: ${rows.length} entries scanned, ${changes.length} to change${mode ? '' : ' (dry run)'}`);
console.log(`  archived among them: ${changes.filter((c) => c.status === 'archived').length}`);
console.log(`  type ${differs('type').length}, topics ${differs('topics').length}, projects ${differs('projects').length}`);
console.log(`  left without a topic: ${changes.filter((c) => !c.after.topics.length).length}`);
const dropped = new Map();
for (const c of changes) for (const t of c.before.topics) if (!c.after.topics.includes(t)) dropped.set(t, (dropped.get(t) || 0) + 1);
for (const [t, n] of dropped) console.log(`  topic removed ${n}×: ${t}`);
for (const c of differs('projects')) console.log(`  project [${c.before.projects.join(', ')}] → [${c.after.projects.join(', ')}]  ${c.title}`);

if (mode !== '--apply') process.exit(0);

const snapshot = join(ROOT, 'state', `session-reports-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
writeFileSync(snapshot, JSON.stringify(changes, null, 2), { flag: 'wx' });
console.log(`Snapshot: ${snapshot}`);
await writeAll(changes, (now, c) => (isDeepStrictEqual(planChange(now, projectsFor.get(c.id)), { before: c.before, after: c.after }) ? c.after : null));
