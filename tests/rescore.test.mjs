// The last step of search: what age and curation do to a fused score
// (server/rescore.js). One rule, used by search, typed search and spider.
//
// Measured 2026-11-23 with the recall probe: an entry older than 90 days, asked
// with its own words, was the first hit 3 times in 100 and missing from the top
// ten 35 times. These tests pin today's default (it must not change by
// accident) and hold the target as a `todo` until the default is changed on
// purpose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { rescore, recencyFactor, DOSSIER_BOOST, UNNAMED_DOSSIER } from '../server/rescore.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DAY = 86400000;
const NOW = Date.parse('2026-11-23T12:00:00Z');
const daysAgo = (days) => new Date(NOW - days * DAY).toISOString();
const close = (a, b) => Math.abs(a - b) < 1e-9;

// One leg of RRF with k = 60 gives 1 / (60 + rank).
const rrf = (...ranks) => ranks.reduce((sum, rank) => sum + 1 / (60 + rank), 0);

test('recencyFactor: 1 today, a half at 90 days, a third at 180', () => {
  assert.ok(close(recencyFactor({ created_at: daysAgo(0) }, NOW), 1));
  assert.ok(close(recencyFactor({ created_at: daysAgo(90) }, NOW), 0.5));
  assert.ok(close(recencyFactor({ created_at: daysAgo(180) }, NOW), 1 / 3));
});

test('recencyFactor goes by the content date, not the capture date', () => {
  assert.ok(close(recencyFactor({ effective_date: daysAgo(90), created_at: daysAgo(0) }, NOW), 0.5));
});

test('default: an entry is multiplied by its recency factor and keeps its fused score as cosine_score', () => {
  const [hit] = rescore([{ id: 'a', kind: 'thought', score: 0.03, created_at: daysAgo(90) }], { now: NOW });
  assert.ok(close(hit.score, 0.015));
  assert.equal(hit.cosine_score, 0.03);
});

test('default: a dossier does not age; the query naming it decides its weight', () => {
  const dossier = { id: 'd', kind: 'dossier', title: 'Bird', score: 0.02, created_at: daysAgo(400) };
  const [named] = rescore([dossier], { now: NOW, isNamed: () => true });
  const [unnamed] = rescore([dossier], { now: NOW, isNamed: () => false });
  assert.ok(close(named.score, 0.02 * DOSSIER_BOOST));
  assert.ok(close(unnamed.score, 0.02 * UNNAMED_DOSSIER));
  assert.deepEqual([DOSSIER_BOOST, UNNAMED_DOSSIER], [1.5, 0.5]);
});

test('default: the result is sorted by the new score', () => {
  const out = rescore([
    { id: 'old-strong', kind: 'thought', score: 0.03, created_at: daysAgo(300) },
    { id: 'fresh-weak', kind: 'thought', score: 0.02, created_at: daysAgo(1) },
  ], { now: NOW });
  assert.deepEqual(out.map((hit) => hit.id), ['fresh-weak', 'old-strong']);
});

test('of two equally strong hits the fresher comes first', () => {
  const out = rescore([
    { id: 'older', kind: 'thought', score: rrf(3, 3), created_at: daysAgo(200) },
    { id: 'newer', kind: 'thought', score: rrf(3, 3), created_at: daysAgo(20) },
  ], { now: NOW });
  assert.deepEqual(out.map((hit) => hit.id), ['newer', 'older']);
});

test('recency: false leaves age out and keeps the dossier weights', () => {
  const out = rescore([
    { id: 'old-strong', kind: 'thought', score: 0.03, created_at: daysAgo(300) },
    { id: 'fresh-weak', kind: 'thought', score: 0.02, created_at: daysAgo(1) },
    { id: 'dossier', kind: 'dossier', title: 'x', score: 0.03, created_at: daysAgo(300) },
  ], { now: NOW, recency: false });
  assert.deepEqual(out.map((hit) => [hit.id, hit.score]), [['old-strong', 0.03], ['fresh-weak', 0.02], ['dossier', 0.03 * UNNAMED_DOSSIER]]);
});

