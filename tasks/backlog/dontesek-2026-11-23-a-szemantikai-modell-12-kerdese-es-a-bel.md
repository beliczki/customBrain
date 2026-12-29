# Döntések 2026-11-23 — a szemantikai modell 12 kérdése, és a belőlük lett hét munka

**Állapot:** a döntések megvannak (Robi, 2026-11-23, ebben a sessionben). Az 1. munka kész, commitolva és pusholva (2026-11-23, Robi go-jával). A 2. munka kész; a 3. munka a kiinduló mérésig kész (a kérdésszerű szondák külön go). A szerveren a 0.78.2 fut (2026-11-23). Az időcsillapítás javítása a mérés alapján előrejött; az 1. szelet kész (0.78.3 a szerveren), a diagnózis igazolta, hogy az ok a csillapítás. A 4–7. munkának még nincs terve.
**Hol vannak a döntések:** a projekt Drive-mappájában, `customBrain - a rendszer szemantikai modellje 2026-11-23 (tervezet).md`, 11. fejezet. A modell egészét Robi még nem hagyta jóvá.

## A döntések röviden

1. A 7. elv: a customBrain minta, közös kód nélkül. Közös könyvtár és profilrendszer csak akkor épül, ha két példánynak ugyanaz kell.
2. A „customBrain” a példány, a kisbetűs „brain” köznév. Terméknév nincs.
3. A heurisztika végleges helye a dosszié; `Synthesis:` bejegyzésként érkezhet.
4. Az ellentmondás-kört megépítjük.
5. A „gondolat / thought” új neve „bejegyzés / entry”, a kódban is.
6. Szál-entitás és időcsillapítás: terv most, átnézéssel.
7. Vizuális anyagok: igen, szűken (először 2–3 deck kézzel, utána csak a projekthez rendelt fájlok).
8. Mérés: kicsi, ismételhető automatikus felidézés-próba.
9. Magától futó ellenőrzést kap a publikus repó, a collection-lista és a két MCP-regisztráció szabálya.
10. A session-riport a session-naplók hivatalos formája (lásd lent a 7. pontot).
11. Kódleltár: igen, a modell elfogadása után.
12. Az `AGENTS.md` és a `DEPLOYMENT.md` elavult sorai javítva.

A 4., az 5. és a 6. döntésnél Robi eltért a javaslatomtól (előbb próba; a szó maradjon; előbb mérés).

## A hét munka, Robi sorrendjében („alapozás előre”)

Építés egyszerre egy megy. Mindegyik munka saját tervet kap ebben a fájlban (érint, ajtó, jóslat, varrat, szeletek), és Robi jóváhagyása után indul. A 4–7. munka építés előtt átnézésre megy (Codex és Chief Architect).

- [x] **1. Doksijavítás.** Ajtó: kétirányú, csak dokumentum. Kész, commitolva és pusholva 2026-11-23-án, Robi go-jával.
  - `AGENTS.md`: a befogadás ellentmondás-ellenőrzése a kód szerint (0,97-es küszöb, külön Haiku-hívás); a „via SA” kikerült, mert service account 0.39.0 óta nincs; a tükör különbség alapú 0.40.0 óta; a szemantikai modell új fájljára mutat, és kimondja az új szót.
  - `DEPLOYMENT.md`: a két elavult telepítési megjegyzés a Settings fülre mutat.
- [x] **2. Három ellenőrzés:** publikus repó (commit előtt: IP, ssh-adat, szerverútvonal), collection-lista (minden collection a mentés listáján vagy kimondott kivétel), két MCP-regisztráció (`mcp.js` és `mcp-stdio.js` ugyanazokat az eszközöket tartalmazza). A repóban ma nincs tesztfuttató és nincs git hook; a terv ezzel kezdődik. **Megírva 2026-11-23-án; a részletek lent.**
- [x] **3. Mérőpróba:** automatikus felidézés-próba. **Kész a kiinduló mérésig (2026-11-23): Találat@10 82,7%; a 90 napnál régebbieknél 64,7%. A részletek lent.** Kiindulás: a lenti 3. pont „A” rétege (automatikus recall-szondák, emberi gold nélkül).
- [ ] **4. Vizuális anyagok, szűken.** A terv a Drive-mappában van (`vizualis-anyagok-terv-2026-10-16.md`). A verziósora elavult: 0.77.0 → 0.78.0-t ír, a kód már 0.78.0.
- [ ] **5. Szál-entitás és időcsillapítás.** A javaslat csak a 2026-11-11-i session-riportban áll; terv nincs leírva. **Az időcsillapítás része előrejött (Robi, 2026-11-23), külön tervvel lent; itt a szál-entitás marad.**
- [ ] **6. Ellentmondás-kör.** A befogadás ma kérdés nélkül archivál (`server/routes/capture.js`); a kör ezt váltja.
- [ ] **7. Átnevezés: thought → entry.** A terv mondja ki az ajtókat: az eszköznevek minden csatlakozó agentet érintenek; a collection és a payload-mezők átnevezése adatmigráció, egyirányú.

## 2. munka terve — három magától futó ellenőrzés

**Állapot:** kész (2026-11-23), Robi jóváhagyásával („Igen, mehet”, a három kérdésre a javasolt válasszal). Commitolva és pusholva 0.78.1-ként (Robi: „Igen, 0.78.1”). A szerverre a 0.78.2 deployjával jutott ki (2026-11-23).
**Kérte:** Robi (2026-11-23, 9. döntés).

**Érint.** A szemantikai modell 2026-11-23-i tervezetének 8. fejezete, a 14., a 9. és a 10. szabály. A modell tervezet; erről a három szabályról Robi döntött.
- **14. szabály, publikus repó:** minden követett fájl. Szomszéd: a box tényei, amelyek a repón kívül élnek (`~/.agents/infra-map.md`).
- **9. szabály, collection-lista:** `server/collections.js`. Akik importálják: `server/qdrant.js`, `server/commitments.js`, `cron/qdrant-backup.js`, `scripts/init-collection.js`, `scripts/restore-from-snapshot.js`, `scripts/rechunk-content.js`, `scripts/migrate-people-names.js`.
- **10. szabály, két MCP-regisztráció:** `server/mcp.js`, `server/mcp-stdio.js`, `agent/register.js`, és a `TOOL_SCOPES` a `server/mcp-scopes.js`-ben.

**Amit a kódban találtam (2026-11-23, megfigyelve).**
- A két regisztráció 21–21 eszközt tartalmaz, azonos névvel és sorrendben. **Két eszköz leírása már eltér a két fájlban:** `find_overconnected` és `rebuild_obsidian_vault`. A blokk többi sora egyezik.
- **A `scripts/backfill-chunks.js` a cronból fut 10 percenként, és a collection nevét beírva tartalmazza** (`'thoughts_v2'`), nem importálja. Ugyanez a minta okozta a szeptemberi mentési hibát. További öt script ír be `'thoughts_v2'`-t (`secret-exposure-audit`, `reprocess-v2-prototype`, `backfill-task-types`, `calibrate-conflict-threshold`, `p8-probe`), öt régi script a már nem élő `'thoughts'`-t, a `migrate-to-hybrid-collection` mindkettőt alapértékként.
- A követett fájlokban ma 20 sor illik az általános mintákra (IPv4-cím, ssh-parancs kulcsfájllal, root-felhasználó, root-mappa, ssh-mappa): `tasks/todo.md` 10, `CHANGELOG.md` 6, `ROADMAP.md` 2, és két kódkomment. Az értékeket nem írtam ki.
- A repóban nincs tesztfuttató, nincs `test` script, és nincs beállított git hook. A helyi Node v24.13.1.

**Ajtó:** kétirányú. Tesztfájlok, egy hook és egy `package.json`-script; a futó szervert nem érinti, deploy nem kell. A 3. szelet (b) része cronból futó scriptet módosít: a szerverre a következő rendes deploy `git pull`-jával jut ki, külön szerverművelet nélkül, mert a név értéke nem változik.

