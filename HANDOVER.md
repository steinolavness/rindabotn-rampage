# HANDOVER – Rindabotn Rampage v2.1 (inkluderer v2-handover og det som stod i TECH.md)

Vanilla JS (ES-modular) + Canvas 2D, 640×360 pikselkunst. Ingen rammeverk, ingen bygg-steg, ingen eksterne ressursar. Installerbar PWA med relative stiar (fungerer i ei undermappe på GitHub Pages). Fast tidssteg 1/60 s. Cache og `NAMN.versjon` er `rindabotn-rampage-v3` (v1 var `-v2`).

## Kom i gang
```bash
python3 -m http.server 8080          # opne http://localhost:8080/index.html  (?test=1 gir testkrok window.__rr)
node --test tests/unit.test.js       # 30 einingstestar (U1–U15, N1–N16; inkl. render-smoketest U14)
node tests/sim.mjs --n=300           # simulering: 300 økter + terreng + verste-tilfelle-bane + stress
node tests/sim.mjs --s10             # S10: karakterfordeling per strekk og skill (n = 24) + minste tid att
node tests/sim.mjs --hash --n=60     # hash av økt-resultata: same verdi som v2 = same fysikk
node tests/sim.mjs --mutasjon        # 30 mutantar (20 frå v2 + 10 nye; kvar må gi ≥ 1 raud test); --berre=v21-03,v21-09 køyrer utval
python tests/e2e.py                  # Playwright (Python), 24 testar; utval: python tests/e2e.py E16 L1 L8 L9 S5
                                     # (L1_L3_L8 tek ca. 4 min; L1q er hurtigvarianten; RR_FULL=1 gjev fleire frø)
```
`CHROME_PATH` peiker på ein Chromium-binær om han ikkje blir funnen. Alle genererte resultat (skjermbilete, `e2e-resultat.json`, `sim-resultat*.json`, `mutasjon.json`, `margin.json`) blir skrivne til `tests/ut/` og er **ikkje** med i ZIP-fila. Test U12 feilar om prosjektet (utan `tests/ut/`) har over 20 filer.

## Filbudsjett (20 av 20)
| # | Fil | Innhald |
|---|---|---|
| 1 | `index.html` | Skal, DOM-overlegg, **all CSS** (inkl. knappeoppsettet `#pad`) |
| 2 | `manifest.webmanifest` | PWA, landskap, maskable ikon |
| 3 | `sw.js` | Precache av alle filer, cache-først, offline-navigasjon, versjonsopprydding |
| 4 | `package.json` | `"type": "module"` (treng Node-testane) |
| 5–6 | `icons/icon-192.png`, `icons/icon-512.png` | Ikon |
| 7 | `js/data.js` | Data, framdrift og lagring (`rr2:`, migrering frå `rr1:`) |
| 8 | `js/engine.js` | Fysikk, terreng, rails, triks, boost, gjeng, kommentarar, dommarkort, replay, robot, økt. Rein: ingen DOM, `Date` eller `Math.random` |
| 9 | `js/view.js` | Pikselfont, figurar, teikning, HUD, skjermar (DOM) |
| 10 | `js/audio.js` | WebAudio: musikk i lag, effektar, stemmer, hall, limiter, haptikk |
| 11 | `js/app.js` | Inngang (knappar/tastatur/klassisk/éin-knapp), løkke, skjermflyt, PWA, testkrok |
| 12–14 | `LICENSE`, `README.md`, `HANDOVER.md` | MIT (Stein Olav Ness, 2026), spelarar, utviklarar |
| 15 | `RAPPORT.md` | Ærleg sluttrapport |
| 16–17 | `research/elementtabell.md`, `research/uttrykk.md` | Kjelder og sikkerheit |
| 18–20 | `tests/unit.test.js`, `tests/sim.mjs`, `tests/e2e.py` | Testar |

`audio.js` er den femte modulen (budsjettet tillét 4–5). `TECH.md` frå v1 er slått saman hit. Skjermbilete-mosaikken ligg utanfor ZIP-fila.

## v2.1: kontrakter og val

