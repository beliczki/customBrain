# Terv 2026-10-09 — döntések lezárása, csonkolásmentesség, 11. fejezet mérése, Files-ontológia, gráfbejárás

Sorrend szándékos: a mérés (3) a gráfbővítés **előtt** fut, különben nincs baseline, amihez a bejárásos lekérdezést hasonlítani lehet.

## 1. Nyitott döntések lezárása (csak dokumentáció)
- [x] **Grok token:** DÖNTÖTT (2026-10-09): korlátlan marad, mert ő kutat. Nincs változtatás, csak a ROADMAP-ban lezárjuk.
- [x] **Az 5 levágott Gmail-szál:** elavult, nem húzzuk újra. ROADMAP-ban lezárva.

## 2. Csonkolásmentesség a jövőben
Mért tény a kódból: a 0.42.0 a 6000-es vágást megszüntette, de maradt még három vágási pont.
- **(a) Rejtett vágás, ez a fő ügy.** Minden 1500 karakternél hosszabb levelet egy Haiku „kivonatoló” ír át, és **ez az átírt szöveg tárolódik** (`agent/tools/gmail-clean.js:131`). A kimenet legfeljebb `max_tokens: 4096`, és a kód nem nézi a `stop_reason`-t, így hosszú szálnál a vége csendben elvész. Emellett a modell szövege a forrás helyére kerül; ez a tanulmány I5-ös pontja.
- **(b)** A Fireflies 180k-nál log nélkül vág (`server/routes/fireflies-webhook.js:63`). A Gmail-cron ugyanitt már hangosan logol.
- **(c)** A `get_gmail_threads` élő MCP-olvasás 10 000 karakternél vág (`agent/tools/gmail.js:127`). Ez csak az agentnek adott nézet, a tárolást nem érinti.

Két javítás jöhet szóba:
- **Kicsi:** `stop_reason === 'max_tokens'` esetén a determinisztikus, regexszel tisztított szöveget tároljuk.
- **Alapos, ezt javaslom:** a Haiku ne állítson elő tárolt szöveget. Mindig a regexes, deduplikált **eredeti** szöveg tárolódik. A Haiku legfeljebb azt dönti el, hogy van-e érdemi tartalom (`__NO_CONTENT__`). Ez egyszerre zárja ki a vágást, a parafrázist és a kihagyást. Ára: hosszabb tárolt levelek. Ezt a chunkolás kezeli, mert pont erre való (recall).
- [x] (a) DÖNTÖTT: alapos változat. Haiku = csak tartalom/nincs-tartalom verdikt (`max_tokens: 16`), a tárolt szöveg mindig a dedup+regex kimenet; váratlan verdikt hibát dob → a 0.42.0 retry-listájára kerül. Hamis Anthropic-teszt 7/7 PASS (86k karakteres szál végig megmarad)
- [x] (b) hangos log, a Gmail mintájára
- [x] (c) DÖNTÖTT: lapozás. `get_gmail_threads` `thread_id`+`from_line`/`max_lines`, a válaszban `body_slice` (a `get_thought` mintája); a lapozás teszten pontosan visszaadja a teljes szöveget
- [x] Élesítve: 0.45.0, 2026-10-09, `/stats` → `0.45.0`. Éles próbafutás mentés nélkül a 3 leghosszabb tárolt Gmail-szálon, az új tisztítóval:

  | Szál | Tárolt (régi Haiku-átírás) | Új (determinisztikus) |
  |---|---|---|
  | Humanody — ConfAI rendszer fejlesztés | 16 759 | 63 559 |
  | Koordináció vs szubsztrát vita | 11 081 | 23 537 |
  | ERSTE Market — Vagyonkezelés kampány bannerek | 10 642 | 72 980 |

  A régi út tehát a tartalom **50–85%-át** elhagyta ezeken a szálakon. A legújabb üzenet egyedi blokkja mindhárom esetben benne van a végső szövegben. Két esetben a legfrissebb üzenet csak köszönés plusz aláírás volt, ezt a dedup jogosan összevonta. A régi, rövidített szálak a következő frissülésükkor (új levél a szálban) teljes szöveget kapnak. Tömeges újrahúzás nem történt; külön döntés, kell-e.
