// Recall probe: does `search` find an entry when asked with its own words?
// READ-ONLY against Qdrant. No LLM call; one query embedding per probe.
//
// A probe is a verbatim 12–20 word excerpt of a stored entry (a "thought" in
// the code); the right answer is the entry it came from. The run goes through
// the real searchThoughts — hybrid search, chunk roll-up, time decay, dossier
// boost — so it measures what an agent gets, and reports Hit@1 / @3 / @10 by
// source, length, where in the text the excerpt sat, and the entry's age.
// What it cannot tell: how real questions do. An excerpt rewards exact words.
//
// Usage (on the server, in the repo folder):
//   node scripts/recall-probe.js --build [--size 150] [--seed N] [--force]
//       sample the store once and freeze the probe set
//   node scripts/recall-probe.js [--limit 10] [--questions] [--no-decay | --decay <rule>] [--part tuning|held-out]
//       run the frozen set and print the table
//       --questions  run the question probes instead of the verbatim ones
//       --no-decay   search without the recency factor (a diagnosis, not what
//                    agents get): shows what age does to the ranking
//       --decay      a candidate recency rule from server/rescore.js, e.g.
//                    floor:0.9, bonus:0.25, rank:0.25, exact. Not what agents get.
//       --part       only the tuning part (a rule is chosen on it) or only the
//                    held-out part (looked at once, for the rule that was chosen)
//       --limit 60   also reports Hit@60, i.e. how deep the entry sits
//   node scripts/recall-probe.js --import-questions [--force] < answers.json
//       question probes: the entries of some verbatim probes, asked the way a
//       person would ask. answers.json is [{ probe_id, source_id, question }],
//       written by an agent that read the entries. Refuses a question that
//       quotes the entry (its title, or four words in a row).
//
// PRIVATE DATA: the probe set holds verbatim text of mails and meetings, and
// the run files name the entries. Both stay under state/ (gitignored). Only the
// printed table, which has no entry text, may be copied into the repo.
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { applySettingsToEnv } from '../server/config.js';
import { buildProbeSet, buildQuestionSet, longestSharedRun, quotesTitle, selectPart, runProbes, summarize, formatSummary } from '../server/recall-probes.js';
import { parseRecency } from '../server/rescore.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(REPO_ROOT, '.env'), quiet: true });
applySettingsToEnv();

const SET_PATH = join(REPO_ROOT, 'state', 'recall-probes.json');
const QUESTIONS_PATH = join(REPO_ROOT, 'state', 'recall-probes-questions.json');
const MAX_SHARED_RUN = 3; // four words in a row is a quote, not a paraphrase
const RUNS_DIR = join(REPO_ROOT, 'state', 'recall-probe-runs');
const FIELDS = ['text', 'source', 'status', 'created_at', 'effective_date', 'has_v2_summary', 'has_auto_summary'];

const args = process.argv.slice(2);
const has = (name) => args.includes(name);
const valueOf = (name, fallback) => (has(name) ? args[args.indexOf(name) + 1] : fallback);

if (has('--build')) {
  if (existsSync(SET_PATH) && !has('--force')) {
    console.error('A probe set already exists (state/recall-probes.json). A new set cannot be compared with earlier runs; pass --force to replace it anyway.');
    process.exit(1);
  }
  // Server modules load only now, after the settings are in the environment.
  const { payloadFieldRows } = await import('../server/qdrant.js');
  const rows = await payloadFieldRows(FIELDS);
  const entries = rows.map(([id, values]) => ({ id: String(id), ...Object.fromEntries(FIELDS.map((field, i) => [field, values[i]])) }));
  const set = buildProbeSet(entries, { seed: Number(valueOf('--seed', '20261123')), size: Number(valueOf('--size', '150')), now: Date.now() });
  mkdirSync(dirname(SET_PATH), { recursive: true });
  writeFileSync(SET_PATH, JSON.stringify(set, null, 2));

  const strata = {};
  for (const probe of set.probes) strata[`${probe.source}|${probe.length}`] = (strata[`${probe.source}|${probe.length}`] || 0) + 1;
  console.log(`Probe set built: ${set.probes.length} probes from ${entries.length} entries, seed ${set.seed}.`);
  console.log(`Held out: ${set.probes.filter((probe) => probe.held_out).length}. More than one right answer: ${set.probes.filter((probe) => probe.expected_ids.length > 1).length}.`);
  for (const key of Object.keys(strata).sort()) console.log(`  ${key.padEnd(20)}${String(strata[key]).padStart(4)}`);
  console.log('Saved to state/recall-probes.json. It holds private text: never commit it.');
  process.exit(0);
}

