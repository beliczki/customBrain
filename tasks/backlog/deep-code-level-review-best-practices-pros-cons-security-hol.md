# Deep Code-Level Review: Best Practices, Pros/Cons, Security Holes (requested 2026-05-25)

**Scope**: Full static analysis of the customBrain codebase (server/, agent/, cron/, scripts/, client/, extension/, config/auth flows). Focus on security, secret handling, input validation, privilege boundaries, error handling, and architectural best practices. Does **not** include runtime testing on Hetzner unless explicitly approved later.

**Status**: Initial file reading done (server/index.js, config.js + schema, fireflies-webhook.js, drive-context.js, mcp.js, oauth routes, main structure). Full deep read + analysis **not yet started**.

## Analysis Plan (execute only after user verification)

### Phase 1 — Secret & Credential Handling (Highest risk)
- [ ] Audit all places that read/write secrets (UI_SECRET, OAuth tokens, service account, API keys).
- [ ] Verify the `NEVER_OVERLAY` + `applySettingsToEnv` logic is sound and has no bypasses.
- [ ] Check how `service-account.json` and refresh tokens are resolved and protected (file perms, paths).
- [ ] Review OAUTH_USER / OAUTH_PASSWORD consent flow for leaks or weak defaults.
- [ ] Assess token storage in `state/mcp-tokens.json` and `state/oauth-clients.json` (cleartext, perms, encryption?).

### Phase 2 — Authentication & Authorization Boundaries
- [ ] Deep review of the path-aware auth middleware in `server/index.js` (MCP-only named tokens vs master UI_SECRET split).
- [ ] Named token REST allowlist (`NAMED_TOKEN_PATHS`) — is it narrow enough?
- [ ] OAuth2 server implementation (`routes/oauth.js` + `oauth-store.js`): PKCE, client registration, consent page, token issuance, revocation.
- [ ] Rate limiter effectiveness and bypass risks.
- [ ] Extension token handling (0.26.0 changes) and 403 vs 429 behavior.

### Phase 3 — External Attack Surfaces
- [ ] Fireflies webhook: HMAC verification, raw body handling, in-flight guard, retry behavior.
- [ ] All public-ish endpoints (/oauth/*, /.well-known, webhook).
- [ ] CORS tightening, trust proxy, and nginx assumptions.
- [ ] Input validation on capture, search, metadata extraction prompts.

### Phase 4 — High-Privilege Operations
- [ ] `drive-context.js`: Dual OAuth2 + Service Account usage, scope minimization, error handling when SA or OAuth fails.
- [ ] Gmail / Calendar / YouTube clients created from the same refresh token.
- [ ] Full vault export (`routes/export.js`): deletion + rewrite logic, manifest safety (if any), atomicity.
- [ ] `agent/` tools (Gmail intake, Fireflies, YouTube) — what they can do and whether they run with least privilege.

### Phase 5 — Architecture & Best Practices
- [ ] Error handling patterns (try/catch usage, information leakage in responses).
- [ ] Logging of sensitive data (tokens, emails, transcripts).
- [ ] Dependency hygiene (node_modules in server/, client/, root; zod version pinning).
- [ ] Process model (pm2, single instance assumptions for inFlight maps, etc.).
- [ ] Data model invariants (immutability of text vs mutability of metadata).
- [ ] Use of `eval`, dynamic `require`, `child_process`, or dangerous string interpolation.
- [ ] Client-side security (token storage in localStorage, extension manifest permissions).

### Phase 6 — Summary & Risk Matrix
- [ ] Produce prioritized list of findings (Critical / High / Medium / Low).
- [ ] Pros/cons of current design choices (e.g., settings.json overlay, dual auth systems, full-rebuild export).
- [ ] Concrete recommendations with effort estimates.
- [ ] Update ROADMAP or create security section if warranted.

## Execution Rules (per user global guidelines)
- Read files one area at a time.
- No code changes during analysis unless explicitly requested after this plan is approved.
- Root cause, not symptoms.
- Document both strengths and real weaknesses honestly.
- After each major phase, surface findings before moving to the next.

**User verification required before starting Phase 1 deep reads + writing**:
- Approve this plan?
- Any areas to deprioritize or expand?
- Any files/areas you specifically want me to focus on or avoid?

---
- [ ] Decide on backup strategy (Qdrant snapshot API to S3/Drive vs full JSON export) — highest risk item.
- [ ] Consider a lightweight "brain health" cron that only alerts (no auto-mutation) vs current on-demand model.
- [ ] Audit: does the old `thoughts` collection still exist and need deletion or documented retirement?
- [ ] For future features: apply the "push back BEFORE designing" rule from the global AGENTS.md even more strictly — this system is already at the edge of justifiable complexity for one person.
- [ ] Document the current data volume (thoughts + chunks) and growth rate somewhere visible (ROADMAP or a /stats endpoint).

## Next step (user verification required)
- [ ] User reviews this assessment section.
- [ ] User confirms: (a) expand any area into full root-cause analysis, (b) write concrete recommendations with effort estimates into ROADMAP, (c) nothing further — just archive this section.

---

