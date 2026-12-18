# MCP token management — UI-managed named tokens, env stays master — NEW 2026-05-18

**Status**: plan drafted, awaiting user confirm. Scope-narrowed Tier-2 of the auth-system pushback (single-user, MCP-only, env stays master).

## Goal

UI-managed list of named MCP bearer tokens, so Claude Desktop / MCP connector tests / temporary integrations each get their own token. Revoke any one without touching the others. CAPTURE_SECRET env var stays as the master-only secret used by the browser UI itself — never leaves the operator's machine. MCP endpoint accepts master OR any named-list token.

## Architectural decisions (locked)

**Storage**: new file `state/mcp-tokens.json`. List-shape, not KV-shape — incompatible with the existing schema-driven `state/settings.json`. Atomic write (`.tmp` + rename).

```json
{
  "tokens": [
    {
      "id": "<uuid>",
      "name": "Claude Desktop",
      "token": "<64-char hex from crypto.randomBytes(32)>",
      "created_at": "2026-05-18T...",
      "last_used_at": "2026-05-18T..." | null,
      "expires_at": null | "2026-06-18T..."
    }
  ]
}
```

**Auth split**:
- All non-MCP routes: master only (CAPTURE_SECRET env), unchanged behavior.
- `/mcp/http`: master OR any valid (non-expired) named token.
- Single smart middleware in `server/index.js` that reads `req.path` and accepts either form for `/mcp/http`, only master for everything else.
- Token can be passed in `Authorization: Bearer <token>` OR `?token=<token>` query — same as current pattern (Claude Desktop config uses query form).

**Token format**: `crypto.randomBytes(32).toString('hex')` = 64 hex chars. Easy to copy, ~256 bits of entropy.

**Last-used tracking**: throttled. On successful validation, update `last_used_at` if `now - prev > 5 min`. Else skip the disk write. Keeps disk thrash off the hot path.

**Token expiry**: optional. `expires_at` null = never; ISO string = hard cutoff. Expired tokens fail auth with 401. Don't auto-delete (let user see + manually revoke for audit).

**Token display**: at creation, full token shown ONCE so user can copy. Subsequent reads (UI list) return masked form (e.g. `…last-4-chars`). Tokens stored in cleartext in the JSON file (HMAC/hash would prevent the UI from displaying anything useful for testing — single-user, file is readable only by the same user that runs node, acceptable).

## Files to touch

### Backend
- `server/index.js:50-58` — replace global auth middleware with a path-aware one: master-only for non-MCP routes, master-or-named-token for `/mcp/http`. Order: keep the same; webhooks above, auth below, routers below auth.
- `server/index.js:28-38` — add `/mcp-tokens` to the SPA wildcard guard so `GET/POST/DELETE /mcp-tokens` falls through to the router.
- New file `server/mcp-token-store.js`:
  - `loadTokens()` → returns `{ tokens: [...] }`, creates empty file on first call
  - `validateToken(token)` → returns matching token record or null (checks expiry); on match updates `last_used_at` throttled
  - `createToken(name, expiresInDays?)` → uuid + random hex + ISO timestamps, returns full record
  - `revokeToken(id)` → boolean
  - `listTokensMasked()` → public list with token masked to last-4-chars
  - In-memory cache + atomic flush; safe to call from concurrent requests (single Node process, no real concurrency issue)
- New file `server/routes/mcp-tokens.js`:
  - `GET /mcp-tokens` → `listTokensMasked()`
  - `POST /mcp-tokens` body `{ name, expires_in_days? }` → returns the FULL token + record (only call where full token returned)
  - `DELETE /mcp-tokens/:id`
  - All three require master auth (which is already the case — the route mounts under the master-only path of the middleware)
- `server/index.js` — import + mount the new router

### Frontend
- `client/src/api.js` — add `listMcpTokens()`, `createMcpToken({ name, expiresInDays })`, `revokeMcpToken(id)`
- `client/src/components/Settings.jsx` — render a new section ABOVE the schema-driven fields with the MCP token list UI:
  - Table: name · last used · expires · masked-token · `[Copy]` `[Revoke]`
  - `[+ Add MCP token]` button → modal: name (required) + optional expiry days → POST → display full token ONCE in a copy-to-clipboard banner with a clear "this won't be shown again" warning
  - Match existing global semantic class patterns (`toolbar`, `toolbar-btn`, `form-field`) per `CLAUDE.md` design-reuse-over-invention rule

### Docs
- `CHANGELOG.md` — 0.21.0 → 0.22.0 entry (or 0.23.0 if it lands after export observability)
- `tasks/todo.md` — Done section per the workflow

## Risks & edge cases