- [x] **(d) Testvérhiba a chunkolásban, 2026-10-09-én találtam.** A `reprocess-v2.js` a Sonnettel `max_tokens: 16384` mellett **újraíratja az eredeti szöveget** `content_chunks`-ként. A `_stop_reason`-t sehol nem nézi az éles út (csak a prototípus-script). A tárolt szöveg teljes marad, de a hosszú gondolatok (Fireflies, és most már a hosszú Gmail) **vége nem kap chunk-vektort**, tehát kereséssel nem található meg. Ez ugyanaz a mechanizmus: a modell a forrást írja újra, plafon alatt.
  - **MÉRVE, 2026-10-09, csak olvasva, `thoughts_v2`, lapozva:**
    - 626 szülő, ebből 436 hosszabb 1500 karakternél.
    - **47 hosszú gondolatnak egyáltalán nincs content-chunkja.**
    - A chunkos 389-ből 156-nál az utolsó 300 karakter nincs benne szó szerint egyetlen chunkban sem. Forrás szerint: Fireflies 104/128, YouTube 28/70, manuális 14/73, Gmail 9/99.
    - A chunk/szöveg hossz-arány mediánja: 1,5–10k → 0,54; 10–30k → 0,58; 30–60k → 0,29; 60k felett → 0,20.
  - **Pontosítás, második mérés:** ez **nem** a végén vágás. A content-chunkok 74%-a (1629/2214) szó szerint kezdődik a szülőben, és ahol az utolsó chunk szó szerint megtalálható, ott a szöveg végéig ér (medián 1,00). Az utóbbi 46 chunkolási hívásból (ledger, 0.44.0 óta) egyik sem érte el a plafont (max 11 525 / 16 384 kimeneti token).
  - **A valódi mechanizmus a tömörítés.** A Sonnet a hosszú szöveget 2–10 chunkba *összevonja*. Egy 100 000 karakteres átiratnak így csak ~10–20%-a kerül szó szerint chunk-vektorba, a szülő dense és BM25 vektora pedig az *összefoglalóból* készül (`chunking.js`, `mainSparse = sparseEncodeDoc(summary)`). **A hosszú meetingek szövegének nagy része tehát semmilyen indexben nem kereshető szó szerint.** Ez recall-hiba; memória: a chunkolás célja a recall.
  - Alapos javítás: a Sonnet a határokat adja vissza (horgony vagy offset), a chunk-szöveget pedig determinisztikusan vágjuk az eredetiből. Így 100% a lefedettség, és a határokról továbbra is a Sonnet dönt (memória: LLM-judgment chunking).
    - Nyitott tervezési kérdés: a szó szerinti chunkok hosszabbak lesznek, a Gemini embedding bemeneti korlátja pedig ~2048 token. Hosszú szövegnél ezért több és rövidebb chunk kell, különben az embedding hívás csendben levág. Ezt implementálás előtt ellenőrizni kell, a BM25-öt nem érinti.
    - Utána backfill a 436 hosszú gondolatra, Sonnet-költséggel. Becslés előtte.
  - [x] **0.46.0 — megépítve:** sections + kódos vágás, `stop_reason`-őr, `scripts/rechunk-content.js` (csak tartalom-chunkok, ~$11 becslés 435 thoughtra a ~$60-as teljes reprocess helyett). ~~Döntés: ez a 3-as mérés (baseline) **előtt** vagy **után** jöjjön?~~ Javaslat: a baseline előtt mérjük meg (Hit@10 a hosszú-meeting kérdéseken), és csak utána javítsunk, hogy a hatás kimutatható legyen.
- [x] 3 thoughton élesben újrachunkolva, ellenőrizve. A 102k-s Humanody-meeting 32 chunkot kapott, a korábban lefedetlen részlet most `bm25_exact` 1. találat. A promptba minimum szakaszméret került: egy 6k-s levélből 24 helyett 7 chunk lett.
- [x] **Teljes újrachunkolás lefutott (2026-10-09, 0.47.1, Haiku 5.5 low): 421/421 OK, 0 hiba, 427 hívás, 3,80M input + 72k output token ≈ $0,42.**
  - Utómérés ugyanazzal a scripttel: 441 hosszú gondolat, chunk nélküli 0 (korábban 47), olyan, amelynek a vége egyetlen chunkban sincs benne: **0 (korábban 156; Fireflies 0/139, korábban 104/128)**.
  - A chunk/szöveg hossz-arány mediánja 60k felett 0,20 → 0,95. Az 1-nél kisebb arány oka, hogy a tárolt szövegben az összefoglaló is benne van.
- [x] Reprocess modell-A/B: marad Sonnet 5.5 medium. A Haiku low hibázott a személyek kanonizálásán és a projektcímkézésen, a Haiku high hosszú átiraton 1–2 percig futott.
- [x] (0.47.2) Névszűrő: ékezet- és sorrendfüggetlen egyezés (pl. „Kun Miklos” ↔ „Miklós Kun”). A Haiku-tesztben emiatt esett ki egy valódi résztvevő.
- [x] **0.48.0:** a `search_brain` 8000 karakter felett összefoglalót + passzoló chunkot + `text_omitted` lapozási mutatót ad. ~~ÚJ LELET:~~ a `search_brain` a találat TELJES szövegét adta vissza. limit=2 → 121 000 karakter, mert egy 107k-s átirat teljes egészében jön. A válaszban a `matched_chunk_text` már benne van. Javaslat: a teljes szöveg helyett összefoglaló + illeszkedő chunk, a többi a `get_thought` `from_line` lapozással. (Spec 5.2, korlátos kimenet.)
- [ ] **Mellékmegfigyelés a 3-as méréshez:** a mai manuális capture-ök `total` ideje 33–43 másodperc, ebből `vault_ctx` 25–40 másodperc (pm2-log). A 11. fejezet célja: ack p95 ≤ 1 s. Ez lesz a mérés egyik első tétele.

> **DÖNTÖTT 2026-10-09: a 3-as mérés FÉLRETÉVE** (Robi: „bonyi, lassú”). Építünk, Robi használat közben jelzi a problémákat, és a kész felületet teszteli. A kérdésbank-tervezetek a `tasks/evaluator/` alatt maradnak, ha később kellenek. Új sorrend: 2(d) chunk-javítás → 6 stateless MCP → 4 Files-katalógus → 5a–5c gráf → 5f /dream.

## 2e. Gmail-tisztítás — ✅ 0.47.3 (2026-10-09)
- [x] Levelenként csak az új tartalom marad (vágás az első válasz-fejlécnél; a továbbított és inline válaszos levelek egészben maradnak), a linkeket a kód tisztítja, a To/Cc listák törlődnek. 8 éles szálon a szemét kb. 52–61%-ról kb. 2%-ra esett.
- [x] **DÖNTÖTT 2026-10-10 (Robi): nincs újrahúzás** — csak szemetelne; az utolsó ~2 hónap levelei elegendők, és előre nézve az új tisztító fut. Eredeti kérdés: a meglévő ~109 Gmail-szál újrahúzása az új tisztítóval. Ma a régiek Haiku-átírt, rövidített szöveget hordoznak. Költség: Haiku-osztályozás + embedding + Sonnet reprocess szálanként.