### Layout-kontrakt (knappar → rendering)
- `#pad` ligg i viewport-ramma (søsken til `#stage`, ikkje inni han), slik at knappane kan ligge i sidefelta. Plassering og storleik er CSS-variablar (`--bh/--bw/--cs/--tw`) sette av `applySize()`; klassane `lh` (venstrehendt) og `tl` (TUCK-side venstre) speglar/flyttar oppsettet.
- `layout()` i app.js måler alle synlege `.pb`-knappar med `getBoundingClientRect`, reknar dei om til canvas-koordinatar (640×360) og gjev `R.setLayout({u, safe[], padOn, span0, span1, mode, size, marginL, marginR})`. `safe` er knapp-rektangla (namn «safe» er historisk: det er *forbodne* felt for løpar, hinder og HUD). Kalla frå `fit()`, `applySettings()` og `updateChrome()`; hoppar over arbeid viss signaturen er uendra.
- `span0/span1` er det frie x-intervallet mellom dei nedste knappegruppene; HUD-stolpane (framdrift, Rampage, luft/balanse/bomb) bruker det.
- **Storleikar (CSS-px):** S = triks 84×56, kryss 56, TUCK 96; M = 90×60, 60, 100 (standard); L = 96×68, 68, 108. `effSize()` vel største storleik ≤ ønska der trikskolonna (4 knappar + 3 mellomrom) og pluss-krysset (3 knappar; +1 med TUCK-side venstre) er ≤ 62 % av viewporthøgda; S er golvet (56 px; på 360 px høge skjermar er S-kolonna 236 px = 65,6 %). Målt: M på 892×412 gjev kolonne 252 px = 61,2 %; 800×360, 740×360 gjev automatisk S.
- **Sidefelt-terskel (avvik frå oppdraget, sjå RAPPORT.md):** `mode` er `side` berre når ingen knapp overlappar spelflata. Oppdraget sa 64 px (56 + 8) per sidefelt, men pluss-krysset er 3 × 60 + 2 × 4 = 188 px breitt og trikskolonna + TUCK er 194 px, så éi 64 px-kolonne kunne ikkje innehalde dei. Praktisk terskel er difor ca. 202 px per sidefelt (testa: 1280×412 og 1366×412 gjev `side`; 892×412, 960×444 og 1024×432 gjev `over` med sidefelt 80–128 px).

### TUCK-plassering (grunngjeving)
TUCK ligg til høgre, rett til venstre for den nedste triksknappen (GRAB), same rad, ca. 100×58–60 CSS-px. (1) TUCK blir halden på bakken medan triksa berre brukast i lufta, så høgre tommel er ledig på bakken. (2) Venstre tommel treng ◄► og ▲▼ til ei kvar tid (rad på bakken, lean i lufta/rail) og kan ikkje òg halde TUCK. (3) Frå TUCK til triksknappane er ei lita glidande rørsle nederst til høgre. Innstilling «TUCK-side: Høgre (standard) / Venstre» flyttar TUCK til ein brei knapp under pluss-krysset; venstrehendt speglar heile oppsettet inkl. TUCK. RAMPAGE og BOOST står rett over TUCK i same kolonne (bunn mot topp: TUCK, BOOST, RAMPAGE).

### Inngangs-mapping (ActionBuilder, engine.js)
`poll(st)` får tilstand `{air, grind, sled, airT}`; `airT` er (valfritt, lat) forventa lufttid for ein pop frå bakken (`popAirTime(r)`, ballistisk, utan å røre fysikken).
- **Bakken:** nedtrykk på BACK/FRONT/360/GRAB gir `hopp` + `hoppHold` i same handling. Rotasjon (BACK/FRONT/360) blir sendt som kant fyrste luft-ramme (`post`-bufferet, maks 14 rammer) og berre viss `airT ≥ 0,85 × rotasjonstida` (elles berre pop). GRAB gir pop og haldt grab, ingen rotasjon. Merk: `stepRun` nullstiller sin eigen `pre`-buffer (`clearTricks`) før hopplepp-oppstarten les han, så `pre` kan ikkje brukast for ei køa flipp utan å endre fysikken; mappinga ligg difor heilt i inngangslaget.
- **Hopplepp/rail-kant/drop:** same pop-trykk; `stepRun` set `jumpBuf` (0,13 s) og gir pop for elementet. Rotasjonen kjem fyrste luft-ramme etter kicken.
- **Lufta:** berre trick (kantar går rett gjennom). **Rail:** GRAB/360 = rail-trick, BACK/FRONT = `hopp` og flippen i neste ramme, ▲ = `hopp` utan trick. **Pulk:** kva som helst gir `hopp`/`hoppHold`, ingen triks. **Klassisk modus** bruker den gamle mappinga (`classic`-flagg).
- Tastatur (Space = hopp, J/K/L/I = triks) går gjennom same lag.

