// One topic, one spelling (tasks/todo/project-thread-6ep7jz.md). Two topics are
// the same when they differ only in case, accents or separators; the Topics/
// name wins, then the most used spelling. Plurals and translations are not merged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topicKey, topicNames, topicConflicts, canonicalTopics } from '../server/names.js';

const same = (a, b) => topicKey(a) === topicKey(b);

test('case, accents and separators do not make a different topic', () => {
  for (const [a, b] of [['HINT-map', 'hintmap'], ['staging deploy', 'staging-deploy'], ['riportvideó', 'Riportvideo'], ['bge_m3', 'bge-m3'], ['A/B teszt', 'AB-teszt']]) {
    assert.equal(same(a, b), true, `${a} = ${b}`);
  }
});

test('plurals, translations and numbers stay apart', () => {
  for (const [a, b] of [['Canva', 'Canvas'], ['MCP integration', 'MCP integráció'], ['v1.11', 'v11.1'], ['Phase 1 2', 'Phase 12'], ['v1 - 2', 'v12'], ['v1. 2', 'v12'], ['---', '///']]) {
    assert.equal(same(a, b), false, `${a} ≠ ${b}`);
  }
});

const vocabulary = { topicCanonicals: ['AI agents', 'Workflow automation'], topicAliases: { 'AI agent': 'AI agents' } };
const stored = [['HINT-map'], ['HINT-map', 'deploy'], ['hintmap'], ['workflow-automation'], ['workflow-automation'], ['Ábra'], ['abra'], undefined];
const names = topicNames(stored, vocabulary);
const merged = (topics) => canonicalTopics(topics, names);

test('the most used spelling wins, and a Topics/ name beats it', () => {
  assert.deepEqual(merged(['hint map']), ['HINT-map']);
  assert.deepEqual(merged(['workflow-automation']), ['Workflow automation']);
  assert.deepEqual(merged(['ai-agent']), ['AI agents']);
});

test('a tie is decided the same way whatever the order of the entries', () => {
  const reversed = topicNames([...stored].reverse(), vocabulary);
  assert.deepEqual(canonicalTopics(['ABRA'], reversed), merged(['ABRA']));
});

test('one entry keeps one spelling, in the original order; an unknown topic passes', () => {
  assert.deepEqual(merged(['new topic', 'hintmap', 'New-Topic', 'HINT-map']), ['new topic', 'HINT-map']);
});

test('two Topics/ files that claim the same topic are reported', () => {
  assert.deepEqual(topicConflicts({ topicCanonicals: ['AI agents'], topicClaims: [['AI agent', 'AI agents'], ['ai-agent', 'AI agents']] }), []);
  assert.deepEqual(topicConflicts({ topicCanonicals: ['DCO', 'Ads'], topicClaims: [['AI videó', 'DCO'], ['AI videó', 'Ads']] }), [['DCO', 'Ads']]);
});

test('topics that are not a list are an error, not letters', () => {
  assert.throws(() => canonicalTopics('MCP', names));
});

test('after a merge there is nothing left to change', () => {
  const after = stored.filter(Boolean).map(merged);
  const again = topicNames(after, vocabulary);
  for (const topics of after) assert.deepEqual(canonicalTopics(topics, again), topics);
});
