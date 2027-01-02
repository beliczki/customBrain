// quick_lookup's topic filter (server/names.js topicMatcher). The tool promises
// a case-insensitive substring match. Until 2027-01-02 an alias REPLACED the
// question: "mcp" became "AI agents", so the 100 entries with an MCP topic were
// missing from the answer and 37 others came back instead.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topicMatcher } from '../server/names.js';

const canonicals = ['AI agents', 'Campaign operations'];
const aliases = { MCP: 'AI agents', kampányindítás: 'Campaign operations' };
const matches = (query, topics) => topicMatcher(query, aliases, canonicals)(topics);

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

test('an entry with neither name, or with no topics, does not match', () => {
  assert.equal(matches('mcp', ['DCO']), false);
  assert.equal(matches('mcp', undefined), false);
});
