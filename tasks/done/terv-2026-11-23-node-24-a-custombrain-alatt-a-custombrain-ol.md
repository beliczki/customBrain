# Terv 2026-11-23 — Node 24 a customBrain alatt (a customBrain oldala)

**Lezárva 2026-12-29:** a 2. és a 3. szelet eredménye a `node-24-closeout.md`-ben van. Az alábbi állapot a 2026-11-23-i.
**Állapot:** a felmérés kész, az igények átadva az MM6 státusz-sessionnek. A repó-oldali lépések Robi jóváhagyására várnak. Semmi nincs telepítve, pm2-höz és crontabhoz nem nyúltam, deploy nem volt.
**Kérte:** a Head of Dev session (2026-11-23, két üzenetben), a Head of Security aznapi, csak olvasó szondája alapján. Ezek másik session jelzései, nem Robi go-ja. A boxon futtatott két olvasó parancsot Robi hagyta jóvá ebben a sessionben.
**Hatókör:** a Head of Dev második üzenete szerint Robi úgy döntött, hogy a Node cseréjét az app-sessionök hajtják végre, és a Box B-n a messagingmatrix6 státusz-session kapta a feladatot, egy közös lépésben az öt appra. Ezt a döntést nem én olvastam, a Head of Dev közölte. A terv ezért a customBrain oldalára szűkül: mit igényel az app, mit kell a csere után ellenőrizni rajta, és mi változzon a repóban. A Box B tervezett újraindítása előtt innen nem ment deploy és pm2-lépés. A Head of Dev 2026-11-23-i harmadik üzenete szerint az újraindítás megtörtént (11:21 UTC), ezért ez a kérés megszűnt; a boxon továbbra is minden csak Robi go-jára változik.
**Miért:** a customBraint futtató gép (Box B) rendszer-Node-ja 20.20.2. A 20-as ág támogatása 2026-04-30-án lejárt, a 24-esé 2028-04-30-ig tart (a SecAudit 2026-09-06-i terve szerint, amely a nodejs.org-ra hivatkozik). A szonda szerint a többi gép appjai 24.22.3-on futnak.

## Források

- `~/.agents/standards/dependencies.md`, elolvasva. Három szabálya vág ide: tiszta munkafa nélkül nincs frissítés; a runtime-ot egymás mellé kell telepíteni; a kockázatot hordozó appot kell előbb átvinni, saját próbával.
- A szonda jegyzete (2026-11-23 09:48 UTC), a repón kívül.
- A SecAudit `node24-migration.md` fájlja (2026-09-06): egy másik gépen ugyanez a váltás végigment. Két tanulsága ide is szól, de ezen a gépen nincs kipróbálva: a meglévő telepítés újraépítés nélkül futott Node 24-en; és a pm2 `interpreter` beállítása cluster módban hatástalan, csak fork módban él.
- `~/.agents/infra-map.md`, a „Box B” rész. A gép tényei oda valók, ebbe a fájlba nem írom le őket.
- A szemantikai modell 2026-11-23-i tervezete: az alkotórészek közül a „Felületek”, a „Befogadás” cronjai és a „Tükör és mentés” fut ezen a Node-on. Műveleti szerződés és szabály nem változik.

## Érint

A futtatókörnyezet, nem a kód: a pm2 `custombrain` folyamata, a hét cron-sor és a `graph-worker` szál. Szomszédok ugyanazon a Node-on és ugyanazon a pm2-démonon: az MM6 két appja és a régi MM két szervere. A Qdrant konténerben fut, a váltás nem érinti.

## Amit megnéztem a Macen (2026-11-23, Node v24.13.1)

| Mit | Eredmény |
|---|---|
| A saját kód szintaxisa | 109 fájl (`server/`, `agent/`, `cron/`, `scripts/`), 0 hiba |
| A Node 20 és 24 között megszűnt vagy megváltozott API-k a saját kódban (import assertion, `url.parse`, `util.is*`, `new Buffer`, rekurzív `fs.rmdir`, régi `crypto`, kísérleti kapcsolók) | nincs találat; a kód kilenc beépített modult használ |
| `engines` mező, `.nvmrc` | egyik `package.json`-ban sincs; `.nvmrc` nincs |
| Csomagok betöltése Node 24-en | express, cors, dotenv, zod, az MCP SDK (szerver, HTTP- és stdio-transport), a Qdrant-kliens, googleapis, snowball-stemmers betölt; egy MCP-eszköz regisztrációja zod-sémával lefut; a `collections.js` és az `ontology.js` betölt és válaszol |
| `graphology`, `graphology-communities-louvain` | **nem tudtam kipróbálni:** a Macen nincsenek telepítve. A csere utáni ellenőrzés 8. pontja fedi le |
| Kliens | a `vite build` Node 24-en lefut (Vite 6.4.1); a kimenet a scratchpadbe ment. A kliens eddig is a Macen épült, tehát már ma Node 24-en készül |
| A beépített `fetch` | a saját kód 20 helyen, 11 fájlban hívja; a Node 24.13.1 beépített undicija 7.18.2 |

## Amit megnéztem a boxon (2026-11-23, két csak olvasó parancs, Robi jóváhagyásával)