const oldExact = { id: 'old-exact', kind: 'thought', score: rrf(1, 1), created_at: daysAgo(200) };
const freshLoose = { id: 'fresh-loose', kind: 'thought', score: rrf(20), created_at: daysAgo(5) };

test('without age, an old hit that is first on both legs beats a fresh hit that is twentieth on one', () => {
  assert.equal(rescore([freshLoose, oldExact], { now: NOW, recency: false })[0].id, 'old-exact');
});

test('by default, an old hit that is first on both legs beats a fresh hit that is twentieth on one',
  { todo: 'the target; today the fresh hit wins. Becomes a plain test when the default changes (tasks/backlog/dontesek-2026-11-23-a-szemantikai-modell-12-kerdese-es-a-bel.md, time-decay plan, slice 4)' },
  () => {
    assert.equal(rescore([freshLoose, oldExact], { now: NOW })[0].id, 'old-exact');
  });

test('the recency formula lives in server/rescore.js only', () => {
  const search = readFileSync(join(ROOT, 'server/routes/search.js'), 'utf8');
  assert.ok(!/days\s*\/\s*90/.test(search), 'server/routes/search.js still computes its own decay');
  assert.match(search, /from '\.\.\/rescore\.js'/);
});

// --- candidate recency rules (tasks/backlog/dontesek-2026-11-23-a-szemantikai-modell-12-kerdese-es-a-bel.md, time-decay plan, slice 3) ---
// Measured behind the switch; the default above stays as it is. Every candidate
// has to meet the target and keep the tie-break.

const CANDIDATES = ['off', 'floor:0.8', 'floor:0.9', 'floor:0.95', 'bonus:0.25', 'bonus:0.5', 'rank:0.25', 'rank:0.5', 'exact'];

test('parseRecency reads the switch of the probe script', async () => {
  const { parseRecency } = await import('../server/rescore.js');
  assert.equal(parseRecency('default'), true);
  assert.equal(parseRecency('off'), false);
  assert.deepEqual(parseRecency('floor:0.8'), { rule: 'floor', floor: 0.8 });
  assert.deepEqual(parseRecency('bonus:0.25'), { rule: 'bonus', weight: 0.25 });
  assert.deepEqual(parseRecency('rank:0.5'), { rule: 'rank', weight: 0.5 });
  assert.deepEqual(parseRecency('exact'), { rule: 'exact' });
  for (const bad of ['floor', 'floor:1.2', 'floor:-0.1', 'bonus:0', 'rank:x', 'gauss:3', '']) {
    assert.throws(() => parseRecency(bad), /recency rule/, bad);
  }
});

test('rescore refuses a rule it does not know', () => {
  assert.throws(() => rescore([{ id: 'a', kind: 'thought', score: 0.03, created_at: daysAgo(1) }], { now: NOW, recency: { rule: 'gauss' } }), /recency rule/);
});

test('every candidate: an old hit that is first on both legs beats a fresh hit that is twentieth on one', async () => {
  const { parseRecency } = await import('../server/rescore.js');
  for (const name of CANDIDATES) {
    const old = { ...oldExact, evidence: 'bm25_exact' };
    const fresh = { ...freshLoose, evidence: 'weak_semantic' };
    assert.equal(rescore([fresh, old], { now: NOW, recency: parseRecency(name) })[0].id, 'old-exact', name);
  }
});

test('every candidate but "off": of two equally strong hits the fresher comes first', async () => {
  const { parseRecency } = await import('../server/rescore.js');
  for (const name of CANDIDATES.filter((candidate) => candidate !== 'off')) {
    const out = rescore([
      { id: 'older', kind: 'thought', score: rrf(3, 3), evidence: 'weak_semantic', created_at: daysAgo(200) },
      { id: 'newer', kind: 'thought', score: rrf(3, 3), evidence: 'weak_semantic', created_at: daysAgo(20) },
    ], { now: NOW, recency: parseRecency(name) });
    assert.deepEqual(out.map((hit) => hit.id), ['newer', 'older'], name);
  }
});

