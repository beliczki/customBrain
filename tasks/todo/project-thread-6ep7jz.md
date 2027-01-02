# Témaváltozatok összevonása, és az „MCP” keresés javítása

Állapot: Robi 2027-01-02-án jóváhagyta („mehet minden”): a keresés javításának deployját, a hat álnév kivételét és az összevonás tervét. A régi bejegyzések átírása előtt külön meg kell kérdezni.
Mérések: csak olvasás, a vault-export 1714 bejegyzésén, 2027-01-02.

## 1. Az „MCP” keresés hibája
- **Ok:** a `Topics/AI agents.md` álnevei közt szerepel az `MCP` és a `Claude Code`. A `quick_lookup` az álnevet lecserélte a fő névre, és csak arra keresett. Ezért az „mcp”, a „claude code” és az „AI agents” kérdés ugyanazt a 37 bejegyzést adta. Az „MCP server” nem álnév, ezért működött.
- **Kimaradt:** 100 bejegyzésnek van MCP-t tartalmazó témája, 32-nek Claude Code-ot tartalmazó.
- **Kód (kész):** a témaszűrő a beírt szóra ÉS a fő névre is keres (`topicMatcher`, `server/names.js`). Más álnévnél is hibázott, például a „second brain” kérdésnél.
- **Az álnévlista javítása (kész, 2027-01-02):** az álnév ugyanannak a dolognak a másik neve, nem a szűkebb témája. Kikerült: `MCP`, `Claude Code`, `second brain`, `médiamix`, `kampányindítás`, `AI offsite`. Ezután az „mcp” pontosan a 100 bejegyzést adja; addig 136-ot, az AI agents témájúakkal együtt.

## 2. Miért lesz egy témának több írásmódja
Mentéskor semmi nem nézi meg, hogy a téma más írásmóddal létezik-e már. A háttérben futó darabolás (`server/reprocess-v2.js`) ráadásul újraírja a témákat, és az álnévlistát sem alkalmazza rájuk, csak az emberekre és a projektekre.

## 3. Az összevonás szabálya
- Két téma azonos, ha csak kis- és nagybetűben, ékezetben, szóközben, kötőjelben vagy más elválasztóban tér el. Két számjegy közti elválasztó számít.
- A `Topics/` mappában szereplő név nyer, utána a leggyakoribb írásmód, egyenlőségnél az ábécérend.
- Hatás a friss exporton (1715 bejegyzés, a session-riportok átírása után): 275 névbe olvad bele 320 másik írásmód vagy álnév, 8025 témából 7705 marad, 411 bejegyzés változik. Csak az írásmódokkal, álnevek nélkül: 271 név, 298 írásmód, 377 bejegyzés. Robi dönt, melyik legyen.
- **Nem automatikus:** a többes szám (a szabály a Canva és a Canvas témát is összevonná) és a magyar-angol párok (MCP integration, MCP integráció). Ezek kézzel, a `Topics/` álnevei közé kerülnek, külön körben.
- 8023 témából 6969 egyetlen bejegyzésen szerepel. Ezen az összevonás alig változtat; az külön kérdés.

## 4. Mi változik
1. `server/names.js`: egy `topicKey` és egy `canonicalTopics(topics, vault)` függvény.
2. A meglévő írásmódok a `getVaultContext()` ötperces gyorsítótárába kerülnek, egyetlen olvasással, csak a `topics` mezőt kérve.
3. Négy hívás: mentés és metaadat-javaslat (`server/metadata.js`), darabolás (`server/reprocess-v2.js`), kézi metaadat-javítás (`updateThought`). Aki más írásmódot akar, a `Topics/` mappába írja. A kereső bármelyik írásmódról megtalálja a megmaradót.
4. `scripts/merge-topic-spellings.js`: a régi bejegyzések javítása ugyanezzel a függvénnyel. Alapból csak kiír, írni `--apply` kapcsolóval ír. Modellhívás nincs, csak a `topics` mező változik.

Kihagyott olcsóbb út: csak a szkript, éjszakánként futtatva. Kevesebb kód, de az ok megmarad, és felügyelet nélkül írna az éles adatba.

## 5. Visszavonás
Írás előtt a szkript fájlba menti minden érintett bejegyzés azonosítóját és régi témáit (`state/`, nem kerül gitbe). Az `--undo <fájl>` visszaírja, az azóta megváltozottakat kihagyja és kiírja. Tartalék: az éjszakai Qdrant-mentés.

## 6. Sorrend
A session-riport szál (`claude/project-thread-75tnhk`) után, mert ugyanahhoz a mezőhöz nyúl.
- [x] A keresés javítása, előbb a teszttel
- [x] Robi: igen a deployra, a tervre és a hat álnév kivételére
- [x] A keresés javításának deployja, a 0.79.0-val együtt, a session-riport szálból
- [ ] Egy review-kör a terven (Chief Architect, Codex), mert éles adatot ír
- [x] A session-riport kiadása és adatjavítása kész
- [x] Az álnevek kivétele, még az új kód előtt: a darabolás különben a túl tág álneveket is elkezdené alkalmazni
- [x] Tesztek és kód; próba a vault-export másolatán: 411 bejegyzés változik, a visszavonás az eredetit adja vissza
- [x] Friss szem a diffen
- [ ] Robi külön „mehet”-je a deployra és az adatjavításra
- [ ] Friss mentés és visszaállítási próba, álljon a szerver és minden cron, aztán próbafuttatás és a lista átnézése az archiváltakkal együtt, `--apply <kód>` (a kód a próbafuttatás listájáé, eltérésnél nem ír), második próbafuttatás: 0 változtatandó
- [ ] Ellenőrzés: egy próbabejegyzés „hintmap” témával `HINT-map` néven kerül be

Javasolt verzió: a keresés javítása patch, az összevonás minor.

## Az átnézés
- **Codex, első kör: Stop.** Átvéve: a számok közti összetett elválasztó („v1 - 2”); ütköző álnevek jelzése; hiányos `Topics/` olvasásnál a szkript megáll; a visszavonás félbeszakadt futás után is működik; a kereső a régi írásmódról is megtalálja a megmaradót; a kézi javítás is a szabályt követi.
- **Codex, második kör: Stop, három hibával.** Mind átvéve: két lap azonos álneve is ütközésnek számít; az írás csak a próbafuttatás listáját fogadja el; a kereső a témán belüli más írásmódot is megtalálja.
- **Codex, harmadik kör: OK with changes.** Átvéve: a kereső a számokat tartalmazó kérdéseknél is jól működik.
- **Kimaradt:** a `consolidate-people.js` egyszeri, régi szkript. Az ötperces gyorsítótáron belül egy teljesen új téma két írásmóddal is bekerülhet; a szkript újrafuttatása ezt is javítja.
