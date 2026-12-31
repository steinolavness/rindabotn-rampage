# Sluttrapport – Rindabotn Rampage v2 «Gjengen på Rindabotn»

Skriven 31.12.2026. Alle tal under kjem frå køyringar eg faktisk gjorde **mot den utpakka ZIP-fila** (`rindabotn-rampage-v2.zip`, 20 filer). Det som ikkje er køyrt, står under «Ikkje verifisert».

## 0. Utgangspunkt og avvik frå v1-materialet
- Eg fekk v1-filene `index.html`, `sw.js`, `package.json`, `data.js`, `engine.js`, `view.js`, `app.js`, `unit.test.js`, `e2e.py`, README, TECH, RAPPORT og research. **`sim.mjs`, `manifest.webmanifest`, ikona og `LICENSE` følgde ikkje med.** Eg har derfor skrive `sim.mjs` på nytt, laga nytt manifest, teikna nye ikon (enkel kode-generert teikning, ikkje v1-ikona) og lagt til MIT-lisens (Stein Olav Ness, 2026).
- Eg køyrde v1-testane først: v1 e2e var **13/13 grøn**. v1 U12 feila berre fordi `sim.mjs` mangla.
- Eg bygde v2 oppå v1-koden, ikkje frå null. `engine.js` er framleis rein (U11 sjekkar: ingen `Date`, `Math.random`, DOM).

## 1. Sluttresultat (utpakka ZIP)
| Kontroll | Resultat |
|---|---|
| Filer i ZIP | **20** (maks 20), U12 verifiserer |
| Einingstestar (`node --test`) | **24/24 grøne** (U1–U13 + N1–N12; 12 frå v1 + U13 + 11 nye N-testar) |
| Simulering | **300 av 300 økter fullførte**, 7 588 109 simuleringssteg, 720 terreng, 72 stress-køyringar, **0 NaN, 0 fastlåsingar, 0 umogelege hinder** |
| e2e (Playwright, Chromium, 892×412 touch) | **16/16 grøne** (13 v1-testar behaldne/tilpassa + E16, E17, E19) |
| Mutasjonstesting | **20/20 mutantar drepne** (sjå 3) |
| Ytelse | Sjå 4. **Målet p95 < 20 ms på 4× CPU-throttling er IKKJE nådd.** |

## 2. Kva som er kjeldebasert, tolka eller fiksjon
- **Kjeldebasert (frå v1, uendra):** 29 uttrykk med kjelde og sikkerheitsgrad, Rindabotn/Hodlekve, Neumantrekket, Kalvavatni, Vardafjellet, Kambafjellet, Blåfjellet, Stilledalen, trakkemaskina m.m. (research/). **Eg har ikkje køyrt nye nettsøk i v2**; ingenting nytt er påstått som «sikker».
- **Fiksjon (merkt «usikker/stilisert» i `research/elementtabell.md`, rad 20–28):** Slopestyle-parken, Bomb Hill, alle rails, alle hopptypar, kompisane (oppdikta namn), tilskodarar langs Bomb Hill.
- **Tolka:** **Gunnerun** er tolka som vidareutvikling av Gunvordalen-linja (som sjølv er usikker). Rødekorspulken er framleis tolking.
- **Replikkar:** 531 i alt (153 v1 + 216 gjeng + 60 samtalepar à 2–3 = 132 + 30 dommarkommentarar). Av dei 378 nye er **81 `uttrykk`, 1 `trekk` og 296 `forslag`** (kreativ blanding utan kjelde). Merkinga er maskinell (regex mot lista). **Replikkane må lesast av ein lokalkjend**; eg har ikkje verifisert uttale eller daglegbruk.

## 3. Testar som faktisk køyrde
**Einingstestar (24/24).** Behaldne frå v1: U1–U12. Nye: U13 (migrering rr1→rr2 inkl. korrupt data og eksport/import), N1 triksrotasjon (bail, halv poengsum, 720, kø maks 3, fallande poeng, tider 0,55–0,7 s), N2 rails (treffsone, balanse, fall, poeng/tid, rail-triks, pop av, rail-til-rail, feilfri robot fell aldri: 0 fall), N3 hoppvokabular (10 hopptypar × alle fartar frå `vmin` til 560 × pop/luftpute × omgang 0/3/6/9: landing finst, ingen port i sona; simulering = faktisk fysikk innan 12 px), N4 Bomb Hill/Gunnerun (fri rad i kvar port for 3 og 5 rader, reaksjonstid, trygg landing for kvar drop, tettare skog), N5 boost, N6 gjeng, N7 kommentarar, N8 dommarkort, N9 replay (poeng, posisjon, hendingar og steg-for-steg-vinkel er identiske), N11 inngangslag (knappar, tastatur, klassisk touch og robot gir same utfall), N12 data/kontrollar.