**Jóslat.**
- A `npm test` helyben, hálózat és `.env` nélkül lefut.
- A 10. szabály próbája elsőre piros lesz a két eltérő leíráson, az egyeztetés után zöld.
- A 9. szabály próbája elsőre piros lesz a `backfill-chunks.js`-en és öt társán; a 3. szelet után zöld.
- A hook megállít egy próba-commitot, amelynek hozzáadott sorában IP-cím vagy ssh-parancs van, és átengedi a mai `f41552b` commit tartalmát.
- Változatlan marad: a szerver viselkedése, az MCP-eszközök neve és sémája.
- Nem tudom: a hook hány hamis riasztást ad a mindennapi commitokra. Ez az első hetekben derül ki.

**Varrat.** `npm test` a repó gyökerében (a Node beépített tesztfuttatója, új függőség nélkül). A hooknál a `scripts/check-public-repo.js` parancssora: a bemenet egy diff, a kimenet a találatok és a kilépési kód.

**Szeletek** (mindegyik önállóan ellenőrizhető).
- [x] **1. Tesztfuttató és a collection-lista próbája.** `tests/collections.test.mjs`: (a) a `collections.js` minden exportált neve szerepel a `BACKED_UP` listán vagy egy új, kimondott `NOT_BACKED_UP` listán; (b) a `server/`, `cron/`, `agent/` és `scripts/` fájljai közül csak a `collections.js` írhatja be élő collection nevét, kivéve a régi, egyszeri scriptek felsorolt listáját. Gyökér `package.json`: `"test": "node --test tests/"`. **Kész:** új, üres `NOT_BACKED_UP` lista a `collections.js`-ben; a próba elsőre piros volt a hiányzó listán és négy scripten.
- [x] **2. A két MCP-regisztráció próbája.** `tests/mcp-registrations.test.mjs`, a forrásfájlok szövegén: azonos eszköznevek és azonos leírás a két fájlban; minden regisztrált eszköznek van `TOOL_SCOPES` sora, és nincs sor eszköz nélkül. A két eltérő leírást a `mcp.js` bővebb szövegére egyeztetem. **Kész:** a próba elsőre piros volt a két leíráson; a `mcp-stdio.js` két leírása a `mcp.js` szövegét kapta. A próba a teljes regisztrációs blokkot hasonlítja össze, behúzás nélkül.
- [x] **3. A beírt collection-nevek.** (a) Az egyszeri, régi scriptek a kivétellistára kerülnek. (b) A `backfill-chunks.js` és a még használt scriptek a `THOUGHTS` nevet importálják, egyenként. **Kész:** a kivétellistán három egyszeri script van (`reprocess-v2-prototype`, `backfill-task-types`, `migrate-to-hybrid-collection`). A nevet importálja a `backfill-chunks`, a `secret-exposure-audit`, a `calibrate-conflict-threshold` és a `p8-probe`. A `backfill-chunks.js` új importja ugyanarra a névre oldódik fel, mint a régi beírt érték; magát a scriptet helyben nem lehet futtatni. **A szerveren a 0.78.2 deployja után, 2026-11-23-án hiba nélkül lefutott a cronból.**
- [x] **4. Commit előtti ellenőrzés.** `scripts/check-public-repo.js` és `.githooks/pre-commit`; ebben a klónban egyszer `git config core.hooksPath .githooks`. Csak a hozzáadott sorokat nézi, általános mintákkal. A minták nem tartalmazhatnak valódi értéket, mert a repó publikus. `tests/check-public-repo.test.mjs` kitalált példákkal. **Kész:** a hook két dolgot néz (méret, publikus repó). A helyi tiltólista a git mappájában él, 22 bejegyzéssel, az infra-mapből. Eldobható klónban öt eset ment a jóslat szerint. Egyszeri kikapcsolás téves riasztásnál: `PUBLIC_REPO_CHECK=off`.
- [x] **5. Lezárás:** az `AGENTS.md` „Tests / lint” sora, CHANGELOG, javasolt verzió 0.78.1 (patch). **Kész: az `AGENTS.md` sora, a CHANGELOG-bejegyzés és a 0.78.1-es verzió.**

**Mechanizmus-javítás a kis javítás mellé.**
- **10. szabály.** Mechanizmus: ugyanaz a 21 regisztráció kétszer van begépelve. Élő testvérhiba: a két eltérő leírás. A próba csak jelzi az eltérést; megszüntetni egy közös `registerCoreTools(server, z)` tudja, ahogy az `agent/register.js` már csinálja az agent-eszközökkel. Ez a futó MCP-kiszolgálást érinti, deploy kell hozzá. **Javaslat: a 7. munka (átnevezés) első szelete legyen,** mert az úgyis minden regisztrációhoz hozzányúl. Addig a 2. szelet próbája őrzi.
- **9. szabály.** Mechanizmus: a collection nevét beírják, nem importálják. Élő testvérhiba: a cronból futó `backfill-chunks.js`. A 3. szelet (b) része a javítás, az 1. szelet (b) próbája őrzi. **A 7. munka collection-átnevezése előtt ennek kint kell lennie a szerveren,** különben a cron hiba nélkül a régi collectiont olvasná tovább.

**Nyitott kérdések Robinak, a javaslatommal.**
1. **Hol éljen a commit előtti ellenőrzés?** Javaslat: most itt, a repóban. A globális változat minden publikus repót védene (az MM6 is publikus), de az a globális szabályok terepe, nem ezé a sessioné.
2. **Kell-e helyi, nem követett tiltólista a valódi értékekkel** (a box címe, a kulcsfájlok neve)? Javaslat: igen. Az általános minták egy egyedi nevű kulcsfájlt nem fognak meg. A lista a `.git` mappában élne, a repóba nem kerülne.
3. **A 3. szelet (b) része** menjen-e ezzel a munkával? Javaslat: igen, és a szerverre a következő rendes deploy viszi ki.

**Átnézés:** a szabály szerint nem kell (nincs új réteg, séma-, auth- vagy függőségváltozás).

### Review (2026-11-23)

**Robi válasza a három kérdésre:** mindhárom a javaslat szerint (az ellenőrzés itt él a repóban; van helyi tiltólista; a cron-script javítása ezzel a munkával ment).

**A jóslat és az eredmény.**
- Az `npm test` helyben, hálózat és `.env` nélkül lefut: igen, 17 próba, körülbelül egy tized másodperc alatt.
- A 10. szabály próbája elsőre piros a két leíráson: igen, pontosan azon a kettőn.
- A 9. szabály próbája elsőre piros a `backfill-chunks.js`-en és öt társán: részben. Négy scripten lett piros, mert a három egyszeri scriptet már a próba megírásakor a kivétellistára tettem.
- A hook megállítja az IP-címet tartalmazó commitot, és átengedi a mai `f41552b` tartalmát: igen. Az ssh-mintákat csak a próbák fedik; valódi commiton nem próbáltam őket.
- Változatlan a szerver viselkedése és az MCP-eszközök neve és sémája: a kódból ez következik, de a szerveren nem mértem, mert a változás csak a következő deployjal jut ki. A `mcp-stdio.js` két leírása megváltozott; ez csak a helyi stdio-kapcsolatot érinti.
- Hamis riasztások: az utolsó 60 commitból az ellenőrzés egyet állított volna meg (2026-10-10, szerverútvonal a `CHANGELOG.md`-ben), és az valódi találat.

**Amit a terv nem látott előre.**
- A hook első változata kilépett, ha az `AGENTS.md` nem volt a commitban; a második ellenőrzés miatt át kellett szervezni.
- A próbafájl példái maguk is megakasztották volna a commitot, ezért darabokból állnak össze.
- A tiltólistába az infra-mapből egy kétbetűs töredék is bekerült, amely szinte minden sorra illett volna. A hat karakternél rövidebb bejegyzéseket kivettem.

**Nyitva maradt.**
- ~~A 0.78.1 deployja.~~ Kint van a 0.78.2-vel (2026-11-23).
- A közös regisztrációs függvény, amely a duplikációt megszünteti: a 7. munka első szelete.
- A követett fájlok 20 régi sora ma is illik a mintákra. A hook csak új sorokat néz, ezekhez nem nyúltam.

## 3. munka terve — mérőpróba: automatikus felidézés-próba

