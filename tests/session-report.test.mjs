// A session report is a kind of document, never a topic (Robi, 2027-01-02).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSessionReport, markSessionReport, planChange, planUndo } from '../server/session-report.js';

const REPORT = 'Session-riport: bex — 2026-12-04\n\nDöntések: …';

test('the first line names a session report, in both languages and with markup', () => {
  for (const text of [REPORT, 'Session-riport a BEX 1.6.3 kiadásáról', '## Session riport: nexus', '**Session report:** nexus', '\n\nsession-report: x']) {
    assert.equal(isSessionReport(text), true, text);
  }
});

test('a text with a summary in front is judged by its original', () => {
  assert.equal(isSessionReport(`A BEX 1.4.0 kiment.\n\n---\n\n${REPORT}`, { summarised: true }), true);
  assert.equal(isSessionReport(`## Summary\nRövid.\n\n---\n\nA BEX 1.4.0 kiment.\n\n---\n\n${REPORT}`, { summarised: true }), true);
  assert.equal(planChange({ text: `Kiment.\n\n---\n\n${REPORT}`, type: 'note', topics: ['BEX'], projects: [], has_v2_summary: true }).after.type, 'session-report');
});

test('a report quoted under a rule does not make the document a report', () => {
  assert.equal(isSessionReport(`Jegyzet\n\n---\n\n${REPORT}`), false);
});

test('a text that only mentions a session report is not one', () => {
  for (const text of ['Megbeszéltük a session-riportot.', 'Jegyzet\nSession-riport: bex', 'Session-riportok gyűjtése', '', undefined]) {
    assert.equal(isSessionReport(text), false, String(text));
  }
});

test('a report gets the type and loses only the session-report topics', () => {
  const m = markSessionReport({ title: 'T', type: 'note', topics: ['session-riport', 'BEX', 'Head of Dev session-riport', 'riportvideó', 'session management'] }, REPORT);
  assert.deepEqual(m, { title: 'T', type: 'session-report', topics: ['BEX', 'riportvideó', 'session management'] });
});

test('any other text keeps its metadata', () => {
  const m = { type: 'note', topics: ['session-riport'] };
  assert.equal(markSessionReport(m, 'Megbeszéltük a session-riportot.'), m);
});

test('the migration plans type, topics and the listed project, and nothing on a second run', () => {
  const p = { text: REPORT, type: 'note', topics: ['session-riport', 'BEX'], projects: [] };
  const c = planChange(p, ['Nexus']);
  assert.deepEqual(c, {
    before: { type: 'note', topics: ['session-riport', 'BEX'], projects: [] },
    after: { type: 'session-report', topics: ['BEX'], projects: ['Nexus'] },
  });
  assert.equal(planChange({ ...p, ...c.after }, ['Nexus']), null);
  assert.equal(planChange({ text: 'Jegyzet', type: 'note', topics: [], projects: [] }), null);
});

test('undo restores the old values, and leaves an entry that changed since', () => {
  const c = planChange({ text: REPORT, type: 'note', topics: ['session-riport', 'BEX'], projects: ['Nexus'] });
  assert.deepEqual(planUndo({ ...c.after }, c), c.before);
  assert.equal(planUndo({ ...c.after, topics: ['BEX', 'deploy'] }, c), null);
});
