// quick_lookup's topic filter (server/names.js topicMatcher). The tool promises
// a case-insensitive substring match. Until 2027-01-02 an alias REPLACED the
// question: "mcp" became "AI agents", so the 100 entries with an MCP topic were
// missing from the answer and 37 others came back instead.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topicMatcher, topicNames } from '../server/names.js';

const names = topicNames([['HINT-map'], ['HINT-map'], ['hintmap']], {
  topicCanonicals: ['AI agents', 'Campaign operations'],
  topicAliases: { MCP: 'AI agents', kampányindítás: 'Campaign operations' },
});
const matches = (query, topics) => topicMatcher(query, names)(topics);

test('an alias still finds the topics that contain the word that was asked', () => {
  assert.equal(matches('mcp', ['MCP']), true);
  assert.equal(matches('mcp', ['deploy', 'MCP integráció']), true);
});

test('an alias also finds the entries filed under its canonical name', () => {
  assert.equal(matches('mcp', ['AI agents']), true);
  assert.equal(matches('kampányindítás', ['Campaign operations']), true);
});

test('a word that is no alias stays a case- and accent-insensitive substring', () => {
  assert.equal(matches('mcp szerver', ['MCP szerver konfigurálás']), true);
  assert.equal(matches('mcp szerver', ['AI agents']), false);
  assert.equal(matches('INTEGRACIO', ['MCP integráció']), true);
});

test('another spelling finds the kept one', () => {
  assert.equal(matches('hintmap', ['HINT-map']), true);
  assert.equal(matches('hint map', ['dinamikus HINT-map']), true);
  assert.equal(matches('hintmap', ['dinamikus HINT-map']), true);
  assert.equal(matches('staging-deploy', ['staging deploy']), true);
  assert.equal(matches('c++ (a/b', ['C++ (A-B) teszt']), true);
  assert.equal(matches('v1-2', ['kiadás v1-2']), true);
  assert.equal(matches('v12', ['v1.2']), false);
  assert.equal(matches('phase-12', ['Phase 12']), true);
  assert.equal(matches('phase 12', ['Phase 1 2']), false);
  assert.equal(matches('cpi', ['MCP integráció']), false);
});

test('an entry with neither name, or with no topics, does not match', () => {
  assert.equal(matches('mcp', ['DCO']), false);
  assert.equal(matches('mcp', undefined), false);
});