**Állapot:** az 1. és a 2. szelet megírva és helyben kipróbálva (2026-11-23), Robi jóváhagyásával („Igen, mehet”; a három kérdésre a javasolt válasz: 150 szonda, csak a `search`, cron nélkül). Commitolva és pusholva 0.78.2-ként (Robi: „Igen, 0.78.2”), kint van a szerveren, és a kiinduló mérés megvan (2026-11-23). A 4. szelet külön go.
**Kérte:** Robi (2026-11-23, 8. döntés: „kicsi, ismételhető automatikus felidézés-próba”).

**Mit mér, egy mondatban:** ha a brain egy bejegyzésének egy részletével kérdezünk, a `search` visszaadja-e azt a bejegyzést az első 1, 3, illetve 10 találat között. Emberi bírálat nem kell hozzá: a helyes találat maga a forrásbejegyzés. (A kód a bejegyzést ma `thought`-nak hívja.)

**Források.**
- A szemantikai modell 2026-11-23-i tervezete (tervezet): 2. fejezet 3. elv („a keresési réteg a felidézésre törekszik, a rangsoroló az agent”) és 6. elv („előbb mérés, utána építés”); 4. fejezet, 3. munka.
- Ez a fájl, lent a „3. A tanulmány 11. fejezetének mérése” pont újratervezése, „A” réteg (2026-10-09): szó szerinti forrásrészletből készült lekérdezés, a helyes találat a forrás.
- `ROADMAP.md`, AUTORESEARCH (2026-10-10): az automatikus evaluator a feltétele; a mérőszám a csomag-felidézés; ismert torzítás, hogy a szövegből vett kérdés a szó szerinti egyezést jutalmazza; a készlet egy része félretett.
- Robi 2026-10-09-i visszajelzése: a „tű” kérdéseket ő ne bírálja; az automatikus szondához nem kell emberi gold.

**Visszakérdezés (új funkció).**
- *Ide tartozik-e?* Igen: ennek a példánynak a keresését méri. A brandBrain a saját készletén mérne.
- *Mi a legolcsóbb meglévő, ami a 80%-ot hozza?* A `scripts/p8-probe.js` (nyolc kézzel írt kérdés) és a `tasks/evaluator/questions.yaml` (emberi golddal). (Utólag, 2026-11-23: van egy harmadik is, a `scripts/prove-brain.js`, amelyet a terv írásakor nem vettem észre. Ugyanazt a nyolc kérdést használja, tehát a következtetés nem változik.) Egyik sem elég: a `p8-probe` a nyers keresési lábakat hívja, nem azt az útvonalat, amit az agent kap (időcsillapítás, dosszié-előny, chunk → szülő), és nem mintáz a tárból; a `questions.yaml` Robi idejét kéri. Átveszem tőlük a pillanatfelvétel formáját és a Wilson-intervallumot (`contradiction-probe`).
- *Építés kell, vagy elég az eredmény?* Egy session az MCP-n át nem tud 150 keresést lefuttatni: a `search` teljes szövegeket ad vissza, a kontextus betelne. Ezért kell egy kis script a szerveren.

**Érint.** A „Visszakeresés” alkotórész, a 7.3 `search` szerződés: csak olvasva. Szomszédok: a Qdrant (olvasás), a Gemini-embedding (szondánként egy hívás a kérdéshez), a `state/` mappa (két új fájl). Szabály nem változik. Új fogalom: „szonda” (egy lekérdezés az elvárt bejegyzés azonosítójával) és „szondakészlet” (a befagyasztott lista); ezek Robi jóváhagyásával kerülnek a fogalomtárba.

**Ajtó:** kétirányú. Új script, egy tiszta függvénymodul és próbák; a szerveren csak olvas a tárból, és két fájlt ír a `state/` alá. A futó szerver viselkedése nem változik.

**A publikus repó miatt:** a szondakészlet magánlevelek és meetingek szó szerinti részleteit tartalmazza. **A készlet és a pillanatfelvétel ezért a szerver `state/` mappájában marad, a gitbe soha nem kerül.** A repóba és ebbe a fájlba csak összesített számok és bejegyzés-azonosítók jönnek.

**Hogyan működik.**
1. **Készlet (egyszer, befagyasztva):** magértékkel (seed) vett, rétegzett minta a tárból, forrás (levél, meeting, kézi, videó) és hossz szerint. Minden kiválasztott bejegyzésből egy 12–20 szavas részlet az **eredeti szövegből** (nem az összefoglalóból), a szöveg elejéről, közepéről vagy végéről. Modellhívás nincs. A készlet harmada félretett: hangoláshoz nem használható.
2. **Futás (bármikor megismételhető):** minden szondára a valódi `searchThoughts` fut, ahogy az agent kapja. Eredmény: Találat@1, @3, @10, Wilson-intervallummal, bontva forrás, hossz, a részlet helye és a bejegyzés kora szerint.
3. **Kimenet:** összesítő tábla a kimeneten, és egy pillanatfelvétel a `state/` alatt a kihagyott szondák azonosítóival, hogy egy session utána tudjon nézni (`get_thought`).

**Jóslat.**
- A rövid és közepes bejegyzéseknél a Találat@10 95% fölött lesz, mert a kérdés a saját szavaikat használja.
- Alacsonyabb lesz a hosszú bejegyzések végéről vett részleteknél és a 90 napnál régebbi bejegyzéseknél. Ha a régieknél látványos az esés, az az időcsillapítás hatása, és ez lesz az 5. munka (szál-entitás és időcsillapítás) kiinduló száma.
- Ugyanazon a napon két futás ugyanazt a találatszámot adja. Napok múlva a szám kissé elmozdulhat, mert az időcsillapítás a futás idejétől függ, és a tár nő.
- Nem tudom: a tényleges számokat; azt, hogy a 12–20 szavas kérdésnél a kulcsszavas vagy a jelentés alapú láb dönt-e; a futásidőt (várhatóan egy-két perc 150 szondára).

**Amit ez a próba nem mér.** A szó szerinti részlet a kulcsszavas egyezést jutalmazza: ez alsó küszöb („megtalálható-e minden rész a saját szavaival”), nem a valódi kérdések mérése. A `map` és a `spider` csomagját nem méri. Mindkettőhöz úgy megfogalmazott kérdés kell, ahogy egy ember kérdezne; az a 4. szelet.

**Varrat.** Helyben az `npm test`: a mintavétel (mag, rétegzés, a részlet az eredeti szövegből való), a pontozás és a Wilson-intervallum tiszta függvények, kitalált adaton. A szerveren: a script kimenete, és két egymás utáni futás egyezése.

**Szeletek.**
- [x] **1. Tiszta modul és próbák, helyben.** `server/recall-probes.js`: mintavétel, részletvágás, pontozás, Wilson-intervallum; Qdrant és hálózat nélkül. `tests/recall-probes.test.mjs`. **Kész:** 12 új próba, először pirosan futottak; az `npm test` 29 próbája zöld. Ha egy részlet más bejegyzésben is szó szerint megvan, az is helyes találatnak számít.
- [x] **2. A script.** `scripts/recall-probe.js`: `--build` elkészíti és befagyasztja a készletet (meglévőt csak `--force` ír felül); kapcsoló nélkül fut és mér. A tárból csak olvas. **Kész, de az éles tárral még nem futott.** Helyben álmodulokkal és 240 kitalált bejegyzéssel futtattam végig: készlet nélkül hibaüzenetet ad; a `--build` 150 szondát fagyaszt be, ebből 50 félretett; a második `--build`-et elutasítja; a futás táblát ír és pillanatfelvételt ment, kérdésszöveg nélkül; két futás ugyanazt a számot adja. Hogy a valódi `searchThoughts`-szal és a Qdranttal működik-e, az a szerveren derül ki.
- [x] **3. Kiinduló mérés a szerveren.** Deploy kell hozzá (a 0.78.1 sincs még kint), Robi go-jával, ssh-parancsonként. Utána: készlet, első futás, második futás az egyezéshez. Az összesített számok ide kerülnek. **Kész (2026-11-23); az eredmény lent, a „Kiinduló mérés” részben.**
- [ ] **4. Kérdésszerű szondák (külön go, a kiinduló mérés után).** Egy session nagyjából 30 friss bejegyzéshez (utolsó 8 hét) kérdést ír úgy, ahogy Robi kérdezné, a cím idézése nélkül; ezek a készlet második fajtája. Ezzel lesz mérhető a `map` és a `spider` csomagja is. Modellköltség a sessioné, a szerveren nincs modellhívás.
- [ ] **5. Lezárás:** egy sor az `AGENTS.md`-be a futtatásról, CHANGELOG, javasolt verzió: patch. **Az `AGENTS.md` sora, a CHANGELOG-bejegyzés és a 0.78.2 kész; a szelet a kiinduló mérés számaival zárul.**