if (!existsSync(SET_PATH)) {
  console.error('No probe set yet. Build one first: node scripts/recall-probe.js --build');
  process.exit(1);
}

if (has('--import-questions')) {
  if (existsSync(QUESTIONS_PATH) && !has('--force')) {
    console.error('A question set already exists (state/recall-probes-questions.json); pass --force to replace it.');
    process.exit(1);
  }
  const verbatim = JSON.parse(readFileSync(SET_PATH, 'utf8'));
  const questionSet = buildQuestionSet(verbatim, JSON.parse(readFileSync(0, 'utf8')), { now: Date.now() });
  // The check needs the entries themselves, and they are only here.
  const { payloadFieldRows } = await import('../server/qdrant.js');
  const texts = new Map((await payloadFieldRows(['title', 'text'])).map(([id, [title, text]]) => [String(id), { title: title || '', text: text || '' }]));
  const quoting = [];
  for (const probe of questionSet.probes) {
    const entry = texts.get(probe.source_id);
    if (!entry) { quoting.push(`${probe.id}: the entry ${probe.source_id} is no longer in the store`); continue; }
    const run = longestSharedRun(probe.query, `${entry.title}\n${entry.text}`);
    if (quotesTitle(probe.query, entry.title)) quoting.push(`${probe.id}: contains the title`);
    else if (run > MAX_SHARED_RUN) quoting.push(`${probe.id}: ${run} words in a row from the entry`);
  }
  console.log(`Questions read: ${questionSet.probes.length}; skipped by the writer: ${questionSet.skipped.length}.`);
  if (quoting.length) {
    console.log(`Not saved: ${quoting.length} question(s) quote the entry. Rewrite them and import again.`);
    for (const line of quoting) console.log(`  ${line}`);
    process.exit(1);
  }
  writeFileSync(QUESTIONS_PATH, JSON.stringify(questionSet, null, 2));
  const groups = {};
  for (const probe of questionSet.probes) groups[probe.source] = (groups[probe.source] || 0) + 1;
  console.log(`Held out: ${questionSet.probes.filter((probe) => probe.held_out).length}. By source: ${Object.keys(groups).sort().map((key) => `${key} ${groups[key]}`).join(', ')}.`);
  console.log('Saved to state/recall-probes-questions.json. It holds private text: never commit it.');
  process.exit(0);
}

const useQuestions = has('--questions');
if (useQuestions && !existsSync(QUESTIONS_PATH)) {
  console.error('No question set yet. Import one first: node scripts/recall-probe.js --import-questions < answers.json');
  process.exit(1);
}
const set = JSON.parse(readFileSync(useQuestions ? QUESTIONS_PATH : SET_PATH, 'utf8'));
const limit = Number(valueOf('--limit', '10'));
const decay = has('--no-decay') ? 'off' : valueOf('--decay', 'default');
const recency = parseRecency(decay);
const part = valueOf('--part', 'all');
const probes = selectPart(set.probes, part);
const { searchThoughts } = await import('../server/routes/search.js');

const started = Date.now();
let done = 0;
const search = async (query, max) => {
  const hits = await searchThoughts(query, max, { recency });
  done += 1;
  if (done % 25 === 0) console.error(`  ${done}/${probes.length}`);
  return hits;
};
const results = await runProbes(probes, search, { limit });
const ks = [...new Set([1, 3, 10, limit])].filter((k) => k <= limit).sort((a, b) => a - b);
const summary = summarize(probes, results, { now: started, ks });
const notes = [
  decay === 'default' ? '' : decay === 'off' ? 'NO time decay (diagnosis)' : `recency rule ${decay} (a candidate)`,
  part === 'all' ? '' : `${part} part only`,
].filter(Boolean);
console.log(formatSummary(summary, { limit, set, note: notes.join('; ') }));

const runAt = new Date(started).toISOString();
const seconds = Math.round((Date.now() - started) / 1000);
const file = `${runAt.replace(/[:.]/g, '-')}.json`;
mkdirSync(RUNS_DIR, { recursive: true });
writeFileSync(join(RUNS_DIR, file), JSON.stringify({ run_at: runAt, seconds, limit, recency, decay, part, set: { kind: set.kind || 'verbatim', seed: set.seed, created_at: set.created_at, size: set.size }, summary, results }, null, 2));
console.log(`\n${seconds} s. Run saved to state/recall-probe-runs/${file}`);
// The Qdrant client keeps sockets open; without an exit the process lingers.
process.exit(0);