## 7. Repo- és agent-session-logok a brainbe (Robi kérése, 2026-10-09) — az (a) rész kész, a többi lásd a döntést
Cél: mit csinált az agent, miről beszélgettünk, mit mondott, milyen roadmap-task született — Claude Code és Codex sessionökből is —, és mindez a brain-ontológiában legyen (repo → session → task → döntés).
**Döntés (Robi, 2026-11-23):** a session-riport a session-naplók hivatalos formája, az (a) rész ezzel kész. Az ontológia-rész (a lenti második jelölőnégyzet) a séma-szerződéshez (5a) tartozik. A (b), a nyers transcriptek betöltése elmarad, vele az első és a harmadik jelölőnégyzet is. A (c), a git-idővonal nincs eldöntve.
- **Visszakérdezés (globális szabály: új capture-út):** mi a legolcsóbb, ami a 80%-ot hozza?
  - (a) Session-végi összefoglaló: egy Claude Code `SessionEnd`/`Stop` hook vagy szokás, ami `capture_thought`-tal elmenti, mit csinált a session. Új tárolás nem kell.
  - (b) A nyers transcriptek (`~/.claude/projects/*/…jsonl`, Codex sessionök) teljes betöltése. Nagy, zajos, és titkokat is tartalmazhat.
  - (c) A git log + CHANGELOG + ROADMAP mint repo-idővonal a `Repos/` dossziéhoz kötve.
  Javaslat: (a) + (c), a (b) csak keresési forrásként, szűrve.
- [ ] Források leltára: Claude Code transcript-formátum és -hely, Codex session-hely és -formátum; mennyi és mekkora.
- [ ] Ontológia (5a-hoz): `repo`, `agent_session`, `task`, `decision` csomópont; élek: session → repo, session → task (létrehozta/lezárta), task → ROADMAP-tétel, commit → session.
- [ ] Titokszűrés a betöltés előtt (tokenek, kulcsok a transcriptben).

## 3. A tanulmány 11. fejezetének mérése → `docs/custombrain-meres-2026-10.html`
A brandBrain módszertanát vesszük át (`docs/comparison-question-battery.md`):
- a kérdéssort az eredmények **előtt** lezárjuk;
- osztályzat: helyes / részleges / téves / tartózkodás;
- a hivatkozás minőségét 0–2 skálán pontozzuk;
- minden számot n/N formában, nevezővel közlünk.
- [~] **Kérdésbank-TERVEZET kész (2026-10-09): `tasks/evaluator/ch11-bank-2026-10.yaml`.** 55 új kérdés, seedelt, rétegzett korpuszmintából (nem keresési találatokból), plusz 7 p8.2 és 6 válaszszintű `questions.yaml` kérdés. Ebből 12 hosszú-meeting kérdés olyan részletre, amit ma egyetlen chunk sem fed le (a chunk-javítás előtt/után mérésére), 8 held-out. A rögzítéshez Robi jóváhagyása kell. A tervezett eredeti szöveg: **Kérdésbank** 40–60 kérdéssel, a meglévő 8 p8.2-es és ~14 `questions.yaml`-os kérdésre építve. Kategóriák a fejezet szerint: alias, pontos fájlnév, HU–EN parafrázis, régi döntés, mai állapot, hosszú levél vége, dosszié, vélemény vs. referencia, valóban hiányzó válasz. **Én jelölteket és javasolt helyes ID-ket adok; a helyes választ te hagyod jóvá.** Ez a te munkád, nem tudom kiváltani.
- [x] **1. átnézési kör (2026-10-09), Robi 17/55 után leállt** → `tasks/evaluator/ch11-review-round1-2026-10-09.json`. A tanulság a megjegyzéseiből:
  - (a) A szövegből kiolvasható „tű” kérdés neki értéktelen (old-01).
  - (b) A kérdés kontextus nélkül nem ítélhető meg: melyik projekt/termék, kikkel, hogyan jutottunk ide (lm-02).
  - (c) Az átirat tévedhet. A gold az igazság, nem az elhangzott mondat (lm-01).
  - (d) A féléves anyag már nem mérvadó, a projekt azóta változott (lm-06).
- [ ] **ÚJRATERVEZÉS: két réteg**
  - **A. Automatikus recall-szondák, emberi gold nélkül.** Szó szerinti forrásrészletből generált lekérdezés; a helyes találat maga a forrás-thought, ez gépileg ellenőrizhető. Ez méri a chunk-javítás előtti és utáni Hit@10-et, és Robi idejét nem kéri. Ide kerül a 13 jóváhagyott lm/mail kérdés is.
  - **B. Kontextuális kérdések, Robi-gold, FRISS anyagból** (alapértelmezett ablak: az utolsó ~8 hét). Minden kérdés mellé kontextuscsomag:
    - projekt/termék és szereplők;
    - **akkori állapot** (a kérdés idejének thoughtjai);
    - **mai állapot** (a legfrissebb thoughtok + projekt-dosszié), forrásokkal.
    Robi csak javít, nem nulláról ír. A pontozás azt is nézi, hogy a válasz megkülönbözteti-e az akkorit a maival, és jelzi-e, ha egy forrásállítás téves vagy elavult.
  - A B réteg egyben a gráfbejárás (5. pont) baseline-ja: pont a projekt → szereplők → állapot-idővonal bejárását méri.
- [~] **B réteg, 1. tervezet kész (2026-10-09): `tasks/evaluator/ch11-ctx-draft-2026-10-09.json`, átnézés: az artifact `ctx` gyűjteménye.**
  - 20 friss mondat (2026-08-14 után): ERSTE termékenként 7 (Számlák, SZK, Vállalkozók, Hitelkártya, Market, Hitelek, Bird), plus ConfAI 3, Bizi 1, RMT OT 2, Humanody 2, ParlamentAI 1, Telekom 1, MM6 1, Nexus 1, és egy „besorolási csapda” (Grok Secretary, rosszul Bizinek címkézve).
  - Gold-mezők: projekt, ügyfél, megszólaló, folyamatlépés, előtte, utána, prioritás, akkor, most. Három folyamat-taxonómia tervezete: ERSTE-kampány, fejlesztés, RMT. Robi javítja.
  - **Mellékleletek a gráfbővítéshez:**
    - (1) Hibás projektcímkék: a Grok Secretary naptár-thoughtok „Bizi”-ként vannak címkézve.
    - (2) Az `effective_date` sok Gmail-thoughtnál a mentés vagy frissítés napja, nem az eseményé (pl. júniusi brief szept. 24-i dátummal), ezért ma az előtte/utána sorrend sem megbízható.
    - (3) Folyamatlépés és prioritás egyáltalán nincs a modellben. Ezek a 5a-séma kötelező új elemei: `process`/`step` típus és `priority` mező.