**Nyitott kérdések Robinak, a javaslatommal.**
1. **Mekkora legyen a készlet?** Javaslat: 150 szonda (ebből 50 félretett). 90% körüli aránynál ez nagyjából ±5 százalékpontos bizonytalanság; 300 szondával ±3,5, kétszer annyi embedding-hívásért.
2. **Mit mérjen az első változat?** Javaslat: csak a `search`-öt, szó szerinti részletekkel. A `map` és a `spider` a 4. szelettel jön, mert azokhoz horgony kell a kérdésben.
3. **Legyen-e belőle cron?** Javaslat: nem. Kézzel indított futás változtatás előtt és után; cron csak akkor, ha a szám hasznosnak bizonyul.

**Átnézés:** új réteg, séma-, auth- vagy függőségváltozás nincs. A globális szabály a deployt is az átnézendők közé sorolja, ezért a deploy előtt megkérdeztem Robit; ő átnézés nélkül kérte (2026-11-23), mert rutin patch-deploy.

### Kiinduló mérés (2026-11-23, 0.78.2, a szerveren)

**A deploy.** Robi go-jával, ssh-parancsonként jóváhagyva: az állapot olvasása, a `custombrain` leállítása, a port felszabadítása (már szabad volt), `git pull --ff-only` (0.78.0 → 0.78.2), indítás. `npm install` nem futott. A `pm2 save` Robi döntésére kimaradt: a régi MM két szervere éppen le volt állítva, és a mentés az ő állapotukat is rögzítette volna. Az MM6 session közlése szerint ők 16:30 és 16:31 (UTC) között kétszer mentettek a saját appjaik miatt, így a mentett lista a `custombrain`-t futóként, a régi MM két szerverét leállítva tartalmazza. Ezt nem ellenőriztem. Utána: a 3000-es portot a pm2 által követett folyamat tartja; a `/stats` 0.78.2-t ad; a hibanapló üres; a gráf újraépült. A deploy után, a 16:40-es (UTC) cron-körben a módosított `backfill-chunks.js` hiba nélkül lefutott („nothing pending”), és a `gmail-intake` is hibátlan volt. Az MM6 session később azt írta, hogy a pm2 naplója szerint az indítás 16:29:44-kor volt; eszerint már a 16:30-as kör is az új scripttel futott, szintén hiba nélkül. Ezt a naplót én nem olvastam.

**A készlet.** 150 szonda 1144 bejegyzésből, 50 félretett; egy szondának van több helyes találata.

**Az eredmény.** Két futás, 77 és 78 másodperc; a 150 szondából egynél tért el a hely, eggyel.

| Csoport | n | Találat@1 | @3 | @10 | 95%-os tartomány (@10) |
|---|---|---|---|---|---|
| mind | 150 | 33,3% | 46,0% | 82,7% | 75,8–87,9 |
| 0–30 napos | 53 | 67,9% | 84,9% | 100% | 93,2–100 |
| 31–90 napos | 29 | 41,4% | 69,0% | 93,1% | 78,0–98,1 |
| 91–365 napos | 68 | 2,9% | 5,9% | 64,7% | 52,8–75,0 |
| a szöveg eleje | 50 | 44,0% | 52,0% | 86,0% | 73,8–93,0 |
| a szöveg közepe | 50 | 32,0% | 46,0% | 84,0% | 71,5–91,7 |
| a szöveg vége | 50 | 24,0% | 40,0% | 78,0% | 64,8–87,2 |
| rövid | 59 | 33,9% | 54,2% | 83,1% | 71,5–90,5 |
| közepes | 55 | 36,4% | 45,5% | 80,0% | 67,6–88,4 |
| hosszú | 36 | 27,8% | 33,3% | 86,1% | 71,3–93,9 |
| levél | 36 | 44,4% | 58,3% | 80,6% | 65,0–90,2 |
| meeting | 25 | 24,0% | 28,0% | 84,0% | 65,3–93,6 |
| kézi | 66 | 36,4% | 54,5% | 83,3% | 72,6–90,4 |
| videó | 23 | 17,4% | 21,7% | 82,6% | 62,9–93,0 |
| hangolható rész | 100 | 31,0% | 44,0% | 84,0% | 75,6–89,9 |
| félretett rész | 50 | 38,0% | 50,0% | 80,0% | 67,0–88,8 |

A megtalált 124 szondából 118-at a kulcsszavas láb hozott (`bm25_exact`), 5 `weak_semantic`, 1 `high_dense`. A 26 kihagyottból 24 a 91–365 napos csoportba esik, 2 a 31–90 naposba. A mintában nincs egy évnél régebbi bejegyzés.

**A jóslat és az eredmény.**
- „A rövid és közepes bejegyzéseknél a Találat@10 95% fölött lesz”: **nem.** 83% és 80%.
- „Alacsonyabb a hosszúak végéről vett részleteknél”: a szöveg vége a leggyengébb (78%), de a különbség a bizonytalanságon belül van; a hossz nem számít.
- „Alacsonyabb a 90 napnál régebbieknél; ha látványos, az az időcsillapítás”: **igen, és ez a fő hatás.** Egy 90 napnál régebbi bejegyzés, ha a saját szavaival kérdezünk rá, 100-ból 3-szor az első találat, és 35-ször nincs az első tízben.
- „Két futás ugyanazt adja”: igen.

**Mit mond ez.** Az értelmezés a kód olvasásán alapul, külön futással nincs bizonyítva. A hibrid keresés RRF-pontszámai szűk sávban vannak: egy lábon az első hely 1/61-et ér, a harmincadik 1/90-et, vagyis a legjobb és egy közepes találat között másfélszeres a különbség. Az időcsillapítás ezt `1 / (1 + napok/90)`-nel szorozza, ami 180 napnál harmad, 270 napnál negyed. A szorzó így többet számít, mint az, hogy a találat hányadik volt: a 60 jelölt sorrendjét nagyrészt a kor dönti el. A kulcsszavas láb megtalálja a régi bejegyzést, de a frissebb, gyengébb találatok elé kerülnek. Egy csillapítás nélküli futás bizonyítaná; ahhoz kapcsoló kell a keresésbe.

**Következmény.** Ez az 5. munka (szál-entitás és időcsillapítás) kiinduló száma. A sorrendről Robi dönt: a mérés szerint az időcsillapítás a legnagyobb veszteség, és külön is javítható, a szál-entitás nélkül.

**Amit közben találtam, és nem javítottam.**
- A gráf újraépítése a szerveren 19–24 másodperc (1139 csomópont). A `server/graph-worker.js` kommentje 632 bejegyzésnél 5,5 másodpercet ír; a költség négyzetesen nő.
- A scriptek kimenetébe a dotenv tippsort ír, mert nincs `quiet` beállítva. Kozmetikai.

## Időcsillapítás — terv (az 5. munkából előrehozva)

**Állapot:** az 1. szelet kódja megírva és helyben kipróbálva (2026-11-23), Robi jóváhagyásával („Igen, mehet”). Commitolva és pusholva 0.78.3-ként (Robi: „Igen, 0.78.3”), kint van a szerveren, és a diagnózis megvan (2026-11-23): **az ok az időcsillapítás.** A 2. szelet külön go.
**Robi válaszai a három kérdésre (2026-11-23): a javaslat szerint.** A csillapítás célja: a kor csak a közel egyforma erősségű találatok között döntsön; ami jobban egyezik, az legyen elöl, akármilyen régi. A képlet választása előtt kérdésszerű szondák kellenek. Az 1. szelet átnézés nélkül megy; az átnézés az új alapérték előtt jön.
**Kérte:** Robi (2026-11-23: „Igen, terv rá”), a kiinduló mérés alapján. Az 5. munkában a szál-entitás marad.

