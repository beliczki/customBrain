// A session report is a kind of document, not a topic (Robi, 2027-01-02).
// Whoever sends one starts it with "Session-riport: <repo> — <date>", so the
// code decides by the first line; the model used to turn that line into a topic
// on some reports and not on others. Pure, no I/O: capture, updateThought and
// scripts/migrate-session-reports.js share this one rule.
import { isDeepStrictEqual } from 'node:util';

export const SESSION_REPORT = 'session-report';

const FIRST_LINE = /^[#*\s]*session[- ]?(riport|report)(?![\p{L}\p{N}])/iu;
const TOPIC = /session[- ]?(riport|report)(?![\p{L}\p{N}])/iu;
const SEPARATOR = '\n---\n';

const afterSeparator = (text) => {
  const cut = text.indexOf(SEPARATOR);
  return cut === -1 ? text : text.slice(cut + SEPARATOR.length);
};

// The text without the summaries stored in front of it: wrapWithSummary adds the
// outer one (has_auto_summary) and moves a "# Title" line above it,
// enrichWithChunks the inner one (has_v2_summary).
function originalOf(text, stored) {
  let original = text || '';
  if (stored.has_auto_summary) original = (original.match(/^# [^\n]+\n/)?.[0] || '') + afterSeparator(original);
  if (stored.has_v2_summary) original = afterSeparator(original);
  return original;
}

/** `stored`: the entry's payload, when there is one. An entry already marked as a report stays one. */
export function isSessionReport(text, stored = {}) {
  return stored.type === SESSION_REPORT || FIRST_LINE.test(originalOf(text, stored));
}

/** The same metadata, unless the text is a session report. */
export function markSessionReport(metadata, text, stored = {}) {
  if (!isSessionReport(text, stored)) return metadata;
  return { ...metadata, type: SESSION_REPORT, topics: (metadata.topics || []).filter((t) => !TOPIC.test(t)) };
}

const fieldsOf = ({ type, topics, projects }) => ({ type, topics, projects });

/**
 * What the migration changes on a stored entry, or null. `projectFix` { from, to }
 * applies only while the stored projects are still `from`, so a later correction stays.
 */
export function planChange(payload, projectFix) {
  if (!isSessionReport(payload.text, payload)) return null;
  const before = fieldsOf(payload);
  if (!before.type || !Array.isArray(before.topics) || !Array.isArray(before.projects)) {
    throw new Error(`session report without type, topics or projects: ${payload.title}`);
  }
  const after = markSessionReport(before, payload.text, payload);
  if (projectFix && isDeepStrictEqual(before.projects, projectFix.from)) after.projects = projectFix.to;
  return isDeepStrictEqual(before, after) ? null : { before, after };
}

/** The fields to write to get from one state to the other; the rest is not touched. */
export function changedFields(from, to) {
  return Object.fromEntries(Object.entries(to).filter(([k, v]) => !isDeepStrictEqual(v, from[k])));
}

/** The change that takes a migrated entry back, or null when it was edited since or never written. */
export function planUndo(payload, { before, after }) {
  return isDeepStrictEqual(fieldsOf(payload), after) ? { before: after, after: before } : null;
}