### Kamera og synleg løpar (view.js, `camUpdate`)
- Zoom `zoomForSpeed(v)` = 1,62 ved ≤ 150 px/s ned mot 1,15 ved 560 px/s; Big Jump-utzooming (×0,78) og lufthøgd-avhengig zoom (`zAir`) held løparen på skjermen (golv 0,28 for Big Jump med luftpute; målt: topp-y ≥ 6 CSS-px ved vy = −1050).
- Kameraet roterer 50 % av helninga (`TILT`) og teiknar løpar og tekst oppreist i skjermrom; terrenget framover ligg då høgare i biletet, og den lågt plasserte høgre kolonna dekkjer det ikkje.
- **Løysaren** (`feas`) testar ein kandidat (zoom z, anker ax/ay): (1) heile figuren (rotert, alle delar inkl. ski og stavar, +8 CSS-px) utanfor alle knapp-rektangel og innanfor skjermen; (2) framsyn: avstand til neste knapp i radbandet ≥ `z × fart × winTime(fart)` (0,6 s ved ≤ 400 px/s, 0,45 s ved 560, lineært mellom); (3) hinder og pickups i vindauget (alle rader) ikkje dekt av knappar; (4) grunnlinjene til alle rader (0, 90, 180 px framover) innanfor skjermen og utanfor knappane. Han prøver først glatta tilstand, så (z ned til 0,28) × (5 ankerpunkt) × (10 vertikale forskyvingar). **Prioritet når bandet ikkje får plass:** nivå 0 = alle krav, nivå 1 = berre løparen og hinder i rad ±1, nivå 2 = berre løparen. Målt: nivå 0 i 100 % av 294 053 rammer i testmatrisa (nivå 1 og 2 er altså aldri tatt i bruk; dei finst som sikringsnett).

### `skierPose`-kontrakten (L7)
- `skierPose(o, P)` er ei rein funksjon utan allokering (ho fyller ein gjenbrukt `P`): `o` = `{tuck, air, rot, spinA, grab, rail, land, bail, phase, win, pop, pole, sled, hat, ski1, ski2}` → `P.parts[0..n)` (ski, bein, støvlar, kropp, belte, armar, stavar, hovud, lue, hand) med posisjon, vinkel og breidde. `drawPose(c, P, {x,y,ang,sc,out,face,alpha})` teiknar lista; `skier(c, o)` er den kompatible kallaren. Kompisar, rival, pulk, spøkelse og selfie bruker same funksjon.
- **Transform per punkt:** `p' = PIV + R(rot) · S(cos(spinA), 1) · (p − PIV)`, der PIV = (0, −19) er tyngdepunktet. Flipp om tyngdepunktet, spinn langs kroppsaksen, ski og stavar i same hierarki. Ski-lengda blir skalert med same faktor som kroppen (`P.xs`), og nesa speglar med fortegnet til cos(spinA) (minimum 0,22 for at skia ikkje forsvinn heilt).
- **Invariantar (testa i N15/N16/L2):** avstand frå skianker til PIV er konstant (±0,5 px; målt 0,000); ski-vinkel − kroppsvinkel er konstant i alle rotasjonar (utanom grab/bail/rail, som følgjer ein definert kurve); ski/kropp-faktor-avvik 0,0000; ingen NaN; ski-vinkelhopp mellom to rammer maks 19,4° på 4 122 rammer (flipp, 360, cork, grab, dobbel flipp, «nesten ferdig», robot-økt på parken).
- `poseFor()` i renderaren glatter vinkel og ski-vinkel over rammer (ingen «snapping» ved landing). `RAILTRICKS`-`k` bestemmer rail-variant (`slide`/`nose`/`tail`/`spin`).

### Radavstand og fotavtrykk
`LANE_CSS = 25` CSS-px mellom grunnlinjene til nabo-rader (krav: ≥ 24; 25 gjev 100 px for 5 rader = 24,3 % av 412). `laneStep(u) = LANE_CSS / u` (canvas-px), `laneOffS(k, nl, ls)` og kamera-transformen `tfX/tfY(tf, x, y, d)` legg radoffset `d` til **etter** rotasjon og zoom, så avstanden aldri krympar med zoom. Alle teiknefunksjonar (hinder, pickups, rails, drops, vegger, hopplepper, løpar, kompisar, rival, spøkelse) bruker same `rel(lane)`/`relOf(lane)`. Rad-logikken i engine.js (`occupies`, `lp`, `laneW`, hinder sine `lane`-felt) er uendra. Fotavtrykk: skugge før objektet, mørk kontur etter alle objekt (synleg òg bak høge hinder i naboraden); `R.stats.markPts` registrerer posisjonar for L8.2.

### Ytelse (S4)
Himmel og fjellryggar er førehandsrendra (`bgc`, offscreen), tekst blir teikna frå ein glyf-atlas (statiske strengar som bitmap-cache), partiklar og spor er pool/ring utan allokering, `skierPose` bruker modulnivå-peikar (ingen closures), fjerne lag blir ikkje fylt under terrenglina, snø skalerer med kvalitetsnivå, 2× intern oppløysing (`applyRS`) ved `devicePixelRatio ≥ 1,5`.

