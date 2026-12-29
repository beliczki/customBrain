# Assessment of Current State (requested 2026-05-25 by user)

**Context**: External review of customBrain repo (~/customBrain). Read CLAUDE.md, AGENTS.md, README.md, ROADMAP.md (2026-05-23, v0.27.0), DEPLOYMENT.md, CHANGELOG (through 0.27.0), tasks/todo.md active sections, package versions, key server modules (qdrant.js, etc.). No code changes made. This section is the "plan" per global workflow: read first → write checkbox plan → user verifies before deeper work or recommendations.

## Pro (strengths, what works well)
- [ ] Extremely high engineering discipline: detailed probe-before-build (p8-*.json snapshots), before/after measurement, explicit "Definition of Done", rollback plans, audit trail in git + brain thoughts.
- [ ] Real 6+ weeks of daily production use drove the roadmap (USE IT FIRST gate passed 2026-05-16). Many killed/deferred items are honest (no signal).
- [ ] Architecture is clean for the ambition: one backend (capture/search logic) exposed via 3 surfaces (HTTP, MCP HTTP, MCP stdio) without duplication.
- [ ] Security & ops hardening in May 2026 (0.24.x series) is substantive: rate limiter per-IP, MCP vs UI secret split, OAuth2 for external clients (Grok/Claude DCR), log scrubbing, chmod 600, fail2ban, ufw, explicit consent creds.
- [ ] Retrieval investment is correct and evidence-based (Boris Cherny probe → hybrid BM25+dense+RRF k=60 + task_type + topic aliases). Not prompt-hacking around weak cosine.
- [ ] Alias system (People → Projects → Topics) + strict project whitelist + drive-context via SA is mature and solves real over-tagging / visibility problems.
- [ ] Coworker-loop pattern (0.10.0 summarize + emerging P17 /dream) is elegant for single-user augmentation without server-side mutation loops.
- [ ] Versioning, CHANGELOG, 4-manifest sync, and "remind to bump" convention are followed religiously.
- [ ] Data model (source + source_id idempotency, immutable text + mutable metadata via PATCH, supersedes for conflicts) is sound.

## Contra / Risks / Current pain points
- [ ] Complexity debt is high for a single-user personal tool. May 17-23 window alone touched: hybrid collection swap, v2 chunking, task_type backfill, env/config relocation (3 scripts), MCP token system, full OAuth2 server + consent + DCR, rate limiter rewrite, topic aliases. Many moving parts in retrieval + auth.
- [ ] v2 reprocessing (ACTIVE top of this file) only ~24% complete in the 2026-05-17 snapshot (58/238). 180 thoughts still on old pipeline — weaker summaries, no chunks, no RETRIEVAL_DOCUMENT vectors. Search quality uneven until finished.
- [ ] No local dev story (per CLAUDE.md): every behavioral change or bug requires Hetzner SSH + user per-action approval. Slows iteration, raises risk of "it worked in my probe" surprises.
- [ ] Export is still full-rebuild hourly (P11 incremental deferred). At current growth + chunk points this will eventually hurt.
- [ ] Backup story for the irreplaceable brain (Qdrant snapshots + offsite) is still listed as open in ROADMAP "Ops" section.
- [ ] Collection name is now `thoughts_v2` (hybrid). Old `thoughts` may be lingering as safety net or partially cleaned — needs explicit audit.
- [ ] High surface area for auth mistakes: 3 token systems (UI_SECRET master, named mcp-tokens, OAuth-issued), consent page, rate limiter ladder, extension special-casing. One mis-wired middleware = lockout or secret leak.
- [ ] Many one-off scripts in /scripts (backfills, probes, calibrations, migrations). Technical debt if not periodically pruned or turned into documented runbooks.
- [ ] Hetzner CX22 (4GB) noted as OOM risk during client build; pm2 + fuser -k dance is mandatory and fragile.
- [ ] Process note: project CLAUDE.md says "tasks/todo.md not used for customBrain; ROADMAP is canonical", yet this file is the detailed execution log for P8/P8.1/P8.2/P14 work. Minor inconsistency between declared and actual process.
- [ ] Single point of failure + blast radius: one Hetzner box holds the only copy of the brain + all 3rd-party tokens (Drive, Gmail, Fireflies, Anthropic, Gemini). Even with hardening, compromise = total loss + credential exposure.

## Open questions / recommendations (do not execute)
- [ ] Finish or explicitly close the v2 reprocess batches (current top of file) before declaring hybrid search "done".

---