| Mit | Eredmény |
|---|---|
| Node | 20.20.2, egyetlen példány. Nincs egymás mellé telepített másik Node, és verziókezelő sincs |
| pm2 | 6.0.13. Mind a hat folyamat (a `custombrain`, az MM6 két appja, a régi MM két szervere és a pm2-logrotate) **fork módban, egy példányban** fut, interpreter-beállítás nélkül. A `custombrain` és a pm2-démon tényleges binárisa a rendszer-Node |
| Cron | mind a hét customBrain-sor teljes útvonallal a rendszer-Node-ot hívja |
| Kint lévő kód | `bfd6303` (0.78.0). Módosított követett fájl nincs; 37 nem követett bejegyzés van (az első tíz régi kliens-build másolata és egy régi staging-mappa) |
| Telepített csomagok | express 4.22.1, zod 3.25.76, MCP SDK 1.27.1, Qdrant-kliens 1.17.0, googleapis 144.0.0, graphology 0.26.0, graphology-communities-louvain 2.0.2, snowball-stemmers 0.6.0, cors 2.8.6, dotenv 16.6.1 (szerver) és 17.4.0 (gyökér) |
| Natív modul | **nincs:** a két `node_modules`-ban egyetlen `.node` fájl sincs. A box két lockfile-jában (gyökér: 52 csomag, 2026-04-18-i; szerver: 162 csomag, 2026-07-11-i) nincs telepítő scriptes, platformfüggő vagy felső Node-korlátos csomag |
| Hálózat | a Node 20.20.2 beépített undicija 6.24.1. A Qdrant-kliens saját undici-másolata szintén 6.24.1, és az a csere után is marad |
| Memória | 3819 MB, ebből a méréskor 2342 MB volt elérhető |

## Három lelet

1. **Egyetlen lockfile sincs a gitben.** A `.gitignore` 6. sora minden `package-lock.json`-t kizár. A box lockfile-jai hónaposak, a Macé 2026-05-17-i, és a `graphology`-t nem ismeri. Egy `npm install` a boxon ezért mást telepíthet, mint ami ma fut.
2. **A `Dockerfile` a kód olvasása szerint nem tud elindulni** (nem futtattam). Csak a `server/` és a `scripts/` mappát másolja be, a `server/mcp.js` viszont az `agent/register.js`-t importálja. A `docker-compose.yml` `server` szolgáltatása erre épül (`build: .`). A README 43. és az `AGENTS.md` 50. sora sima `docker compose up -d`-t ír, ami ezt a szolgáltatást is elindítaná. Élesben a szervert a pm2 futtatja; a compose-ból csak a Qdrant megy.
3. **A `custombrain` fork módban fut,** ezért egyedül is átállítható lenne egy egymás mellé telepített Node-ra. A cronok és a pm2 ma ugyanazt a rendszer-Node-ot használják, és a pm2-démon közös a másik négy appal.

## Mit igényel a customBrain a Node 24-hez

- **Újraépítés és `npm install` nem kell.** A szerver tiszta JavaScript, natív modul nincs. A kliens a Macen épül, már ma is Node 24-en.
- **A csere közben senki ne futtasson `npm install`-t a repó mappájában** (lásd az 1. leletet).
- **Újraindítás kell,** a Deploy szakasz sorrendjében: a `custombrain` leállítása, a 3000-es port felszabadítása, indítás. Ha a pm2-démon egésze indul újra, utána ugyanúgy ellenőrizni kell, hogy a portot a pm2 által követett folyamat tartja.
- **A cron-sorokhoz nem kell nyúlni, ha a rendszer-Node helyben cserélődik:** a következő futás már az új Node-on megy. Ha a Node 24 a régi mellé kerül, a hét sort át kell írni, a végén pedig vissza.
- **Kanárinak is alkalmas:** fork módban fut, ezért `interpreter` beállítással egyedül is átvihető, ha a közös terv ezt kéri. Ezt felajánlottam az MM6 sessionnek; a döntés az övék és Robié.
- **Ami alatta változik:** a beépített `fetch` undicija 6-osról 7-esre lép. Ezzel hívja a kód a Gemini-embeddinget, az Anthropic-metadatát, a Firefliest és a többi külső szolgáltatást. A Qdrant felé menő hívásokat ez nem érinti.

## Mit kell a csere után ellenőrizni a customBrainen

A boxon, a közös lépés részeként (az MM6 session):
1. a `custombrain` tényleges binárisa a `/proc/<pid>/exe` alapján az új Node, és a pm2 ugyanazt a pid-et követi, amelyik a 3000-es portot tartja;
2. a pm2 hibanaplójában az indulás után nincs új hiba; a figyelmeztetéseket fel kell jegyezni;
3. tíz percen belül lefut a `gmail-intake` és a `backfill-chunks`, a naplójuk hibátlan;
4. egy órán belül az `export` és az `agenda-sync`; másnap reggel a `qdrant-backup` és a `repos-status`;
5. a végén `pm2 save`, hogy az új állapot legyen elmentve.