## Arkitektur
- **Inngangslag (A1).** Alle kjelder gir same handlingsobjekt (`newAction()`; mappinga frå triksknappane er skildra over): `rad`, `tuck`, `hopp`, `hoppHold`, `lean`, `trick.{back,front,spin,grab}`, `rampage`, `boost`. `ActionBuilder` (engine.js) tek `down/up` frå knappar, `key()` frå tastatur og `cDown/cUp/cSwipe` frå klassisk touch. Roboten (`botAlpine`) gir same format. v1-format (`{jump, laneMove, swipe}`) blir omsett av `fromLegacy`. `stepRun` kvantiserer `lean` til 1/3-steg slik at replay er bit-nøyaktig.
- **Knappar.** `Input` i app.js held ein peikar-ID per knapp (`pad.pointerdown` → `ab.down`). Ingen knapp kan stele touch frå ein annan; testa med ekte CDP-multitouch (E16).
- **Terreng.** `makeTerrain(def, seed, level, {shortcuts, diff})`. N rader (3 eller 5). Element (hopp, rails, drops, vegger, rollers) blir plasserte først, deretter portar med garantert fri rad rundt dei. Kvar hopplepp har `landMin/landMax` rekna med ballistisk simulering (`simJump`) ved **alle** fartar frå `vmin` til `VHARD` med/utan pop og luftpute, og ei sone der ingen port får ligge. Etter rail/drop/hip/vegg kjem ein låg «hopp-port» med ekstra avstand slik at ein landing aldri tvingar eit krasj.
- **Fartstak.** `K.VHARD = 560` er eit absolutt tak. Turbo, fartsfelt, Rampage og vokssmørjing kan ikkje stable over det. Hoppsonene er rekna mot dette taket.
- **Trygg line.** Triks, rails, boost og gjeng gir poeng/Rampage/glød, men ingenting er naudsynt for å fullføre. Testane (U3, U4, N4) og simuleringa (feilfri robot utan triks-krav) bevisar fri line i kvar port.
- **Triks (A2).** Rørsler `B/F/S/H/D` med varigheit (flip 0,62 s, 360 0,55 s, 540 0,84 s, 720 1,10 s). Kø maks 3. `settleTricks` gir bail (< 85 % ferdig midt i rotasjon), halv poengsum (≥ 85 %) eller full poengsum. Variasjon: poeng × `max(0,35; 1 − 0,22·gjentak)` (siste 8 triks).
- **Rails (A3).** Treffsone ±0,5 rad og ±10 px (× `diff.zone`). Balanse `g.b` fell ved |b| > 1. Forstyrring er ein deterministisk sum av to sinusar frå terrengfrø.
- **Gjeng (A8).** `Gang` (view-side, eigen straum) bufferer sporet og følgjer med forseinking. Rekruttering i `stepRun` (`tryRecruit`) ved trigger-triks nær kompis-punkt og gjengglød ≥ 25/50/75/100. `award()` gir +0,5× multiplikator per kompis. `Talk` er kommentatormotoren (eigen RNG, rate limit, ingen gjentak innan 14 replikkar, samtalepar).
- **Dommarkort.** `judgeCard(run)` er ei rein funksjon av løpsstatistikken. Replay: `makeReplay` lagrar RLE-logg av handlingar (+ frø og init), `Replayer` speler av att.
- **Lagring.** `rr2:`-prefiks. `migrateV1()` kopierer `prog`, `settings`, `hs:*`, `selfie`, `last` frå `rr1:` (rr1 blir ikkje sletta, spøkelse blir ikkje flytta). Eksport/import validerer nøkkelnamn og storleik.
- **Ytelse.** Maks `cap()` = 400 partiklar (kvalitetsnivå 2), 240 (1), 90 (0). `Renderer.adapt()` skrur ned kvalitet om EMA av ramme-tida er over 20 ms i 2 s. Spor i snøen er ein ring på 520 punkt. Teikninga allokerer framleis små objekt per ramme (sjå kjende avgrensingar).
- **Determinisme.** All tilfeldigheit i `engine.js` kjem frå `mulberry32` med frø. Gjeng, kommentarar og dommarkort bruker eigne straumar og påverkar ikkje fysikken (testa i N6/N8/N9).

