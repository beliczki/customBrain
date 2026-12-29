# Terv 2026-12-29 — a régi, állapottartó MCP-kapcsolat kódjának törlése

**Állapot:** kész, 0.78.6; Robi jóváhagyta (2026-12-29). **Kérte:** Robi (2026-12-29). A 0.50.0 nyitott pontját zárja („Következő kiadás: `handleMcpHttp` + `httpTransports` törlése”).

**Lelet:** a `handleMcpHttp` nincs bekötve. A `/mcp/http` és a `/mcp/http-stateless` is a `handleMcpHttpStateless`-t hívja; a régit csak a `server/index.js` importja említi, hívás sehol nincs.

**Érint:** `server/mcp.js`, `server/index.js`; kiadáskor `package.json` és `CHANGELOG.md`. Ajtó: kétirányú (git revert). Adat, útvonal, auth és eszközlista nem változik.

**Jóslat:** a kliensek semmit nem vesznek észre. Ami elvész: a régi kezelőre egy sorral már nem lehet visszaállni, csak reverttel.

## Szeletek
- [x] `server/mcp.js`: a stateful blokk (`httpTransports`, `handleMcpHttp`, 59 sor) és a csak általa használt `randomUUID` import törlése.
- [x] `server/index.js`: a `handleMcpHttp` import és a visszaállásról szóló megjegyzés törlése; a middleware megjegyzése a megmaradt kezelőt nevezze meg.
- [x] Ellenőrzés: `npm test`, szintaxis, és helyi próba a megmaradt kezelőn (`initialize`, `tools/list`, token nélkül 401).
- [x] Verzió: 0.78.4 → 0.78.6 (patch; a 0.78.5 a keresés-javításé), CHANGELOG-bejegyzés.
- [x] Egy pull request. Deploy nem része.

## Átnézés
A régi kezelő és az importjai törölve; a „fail closed” megjegyzés átkerült a megmaradt kezelőhöz. `npm test`: 44-ből 43 jó, 0 hiba, 1 korábbról TODO-nak jelölt. Helyi próba: `initialize` és `tools/list` 200 (28 eszköz), elavult session-id-vel is 200, azonosítás nélkül 401. Szerveren nem futott.