- [x] **B réteg, 2. átnézési kör (2026-10-19): 20/20 kész** → `tasks/evaluator/ch11-review-round2-2026-10-19.json`.
  - Eredmény: 11 jóváhagyott (01–04, 10–15, 18), 9 elvetett (05–09, 16, 17, 19, 20).
  - **Az „elvetve” itt azt jelenti, hogy a javaslatom volt rossz.** A mondat használható, a helyes adat a `note`-ban van.
  - A „most” mezők 10-09-iek, mérés előtt frissíteni kell őket.
  - Nyitott kérdés: a 14-es „Elfogadták azóta a rendeletet?” megválaszolatlan maradt.
  - **Sémakövetelmények az 5a-hoz** (Robi megjegyzéseiből; a (3) mellé):
    - (4) **A következő lépés gazdája** (04, 05): nem mindig Robi, lehet Nagy Krisztián vagy Simon Krisztián (WPP). Követni kell, mi Robié és mi másé.
    - (5) **Az ügyfél és a partner külön szerep** (01, 05): az Erste az ügyfél, a WPP Media külső partner (3rd party).
    - (6) **Termékcsalád ≠ célcsoport** (05):
      - A MARKET termékcsalád az Erstén belül (MARKET app, podcast, TBSZ, befektetési termékek), a kéréseit jellemzően Varfi Tamás közvetíti.
      - A „World affluens” célcsoport: a WPP célcsoportban gondolkodik, az Erste termékben.
    - (7) **Egymást fedő szálak** (07): a Bird egy másik szálon Bodis Annával is fut. Látni kell, mely szálak tartoznak össze, és hány szál fut egy témában.
    - (8) **Megszólaló** (06): egy levélnél egy ember, egy szálnál több megszólaló lehet.
    - (9) **Névhasználati szabály** (08): a ConfAI-ban sem a „HINT map”, sem a „hint” szó nem jelenik meg. Ott „jelentéstérkép” a neve; több meetingből derül ki.
    - (10) **Utána-láncok, amiket a brain nem lát:**
      - (04) Minden ERSTE-anyaghoz tartozik egy MessagingMatrix share link és egy Google Slides gyártáskövető dia.
      - (09) Az IH után ConfAI-riportok és a Supabase lejjebb állítása a csúcsterhelés után.
    - (11) **Elemtípus: felderítés vagy eszközmegosztás, nem projektlépés** (18). Ilyen Molnár Zsombor fal.ai-linkje: nincs prioritása, nem ArtAI, legfeljebb az instore videókhoz kapcsolódhat.
    - (12) **Hatás a projektre és eszkaláció** (14). Az OOH-rendelet a projekt jövőjét veszélyezteti, mert ha kikerülnek a megjelenési helyek, kétséges a folytatás.
      - Robi ezt prioritásnak venné: meg kell teremteni az RMT Országtuning digital first jövőjét.
      - Andi Bélánál és Bényei Krisztánál kell előhozni.
      - A brainnek látnia kell, hogy egy külső hír projektkockázat, és kinek kell szólni róla.
    - (13) **Álláspont és hiányzó láncszem** (17). A ParlamentAI-nál a Telekom mindenképp akarja a projektet, a jog nem tudja elkaszálni, a jogi aggályokat kezelni kell, és ezt meg is teszik.
      - A hiányzó láncszem a parlamenti információ.
      - Ennek forrásai: Telex, PR Mária és Labanc László.
      - Kell egy blokkoló vagy függőség mező, a felelőssel.
    - (14) **Távollét és helyettes jegyzetelés** (16). Volt egy meeting, ahol Robi nem volt ott, csak a naptárában szerepelt, és a Fireflies jegyzetelt helyette. A brainnek jelölnie kell, ha Robi nem volt jelen.
      - Visszatérő vállalás: a conviction score gyorsítása és ellenőrzése nem ronthatja a minőséget, és ezt Robinak rendszeresen igazolnia kell.
      - A HINT-map repó todo-ja (a promptok és a modell legyenek a settingsben, hogy más is lássa, mi alapján számol) `repo_doc`-élként kapcsolódjon.
      - Ténybeli javítás: a staging a `hintmap.beliczki.hu`-n futott és fut ma is; az átköltözés a `hintmap.humanody.com`-ra folyamatban van.
    - (15) **Fogalom-dosszié és szintézis** (19). A PMMID darabjai relevánsak, de összképet nem adnak arról, mi ez, mivel jár és mi kerülne a 2. csomagba.
      - Változás: az audience és a topic termék-előtagot kapott (`SZK_aud…`, `SZK_topic…`); innentől a PMMID állandó alapazonosító.
      - Fogalomhoz (definíció + állapot) kell egy saját egység; ez lehet dosszié vagy synthesis.
      - Az állapot a repóból derülne ki.
    - (16) **Torz átirat mint anchor** (20). A „nep” és „azt képzünk gráfokat” érthetetlen, és ezt a gold nem veheti át. Ez az lm-01 tanulsága: a gold az igazság, nem az elhangzott mondat.
      - A háttér: a gráfképzés egy Codex-tanulmány volt arról, hányféle értelmes gráf építhető a brainben fellelhető információkból.
      - Az alapadat Béla Perplexity-kísérleteiből és Barta Attila SharePoint-megosztásából jött; a két forrás csak 10–30%-ban fedi át egymást.
      - Ennek n+1-edik változata a HINT-map jelentéstérkép lehet; itt fedi át a ConfAI-t és a lehetséges brainhasználatot.
      - Az érdekesebb rész a bizonyítékgráf. Ezt érthetőbbé kell tenni.
    - (17) **Fájl- és repótudás kell ezekhez a kérdésekhez** (Robi, 2026-10-19). Több helyes válasz csak egy fájlban vagy egy repóban van meg:
      - 19: a PMMID állapota a MessagingMatrix-repóból;
      - 16: a HINT-map repó todo-ja;
      - 04: a MessagingMatrix share link és a Slides gyártáskövető;
      - 20: a Codex gráftanulmány, Béla Perplexity-anyaga és Barta Attila SharePoint-megosztása.

      Ma a repó-tudás csak `repo_doc` (README, ROADMAP, CLAUDE.md, tasks, docs), a fájloknak pedig csak a katalógussoruk van meg, a tartalmuk nincs.

      Ez a vizuális oldal-pipeline (`docs/vizualis-anyagok-terv-2026-10-16.md`) és a `repo_doc` lefedettségének erős indoka. Mérés előtt és után ezen a 20 kérdésen kell nézni.
