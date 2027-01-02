// A session report is a kind of document, not a topic (Robi, 2027-01-02).
// Whoever sends one starts it with "Session-riport: <repo> — <date>", so the
// code decides by the first line; the model used to turn that line into a topic
// on some reports and not on others. Pure, no I/O: capture,
// updateThought and scripts/migrate-session-reports.js share this one rule.
import { isDeepStrictEqual } from 'node:util';

export const SESSION_REPORT = 'session-report';

const FIRST_LINE = /^[#*\s]*session[- ]?(riport|report)(?![\p{L}\p{N}])/iu;
const TOPIC = /session[- ]?(riport|report)(?![\p{L}\p{N}])/iu;
const SUMMARY_SEPARATOR = '\n---\n'; // enrichWithChunks and wrapWithSummary put the summary in front

/** `summarised`: a stored text with one or two summaries before the original. Elsewhere "---" is just a rule. */
export function isSessionReport(text, { summarised = false } = {}) {
  if (!text) return false;
  const parts = summarised ? text.split(SUMMARY_SEPARATOR) : [text];
  return parts.some((part) => FIRST_LINE.test(part));
}

const isSummarised = (p) => Boolean(p.has_v2_summary || p.has_auto_summary);

/** The same metadata, unless the text is a session report. `stored`: the entry's payload fields, for its summary flags. */
export function markSessionReport(metadata, text, stored = {}) {
  if (!isSessionReport(text, { summarised: isSummarised(stored) })) return metadata;
  return { ...metadata, type: SESSION_REPORT, topics: (metadata.topics || []).filter((t) => !TOPIC.test(t)) };
}

const fieldsOf = (p) => ({ type: p.type, topics: p.topics || [], projects: p.projects || [] });

/** What the migration changes on a stored entry, or null. `projects` replaces the stored ones when given. */
export function planChange(payload, projects) {
  const before = fieldsOf(payload);
  const marked = markSessionReport(before, payload.text, payload);
  if (marked === before) return null;
  const after = { ...marked, ...(projects && { projects }) };
  return isDeepStrictEqual(before, after) ? null : { before, after };
}

/** The values to write back, or null when the entry changed after the migration. */
export function planUndo(payload, { before, after }) {
  return isDeepStrictEqual(fieldsOf(payload), after) ? before : null;
}
