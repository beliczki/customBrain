# Node 24 close-out in the repo

Status: waiting for Robi's approval. Closes slices 2 and 3 of the plan of 2026-11-23 ("Node 24 a customBrain alatt"). One pull request, no deploy.

This is a separate file because the unpushed split of `tasks/todo.md` moves open plans to `tasks/todo/`.

## Checked on 2026-12-29
- Production moved to Node 24.22.3 on 2026-11-24, crons included (session report of that day; the server was not read again).
- Slice 2 of the old plan: `brain_stats`, `search`, `map` and `spider` answer, and entries were captured today.
- The repo states no Node version. The `Dockerfile` says Node 20 and cannot start: `server/mcp.js` imports `agent/register.js`, which the image leaves out.
- `.gitignore` excludes every `package-lock.json`. The Mac's `server/package-lock.json` is out of date (no `graphology`), its `client/package-lock.json` matches `package.json`.

## Steps
- [ ] `"engines": { "node": ">=24" }` in the three `package.json` files; "node 20" becomes "node 24" in `INSTALL.md`.
- [ ] Delete the `Dockerfile` and the `server` service in `docker-compose.yml`; Qdrant stays. Drop the `Dockerfile` sentence from `AGENTS.md`. (Robi's decision)
- [ ] Commit the lockfiles: root and `server/` copied from production (one read-only ssh copy), `client/` from the Mac. Remove the `package-lock.json` line from `.gitignore`.
- [ ] `/stats` returns `node: process.version`; one line in the "After the deploy" section of `AGENTS.md`.
- [ ] CHANGELOG, `npm test`, `npm ci` from each lockfile on Node 24, pull request, review section here.

## Prediction
- Production does not change until the next deploy. Then `/stats` has one new field and the installed packages stay the same.
- `engines` only warns on an older Node; it does not block an install.
- The MCP tools, `server/mcp.js` and the search ranking are not touched.

Suggested bump: 0.78.7 (patch; the search pull request takes 0.78.5, the MCP cleanup 0.78.6). Reason: no behaviour change beyond one added field.