- [ ] **Gépi mérések, gold nélkül:**
  - capture ack p95;
  - indexelési idő;
  - keresési p95, hidegen és melegen;
  - változatlan dossziék embeddinghívásai (cél: 0);
  - negatív jogosultsági próbák, közvetlen ID-olvasással is;
  - csonkolási audit;
  - agent-válaszméret (byte/token). Ma élőben láttam: egy `search_brain` limit=8-ra 55 KB-ot adott vissza.
- [ ] **Hit@10 és válaszhelyesség** a lezárt kérdésbankon (`prove-brain.js` bővítése)
- [ ] A hordozhatóság (exportból visszaállított ID/hash egyezés) drága. Javaslom, hogy ezt mintán mérjük, ne teljesen.
- [ ] HTML-tanulmány a `docs/` alá: cél vs. mért, nevezőkkel, a következő döntéssel

## 4. Files-ontológia: hol áll
- **Kész (0.41.0):** kézi `Files/` és `Repos/` dossziék. Kereshetők, és a frontmatterből (`drive_link`, `project`, `direction`, `from`, `date`) már él lehet.
- **Szándékosan nem épült:** csatolmány-pipeline, automatikus Drive `/data`, `/docs` feltérképezés, capture-time prompt-bekötés (`tasks/todo-incremental-export-and-files-kb.md`, 2. fázis).
- Ezen túl nem találtam elkezdett tervet. Ha máshol van (brain TODO-marker vagy másik repó), mutasd meg.
- **DÖNTÖTT (2026-10-09): először csak katalógus.** Utána megbeszéljük, mely fájlokból kell kivonat, és mire kell figyelni (méret, formátum, titkos tartalom, duplikált PDF/PPTX-változatok).
- [x] Leltár, csak olvasva (2026-10-09, helyi Drive-szinkron `~/GoogleDrive` + Gmail connector):
  - **`Docs`: 10 758 fájl, 21 GB.** Ebből `Archive/` 5954, `Csalad/` 2115, `_customBrain/` 996 (a vault), `ME/` 928, `Grafia/` 405, `iroda/` 155. Típus: vcf 3579 + vmg 2241 (telefonmentés), jpg 1711, md 970, pdf 622, png 155, cdr 124, psd 89, xlsx 60, docx 52.
  - **`Data`: 55 535 fájl, 539 GB.** `_archive 2026/` 19 025, `Telekom/` 14 167, `ERSTE HU/` 11 281, `ESRTE SK/` 3167, `_archive/` 3019, `Agaurg/` 2397, `szivesseg/` 711, `ERSTE CZ/` 469, `Beliczki Műhely/` 461, `Proficio/` 417, `Sahar by Attraction/` 298. Archívumok nélkül: png 8975, jpg 6997, url 2631, mp4 1710, svg 1616, psd 942, pdf 435, txt 338, html 333 — túlnyomóan kreatív asset, nem dokumentum.
  - **A My Drive gyökerében** 687 laza fájl: xlsx 257, pptx 209, docx 72, jpg 46, mp4 19, pdf 15 (pl. ConfAI-, ERSTE-, Telekom-, Cordia-anyagok, sok „Copy of …” verzió) — ez a legdokumentumszerűbb réteg.
  - Bizonytalan: a Google-natív fájlok (Docs/Sheets/Slides) a helyi `find`-ban nem jelennek meg külön kiterjesztéssel — a natív dokumentumok száma ebből nem látszik, Drive API-listázás kellene hozzá.
  - **Gmail:** `brain/captured` 181 szálából **142-ben van csatolmány** (1622 üzenet, ~672 MB, 2025-09-09 → 2026-10-09). A `has:attachment` az inline aláíráskép-eket is számolja, így a valódi dokumentum-csatolmányok száma ennél kevesebb. Típus a keresésből nem jön; szálanként `get_thread` vagy szerveroldali Gmail-API-listázás kellene.
  - Következmény a (a)/(b) kérdésre: 66k fájlra az 1 fájl = 1 `.md` (a) nem működik. → (b) katalógusfájl, vagy (a) csak egy szűk, dokumentum-típusú részhalmazra (pptx/docx/xlsx/pdf/md, archívumok és assetek nélkül).
