// A session report is a kind of document, never a topic (Robi, 2027-01-02).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSessionReport, markSessionReport, changedFields, planChange, planUndo } from '../server/session-report.js';

const REPORT = 'Session-riport: bex — 2026-12-04\n\nDöntések: …';

test('the first line names a session report, in both languages and with markup', () => {
  for (const text of [REPORT, 'Session-riport a BEX 1.6.3 kiadásáról', '## Session riport: nexus', '**Session report:** nexus', '\n\nsession-report: x']) {
    assert.equal(isSessionReport(text), true, text);
  }
});

test('a stored text is judged by its original, not by the summaries in front', () => {
  const v2 = `A BEX 1.4.0 kiment.\n\n---\n\n${REPORT}`;
  assert.equal(isSessionReport(v2, { has_v2_summary: true }), true);
  assert.equal(isSessionReport(`## Summary\nRövid.\n\n---\n\n${v2}`, { has_v2_summary: true, has_auto_summary: true }), true);
  const note = 'Jegyzet a hétről.';
  assert.equal(isSessionReport(`Session-riport: összefoglaló\n\n---\n\n${note}`, { has_v2_summary: true }), false);
  assert.equal(isSessionReport(`Kiment.\n\n---\n\n${note}\n\n---\n\n${REPORT}`, { has_v2_summary: true }), false);
});

test('a title moved above the summary still counts as the first line', () => {
  const stored = { has_auto_summary: true };
  assert.equal(isSessionReport('# Session-riport: bex\n\n## Summary\nRövid.\n\n---\n\nDöntések: …', stored), true);
  assert.equal(isSessionReport('# Jegyzet\n\n## Summary\nRövid.\n\n---\n\nSession-riport: bex', stored), false);
});

test('an entry marked as a report stays one, whatever its text looks like', () => {
  assert.equal(isSessionReport('## Summary\nRövid.', { type: 'session-report' }), true);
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

const entry = (over) => ({ text: REPORT, type: 'note', topics: ['session-riport', 'BEX'], projects: [], ...over });
const TO_NEXUS = { from: [], to: ['Nexus'] };

test('the migration plans type, topics and the listed project, and nothing on a second run', () => {
  const c = planChange(entry(), TO_NEXUS);
  assert.deepEqual(c, {
    before: { type: 'note', topics: ['session-riport', 'BEX'], projects: [] },
    after: { type: 'session-report', topics: ['BEX'], projects: ['Nexus'] },
  });
  assert.equal(planChange(entry(c.after), TO_NEXUS), null);
  assert.equal(planChange(entry({ text: 'Jegyzet' })), null);
});

test('a project corrected by hand is not overwritten, and only changed fields are written', () => {
  const c = planChange(entry({ projects: ['Nexus', 'customBrain'] }), TO_NEXUS);
  assert.deepEqual(c.after.projects, ['Nexus', 'customBrain']);
  assert.deepEqual(changedFields(c.before, c.after), { type: 'session-report', topics: ['BEX'] });
});

test('a report with a missing field stops the run before any write', () => {
  assert.throws(() => planChange(entry({ topics: undefined })));
  assert.throws(() => planChange(entry({ type: undefined })));
});

test('undo restores the old values, and leaves an entry edited since or never written', () => {
  const c = planChange(entry(), TO_NEXUS);
  assert.deepEqual(planUndo(entry(c.after), c).after, c.before);
  assert.equal(planUndo(entry({ ...c.after, topics: ['BEX', 'deploy'] }), c), null);
  assert.equal(planUndo(entry(), c), null);
});
