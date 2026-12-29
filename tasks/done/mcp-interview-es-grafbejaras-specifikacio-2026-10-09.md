# MCP interview és gráfbejárás — specifikáció (2026-10-09)

A felhasználó a beszélgetésben kialakított cél alapján specifikációt kért a `docs/` alá. Ez a feladat a dokumentum elkészítése; az MCP implementációjáról a specifikáció alapján lehet dönteni.

- [x] A jelenlegi MCP, keresés, dossziék és gráfok célzott, olvasási vizsgálata.
- [x] Magyar specifikáció: cél, interview-folyamat, wiki-/bizonyíték-/ontológiai bejárás, MCP-szerződések és kompatibilitás.
- [x] Példák, adatfüggőségek, méretkorlátok és elfogadási feltételek ellenőrzése.
- [x] Dokumentumhivatkozás a ROADMAP-ban és lezáró review.
- [x] Felhasználói kiegészítés: párhuzamos subagentes feltárás, közös költségkeret és hasznos információ szerinti értékelés.

## Review

Kiegészítés ellenőrizve: MCP-description minta, független párhuzamos részkérdések, közös hívás-/költségkeret, forrásalapú összevonás, megállási feltételek és a főagenttel együtt minden subagentet elszámoló mérés. Külön elfogadási esetek kezelik az átfedést és a subagent nélküli klienst.

Elkészült: [MCP interview és gráfbejárás](../docs/mcp-interview-es-grafbejaras-spec-2026-10-09.md). Öt új olvasási tool, a régi keresés kompatibilitása, explicit gráfképességek, forrásverziók, korlátos kimenetek és elfogadási esetek. A helyi kódban igazolt állapotot és a javasolt új gráfokat külön jelöli. A dokumentum helyi linkjei és négy JSON-híváspéldája ellenőrizve; alkalmazáskód, éles adat és verziófájl nem változott. Dokumentációs kiadásra javasolt patch: 0.44.0 → 0.44.1, nem végrehajtva.

---