**Minste margin per hopptype (N3):** 269,5 px for alle ti typar (liten, table, big, double, stepup, hip, gap, stepdown, wall, trakk). **Merk:** dette tala er i praksis designkonstanten (260 px sikkerheitsmargin + port-avstand), ikkje eit uavhengig mål. Testen er verdifull fordi han feilar om marginen blir broten (mutant #0).

**Simulering (`sim.mjs`, 300 økter = heile Sogndalsrunden, 15 strekk, begge forgreiningar, omgang 1–10, skill 1/0,6/0,2, vanskegrad Turist/Lokal/Bumsar):**
| Robot | Økter | Fullførte | Krasj | Tidsavbrot |
|---|---|---|---|---|
| Feilfri (skill 1) | 150 | 150 | **0** | **0** |
| Middels (0,6) | 99 | 99 | 270 | 2 |
| Svak (0,2) | 51 | 51 | 314 | 1 |

| Omgang | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Snittfart (px/s) | 316 | 335 | 335 | 357 | 357 | 371 | 371 | 386 | 385 | 395 |
| Minste tid att, feilfri robot (s) | 12,6 | 16,7 | 10,4 | 14,3 | 6,7 | 13,7 | 3,2 | 9,8 | 9,1 | 7,3 |
| Rundetid, robot (s) | 467 | 461 | 440 | 434 | 413 | 418 | 400 | 403 | 386 | 395 |

Estimert strekktid (feilfri bane) fell frå omgang 1 til 10 for alle strekk (t.d. Holentrekket 64,4 → 40,5 s), så vanskegraden stig utan å bli umogleg.
**Verste-tilfelle-bane** ved ny maksfart (turbo, fartsfelt, Rampage og vokssmørjing samstundes, luftpute, pop): for alle 10 hopptypar (ca. 34 000 simulerte hopp) ligg landinga innanfor sona. **Stress** (alle fartsboost samtidig, 8 strekk × 3 omgangar × 3 frø = 72 køyringar) fullførte alle utan krasj.

**e2e (16):** E1 attract/start, E2 heile Sogndalsrunden i begge forgreiningar (15 strekk, skjermbilete av kvart strekk og kvar overgang), E3 motbakke, E4 heis/buss, E6 energi/FORTSETT?/sjekkpunkt/Rampage via knapp, E7 toppliste/spøkelse/rival/trakkemaskin/bonus/hot-seat/dagleg, E8 poengkort, E9 offline/lagring/innstillingar, E11 klassisk styring + tastatur + éin-knapp, E12 hemmelegheiter/kart (20 nodar), E13 minne, E14 WebAudio-planlegging, E15 layout/oppdatering, **E16 ekte multitouch via CDP** (hopp + backflip samstundes, grab + frontflip, 360-retning venstre/høgre/utan = −1/+1/+1, sleppe éin knapp stel ikkje frå andre, alle knappar ≥ 56 px: S/M/L = 56/64/76 px, venstrehendt speglar, gjennomsikt), **E17** (dommarkort med fem kriterium, gjeng veks, følgjarane glir etter krasj og kjem att, replay, oppdrag, triksbok, ordsamling, eksport/import inkl. ugyldig fil), **E19** (ytelse, sjå 4).

**Mutasjonstesting (20 bevisste feil, kvar køyrt mot heile einingstestsuiten):** hoppsone, rail-balanse, rail-treffsone, triks-fullføring (bail), fallande poeng, gjengterskel, boost-varigheit, dunjakke-skjold, tidsgrense, reaksjonstid på Bomb Hill, migrering, replay-kvantisering, kommentar-rate-limit, filtal, magnet, slow-motion i speltid, dommarkort 0–100, bomb-sone, knappestorleik og cache-versjon. **I første omgang overlevde 3** (Bomb Hill-reaksjonstid, replay-kvantisering, magnet — den siste fordi mutasjonsmønsteret var feil og ikkje vart utført). Eg strekte testane (N4: reaksjonstid mot ekte toppfart 560 px/s; N9: ikkje-kvantisert lean må gi bit-lik replay) og retta mutasjonen. **Sluttkøyring: 20/20 drepne, 0 overlevde.**

## 4. Ytelse (faktiske tal; headless Chromium utan GPU, ikkje ekte Android)
| Måling | Resultat |
|---|---|
| rAF-intervall, full fart, park + 4 følgjarar | median 16,7 ms, **p95 16,8 ms**, maks 33,3 ms |
| rAF-intervall, 4× CPU-throttling | median 33,3 ms, **p95 66,8 ms**, maks 116,7 ms. **Mål (p95 < 20 ms) ikkje nådd.** v1 på same metode: p95 66,6 ms, så v2 er ikkje dårlegare, men heller ikkje betre. |
| JS-tid per ramme (steg + teikning) med 4× throttling | median 5,0 ms, p95 205,8 ms, maks 419 ms (spikar, truleg canvas-flush i programvare-rendring) |
| Partiklar | maks 327 (tak 400) |
| Adaptiv kvalitet | Skrudd ned til nivå 0 to gonger under 4× throttling (verkar) |
| Minne (tvungen GC) | heap 3,2 → 3,5 MB over 7 200 steg (grense +12 MB); E13: 2,7 → 3,5 MB |

Eg veit ikkje om dette gir 60 fps på mellomklasse Android. Sannsynlege flaskehalsar: tekst teikna glyf for glyf med `drawImage`, og bakgrunnslag som ikkje er førehandsrendra i offscreen-canvas.

## 5. Ikkje verifisert
- **Ytelse på ekte Android** og 60 fps der.
- **Lytta lydkvalitet.** E14 viser berre at AudioContext køyrer og at musikklag, effektar, stemmer, hall og jubel blir planlagde utan feil (lagstatus er sjekka i `stats.layers`). Eg har ikkje høyrt noko, og kompis-stemmene kan høyrast irriterande ut.
- **Haptikk** (mønster er definerte, ikkje kjende på ei hand).
- **Menneskeleg speltest og kjensle** av dei nye kontrollane, balansen på rails, treffsona og vanskegrad. Alt er kalibrert mot robotar. Robotane bruker handlingsmodellen, men ikkje fysiske tomlar.
- **Rundetid for menneske.** Roboten brukar 6,4–7,8 min per runde (15 strekk). Spesifikasjonen ba om 10–14 min; eg har ikkje klart å dokumentere det for menneske.
- Landingsguiden på Bumsar-nivå (skal vere av) er sett i data (`diff.guide = false`), men er ikkje testa i e2e.
- Fargeblind-palett er berre delvis dekt (boost, fartsfelt, spor og landingsguide, ikkje heile UI).
- Ingen nye nettsøk eller lokalkjend gjennomgang av replikkar.

## 6. Kva eg droppa eller forenkla, og kvifor
**Droppa (B-bonus, ikkje obligatorisk):** Sogndal Open (kvalifisering/finale), Dagens vri, Kveldsøkt (lysløype og fakkellys; nordlys finst berre i pulk-strekket), betre vêr (snøbyge/vind som eigne tilstandar), «la ein slått rival bli ven», poengkort med gjengen på (gjengbilete finst på resultat- og sluttskjermen, ikkje på det delbare kortet), eksplisitt gjeng-modus i hot-seat (kvar spelar får likevel eigen økt, eigen gjeng og eigen poengsum), animert tittelskjerm der gjengen *køyrer forbi* (no følgjer fire kompisar etter skiløparen, men animasjonen er enkel).
**Forenkla:**
- «Førehandsrendra parallakslag (offscreen canvas)» er ikkje gjort; det finst 4 fjellryggar og 3 tre-lag teikna direkte, pluss eit cacha ditra mønster (dithering).
- Bratte sider i Gunnerun gir fart og hip-hopp ut; «kasta tilbake» er berre ein melding (`wallBounce`) ved for låg fart.
- Gap-hopp med for låg fart: du glir over med fartstap og energi −2 (ikkje fall i hol).
- Luftpute gjeld hopp frå leppe (kicker), ikkje vanlege hopp over småhinder (testen N5 verifiserer +30 % pop på kicker).
- Boost-kommentarar nyttar same replikkpool for alle boost.
- Kommentarar har eigne boble-posisjonar over kompisane, men berre to samtidige (som spesifisert).

## 7. Endringar i testar og toleransar (alle gjort medvite)
- **U3:** `(g.mask & 7) !== 7` → `(g.mask & T.full) !== T.full`; radgrense `≤ 2` → `< T.nl`; `powder[2]` → `powder[T.nl−1]` (generalisering til N rader).
- **U4 (fuzz):** etter `respawn` blir fremdriftsmålet nullstilt (`best = last = r.x`). Før kunne «fastlåst» slå til utan respawn fordi `best` stod att frå før respawn.
- **U8:** 13 → 15 strekk, `park` og `bomb` lagt til i «må vere med», rundetid-tak 700 → 800 s. **FORTSETT?-delen:** døden blir no tvinga (`energy = 0; dead = true` kvart 500. steg), fordi eit terreng med berre tuck ikkje lenger gir sikre krasj.
- **U9:** for å låse opp alle triks må testen no òg setje `tricks 300, rounds 5, maxGang 4` og to merke (dei nye triksa har eigne krav).
- **U10:** prefiks `rr1:` → `rr2:`; standardinnstillingar samanlikna med `DEFAULT_SETTINGS` (nye nøklar).
- **U11:** JS-fillista inkluderer `audio.js`; ny sjekk av cache-versjon > v2, knapp-ID-ar og 56 px.
- **U12:** `TECH.md` → `HANDOVER.md`, pluss `LICENSE`.
- **E2:** 13 → 15 strekk. **E6:** døden blir tvinga (`energy 0`); Rampage-aktivering testast via RAMPAGE-**knappen** (dobbelttrykk to fingrar er berre klassisk modus). **E9:** cache `-v2` → `-v3`, precache ≥ 10 filer, innstillingslista utvida, éin-knapp via kontrollval. **E11:** v1-touch-testen køyrer no i **Klassisk** modus (knappar er standard); tastatur: Shift = tuck, ← → = lean (v1: ← = tuck). **E12:** 18 → 20 kartnodar. **E14:** terskel `notes > forrige + 20` → `+ 8` fordi lagdelt musikk startar tynnare (lead/arpeggio kjem inn med kombo/fart/gjeng); lagstatus sjekka i tillegg. **E15:** simulert oppdatering `-v3 → -v4`.
- **sim.mjs:** skriven på nytt (original mangla). Vanskegrad-kravet er «ikkje stigande over +0,4 s mellom omgangar og lågare ved omgang 10 enn 1» (Rødekorspulken endrar seg lite: 34,4 → 33,4 s).
- **Balansejusteringar utan test-endring:** Kalvavatni 12 500 → 14 500 px og Gunnerun 16 500 → 20 000 px (nødvendig for plass til nye element med trygge soner), par-poeng omrekna per strekk (t.d. Holentrekket 52 000 → 104 000, Bomb Hill 21 000) etter at feilfri robot ga 2–3× par.

## 8. Funn og feil undervegs
1. **Robot krasja etter rail/drop/hip** fordi lågt hinder kom rett etter landing → eg la inn ein «hopp-port» med ekstra avstand etter slike element og rekna hoppsonene mot verste fart (560 px/s).
2. **Boost plassert i blokkert rad** (N5 fanga det) → plassering blir utsett til neste ports trygge rad.
3. **Stress-krasj:** luftpute auka alle hopp, ikkje berre kickere, og roboten overskaut lågt hinder → luftpute gjeld no berre kicker.
4. **Replay avvik** fordi `lean` var kontinuerleg i simuleringa men 3-bit i loggen → kvantisering i `stepRun` (mutant #11 + N9 vakter dette).
5. **Manglande import (`K`) i view.js** knekte E2 under første køyring; eg lagde ein statisk kontroll av udefinerte namn (TypeScript-kompilatoren) som no gir 0 funn.
6. **Knapp-CSS (`#btnRamp`) kolliderte** med v1-regelen og la RAMPAGE-knappen utanfor eigen celle (trykk vart treft av GRAB) → v1-regelen vart gitt nytt namn (`#btnRampSide`).
7. **Kamera** hang etter ved cliff drops (spelaren vart gøymd bak knappane) → vertikal trygg sone.
8. **Samtalepar og kommentar-gjentak:** første versjon kunne gjenta replikkar innan 14 → par blir filtrerte mot sist-brukte (N7).

## 9. Sjekkforslag for menneskeleg speltest (5–10 min)
1. **Knappane (2 min):** Køyr Holentrekket. Treff HOPP + BACKFLIP samstundes. Hald GRAB + FRONTFLIP. Kjennest plasseringa naturleg for tomlane? Er TUCK for stor/liten? Prøv venstrehendt og S/L.
2. **Triks og lufttid (2 min):** Gjer Big Jump på Neumantrekket. Rekk du å sjå lufttidsmålaren og velje 1–3 triks? Kjennest bail rettferdig?
3. **Rails (2 min):** Slopestyle-parken. Pop på ei rail, hald balansen, GRAB, pop av. Er treffsona for lita/stor? Kjennest balansen som ein gøy ferdigheit, eller for sensitiv?
4. **Gjeng og prat (1 min):** Kjem kompisane inn i rett tempo? Er pratet morosamt eller for mykje? Prøv Prat: Lite.
5. **Bomb Hill og Gunnerun (2 min):** Er Bomb Hill nervepirrande utan å vere umogleg? Tør du ta ein drop, og er trygg line tydeleg?
6. **Lyd/ytelse (1 min):** Høyrest musikklaga og kompis-stemmene greie ut? Hakkar det? Merk alt du ikkje likar.