- **Bootstrap chicken-egg**: empty token list on first install = fine, all MCP traffic uses master CAPTURE_SECRET until user creates a named token. No lockout possible.
- **Master compromise**: if CAPTURE_SECRET leaks, attacker can manage tokens (create/revoke) AND directly call MCP with master. Acceptable — that's the master's role.
- **Named token leak**: attacker can call MCP only. Rotate via UI revoke. Compromise blast radius limited to MCP surface.
- **State file write race**: single-user, very low traffic — last-write-wins on the rare collision is fine.
- **Token cleartext at rest**: filesystem-only readable by the node user; same risk profile as `service-account.json` or `.env`. Acceptable for single-user. NOT acceptable if this becomes multi-user.
- **`Mcp-Session-Id` header**: per `server/mcp.js:202` the MCP transport uses this header for session continuity. The auth check happens BEFORE the transport sees the request, so token-vs-session is orthogonal. No interaction issue.
- **Token-via-query in URL**: same exposure pattern as current `?token=<CAPTURE_SECRET>` (URLs can leak to logs/history). User already accepts this for master; named tokens inherit the same trade-off. Document this in the UI ("don't paste tokens into pastebins / git").

## Definition of Done

1. Master CAPTURE_SECRET still works for ALL endpoints (including MCP) — backwards compatible.
2. UI Settings page shows MCP token list; can add named token; full token displayed at creation only.
3. Generated token successfully authenticates `/mcp/http` (verified by curl).
4. Revoking a token causes subsequent calls with that token to 401.
5. Non-MCP endpoints (`/search`, `/capture`, etc.) ONLY accept master — verified that a named MCP token returns 401 on `/search`.
6. `last_used_at` updates on use (throttled to 5min granularity).
7. Expired tokens (where `expires_at` < now) fail auth.
8. Version bumped (minor — new HTTP routes + new auth flow + new UI section).

## Decisions locked (2026-05-18)

1. **Strict separation**: master CAPTURE_SECRET works ONLY for non-MCP routes (UI). MCP routes accept ONLY named tokens from the list — no master fallback. Bootstrap: with zero tokens, MCP is locked until UI generates one (UI itself uses CAPTURE_SECRET, so no lockout possible).
2. **No token expiry** — drop the `expires_at` field entirely. Lifecycle is purely create/revoke.
3. **Reveal anytime** — UI list shows masked tokens by default, with per-row Show/Hide toggle (same pattern as `Settings.jsx::SettingsField` reveal-toggle for env secrets at line 38-51). NOT creation-only.
4. **Storage**: flat `state/mcp-tokens.json`, follows existing pattern (`state/agenda-cache.json`, `state/gmail-watermark.json`, `state/settings.json`). No nested `state/auth/` subfolder.

## Updated shape (no expires_at)

```json
{
  "tokens": [
    {
      "id": "<uuid>",
      "name": "Claude Desktop",
      "token": "<64-char hex>",
      "created_at": "2026-05-18T...",
      "last_used_at": "2026-05-18T..." | null
    }
  ]
}
```

## Updated auth split

- All non-MCP routes: master CAPTURE_SECRET only (unchanged).
- `/mcp/http`: ONLY tokens from `state/mcp-tokens.json`. CAPTURE_SECRET fails on MCP.
- Single path-aware middleware in `server/index.js`.

## Updated frontend behavior

- Per-row `[Show]` / `[Hide]` toggle on the token list (reveal-anytime, like env-secret reveal).
- Creation flow: name → POST → display full token in an inline highlighted row (no separate "shown only once" warning needed since reveal-anytime).

## Done (2026-05-18 — shipped as 0.22.0)

- [x] `server/mcp-token-store.js` — load/validate/create/revoke + atomic write + throttled last_used_at flush
- [x] `server/routes/mcp-tokens.js` — GET/POST/DELETE under master auth
- [x] `server/index.js` — path-aware auth middleware (master for non-MCP, named-token for /mcp/http)
- [x] `client/src/api.js` — listMcpTokens, createMcpToken, revokeMcpToken
- [x] `client/src/components/Settings.jsx` — McpTokensSection rendered above schema-driven fields
- [x] Version bumped 0.21.0 → 0.22.0 across 4 manifests
- [x] CHANGELOG entry (with ⚠ Breaking note for Claude Desktop config update)
- [x] Deploy to Hetzner (pm2 stop all → fuser -k 3000/tcp → git pull → npm run build → pm2 start all)
- [x] Smoke test (all 6 pass): master→/mcp-tokens 200 · master→/mcp/http 401 · create token · new token→/mcp/http 200 · revoke 200 · revoked token→/mcp/http 401

## Live cutover for user

The next time you open Claude Desktop (or any other external MCP client), it will 401 against `/mcp/http` because it's still configured with `CAPTURE_SECRET`. 30-second recovery: open the UI Settings tab → MCP tokens → Generate a named token (e.g. "Claude Desktop") → Show → Copy → paste into Claude Desktop config replacing the old CAPTURE_SECRET. From that point on the master is UI-only.

---