Innen, a brain MCP-n át (ez a session, szerverbelépés nélkül):
6. `brain_stats`: a szerver és a Qdrant válaszol;
7. egy `search`: lefut az embedding-hívás és a hibrid keresés;
8. egy `map` és egy `spider`: felépül a gráf (worker szál és Louvain), a csomag szekciói megjönnek;
9. az első befogadás a csere után (levél vagy session-riport) címmel és metadatával érkezik meg.

**Megfigyelés 48 óra:** hibanapló, újraindulás-számláló, a cronok naplói, a reggeli mentés.

## Jóslat

- A szerver Node 24 alatt újraépítés és `npm install` nélkül elindul.
- A cron-sorok maguktól átállnak, ha a rendszer-Node helyben cserélődik.
- Változatlan marad: az MCP-eszközök, a HTTP-válaszok, a verzió (0.78.0), a tár tartalma.
- Változhat: a beépített `fetch` hibáinak szövege és időzítése a külső hívásoknál; a naplóban új figyelmeztetések.
- Nem tudom: hogyan viselkedik Node 24-en a `graphology` két csomagja; és hogy a `graph-worker` szál utáni első Qdrant-hívás ugyanúgy megy-e.

## Szeletek (ami ebből ezé a sessioné)

- [x] **0. Csak olvasó felmérés a boxon** (2026-11-23, Robi jóváhagyásával, két parancs).
- [x] **1. Átadás az MM6 státusz-sessionnek** (2026-11-23): igények, mérések, ellenőrzőlista. A gép szintű részletek a közös jegyzetmappában vannak: `custombrain-node24-igenyek-2026-11-23.md`. **Az MM6 session visszaigazolta (2026-11-23):** az igények bekerültek a közös tervébe. Eszerint a customBrain a helyben cserélt rendszer-Node-dal megy át, a cron-sorokhoz nem nyúlnak, a kanári opcionális (Robi dönt), a customBrain mappájában nem fut `npm install`, a pm2 frissítése után jön a pid-ellenőrzés és az ellenőrzőlista, és a csere után szólnak. Egyik lépés sem indult el: mind Robi go-jára vár, a Box B újraindítása után.
- [x] **2. A csere után az MCP-oldali ellenőrzés** (6–9. pont), és az eredmény rögzítése ide.
- [x] **3. Lezárás a repóban, Robi go-jával:** `"engines": { "node": ">=24" }` a három `package.json`-ba; a `DEPLOYMENT.md` crontab-mintája, ha a sorok változtak; az `AGENTS.md` Deploy szakaszába a Node-ellenőrzés; CHANGELOG; javasolt verzió: patch. A `Dockerfile` és a lockfile a lenti döntések szerint.

## A `Dockerfile` sorsa

- **(a) Törlés, a compose `server` szolgáltatásával együtt. Ezt javaslom.** Élesben nem fut, a kód szerint el sem indul, és egy biztonsági szonda joggal jelzi benne a lejárt Node 20-at. A `docker-compose.yml`-ben a Qdrant marad, és a README sora ettől lesz igaz. Kétirányú ajtó.
- **(b) Csak a verzió átírása `node:24-alpine`-ra.** A szonda jelzése eltűnik, de a fájl továbbra sem indul el, és azt sugallja, hogy van konténeres telepítés.
- **(c) Megjavítani:** `agent/`, kliens, gyökér-függőségek, Node 24. Új telepítési út, amit senki nem kért, és amit karban kell tartani.
- Mellékszál: a compose a Qdrantot `:latest` címkével húzza, verzió nélkül. Nem ennek a tervnek a része, de ugyanaz a fajta kockázat.

## Mechanizmus a kis javítás mellé

- **Mechanizmus:** a repó sehol nem mondja ki, milyen Node kell neki, és semmi nem ellenőrzi.
- **Testvérhiba:** ugyanígy maradt észrevétlen a `Dockerfile` Node 20-a és az, hogy a fájl nem indul el.
- **Hova kerül:** az `engines` mező (3. szelet) és egy próba a 2. munka tesztfuttatójában: az `engines` megvan, és ha van `Dockerfile`, a Node-főverziója egyezik vele.
- **Külön döntés, új mező:** a `/stats` adja vissza a futó Node verzióját is. Akkor a felület és bármelyik agent látja, min fut a brain.

## Lockfile

Javaslom, hogy a `server/` és a `client/` lockfile-ja kerüljön a gitbe, és a gyökéré is. A boxon futó állapotból kell kiindulni, nem a Mac májusi fájljából. Külön szelet, a Node-váltás előtt vagy után, de nem közben.

## Ami Robi döntése

1. A `Dockerfile` sorsa: (a), (b) vagy (c).
2. Lockfile a gitbe: igen vagy nem.
3. A Node-verzió a `/stats` válaszában: igen vagy nem.

A gépszintű kérdések (ki és mikor cserél, mi lesz a régi MM két szerverével) a közös tervhez tartoznak, az MM6 sessionben.

**Átnézés:** a gépszintű csere átnézése a közös tervé. A repó-oldali lépések (az `engines` mező, a `Dockerfile` törlése, dokumentumok) kicsik és kétirányúak, külön átnézést nem kérnek.

---

