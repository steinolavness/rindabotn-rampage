# HANDOVER – Rindabotn Rampage v2 (inkluderer det som stod i TECH.md)

Vanilla JS (ES-modular) + Canvas 2D, 640×360 pikselkunst. Ingen rammeverk, ingen bygg-steg, ingen eksterne ressursar. Installerbar PWA med relative stiar (fungerer i ei undermappe på GitHub Pages). Fast tidssteg 1/60 s. Cache og `NAMN.versjon` er `rindabotn-rampage-v3` (v1 var `-v2`).

## Kom i gang
```bash
python3 -m http.server 8080          # opne http://localhost:8080/index.html  (?test=1 gir testkrok window.__rr)
node --test tests/unit.test.js       # 24 einingstestar (U1–U13, N1–N12)
node tests/sim.mjs --n=300           # simulering: 300 økter + terreng + verste-tilfelle-bane + stress
node tests/sim.mjs --mutasjon        # mutasjonstesting (20 bevisste feil; kvar må gi ≥ 1 raud test)
python tests/e2e.py                  # Playwright (Python), mobil-viewport i landskap; utval: python tests/e2e.py E16 E17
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

## Arkitektur
- **Inngangslag (A1).** Alle kjelder gir same handlingsobjekt (`newAction()`): `rad`, `tuck`, `hopp`, `hoppHold`, `lean`, `trick.{back,front,spin,grab}`, `rampage`, `boost`. `ActionBuilder` (engine.js) tek `down/up` frå knappar, `key()` frå tastatur og `cDown/cUp/cSwipe` frå klassisk touch. Roboten (`botAlpine`) gir same format. v1-format (`{jump, laneMove, swipe}`) blir omsett av `fromLegacy`. `stepRun` kvantiserer `lean` til 1/3-steg slik at replay er bit-nøyaktig.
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

## Kjende avgrensingar
- **Ytelse under 4× CPU-throttling i headless Chromium er ikkje innanfor målet (p95 < 20 ms).** Sjå RAPPORT.md for målte tal. Ikkje testa på ekte Android.
- Teikninga bruker ikkje førehandsrendra offscreen-lag for bakgrunnen (berre eit ditra mønster-lag er cacha), og tekst blir teikna glyf for glyf med `drawImage`. Dette er den mest sannsynlege kjelda til ramme-spikar på svake einingar.
- Droppa/forenkla frå oppdraget: Sogndal Open, Dagens vri, Kveldsøkt, vêrvariantar (snøbyge/vind som eigne tilstandar), eksplisitt gjeng-modus i hot-seat (kvar spelar får likevel eigen økt og eigen gjeng). Sjå RAPPORT.md.
- Rundetid for roboten er 6,4–7,8 min. Spesifikasjonen sa 10–14 min for eit menneske; det er ikkje verifisert.
- `tests/e2e.py` brukar Playwright (Python) og Chromium; han køyrer ikkje i Node.
- Kommentarar og uttrykk er i hovudsak `forslag` og må lesast av ein lokalkjend.

## Manuelt testprogram for ekte Android-telefon (det einaste eg ikkje kan køyre sjølv)
Bruk Chrome på ein mellomklasse-telefon. Opne spelet frå GitHub Pages i landskap.
1. **Installering.** Meny ⋮ → «Installer app». Opne frå startskjermen. Skru av nett (flymodus) og start på nytt: spelet skal gå offline.
2. **Knappar.** Start Holentrekket. Sjekk at ▲▼ byter rad, TUCK held fart, HOPP hoppar. Hald **HOPP + BACKFLIP** samstundes, så **GRAB + FRONTFLIP**. Trykk **360** etter å ha halde ◄ og deretter ►; pila på knappen skal følgje retninga. Test at ei finger på ◄ ikkje blir «stolen» når du trykker HOPP med den andre.
3. **Storleik og hand.** Innstillingar: S/M/L, gjennomsikt, venstrehendt. Alle knappar skal nåast med tomlane utan å dekke viktig HUD.
4. **Klassisk og éin-knapp.** Byt kontroll og køyr ein bakke (sveip, halve skjermar, éin trykkflate).
5. **Rails og hopp.** Spel Slopestyle-parken. Prøv å pope på ei rail, hald balansen med ◄/►, GRAB på skinna, pop av med HOPP. Kjennest balansen rettferdig? Kjennest treffsona (±0,5 rad) generøs utan å snappe?
6. **Lyd.** Musikk skal komme i lag (rytme → bass → lead → arpeggio) etter kombo og gjeng. Sjekk skisus, vind, rail-lyd (tonehøgd følgjer fart), publikumsjubel på Big Jump, og at kompis-stemmene er skilde. Test volumglidarane og at ingenting klipper.
7. **Vibrasjon.** Haptikk skal gi ulike mønster for landing, rail og krasj. Slå av/på i Innstillingar.
8. **Ytelse.** Spel Bomb Hill og parken med full gjeng i 5 min. Hakkar det? Blir spelet merkbart «enklare å sjå» (kvalitet skrudd ned)? Sjekk at telefonen ikkje blir varm på 10 min.
9. **Lagring.** Spel ein runde, lukk fanen, opne att. Eksporter framdrift (Innstillingar), nullstill, importer.
10. **Oppdatering.** Etter publisering av ny versjon: opne spelet to gonger. «Ny versjon er klar»-banneret skal dukke opp og gamal cache bli sletta.
