// Which repo files the daily repo-docs sync indexes. Since 2026-12-18 plans live one file per
// task in tasks/todo/ and tasks/backlog/ (global rule); done plans in tasks/done/ are closed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRepoDoc } from '../server/repo-docs.js';

test('open and later plan files are indexed', () => {
  assert.equal(isRepoDoc('tasks/todo/claude-stream-torles.md', 500_000), true);
  assert.equal(isRepoDoc('tasks/backlog/p8-hybrid-search.md', 1_000), true);
});

test('done plans, deeper folders and archives are not', () => {
  assert.equal(isRepoDoc('tasks/done/old-plan.md', 1_000), false);
  assert.equal(isRepoDoc('tasks/todo/sub/x.md', 1_000), false);
  assert.equal(isRepoDoc('docs/archive-2025.md', 1_000), false);
});

test('earlier rules still hold', () => {
  assert.equal(isRepoDoc('README.md', 1_000), true);
  assert.equal(isRepoDoc('tasks/todo.md', 500_000), true);
  assert.equal(isRepoDoc('docs/big-transcript.md', 500_000), false);
  assert.equal(isRepoDoc('docs/sub/x.md', 1_000), false);
});