- [x] Katalógus-terv — **DÖNTÖTT (2026-10-09): (b) egy katalógusfájl**, csak dokumentum-típusokra. A terv:
  - **Hol él:** `state/files-catalog.json` a szerveren (a futásidejű JSON-ok helye). Tartalom-kivonat, embedding, Qdrant-írás nincs.
  - **Ki írja:** `scripts/build-files-catalog.js`, egyszeri, kézi futtatás a szerveren (ott van az OAuth-token; `applySettingsToEnv()` a dotenv után). Drive-ot és Gmailt csak olvas; egyetlen fájlt ír. Cron nem kell, amíg nem derül ki, hogy a katalógus elavul.
  - **Drive:** egyetlen, lapozott `files.list` a teljes My Drive-ra (`nextPageToken`-ig, nem mappánként): `trashed=false`, `'me' in owners`, mime ∈ pptx/docx/xlsx/pdf/md + Google Docs/Sheets/Slides. A mappák külön, szintén lapozott listázással jönnek; ezekből áll össze a `path`. Kimarad: `_archive*`, `Archive`, `_customBrain` (a vault, már indexelt), `Colab Notebooks`.
  - **Gmail:** `brain/captured` szálak → üzenetenként a csatolmány-partok (filename + attachmentId). Kimarad: inline part (`Content-ID`/`inline`), és ami nem dokumentum-mime. A szálhoz tartozó thought a `source_id = threadId`-n át köthető.
  - **Rekord:** `id` (`drive:<fileId>` | `gmail:<msgId>:<partId>`), `name`, `source`, `link` (Drive `webViewLink` | Gmail szál-URL), `mime`, `size`, `modified`, `path`, `project`, `direction`, `from`, `thread_id`, `md5`, `variant_group`.
  - **Projekt:** Drive-on a `Data/<ügyfélmappa>` első szintje, a Projects-dossziék nevére és aliasaira illesztve (`resolveAliases`, `server/names.js`). Gmailen a szál thought-jának `projects` mezője. Ha nincs egyezés: `null` — nem találgatunk fájlnévből.
  - **Irány:** csak Gmailen (`from` = én → `delivered`, más → `received`); Drive-on `null`.
  - **Változatok:** `variant_group` = normalizált név (`Copy of `, ` - 13 June, 11:29`-féle időbélyeg, `(1)`, dupla kiterjesztés `.xlsx.xlsx`, `.md.docx` levágva); azonos `md5` = pontos duplikátum. Összevonás nincs, csak csoportazonosító.
  - **Nyitott:** ki olvassa (lent).
- [x] **Olvasó: új `find_files` MCP tool** (Robi döntése, 2026-10-09) — `server/files-catalog.js`, mindkét regisztrációban, scope `brain-read`.
- [x] Katalógus-script megírva (0.51.0): `scripts/build-files-catalog.js`. A tartalom-kivonat ezen a ponton még NEM része. Referencia a brandBrain-ből: `extract.ts`, `page:N`/`slide:N` locatorok, sha256-os dedup.
- [x] Első futtatás a szerveren (2026-10-09 20:50 UTC, ~5 perc): **3355 rekord** — Drive 3095 (5943 dokumentum-fájlból, archívum/vault/Colab nélkül), Gmail 260 csatolmány a 181 szálból. Fajta: pdf 1690, spreadsheet 752, presentation 405, document 331, markdown 177. `state/files-catalog.json` 1,7 MB. `findFiles` a szerveren kipróbálva: „humanody” 10 találat (Meet-jegyzetek, Gmail-csatolmányok, Drive md), a `Copy of Cordia_2024 …` 6 változata egy `variant_group`-ban.
  - Útközben két javítás: Gmail-kvóta 6000 egység/perc/felhasználó → szálak egyenként, 1,5 s-os tempóban; a Qdrant szálanként bezárta a keep-alive socketet → a Gmail-thoughtok projektjei egyetlen lapozott scrollal a ciklus előtt.
  - [ ] `find_files` valós MCP-hívás egy új sessionből (a futó session toollistája az indulás előtti).
- [x] **DÖNTÖTT 2026-10-10 (Robi, másodszor): nem kell minden múltbeli fájlt projekthez kötni.** A modern projekteket a mappastruktúra egyértelműen megadja (Telekom, ERSTE). Egy kivétel van: a `Telekom/AI Mesh/Ország tuning` alatti fájlok az RMT Országtuning projekthez tartoznak. ~~2535 rekord (75%) projekt nélkül.~~ A legtöbb a Drive-gyökér laza fájljai és a `Data/` mappák, amelyek neve nem egyezik Projects-dosszié nevével/aliasával (pl. `ERSTE HU`, `ESRTE SK`, `ERSTE CZ`, `Agaurg`, `Beliczki Műhely`, `Sahar by Attraction`). Kódváltozás nélkül javítható: `aliases:` sorok a Projects-dossziékba (pl. `ERSTE.md` → `ERSTE HU`), aztán újrafuttatás. Robi döntése, melyik mappa melyik projekt.
- [ ] Döntés a számok után: mely fájlokból kell kivonat; kell-e cron a frissítéshez.

## 5. Gráfbővítés + bejárásos lekérdezés (spec: `docs/mcp-interview-es-grafbejaras-spec-2026-10-09.md`)
A brandBrain-ből referenciaként átvehető (nem kód, hanem szerződés):
- **ConfAI bizonyítékgráf-metodika** (`brandBrain/docs/confai-bizonyitek-graf-metodika-v1.md`):
  - csomópont- és éltípusok, `origin` és `review` külön;
  - idézet + locator + start/end char;
  - V-01…V-14 validátorok; a V-02 szerint az idézetnek egyeznie kell a hashelt forrásszöveggel;
  - beágyazott JSON Schema.
  Ez pont a spec 11. fejezetének 1. lépése, a „gráfforrások leltára és szerződése”.
- **`evidence()`/`concepts()` BFS** gyökerekkel, hopszámmal és ownerekkel (`knowledge-graph-prototype/model.js:79-206`). Ebből lesz az `explore_brain` alakja.
- **„Retrieval létra” a tool-leírásokban + nulla modellhívásos indextool.** Ez lesz a `get_brain_ontology`.

