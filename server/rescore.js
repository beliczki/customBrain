// The last step of search: what age and curation do to a fused (RRF) score.
// One rule for search, typed search and spider. No imports, so `npm test` can
// run it on the Mac (tests/rescore.test.mjs).
//
// Why this is its own file (2026-11-23): the recall probe showed that an entry
// older than 90 days, asked with its own words, is the first hit 3 times in 100
// and missing from the top ten 35 times. RRF scores sit in a narrow band (one
// leg gives 1/61 for rank 1 and 1/90 for rank 30), while the factors below span
// a much wider one, so a factor outweighs where a hit ranked. The default is
// unchanged for now. `recency: false` measures the search without age, and the
// candidate rules at the end of this file bound what age can do; the recall
// probe runs them, no caller in the server does.
// See tasks/backlog/dontesek-2026-11-23-a-szemantikai-modell-12-kerdese-es-a-bel.md, the time-decay plan.

// Canonical dossiers (People/Projects/Topics) are curated truth — they should
// outrank a stale raw thought on overlapping content. Modest multiplier;
// calibrate with the evaluator. Dossiers are ALSO exempt from time decay: a
// current dossier is not "old news" just because its file wasn't touched today.
export const DOSSIER_BOOST = 1.5;
// 0.76.0: the boost goes only to a dossier the query NAMES (matchAnchors —
// the same recognition map and spider use). An unnamed dossier is context and
// is weighted like an average-aged thought. Measured on 10 work questions:
// dossiers took 25% of the top-10; the named ones were relevant, while the
// siblings that only shared a word ("Bird" → ERSTE Market, Hitelkártya,
// Vállakozók) were all judged irrelevant. Hand-set; calibrate with the eval.
export const UNNAMED_DOSSIER = 0.5;

/**
 * Recency factor of a thought, the ONE rule search and spider share (0.65.0).
 * Prefer effective_date (content date) over created_at (capture date): old
 * Gmail/Fireflies content captured today should NOT get a recency boost as
 * if it were a fresh thought. 90-day scale — gentler than the initial 30-day;
 * a 30-day decay over-penalised content older than a month even when the
 * match was much stronger.
 */
export function recencyFactor({ effective_date, created_at }, now = Date.now()) {
  const days = (now - contentTime({ effective_date, created_at })) / 86400000;
  return 1 / (1 + days / 90);
}

// The date an entry is about: the content date when there is one, else the capture date.
const contentTime = ({ effective_date, created_at }) => new Date(effective_date || created_at).getTime();

// --- The recency rules (tasks/backlog/dontesek-2026-11-23-a-szemantikai-modell-12-kerdese-es-a-bel.md, time-decay plan, slice 3) ---
// `default` is what every caller gets. The others are candidates: each bounds
// what age can do to a fused score, so that age decides only between hits of
// nearly equal strength. `factor` is recencyFactor (1 today, a half at 90 days);
// `ageRank` is the entry's place by age in this result list (1 = the freshest).
const RRF_K = 60; // one leg of the fusion gives 1 / (RRF_K + rank)
const EXACT_EVIDENCE = new Set(['exact_title', 'bm25_exact']);
const RULES = {
  // Today's rule: a multiplier with no lower bound.
  default: ({ score, factor }) => score * factor,
  // No age at all.
  off: ({ score }) => score,
  // A multiplier that goes from 1 towards `floor` and never below it.
  floor: ({ score, factor }, { floor }) => score * (floor + (1 - floor) * factor),
  // Age adds to the score: at most weight × one first place on one leg, by the entry's own age.
  bonus: ({ score, factor }, { weight }) => score + (weight / (RRF_K + 1)) * factor,
  // Age is one more ranked list in the fusion, with a weight.
  rank: ({ score, ageRank }, { weight }) => score + weight / (RRF_K + ageRank),
  // A hit found by its own words does not age; the others age as today.
  exact: ({ score, factor, evidence }) => (EXACT_EVIDENCE.has(evidence) ? score : score * factor),
};
const RULE_HELP = 'Use default, off, floor:<0..1>, bonus:<weight>, rank:<weight> or exact.';

/** Reads a rule from text, e.g. the `--decay floor:0.9` switch of the recall probe. */
export function parseRecency(text) {
  const [rule, raw] = String(text).split(':');
  const value = Number(raw);
  if (raw === undefined) {
    if (rule === 'default') return true;
    if (rule === 'off') return false;
    if (rule === 'exact') return { rule };
  } else if (raw !== '') {
    if (rule === 'floor' && value >= 0 && value <= 1) return { rule, floor: value };
    if ((rule === 'bonus' || rule === 'rank') && value > 0) return { rule, weight: value };
  }
  throw new Error(`Unknown recency rule "${text}". ${RULE_HELP}`);
}

// Place by age among the entries of one result list, 1 = the freshest. Dossiers do not take part.
function ageRanks(results) {
  const byAge = results.filter((r) => r.kind !== 'dossier').sort((a, b) => contentTime(b) - contentTime(a));
  return new Map(byAge.map((r, i) => [r, i + 1]));
}

/**
 * Re-score rolled-up hits and sort them. `score` comes in as the fused score
 * and goes out re-scored; `cosine_score` keeps what came in.
 * - `isNamed(hit)`: the query names this dossier (decided by the caller, which
 *   has the vault context).
 * - `recency`: `true` is the default rule, `false` leaves age out, an object
 *   names a candidate rule (see RULES). The dossier weights stay in every case,
 *   and a dossier does not age: it is scored like an entry of today.
 */
export function rescore(results, { now = Date.now(), isNamed = () => false, recency = true } = {}) {
  const spec = recency === true ? { rule: 'default' } : recency === false ? { rule: 'off' } : recency;
  const rule = spec && RULES[spec.rule];
  if (!rule) throw new Error(`Unknown recency rule ${JSON.stringify(recency)}. ${RULE_HELP}`);
  const ranks = spec.rule === 'rank' ? ageRanks(results) : null;
  return results
    .map((r) => {
      const isDossier = r.kind === 'dossier';
      const factor = isDossier ? 1 : recencyFactor(r, now);
      const ageRank = isDossier || !ranks ? 1 : ranks.get(r);
      const boost = isDossier ? (isNamed(r) ? DOSSIER_BOOST : UNNAMED_DOSSIER) : 1;
      return { ...r, cosine_score: r.score, score: rule({ score: r.score, factor, ageRank, evidence: r.evidence }, spec) * boost };
    })
    .sort((a, b) => b.score - a.score);
}