**A tünet (megfigyelve, 2026-11-23).** A 90 napnál régebbi bejegyzést a `search` a saját szavaival kérdezve 100-ból 3-szor adja első találatként, és 35-ször nem adja az első tízben. A 30 napnál frissebbeknél ugyanez 68 és 0.
**A parancs, amely pirosat ad:** `node scripts/recall-probe.js` a szerveren, a 91–365 napos sor.

**Források.**
- A szemantikai modell 2026-11-23-i tervezete (tervezet): 2. fejezet 3. elv („a keresési réteg a felidézésre törekszik, a rangsoroló az agent”), 7.3 `search` szerződés („időcsillapítással”).
- A kód: `recencyFactor` és `applyTimeDecay` a `server/routes/search.js`-ben. A szabály `1 / (1 + napok/90)`, szorzóként, a `search` és a típusos keresés (`queries=[…]`) végén is. A `spider` minden lépés ajánlatát ezzel szorozza.
- CHANGELOG 0.65.0: „az egy recency-szabály”. ROADMAP: a csillapítás 2026-04-04-én került be (P1a); egy régi feljegyzés `no_decay` kapcsolót vet fel.
- Robi 2026-05-17-i döntése: a keresési réteg célja, hogy a jó dokumentum benne legyen az első N-ben; a rangsorolást az agent végzi.

**Mit mond a történet.** A csillapítás akkor került be (2026-04-04), amikor a tár legrégebbi bejegyzése is csak három hetes volt, tehát alig csillapított valamit. Később a kód kommentje szerint a 30 napos skála „túlbüntette az egy hónapnál régebbi tartalmat”, ezért a skála 90 nap lett; a szorzás maradt. 2026-05-17-én az RRF `k` értéke 2-ről 60-ra ment (az irodalmi alapértékre), ami a pontszámokat szűk sávba húzta. A hatás a tár korával nő, és eddig semmi nem mérte.

**Hipotézisek, rangsorolva, mindegyik mellett a jóslat, amely megcáfolná.**
1. **A szorzó felülírja a találat helyét,** mert az RRF-pontszámok sávja szűkebb, mint a szorzóé. Megcáfolná: csillapítás nélkül futtatva a régi bejegyzések Találat@10-e nem megy 90% fölé.
2. **A régi bejegyzés be sem kerül a 60 jelölt közé.** Megcáfolná: csillapítás nélkül, 60-as listával a régiek is megvannak.
3. **A régi bejegyzések rosszabbul vannak indexelve** (régebbi feldolgozás, hiányzó chunkok). Megcáfolná: csillapítás nélkül a régiek ugyanúgy megvannak, mint a frissek.

Egy futás dönt a három között: csillapítás nélkül, 60-as listával, kor szerint bontva.

**Mechanizmus (javítás, nem új funkció).**
- **Egy mondatban:** a csillapítás szorzóként hat olyan pontszámokra, amelyeknek a sávja szűkebb, mint a szorzóé, ezért a sorrendet a kor dönti el, nem az egyezés.
- **Testvérhibák, ugyanazzal a mechanizmussal:**
  - a 30 napos skála esete: akkor a szám változott, a mechanizmus maradt, és a tár öregedésével visszajött;
  - a `spider`: a `server/brain-map.js` kommentje szerint csillapítással „a friss szálak minden lépést elvisznek”, ezért a `map` KORÁBBI szekciója csillapítás nélkül hívja;
  - a típusos keresés szó szerinti (`lex`) lába: a pontos egyezés is csillapodik;
  - a dosszié ×1,5-ös és ×0,5-ös szorzója ugyanilyen szűk sávú pontszámokra hat (ezt most nem változtatom, csak megnevezem);
  - a `find_files` saját képlete (egyezés × kor): ott a kor szerinti sorrend lehet szándék; külön kérdés.
- **Hova kerül:** az egy közös szabályba. A végső pontozás tiszta függvénybe kerül, amelyet a `search` és a típusos keresés is hív; a `spider` ugyanazt a szabályt használja tovább.
- **A felületet őrző próba:** „egy régi, mindkét lábon első találat megelőzi a friss, egy lábon huszadik találatot” (ma piros), és „két egyforma erősségű találat közül a frissebb van elöl” (zöldnek kell maradnia).

**Miért nem elég a mai szondakészlet a képlet kiválasztásához.** A szó szerinti részlet a kulcsszavas lábat méri. Ha csak arra hangolunk, a „pontos egyezést ne csillapítsuk” szabály 100%-ot adna, miközben a jelentés alapú kérdéseknél semmi nem javulna. Ezért a választás előtt kérdésszerű szondák is kellenek, régi bejegyzésekre is (ez a 3. munka 4. szelete, ide hozva).

**A szóba jövő képletek** (a választás a mérés után, nem most):
- **(a) Korlátos szorzó:** a tényező nem megy egy alsó határ alá (például 0,8), így a kor csak a közel egyforma találatok között dönt. A legkisebb változtatás; a `spider` szabálya ugyanaz marad.
- **(b) A kor mint harmadik rangsor az RRF-ben,** súllyal. A hatása felülről korlátos, és ugyanabban a mértékegységben van, mint a két keresési láb.
- **(c) Csillapítás csak kérésre:** alapból nincs, az agent paraméterrel kéri.
- **(d) Pontos egyezésnél nincs csillapítás.** Önmagában nem javaslom (lásd fent).
Egyetlen irodalmi alapértékről nem tudok; a bevett gyakorlat áttekintése, forrásokkal, a 3. szelet része.

**Érint.** A „Visszakeresés” alkotórész; a 7.3 `search` szerződés szövege változik, és vele a `map` és a `spider` eredménye is, mert mindkettő a keresésből indul. Minden agent más sorrendet kap.

**Ajtó:** kétirányú, adat nem változik. A robbanási sugár nagy: minden keresés sorrendje. Ezért az alapértelmezés megváltoztatása előtt átnézést kérek (Codex és Chief Architect).

**Jóslat.**
- Csillapítás nélkül a 91–365 napos sor Találat@10-e 95% fölé, a Találat@1 60% fölé megy (1. hipotézis).
- Korlátos szorzóval a régiek Találat@10-e 90% fölött lesz, a frisseké 100% marad.
- Nem tudom: mit mutatnak a kérdésszerű szondák; és hogy a „mi a legfrissebb” jellegű kérdéseknél érzel-e romlást. Az utóbbit próba nem méri, csak a használat.

**Varrat.** Helyben az `npm test` a tiszta pontozófüggvényen. A szerveren a felidézés-próba a hangolható részen, a végén a félretett részen.

**Szeletek.**
- [x] **1. Diagnózis.** A végső pontozás tiszta függvénybe kerül, próbákkal; a `searchThoughts` és a típusos keresés kap egy `recency` kapcsolót (az alapérték változatlan, ahogy a `spider`nél már van); a próbascript `--no-decay` kapcsolót. Deploy, viselkedésváltozás nélkül (patch). Egy futás csillapítás nélkül, 60-as listával: eldönti a három hipotézist.
  - **A kód kész (2026-11-23), a szerveren még nem futott.** Új `server/rescore.js` (a szabály és a dosszié-súlyok, változatlan számokkal) és `tests/rescore.test.mjs` (10 próba, először pirosan). A `server/routes/search.js` ezt hívja; a két keresőfüggvény harmadik, elhagyható paramétere a `recency`. A hívókat egyenként megnéztem: tíz hívó van, egyik sem ad át harmadik paramétert, tehát mindegyik a régi viselkedést kapja.
  - **A cél próbaként rögzítve, `todo` jelöléssel:** „egy régi, mindkét lábon első találat megelőzi a friss, egy lábon huszadik találatot”. Ma megbukik, de a futást nem töri el; az alapérték megváltoztatásakor rendes próbává válik.
  - **Helyi szimuláció a valódi pontozófüggvénnyel:** a script `--no-decay` és `--limit 60` kapcsolója működik. A játékmodellben a korral a régi bejegyzések lesüllyednek, kor nélkül elsők. Ez azt mutatja, hogy a mechanizmus elég a tünethez; azt nem, hogy az éles rendszerben is ez az ok.
  - **A deploy utáni első ellenőrzés:** az alapértelmezett futásnak a kiinduló mérés számait kell visszaadnia (33,3 / 46,0 / 82,7%). Ha eltér, az átszervezés megváltoztatta a viselkedést, és vissza kell állni.
  - **Kész (2026-11-23): az eredmény lent, a „Diagnózis” részben.**