Javasolt lépcsők, mind külön döntéssel:
- [ ] **5a. Szerződés:** csomópont- és élséma rögzítése a ConfAI-sémából, customBrain-re szabva (docs).
- [ ] **5b. Csak valódi, már létező élek.** Kiindulópontok:
  - dosszié-wikilinkek;
  - Files/Repos frontmatter → projekt;
  - thought → person/project/topic metadata (`knowledge:about`, `model_extracted` eredettel);
  - `supersedes`.
  Erre jön a `get_brain_ontology` + `read_brain_node` + `explore_brain`. Új tárolás nem kell, mert ezek a Qdrant-payloadból és a dossziékból számolhatók.
- [ ] **5c. Files mint csomópont-típus** az ontológiában (a 4. pont döntésétől függően katalógus vagy tartalom).
- [ ] **5d. Bizonyítékréteg** (`claim` + idézet + locator, `get_brain_evidence`). Ez **új tárolási réteg** és modelles kinyerés, ezért csak akkor, ha a 3-as mérés és az 5b használata azt mutatja, hogy kell.
- [ ] **5e. `interview_brain`** + összehasonlító mérés a 3-as baseline-hoz képest.

**DÖNTÖTT (2026-10-09):** 5a–5c most, 5d a mérés után.

### 5f. Viszony az ellentmondás-detektáláshoz és a /dream-hez
Mai állapot:
- `scripts/contradiction-probe.js`: csak olvas, Haiku a bíró, a 0.70–0.92 koszinusz-sávban keres párokat. A szeptember 12-i kalibrációt a brandBrain is átvette.
- P17 /dream: a Step 1 kész (0.27.0, topic-aliasok). A Step 2 (topic-konszolidációs probe) és a Step 3 (`/dream` skill, csak javaslatfájl, soha nem módosít) sorban áll. Spec: brain `TODO-TOPIC-DREAM-V1`.

**Ahol erősítik egymást:**
- **Jobb jelöltpárok.** Az ellentmondás jellemzően *alacsonyabb* koszinuszt kap, mint a megerősítés (ROADMAP: 0.77 vs. magasabb), ezért a sávalapú párosítás kihagyja. A gráf (ugyanaz a személy/projekt/Files-csomópont plusz időben eltérő állítás) célzottabb párokat ad a bírónak.
- **Ellentmondás élként.** A probe verdiktje `evidence:contradicts` / `knowledge:supersedes` él lesz, `origin: model_extracted, review: proposed` jelöléssel, az ember megerősítése után `human_reviewed`. Új tárolás nem kell, elég egy javaslatfájl a `tasks/` alatt, amit a gráfolvasó betölt.
- **A /dream lesz az író, a bejáró toolok az olvasók.** Ez a Letta-elv („separate writer from reader”), és pontosan a P17 szándéka.
- **Nyitott konfliktusok a válaszban.** Az `interview_brain` / `read_brain_node` visszaadja a csomópontot érintő nyitott ellentmondásokat is (brandBrain `search.ts` minta).

**Ahol ellene dolgozhatnak, és mit teszünk ellene:**
- **Körkörös bizonyíték.** A /dream szintézisei (`type=synthesis`) csomópontként visszakerülnek, majd a következő álom bizonyítékként idézi őket. Szabály: szintézis csak *származtatott* csomópont lehet, soha nem `evidence:supports` forrás (brandBrain `independence`-elv).
- **A modell élei tényként jelennek meg.** A spec már tiltja; a bejárás alapértelmezésben a `proposed` éleket külön, jelölten adja vissza.
- **Az automatikus `supersedes` (>0.85, capture-időben archivál) nem igazolt döntés-felülírás.** A gráfban `legacy_archive_chain` eredetet kap, nem `knowledge:supersedes`-t.
- **Költségrobbanás.** A gráfszomszédos párok száma gyorsabban nő, mint a sávalapúaké. A /dream a meglévő tartalom-hash cache-t és egy fix párkeretet használ, Wilson-CI kapuval, ugyanúgy, mint a probe.
- [ ] Döntés a sorrendről: a /dream Step 3 az 5b *után* jöjjön, mert akkor már gráfszomszédokon dolgozik. A Step 2 topic-probe független, bármikor mehet.

## 6. Stateless MCP — miért jó, és hogyan állnánk át kár nélkül
**Tények (ellenőrizve 2026-10-09):**
- A 2026-07-28-as MCP spec eltávolítja a protokollszintű sessiont és az `Mcp-Session-Id` fejlécet (SEP-2567), valamint az `initialize` handshake-et (SEP-2575). Minden kérés `_meta`-ban hozza a verzióját.
- Ha egy szervernek mégis állapot kell, explicit, a szerver által kiadott handle-t ad tool-argumentumként.
- Jönnek a `Mcp-Method` és `Mcp-Name` routing-fejlécek (SEP-2243), az SSE-folytatás pedig megszűnik.
- Az npm-en elérhető legújabb SDK, az `@modelcontextprotocol/sdk` 1.32.1 is még `2025-11-25`-öt beszél. Nálunk 1.29.0 van telepítve. **Az új protokollt tehát egyik SDK sem tudja**; ma „stateless” csak az SDK `sessionIdGenerator: undefined` módját jelenti.
- A brandBrain így fut élesben (`server/src/mcp.ts:337`): minden kéréshez friss szerver és transport, SDK ^1.30.0, plusz Mcp-Method/Name fejlécellenőrzés.

**Mit nyernénk nálunk:**
- **Deploy-biztonság.** Ma minden `pm2 stop/start` eldobja a memóriabeli `httpTransports`-ot, így minden kliens sessionje érvénytelen lesz, amíg újra nem kapcsolódik. Stateless módban a restart láthatatlan.
- **Nincs szivárgás.** A Map csak `onclose`-ra ürül, TTL nincs. Hogy ténylegesen nő-e, nem mértem.
- **A token-kötés magától adódik.** Minden kérés önállóan hitelesít, és a scope-kapu kérésenként fut. A 0.41.3-as session-eltérítési 403-ra nincs többé szükség, mert nincs mit eltéríteni.
- **Felkészülés az új specre.** Amikor az SDK támogatja, kisebb lesz a lépés.
- Skálázásban nem nyerünk: egy gép, egy példány.

