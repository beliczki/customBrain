# Export observability — last-run state + UI live progress — NEW 2026-05-18

**Status**: plan drafted, awaiting user confirm.

## Goal

Surface the export pipeline (which runs hourly via `cron/export.js` and on-demand from `POST /export`) on the Export UI page:
- "Legutóbbi export: <timestamp>" + collapsible log, persistent across page reloads
- Live tempo of the log lines updating in the UI while an export is running, regardless of whether it was triggered from the UI button OR from cron — UI parity with the existing SSE behavior

## Architectural decision (locked)

**Storage**: single JSON file `state/export-last-run.json` — same pattern as `state/agenda-cache.json` and `state/gmail-watermark.json`. No new DB, no schema, no migrations. Always overwritten (only "most recent" matters per user spec).

**Update mechanism**: SSE stays as the existing UI-triggered live channel (no behavior change for the button path). The state file gets written **in parallel** by a thin wrapper around `rebuildVault`, throttled to 250ms flushes so a 45s export with 1000+ log lines doesn't bash the disk. UI polls `/export/last` every 1.5s while `status === 'running'`, stops polling otherwise — this surfaces cron-triggered runs without bidirectional comms.

**No SSE removal**: the existing `POST /export` SSE stream keeps working as-is; the wrapper just calls the existing onLog AND appends to the state file. Adding-not-replacing keeps the change small (CLAUDE.md: "Every change as small as possible").

## State file shape

```json
{
  "id": "<uuid>",
  "started_at": "2026-05-18T10:00:00Z",
  "ended_at": null,                    // null while running
  "status": "running",                 // running | completed | failed
  "triggered_by": "cron",              // cron | ui (mcp deferred — no rebuild trigger in MCP yet)
  "log_lines": ["[0.0s] ...", "[0.1s] ..."],
  "result": null,                      // rebuildVault return when status === completed
  "error": null                        // error.message when status === failed
}
```

## Files to touch

- `server/routes/export.js`:
  - Add `EXPORT_STATE_PATH` (resolves to `state/export-last-run.json` relative to `server/`).
  - Add `runExportWithStatus(triggeredBy, onLogPassthrough)` wrapper:
    - Generates uuid, writes initial state (`status: 'running'`, `ended_at: null`).
    - Calls existing `rebuildVault(onLog)` with a multi-target onLog: (a) calls `onLogPassthrough` (SSE), (b) appends to in-memory log_lines, (c) throttled flush to state file (250ms).
    - On success: status=`completed`, result, ended_at=now, final flush.
    - On error: status=`failed`, error.message, ended_at=now, final flush.
  - Atomic write: write `.tmp` then rename, so partial reads never see a half-written JSON.
  - Modify `POST /export` to call `runExportWithStatus('ui', sseOnLog)` instead of `rebuildVault(sseOnLog)`.
  - Add `GET /export/last`: reads state file, returns JSON, 404 if absent.
- `cron/export.js`: replace `await rebuildVault(onLog)` with `await runExportWithStatus('cron', onLog)`. stdout still gets the lines via `onLog = console.log`.
- `client/src/api.js`: add `getLastExport()` → GET `/export/last`, returns parsed JSON or null on 404.
- `client/src/components/Export.jsx`:
  - On mount: `getLastExport()`, if exists show "Legutóbbi export: <formatDate(started_at)> · <status badge> · triggered by <triggered_by>", render collapsible log.
  - If `status === 'running'`: setInterval(1500) polling `getLastExport`, merge new log lines into displayed state, clear interval when status changes.
  - "Export to Drive" button: unchanged — still uses `exportToObsidian` (SSE). After SSE completes, refresh from `/export/last` so the persistent view reflects the run.
  - Add status badge component using existing color tokens (green for completed, blue for running, red for failed).
- `server/index.js`: NO change. SPA wildcard guard already lists `/export` at line 28-34, so `GET /export/last` falls through to the router correctly.

## SPA wildcard already covers `/export/*` — verified line 31:
```js
req.path.startsWith('/export') ||
```

## Risks
- **State file write contention** if cron tick fires while UI export is running: both wrappers write the same file. Single-user, hourly cron + intentional UI click — collision rate is near zero. If it happens, last-write-wins; the actual exports both complete (they don't share runtime state apart from this log). Acceptable.
- **State file growth**: a 45s export emits ~30-50 log lines (one per phase + one per uploaded file at default batch). At 596 thoughts the log can hit ~600 lines. JSON file size ~30-50KB. Not a concern.
- **Atomic-write rename**: on the same FS this is atomic on POSIX (Hetzner ext4) — no partial-read risk.
- **Polling cost**: 1.5s polling for the ~5min/day a cron export runs = ~200 polls/day from one open browser tab. Trivial.
- **`/export/last` returns 404 before first run**: UI gracefully shows "No exports yet" empty state.

## Definition of Done

1. `state/export-last-run.json` exists and updates during BOTH a cron-triggered AND a UI-triggered run.
2. UI Export page shows last run on load (date, status, collapsed log).
3. During a running export, UI log updates within 1.5s of new line append (test by triggering an export from another tab/CLI and watching the page).
4. UI-triggered button still works exactly as before (SSE-driven instant updates).
5. No regression in cron export behavior (stdout still gets log lines).
6. Version bumped 0.21.0 → 0.22.0 (minor: new HTTP route + new state field + UI behavior change).

## Open questions

1. **mcp trigger source** — the original spec note mentioned `triggered_by: 'mcp'` but the MCP tool surface has `rebuild_obsidian_vault` which uses `rebuildVault` directly. Want me to also wrap the MCP tool's path so MCP-triggered runs show up in UI, or skip until needed? Skipping = simpler now, easy to add later.
2. **Show running export inline OR replace the existing "log terminal" component on click?** Current Export.jsx renders the SSE log only after the user clicks the button. New design needs to ALSO render the cron-triggered log when no button has been clicked. Simplest: one log component, source is the state file (filled at mount via `getLastExport`, updated via polling). When user clicks button, SSE updates the SAME log component live (alongside polling, which becomes redundant but harmless). Confirm this UI shape vs. keeping two separate log areas (one for "last run" + one for "this manual run")?
3. **Polling interval** — 1.5s is the proposed default. Lower (500ms) feels snappier but trebles request rate. Higher (3s) saves requests but feels laggy on short runs. Stick with 1.5s?

---