test('floor: the factor goes from 1 today towards the floor and never below it', () => {
  const one = (days, floor) => rescore([{ id: 'a', kind: 'thought', score: 1, created_at: daysAgo(days) }], { now: NOW, recency: { rule: 'floor', floor } })[0].score;
  assert.ok(close(one(0, 0.8), 1));
  assert.ok(close(one(90, 0.8), 0.9), 'half of the way down at 90 days');
  assert.ok(close(one(180, 0.9), 0.9 + 0.1 / 3));
  const ancient = one(100000, 0.8);
  assert.ok(ancient > 0.8 && ancient < 0.801, String(ancient));
});

test('bonus: age adds at most weight/61, the worth of one first place on one leg', () => {
  const one = (days) => rescore([{ id: 'a', kind: 'thought', score: 0.02, created_at: daysAgo(days) }], { now: NOW, recency: { rule: 'bonus', weight: 0.5 } })[0].score;
  assert.ok(close(one(0), 0.02 + 0.5 / 61));
  assert.ok(close(one(90), 0.02 + 0.25 / 61));
  assert.ok(one(100000) > 0.02 && one(100000) < 0.02 + 0.001 / 61);
});

test('rank: age is one more ranked list, fused with a weight', () => {
  const out = rescore([
    { id: 'oldest', kind: 'thought', score: 0.03, created_at: daysAgo(300) },
    { id: 'middle', kind: 'thought', score: 0.02, created_at: daysAgo(40) },
    { id: 'freshest', kind: 'thought', score: 0.01, created_at: daysAgo(2) },
  ], { now: NOW, recency: { rule: 'rank', weight: 0.5 } });
  const score = Object.fromEntries(out.map((hit) => [hit.id, hit.score]));
  assert.ok(close(score.freshest, 0.01 + 0.5 / 61));
  assert.ok(close(score.middle, 0.02 + 0.5 / 62));
  assert.ok(close(score.oldest, 0.03 + 0.5 / 63));
  assert.deepEqual(out.map((hit) => hit.id), ['oldest', 'middle', 'freshest']);
});

test('exact: a hit found by its own words does not age, the others age as today', () => {
  const out = rescore([
    { id: 'exact', kind: 'thought', score: 0.03, evidence: 'bm25_exact', created_at: daysAgo(90) },
    { id: 'title', kind: 'thought', score: 0.03, evidence: 'exact_title', created_at: daysAgo(90) },
    { id: 'loose', kind: 'thought', score: 0.03, evidence: 'weak_semantic', created_at: daysAgo(90) },
    { id: 'dense', kind: 'thought', score: 0.03, evidence: 'high_dense', created_at: daysAgo(90) },
  ], { now: NOW, recency: { rule: 'exact' } });
  const score = Object.fromEntries(out.map((hit) => [hit.id, hit.score]));
  assert.deepEqual([score.exact, score.title], [0.03, 0.03]);
  assert.ok(close(score.loose, 0.015) && close(score.dense, 0.015));
});

test('every candidate: a dossier does not age and keeps its weights', async () => {
  const { parseRecency } = await import('../server/rescore.js');
  for (const name of CANDIDATES) {
    const hits = (age) => [{ id: 'd', kind: 'dossier', title: 'Bird', score: 0.02, evidence: 'canonical_dossier', created_at: daysAgo(age) }];
    const recency = parseRecency(name);
    const young = rescore(hits(1), { now: NOW, isNamed: () => true, recency })[0].score;
    const old = rescore(hits(400), { now: NOW, isNamed: () => true, recency })[0].score;
    const unnamed = rescore(hits(400), { now: NOW, isNamed: () => false, recency })[0].score;
    assert.ok(close(young, old), `${name}: a dossier's score does not depend on its age`);
    assert.ok(close(old / unnamed, DOSSIER_BOOST / UNNAMED_DOSSIER), `${name}: named and unnamed keep their ratio`);
  }
});