## Kjende avgrensingar (v2 + v2.1)
- **Ytelse under 4× CPU-throttling i headless Chromium er ikkje innanfor målet (p95 < 20 ms).** Sjå RAPPORT.md for målte tal. Ikkje testa på ekte Android.
- **v2.1-ytelse:** himmel og fjellryggar er no førehandsrendra og tekst kjem frå ein glyf-atlas; JS-tida per ramme er p95 ≈ 51 ms mot 211 ms i v2 ved 4× throttling, men rAF-p95 er framleis 83 ms (kvantisert i 16,7 ms-steg) både i v2 og v2.1 i headless Chromium med programvare-rendering. Ikkje målt på ekte Android. Små allokeringar finst framleis i HUD (strengar) og i `addBubble`.
- **Sidefelt-terskel:** ca. 202 px per sidefelt, ikkje 64 px (sjå «Layout-kontrakt»). På 360 px høge skjermar er S-kolonna 236 px = 65,6 % av høgda (S er golvet på 56 px).
- **Bot-modellen:** på Bomb Hill og Rødekorspulken påverkar robot-skill ikkje poengsummen, så karakterkalibrering (S10) kan ikkje skilje skill 0,2/0,6/1 der. Feilfri robot har òg 1 krasj i 150 økter (økt 88: Hodlekveskogen, omgang 9, frø 1616); same krasj finst i uendra v2.
- Droppa/forenkla frå oppdraget: Sogndal Open, Dagens vri, Kveldsøkt, vêrvariantar (snøbyge/vind som eigne tilstandar), eksplisitt gjeng-modus i hot-seat (kvar spelar får likevel eigen økt og eigen gjeng). Sjå RAPPORT.md.
- Rundetid for roboten er 6,4–7,8 min. Spesifikasjonen sa 10–14 min for eit menneske; det er ikkje verifisert.
- `tests/e2e.py` brukar Playwright (Python) og Chromium; han køyrer ikkje i Node.
- Kommentarar og uttrykk er i hovudsak `forslag` og må lesast av ein lokalkjend.

## Manuelt testprogram for ekte Android-telefon (det einaste eg ikkje kan køyre sjølv)
Bruk Chrome på ein mellomklasse-telefon. Opne spelet frå GitHub Pages i landskap. Gjer innstillinga «Radlinjer: Tydeleg» fyrst i éi økt og «Lett» i ei anna.
- **Installering og offline.** Meny ⋮ → «Installer app». Skru av nett og start på nytt. Opne spelet to gonger etter ei oppdatering: «Ny versjon er klar»-banneret skal dukke opp.
- **Rekkevidde og plassering.** Spel Holentrekket i 3 minutt. Når venstre tommel på ▲▼◄► og høgre tommel på TUCK og alle fire triksknappane utan å flytte handa? Kjennest TUCK (til venstre for GRAB) rett, eller ville du hatt han på venstre side (Innstillingar → TUCK-side)? Test S/M/L og venstrehendt.
- **Pop via triksknappane.** Trykk BACK på flat mark, så GRAB. Får du uønskte hopp eller bails (spesielt «pop + flip» på låge kickerar)? Trykk 360 medan du held ◄ og ►: går rotasjonen i rett retning? På rail: GRAB = trick, BACK = pop av.
- **Løpar og knappar.** Er løparen godt synleg i alle stillingar? Dekkjer nokon knapp løparen eller hinder framfor han? Sjå på Big Jump, drops og rails.
- **Rader.** Spel Gunnerun og Hodlekveskogen. Ser du kva rad kvart hinder står i? Hjelper fare-ringen, eller er han støy? Er 25 CSS-px mellom radene for lite/for mykje? Prøv Av/Lett/Tydeleg.
- **Ski i rotasjon.** Gjer backflip, 360, cork og grab, og sjå på dei lagra seriebileta (se RAPPORT.md). Ser skia rette ut i rask rotasjon?
- **Kamera og framsyn.** Gir zoomen nok framsyn ved full fart (≥ 450 px/s)? Blir du uvel av helling-tilten?
- **Hint, HUD og prat.** Kjem hinta til rett tid og forsvinn dei? Er HUD-en lesbar utan overlapp? Er Prat «Lite» greitt?
- **Lyd og haptikk.** Musikk i lag, kompis-stemmer, skisus, haptikk (landing, rail, krasj).
- **Ytelse.** Bomb Hill og parken med full gjeng i 5 min. Hakkar det? Blir kvaliteten skrudd ned? Blir telefonen varm på 10 min? Vurder 2× intern oppløysing mot 1× (ikkje valbart i UI; `devicePixelRatio ≥ 1,5` gir 2×).
- **Lagring.** Spel ei runde, lukk fanen, opne att. Eksporter (Innstillingar → Data), nullstill, importer.