**A kockázat, amit komolyan kell venni:** a 0.32.0 pont *stateless → stateful* váltás volt, mert a `tools/call` „not connected”-del elbukott. Ugyanaznap derült ki egy második, független ok: a pont a claude.ai connector nevében (memória: `reference_mcp_stateless_session_bug`). **Hipotézis, nem bizonyított:** lehet, hogy az eredeti hiba valójában a pont volt, nem a stateless mód. A brandBrain stateless módban működik claude.ai-jal. Amíg ezt valós hívással nem igazoljuk, az átállás visszahozhatja a 0.32.0-s hibát.

- [x] **0.46.1, már élesítve:** ismeretlen session-id → 404 (spec szerint), nem 400. A 0.46.0-s restart után élőben láttuk, hogy a claude.ai connector „Server not initialized” hibával beragadt. 0.46.1 után magától helyreállt: valós `search_brain` hívás sikerült.

**Kár nélküli átállás:**
- [ ] Mérés előtte: a `httpTransports` mérete és élettartama, valamint mely kliensek (claude.ai, Claude Code, Codex, Grok) mit küldenek. Ehhez nginx-log és `Mcp-Session-Id` kell.
- [x] **0.49.0: párhuzamos végpont kész:** `/mcp/http-stateless`, azonos auth és scope-kapu mellett. A régi `/mcp/http` érintetlen marad, ez a visszaállási pont.
- [x] Szerveroldalon ellenőrizve (0.49.0):
  - stateless: `initialize` session-ID nélkül; `tools/list` és `tools/call` előzetes init nélkül;
  - restart után is működik, és nginx-en át is (22 tool);
  - token nélkül 401.
  - A stateful régi session restart után 404-et kap (0.46.1).
- [x] **Codex** (2026-10-09, 0.49.2): valódi `tools/call` az nginx-logban, 30–82 KB-os válaszok, `?token=` URL-lel. Előbb két javítás kellett: a GET 406 → 405, majd üres SSE-stream, mert a Codex alpha a 405-öt is auth-hibának vette.
- [x] **claude.ai** (2026-10-09): `Claude-User` 160.79.106.x-ről, valódi `tools/call` (30 KB, 122 KB), a token **fejlécben** (`Authorization: Bearer`), nem az URL-ben.
- [x] **Grok** (2026-10-09 20:05): `grok-connectors-manager/0.1.0`, valódi `tools/call` (108 KB, 54 KB), `?token=` URL-lel.
- [x] **Claude Code** (2026-10-09 20:12 UTC): nincs saját helyi Brain MCP, a claude.ai connectort örökli (`mcp__claude_ai_Brain__*`) → ugyanaz a `/mcp/http-stateless` URL. Az nginx-logban `Claude-User`: initialize 200, initialized 202, tools/list 200 (15 KB), majd `search_brain` 200 (10 KB). Az első POST 400-at kapott (198 B), a kliens utána rendben folytatta — az okát nem néztük meg.
- [ ] **Grok bot** (Robi azonosította, 2026-10-09) a RÉGI `/mcp/http`-n: `Cursor/1.0.0` UA, AWS IP-k (52.44.113.131, 184.73.225.134), fejléces token. Át kell állítani `/mcp/http-stateless`-re a bot saját konfigurációjában (nem ebben a repóban), és ellenőrizni kell a naplóban. A régi végpont kivezetése előtt ennek meg kell lennie.
- [ ] A claude.ai connector-beállításáról készült képernyőképen látszott egy teljes token → új tokent kell csinálni, és a régit vissza kell vonni, ha már egyik kliens sem használja (Robi döntése).
- [ ] Új lelet: a `quick_lookup` limit=50-re 122 KB-ot adott (teljes action_items stb. 20 thoughtra). Ugyanaz a minta, mint a `search_brain` 0.48.0 előtt; mérni és dönteni kell.
- [ ] Minden kliensnél **valós `tools/call` az nginx-logban** (nem a modell önbevallása alapján; memória-szabály), mind a 4 kliensre.
- [x] **0.50.0: a fő végpont is stateless** (Robi döntése: nem várunk a botra, az átállás őt is lefedi). A `/mcp/http` és a `/mcp/http-stateless` ugyanazt a handlert kapja. A stateful `handleMcpHttp` egy kiadáson át bekötetlenül megmarad visszaállásnak.
- [x] Deploy után (20:24 UTC): Robi lefuttatta a Grok botot → csak `grok-connectors-manager/0.1.0` a `/mcp/http-stateless`-en, valódi `tools/call` (81 KB). `Cursor/1.0.0` 20:05 óta egyik végponton sincs; valószínűleg a bot már a connectoron megy (nem bizonyított). Deploy óta senki nem hívja a `/mcp/http`-t; ha a Cursor-út visszatér, ott jelenik meg.
- [x] Következő kiadás: `handleMcpHttp` + `httpTransports` törlése. (0.78.6)
- [ ] Nem része: SDK-major vagy az új spec bevezetése. Az csak akkor jön, ha az SDK kiadja.

## Verzió
- 2: patch vagy minor. A tárolt Gmail-szöveg viselkedése változik, ezért minor-t javaslok.
- 3: patch (docs).
- 5b: minor (új MCP toolok, mindkét regisztrációban + scope-térkép).
- 6: minor (MCP-transport viselkedése változik).

## Végrehajtási sorrend
1 → 2 → 3 (baseline) → 6 (független, a 3 mellett is mehet) → 4 leltár → 5a → 5b → 5c → 5f/dream → 5d, ha a mérés indokolja → 5e.

---