- [x] **2. Kérdésszerű szondák** (külön go). Egy session nagyjából 60 bejegyzéshez ír kérdést úgy, ahogy Robi kérdezné, a cím idézése nélkül: korcsoportonként 20-at. A készlet a szerveren marad.
  - **Robi go-ja megvan (2026-11-23).** A 60 bejegyzés a meglévő 150-es készletből van, korcsoportonként 20, rögzített maggal sorsolva (egy csak olvasó parancs a boxon). Így ugyanarra a bejegyzésre van szó szerinti és kérdésszerű szonda is, és a félretett rész öröklődik: 41 hangolható, 19 félretett.
  - **A kérdéseket három alügynök írja** (korcsoportonként egy), azonos előírás szerint: magyarul, ahogy Robi kérdezne; a cím és a szöveg négy egymást követő szavának idézése nélkül; dátum és mai naphoz kötött szó nélkül. A bejegyzéseket csak olvassák.
  - **A kód kész, a szerveren még nincs kint:** `--import-questions` a beolvasáshoz (elutasítja azt a kérdést, amely a címet vagy a szöveg négy szavát egymás után idézi) és `--questions` a futtatáshoz; a párosítás és az idézés-ellenőrzés tiszta függvény, próbákkal. Helyi szimulációban a beolvasás és mindkét futás működik.
  - **A kérdések megvannak (2026-11-23):** 59 kérdés és egy kihagyott bejegyzés (egy meeting-átirat, amelyben csak köszönések vannak). Mind a 60 válasz a kisorsolt bejegyzésekhez tartozik, ismétlés nincs. A kérdések 12–19 szavasak (a medián 16), dátum és mai naphoz kötött szó nincs bennük; két kérdésben egy bent maradt angol kötőszót kijavítottam. A fájl a scratchpadben van, a repóba nem kerül.
  - **Ismert torzítás:** a kérdések hosszabbak és többnyire kétrészesek („…, és …?”), ahogy egy modell ír, nem ahogy Robi gépel. A több horgonyszó a keresést könnyíti, tehát a szám inkább felső becslés.
  - **A költség több lett a becsültnél:** a három alügynök együtt nagyjából 454 ezer tokent használt (132, 153 és 168 ezer); előre 150 ezret mondtam.
  - **Commitolva és pusholva 0.78.4-ként** (Robi, 2026-11-23: „igen, 0.78.4-ként commitold és pushold").
  - **Kész (2026-11-23): kint van a szerveren, beolvasva, a két futás megvan.** Az eredmény lent, a „Kérdésszerű szondák: eredmény” részben.
- [ ] **3. Képletek mérése.** A jelöltek a kapcsoló mögött futnak, az éles alapérték nem változik. Mindegyik a hangolható részen, mindkét szondafajtával; a legjobb a félretett részen is. A bevett gyakorlat áttekintése forrásokkal.
  - **Robi go-ja megvan (2026-11-23: „Igen, 3. szelet”).**
  - **A kód kész, a szerveren még nincs kint (2026-11-23).** A jelöltek a `server/rescore.js`-ben vannak, a próbascript `--decay <szabály>` kapcsolója hívja őket; a szerver egyetlen hívója sem ad át szabályt, tehát mindenki a mai alapértéket kapja. A `--part tuning|held-out` kapcsoló csak a készlet egyik részét futtatja. `npm test`: 54 próbából 53 megy át, egy a célt rögzíti; az új próbák előbb pirosak voltak.
  - **0.78.5-ként pull requestben (2026-12-29),** Robi jóváhagyásával. A deploy és a mérés a szerveren külön go.
  - **A scriptet helyben nem futtattam** (nincs helyi tár); a két új kapcsoló a szerveren fut először.
  - A jelöltek, a források, a választási szabály és a jóslat lent, a „3. szelet” részben.
- [ ] **4. Az új alapérték** (átnézés után, külön go): minor verzió, mert a keresés viselkedése változik; a CHANGELOG-ba az előtte–utána számok; a modell 7.3 szerződésének szövege.
- [ ] **5. Utána:** a `spider` és a `map` KORÁBBI megkerülő megoldása az új szabállyal; kell-e még. Külön döntés.

### Diagnózis (2026-11-23, 0.78.3, a szerveren)

**A deploy.** Ugyanúgy, mint a 0.78.2-nél: ssh-parancsonként jóváhagyva, `pm2 save` és `npm install` nélkül (0.78.2 → 0.78.3). A `/stats` 0.78.3-at ad, a hibanapló üres.

**Az alapérték nem változott.** Az alapértelmezett futás a kiinduló mérés számait adta, és a 150 szondából egynél sem tért el a hely.

**A három futás** (ugyanaz a 150 szonda; a számok Találat@1 / @3 / @10, százalékban):

| Futás | mind | 0–30 napos | 31–90 napos | 91–365 napos |
|---|---|---|---|---|
| alapérték, csillapítással | 33,3 / 46,0 / 82,7 | 67,9 / 84,9 / 100 | 41,4 / 69,0 / 93,1 | 2,9 / 5,9 / 64,7 |
| csillapítás nélkül, 10-es lista | 74,0 / 90,0 / 98,7 | 73,6 / 90,6 / 100 | 75,9 / 86,2 / 100 | 73,5 / 91,2 / 97,1 |

Csillapítás nélkül, 60-as listával mind a 150 szonda megvan (Találat@60: 100%). A 10-es listánál kimaradt két szonda a 12. és a 17. helyen áll, mindkettőt a kulcsszavas láb találta meg.

**A hipotézisek.**
1. A szorzó felülírja a találat helyét: **igazolva.** Csillapítás nélkül a kor nem számít: mindhárom korcsoport nagyjából 74%-ban első, és 97–100%-ban az első tízben van.
2. A régi bejegyzés be sem kerül a jelöltek közé: **megcáfolva.** Kettő kivételével mind az első tízben van, és az a kettő is a 60-on belül.
3. A régi bejegyzések rosszabbul vannak indexelve: **megcáfolva.** Csillapítás nélkül ugyanúgy megvannak, mint a frissek.

**A jóslat és az eredmény.** „Csillapítás nélkül a 91–365 napos sor Találat@10-e 95% fölé, a Találat@1 60% fölé megy”: igen, 97,1% és 73,5%.

**Mit jelent.** A 98,7% a felső korlát, amelyet egy képlet a szó szerinti szondákon elérhet. A frisseknél a csillapítás nem segít mérhetően (első hely: 67,9% csillapítással, 73,6% nélküle). A szó szerinti kérdésekre a csillapítás tehát csak veszteség; hogy a kérdésszerű szondáknál és a „mi a legfrissebb” jellegű kérdéseknél mit ad, azt ez a mérés nem mutatja.

### Kérdésszerű szondák: eredmény (2026-11-23, 0.78.4, a szerveren)

**A deploy.** Ugyanúgy, mint a két korábbinál: ssh-parancsonként jóváhagyva (Robi: „Igen, deploy”), `pm2 save` és `npm install` nélkül (0.78.3 → 0.78.4). A 3000-es portot a pm2 által követett folyamat tartja, a `/stats` 0.78.4-et ad, a hibanapló üres.

**A beolvasás.** Az első kísérlet három kérdést elutasított, mert négy egymást követő szavuk egyezett a bejegyzéssel (q014, q064, q068), és semmit nem mentett. Átírtam őket; a második beolvasás mentett. 59 kérdés van, ebből 18 félretett; forrás szerint manual 28, gmail 14, fireflies 10, youtube 7.

**A két futás** (ugyanaz az 59 kérdés; a számok Találat@1 / @3 / @10, százalékban):

| Futás | mind (59) | 0–30 napos (20) | 31–90 napos (19) | 91–365 napos (20) |
|---|---|---|---|---|
| alapérték, csillapítással | 25,4 / 47,5 / 74,6 | 55,0 / 80,0 / 90,0 | 15,8 / 42,1 / 68,4 | 5,0 / 20,0 / 65,0 |
| csillapítás nélkül | 47,5 / 74,6 / 89,8 | 60,0 / 80,0 / 95,0 | 21,1 / 57,9 / 73,7 | 60,0 / 85,0 / 100 |

- A Találat@10 95%-os sávja csillapítással 62,2–83,9, nélküle 79,5–95,3. A sávok átfednek, de a két futás ugyanazokat a kérdéseket tette fel: a csillapítással kimaradt 15 kérdésből 9 bekerült az első tízbe, és egy sem esett ki.
- A megtaláltak többségét most is a kulcsszavas láb hozta: csillapítással 44-ből 32-t, nélküle 53-ból 33-at.

**Mit jelent.**
- **A csillapítás a kérdésszerű szondáknál is árt.** A 91–365 napos bejegyzéseknél nélküle az első hely 5%-ról 60%-ra, az első tíz 65%-ról 100%-ra megy.
- A frisseknél nem segít mérhetően: az első hely 55% csillapítással és 60% nélküle, ami 20 kérdésnél egy kérdés különbség.
- **Új gyengeség, amely nem a csillapításból jön:** csillapítás nélkül is kimarad 6 kérdés. Mind rövid, kézzel rögzített bejegyzésé, és 5 közülük 31–90 napos. Az okát nem néztem meg. Eldöntené: hol állnak ezek egy 60-as listában, és mi előzi meg őket.
- A kérdéseket modell írta, sok horgonyszóval, ezért a számok felső becslések.

### 3. szelet: a jelöltek, a bevett gyakorlat és a választási szabály (2026-11-23, a mérés előtt)

**Érint.** A „Visszakeresés” utolsó lépése (`server/rescore.js`) és a felidézés-próba scriptje. A 7.3 `search` szerződés ebben a szeletben nem változik (a modell 2026-11-23-i tervezete; a kód azóta nem változott). **Ajtó:** kétirányú. A szerver újraindul az átírt pontozóval, de az alapérték számtana ugyanaz, és próba rögzíti.

**A jelöltek.** A `tényező` a mai `1 / (1 + napok/90)`. Az RRF egy lába az első helyért 1/61-et ad; két lábon első találat 0,033, egy lábon harmincadik 0,011.

| Kapcsoló | Mit csinál | Mi korlátozza a kor hatását |
|---|---|---|
| `default` | pontszám × tényező (a mai szabály) | semmi: 90 napnál felez, egy évnél ötödöl |
| `off` | nincs kor | a kor nem hat; ez a felső korlát a szondákon |
| `floor:0.8`, `0.9`, `0.95` | pontszám × (padló + (1 − padló) × tényező) | a szorzó soha nem megy a padló alá |
| `bonus:0.25`, `0.5` | pontszám + súly × (1/61) × tényező | a kor legfeljebb súly × egy első helyet ad hozzá |
| `rank:0.25`, `0.5` | pontszám + súly / (60 + kor szerinti hely a találati listában) | ugyanaz, de a hely a lista többi elemétől függ, nem a kortól |
| `exact` | a saját szavaival megtalált bejegyzés nem csillapodik, a többi a mai szabály szerint | csak a pontos egyezést védi |

- A `bonus` nem szerepelt a terv eredeti listáján. A forrásgyűjtés miatt vettem fel: a Qdrant saját dokumentációja és az Elasticsearch `distance_feature` is ezt a mintát mutatja.
- A dosszié egyik jelöltnél sem öregszik, és a ×1,5-ös, illetve ×0,5-ös súlya marad.

**A bevett gyakorlat** (egy alügynök gyűjtötte; „elsődleges” = a forrás saját oldalán megnézve):

| Forrás | Hogyan köti a kort a találat erősségéhez | Ellenőrizve |
|---|---|---|
| Elasticsearch `function_score` (gauss, exp, linear) | szorozza a pontszámot; ez az alapértelmezés, a csillapítás 0,5 a megadott skálánál | elsődleges |
| Elasticsearch `distance_feature` | hozzáad: súly × pivot / (pivot + távolság), legfeljebb a súlyt | elsődleges |
| Qdrant formula-lekérdezés | a dokumentált időpélda hozzáad: pontszám + 0,1 × exp_decay (180 napos skála, 0,5 a felezőpont); a szorzó azért kell, mert az RRF-pontszámok kicsik | elsődleges; a példát egy második lekérés is megerősítette, de az oldal második fele kivonatként jött, nem szó szerint |
| Apache Solr | `bf` hozzáad, a `boost` szoroz; a dokumentáció a szorzót ajánlja, mert az összeadás hatása a pontszámok nagyságától függ | elsődleges |
| Azure AI Search `freshness` | az RRF-fel egyesített találatokra alkalmazott erősítés, amely egy megadott időtartamon túl megszűnik | elsődleges; a pontos képlet nincs az oldalon |
| Vespa `freshness` | 0 és 1 közötti jellemző, a kombinálás a felhasználóé | elsődleges |
| LangChain `TimeWeightedVectorStoreRetriever` | hozzáad: hasonlóság + (1 − 0,01)^órák | elsődleges (forráskód) |
| Park és társai 2023 (Generative Agents) | súlyozott összeg: frissesség, fontosság, relevancia, mindegyik 0 és 1 közé normálva | csak másodlagos forrásból |
| Li és Croft 2003; Dong és társai 2010 | időalapú prior; kor csak a frissességre érzékeny kérdéseknél | nem sikerült megnyitni, csak összefoglalóból |

- **Egyetlen bevett alapérték nincs.** A szorzás és a korlátos összeadás egyaránt elterjedt; a közös szokás annyi, hogy a csillapítás a megadott skálánál 0,5.
- A Qdrant példájának 0,1-es szorzója nem vehető át: a mi pontszámaink 0,011 és 0,033 közé esnek, a 0,1 ennek a többszöröse. A minta vehető át, a szám nem.
- A kort külön RRF-lábként egyik megnézett elsődleges oldal sem dokumentálja.
- Források: elastic.co/guide/en/elasticsearch/reference/current/query-dsl-function-score-query.html és …/query-dsl-distance-feature-query.html; qdrant.tech/documentation/concepts/hybrid-queries/; solr.apache.org/guide/solr/latest/query-guide/dismax-query-parser.html; learn.microsoft.com/en-us/azure/search/index-add-scoring-profiles; docs.vespa.ai/en/reference/rank-features.html; arxiv.org/abs/2304.03442.

**A választási szabály, a mérés előtt rögzítve.**
1. A mérce a Találat@10 a hangolható részen, mindkét szondafajtán (100 szó szerinti szonda és 41 kérdés). Másodlagos a Találat@3.
2. Egy jelölt akkor elég jó, ha a csillapítás nélküli futáshoz képest a Találat@10-ben legfeljebb 2 szondával marad el a szó szerintieken és 1-gyel a kérdéseken, és a 0–30 napos sorban nem rosszabb a mai alapértéknél.
3. Az elég jók közül azt javaslom, amelyik a legtöbbet tart meg a korból (a legalacsonyabb padló vagy a legnagyobb súly). A „mi a legfrissebb” jellegű kérdéseket a próba nem méri, ezért a kort nem veszem ki jobban, mint amennyit a mérés indokol.
4. A javasoltat egyszer futtatom a félretett részen, és azt a számot is leírom.
5. Az `exact` és az `off` viszonyítási pont, nem javaslat: az `exact` a szó szerinti szondákra van szabva, az `off` a felső korlát.

**Jóslat.**
- A `floor:0.9` és a `floor:0.95` elég jó lesz mindkét szondafajtán. A `floor:0.8` a szó szerinti szondák 91–365 napos sorában 90% fölötti Találat@10-et ad.
- A `bonus:0.25` nagyjából a `floor:0.9` számait hozza.
- Az `exact` a szó szerinti szondákon az `off` közelében lesz, a kérdéseken a mai alapérték és az `off` között.
- Nem tudom: melyik jelölt tartja meg legjobban az első helyet, és hogy a `rank` másképp viselkedik-e, mint a `bonus`.

**Varrat.** Helyben az `npm test` a pontozófüggvényen (kész). A szerveren a felidézés-próba: előbb az alapérték a mai kérdésfutás számait adja-e vissza (25,4 / 47,5 / 74,6), aztán a jelöltek a hangolható részen.

**Nyitott kérdések Robinak, a javaslatommal.**
1. **Mi a csillapítás célja?** Javaslat: a kor csak a közel egyforma erősségű találatok között döntsön; ami jobban egyezik, az legyen elöl, akármilyen régi. Ez a 3. elvből következik, de kimondani neked kell, mert a 7.3 szerződés szövege lesz.
2. **Kellenek-e a kérdésszerű szondák a választás előtt?** Javaslat: igen, különben a szó szerinti próbára hangolnánk.
3. **Mehet-e az 1. szelet átnézés nélkül?** Javaslat: igen, mert az alapérték nem változik; az átnézés a 4. szelet előtt jön.

## AGENTS.md-méretkapu — terv

**Állapot:** Robi az (a) lehetőséget választotta (2026-11-23: „Kapu most”). Az 1. szelet kész, commitolva és pusholva (2026-11-23, Robi go-jával). A 2. és a 3. szelet is kész, commitolva és pusholva (2026-11-23, Robi go-jával). A 4. szelet a 2. munkával jön.
**Kérte:** a Learning session (2026-11-23), Robi nevében; szerinte Robi azt mondta: „Igen, szólj nekik”. A go-t Robi ebben a sessionben adta.

**Miért.** A Learning session és a bizi-repó hookja szerint a Codex a projekt `AGENTS.md`-jét 32 768 bájtig olvassa, a többit csendben levágja. A helyi Codex-beállításban a határ nincs felülírva. **Ellenőrizve 2026-11-23-án a helyi Codex bináris szövegeiben** (codex-cli 0.171.0-alpha.13), a Learning session jelzése után magam is megnéztem: szerepel benne a `project_doc_max_bytes = 32768`, a „project doc exceeds remaining budget; truncating” üzenet, és az, hogy a keret csak a projektfájlokra vonatkozik (a globális szabályfájl nem számít bele). A Learning session szerint a keret a repó gyökerétől a munkamappáig talált összes `AGENTS.md`-re közös; ebben a repóban ma egy ilyen fájl van, és az `npm test` a fájlok összegét méri.

**Mérés (2026-11-23).**
- Az `AGENTS.md` ma 27 471 bájt. A mai doksijavítások előtt 26 662 volt, tehát a bizi 26 000-es küszöbét már tegnap is meghaladta.
- A levágásig 5 297 bájt van hátra. **A levágás a fájl végét érné, és ott a „Deploy” szakasz áll** (3 376 bájt): az ssh-jóváhagyás és a „soha `pm2 stop all`” szabálya.
- A legnagyobb szakaszok: „MCP tools” 4 968, „Deploy” 3 376, „Architecture” 2 928, „Retrieval routing” 2 242, „Key patterns” 2 048 bájt.
- Ebben a klónban nincs hook: sem `core.hooksPath`, sem `.githooks`, sem husky. A beállítás tehát semmit nem kapcsol ki.
- Minta: a bizi `.githooks/pre-commit` fájlja (csak olvastam). Csak akkor fut, ha az `AGENTS.md` benne van a commitban, és a stage-elt változatot méri. A bizi `AGENTS.md`-je 25 979 bájt, és az elején egy „Méret” sor mondja ki a szabályt.

**Érint:** az `AGENTS.md` (a szabályforrás) és a commit folyamata ebben a klónban. Szomszéd: a 2. munka 4. szelete ugyanebbe a `.githooks/pre-commit` fájlba teszi a publikus repó ellenőrzését.

**Ajtó:** kétirányú. Egy hookfájl és egy helyi git-beállítás; a futó szervert nem érinti.

**Robi döntése előbb: vágás vagy magasabb küszöb.**
- **(a) Kapu most 28 000 bájttal, utána vágás, a végén 26 000. Ezt javasoltam, és ezt választotta Robi (2026-11-23).** A kapu tíz sor, és azonnal megállítja a csendes növekedést; a mai mérethez 529 bájt mozgástér marad. A vágás gondosabb munka, saját szeletben megy, és amikor kész, a küszöb lemegy a bizi 26 000-ére.
- **(b) Előbb vágás 26 000 alá, utána kapu 26 000-rel,** ahogy a biziben. A kapu addig nincs, amíg a vágás el nem készül.
- **(c) Tartósan magasabb küszöb (például 30 000), vágás nélkül.** Nem javaslom: 2 768 bájtra maradna a levágástól, és a következő munkák (2–7.) mind írnak a fájlba.

**Szeletek.**
- [x] **1. A kapu.** `.githooks/pre-commit` a bizi mintájára, 28 000 bájtos küszöbbel; ebben a klónban a `core.hooksPath` a `.githooks` mappára mutat. Az `AGENTS.md` elején egy „Size” sor mondja ki a szabályt; ezzel a fájl 27 784 bájt, a küszöbig 216 bájt maradt.
  - **Próba (2026-11-23, eldobható klónban, a közös munkafán kívül), négy eset, mind a jóslat szerint:** a mai fájl commitja átmegy; 28 384 bájtnál a commit megáll; `AGENTS.md` nélküli commit átmegy akkor is, ha a munkafában a fájl túl nagy; a pathspec-commit ugyanúgy megáll.
  - **Következmény:** a 216 bájt gyakorlatilag azt jelenti, hogy az `AGENTS.md`-be a vágásig nem fér új szabály. A 2. szeletnek ezért a 2. munka lezárása előtt kell megtörténnie.
- [x] **2. A vágás.** **Alkalmazva 2026-11-23-án, Robi jóváhagyásával: 27 784 → 24 761 bájt.** A „Deploy” szakasz bájtra azonos maradt, és 22 kulcsszabály szövegét egyenként visszakerestem az új fájlban. A vágás közben hat állítást a kódhoz igazítottam: a collection neve, az MCP állapot nélküli kezelője, a kész spider, a félrevezető token-script sor, a bump-példák számai és a Qdrant indítása. Az eredeti terv: tételes javaslat diffként, Robi jóváhagyására: minden kivett mondat mellett ott áll, hol él tovább a tény (a kódban, a CHANGELOG-ban vagy a szemantikai modellben). Szabály nem vész el. Jelöltek: az „MCP tools” szakasz verziótörténete és leltár jellegű sorai; a ma hosszabbra írt „Meaning before code” és „Capture pipeline” sorok tömörítése.
- [x] **3. A küszöb 26 000-re** (2026-11-23): a hookban és a „Size” sorban, a vágással egy változtatásban. A hook a vágott fájlt (24 761 bájt) átengedi; a küszöbig 1 239 bájt maradt.
- [x] **4. Második háló a 2. munkában:** ugyanez a mérés az `npm test`-ben is, mert a hook klónonként kapcsolódik be, a teszt mindenhol fut. A biziben ezt az `npm run lint` végzi. **Kész (2026-11-23):** `tests/agents-size.test.mjs`; a küszöböt a hookból olvassa, így egy helyen él.

**Jóslat.** Az 1. szelet után egy `AGENTS.md`-t növelő commit 28 000 bájt fölött megáll; minden más commit változatlanul megy. A 2. szelet után a fájl 26 000 bájt alatt van, és ugyanazokat a szabályokat tartalmazza. Nem tudom: mennyi vágható ki úgy, hogy szabály ne vesszen el; ezt a tételes javaslat mutatja meg.

**Hosszabb távon:** a leltár jellegű szakaszok (eszközök, útvonalak, cronok) a generált kódleltárba valók (11. döntés, a modell elfogadása után). Akkor az `AGENTS.md`-ben csak a szabály és a buktató marad.

## Amit közben találtam, és nem javítottam

- `server/routes/capture.js` 80. sor: a komment még 0,85-ös alapértéket ír; a kód 0,97.
- A `scripts/contradiction-probe.js` fejléce szintén 0,85-ös befogadási küszöböt említ.
- A `capture_thought` MCP-eszköz `conflict_threshold` paraméterének leírása is 0,85-öt mond. Kódváltozás lenne, két regisztrációban; a 2. vagy a 6. munkával érdemes javítani.

---

