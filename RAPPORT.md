# Sluttrapport – Rindabotn Rampage v2.1 «Rein styring, stor løpar og lesbare rader»

Alle tal under er frå køyringar mot den **utpakka** `rindabotn-rampage-v2.1.zip` (20 filer), 31. desember 2026, headless Chromium (Playwright) og Node 24 i sandkasse. **Ingenting er testa på ekte Android.** Der eg ikkje har køyrt noko, står det.

## 1. Kort resultat

| Akseptkriterium | Status |
|---|---|
| Ingen HOPP-knapp | ✅ Fjerna frå DOM, CSS, `Input` og testar (U11, E16, L5/N13 sjekkar) |
| Fire triksknappar stabla til høgre (BACK, FRONT, 360, GRAB) | ✅ U11 + L9: same x, aukande y |
| Plusskryss til venstre | ✅ L9: ◄► same y, ▲▼ same x |
| TUCK plassert og grunngitt | ✅ Til venstre for GRAB; grunngjeving i HANDOVER.md; TUCK-side-val og spegling testa |
| Løpar ≥ 2,2× større og aldri under ein knapp | ✅ 75 CSS-px standande = **2,43×** v2 (v2 målt til 30,9); **L1: 0 overlapp i 294 053 rammer** (inkl. roterte ski og stavar +8 px) |
| Ski følgjer kroppen i alle flippar og rotasjonar (L7) | ✅ L7.1 (294 kombinasjonar), L7.2 (piksel), L7.3 (4 122 rammer, maks vinkelhopp 19,4°) |
| ≥ 24 CSS-px mellom radene + grunnmerke på alle objekt (L8) | ✅ Minste radavstand **25,0 CSS-px** (3 og 5 rader, alle zoom); 362 synlege objekt = 362 grunnmerke; kontrast 7,3:1 og 7,0:1 |
| Framsyn-krava | ✅ L3: 0 brot i 294 053 rammer (minste margin 0,0001 s, altså «akkurat nok» der løysaren er presset) |
| Render-smoketest og treff-test | ✅ U14 (209 teikningar i 74 tilstandar + 23 skjermar); L6 (3 456 knappetreff i 72 konfigurasjonar, 0 feil) |
| Alle v2-testar grøne eller dokumentert endra | ✅ med endringar, sjå 4 |
| Sim 300/300 utan krasj for feilfri robot | ⚠️ **300/300 fullførte, men 1 krasj for feilfri robot i 150 økter** (økt 88). Same krasj i uendra v2, sjå 3 |
| Nye mutantar drepne (inkl. ski-rekkjefølgje og radavstand) | ✅ 30/30 (men sjå 5: to mutantar måtte endrast/testar styrkast) |
| Ærleg rapport | Dette dokumentet |

Totalt: **30 einingstestar** (v2: 24), **24 e2e-testar** (v2: 16), sim 300 økter, 30 mutantar.

## 2. Kva som faktisk køyrde (tal)

**Einingstestar** (`node --test`): 30/30. Nye: U14 render-smoketest, U15 innstillingsmigrering, N13 inngangs-mapping, N14 bail-risiko, N15 `skierPose`-invariantar, N16 ski i rørsle + radavstand + figurstorleik.

**Simulering** (`sim.mjs --n=300`, 7 762 567 steg): 300/300 fullførte. Feilfri robot (skill 1): 150/150 fullførte, 1 krasj. Skill 0,6: 99/99, skill 0,2: 51/51 fullførte. 720 terreng utan umogeleg hinder, 27 364 verste-tilfelle-hopp alle innanfor landingssona, stress 72/72 utan NaN, ingen festelåsingar.

**Fysikk uendra:** `sim.mjs --hash --n=60` gir **same hash i v2 og v2.1 (1 252 243 988)** over 1 532 418 steg. (Målt før `par` vart justert; `par` påverkar karakter, ikkje poeng, tid eller krasj.) `stepRun`, `makeTerrain` og robotane er ikkje røde.

**e2e (24/24 grøne):** E1–E9, E11–E17, E19 (v2) + L1_L3_L8 (geometri, 211 s), L1q (hurtig), L2 (storleik + ski-piksel), L4 (HUD), L6 (treff-test), L8 (rader), L9 (layout-kontrakt), S5_S6_S11 (hint, pause, autopause, tilgjenge).

**L1/L3/L8.1/L8.5 – geometri.** 36 konfigurasjonar, 294 053 rammer (annankvar ramme), feilfri robot, alle ni strekk (holen, neuman, park, kalvavatni, bomb, hodlekveskogen, gunvordalen, trakk, pulk). Dekning: 892×412 (M, TUCK høgre: heile strekk); 800×360, 960×444, 740×360, 1024×432 og 1280×412 (S/M/L ønska storleik × TUCK høgre/venstre, to startpunkt per strekk); 892×412 med TUCK venstre × S/M/L; 892×412 og 740×360 venstrehendt. **Ikkje** alle kombinasjonar av alle fem viewportar × alle storleikar × venstrehendt.

| Måling | Resultat |
|---|---|
| Løpar-rektangel (rotert, ski/stavar, +8 px) skjer knapp (L1) | **0** |
| Løpar utanfor skjermen | **0** (+ ekstremhopp vy = −560/−760/−1050: 0 rammer utanfor; topp-y ≥ 6,6 CSS-px) |
| Hinder/pickups i framsyn-vindauget dekt av knapp, alle rader | 0 av 207 002 (rad ±1: 0) |
| Framsyn-brot (L3) | 0 |
| Minste radavstand i verkeleg kamera (L8.1) | 25,0 CSS-px |
| Radband utanfor fritt felt (L8.5) | **0 %** (heile bandet, ikkje berre ±1); kameranivå 0 (alle krav) i 100 % av rammene; prioritetsreglane (nivå 1/2) vart aldri nødvendige |
| Zoom min/maks | 0,5 / 1,62 |

**L2 – storleik:** standande løpar **75 CSS-px** ved zoom 1,62 (låg fart) på 892×412; v2-figuren målt som pikselavgrensing til 27 canvas-px = 30,9 CSS-px → **2,43×**. Ved 560 px/s (zoom 1,15) blir han ca. 53 CSS-px, altså *litt under* 55. Kravet «≥ 55 når han står» held for låg fart. Selfie-ansiktet: kjeldebiletet er 32×32 (v2: 9×9), teikna i ein ellipse på ca. 10,8 verdseiningar (≈ 20 CSS-px ved zoom 1,62).

**L7.2 – ski i piksel** (dei mørke skipikslane, skala 3): flipp 90° gir 10×84 px (høgare enn breie ✓); flipp 180° har skia *over* kroppen ✓; spinn 90° gir ski-breidde 19,5 % av full (< 35 % ✓).

**L7.1 – `skierPose`** (294 kombinasjonar av rotF ∈ {0, ±π/2, π, 3π/2, ±2π}, spinA ∈ {0, π/2, π}, 14 stillingar inkl. grab, bail, rail-variantane, landing, pulk): skianker-avstand til rotasjonssenteret varierer 0,000 px (krav ±0,5); ski/kropp-faktor-avvik 0,0000 (krav ±5 %); ski−kropp-vinkel konstant (avvik 0,0000 rad); ingen NaN. **L7.3:** 4 122 rammer, største vinkelhopp i skia 19,4° (krav ≤ 25°; ei tidlegare versjon hadde 41° ved pop og landing – retta med glatting, sjå 6).

**L4 – HUD** (892×412, 800×360, 740×360; 160 rammer per viewport i fire HUD-tilstandar): 0 overlapp mellom HUD-element, pause, talebobler, hint og trikslinje/merke; 0 hending-boksar over løparen; 0 tekstar < 10 CSS-px; maks 2 sentertekstar; pause-knappen 48×48.

**L8:** L8.2 362 av 362; L8.3 grunnmerka 25,0 CSS-px frå kvarandre, kontrast 7,31 og 6,97 (≥ 3); L8.4 fare-ring berre for hinder i løparen si rad innan vindauget: 15 ringar vist, 0 rammer feil; med «mindre blink» er alfa konstant 0,8.

**L9 (layout, målt i CSS-px):** trikskolonne S 84×56, **M 90×60**, L 96×68; TUCK M 100×60. Kolonnehøgd M = 252 px = **61,2 %** av 412. **Effektiv storleik:** 892×412, 960×444, 1024×432, 1280×412 → M; 800×360 og 740×360 → S. **L blir aldri vald på 892×412** (L-kolonna er 284 px = 69 %); L krev ca. ≥ 458 px høgd. 

**Sidefelt:** margane er 79,8 px (892×412), 80 (800×360), 85 (960×444), 50 (740×360), 128 (1024×432), 274 (1280×412), 317 (1366×412). **Terskelen i oppdraget (64 px) held ikkje** – pluss-krysset er 188 px breitt og trikskolonna + TUCK ca. 200 px, så ei 64 px-kolonne rommar ikkje knappane. Eg let `mode` bli utleidd av faktisk overlapp: `side` når ingen knapp overlappar spelflata (testa: 1280×412 og 1366×412 = side; alle andre = over). Den eksakte terskelen ligg mellom 128 og 274 px per sidefelt (rekna ≈ 200–210 px); han er ikkje binærsøkt.

**S5–S6–S11:** kvart av dei fem hinta vist nøyaktig 2 gonger og forsvinn, kjem ikkje att; aldri medan Rampage/kombo er aktiv; plassert utan å treffe løpar, knapp eller HUD. Pause-panelet har CRT/Prat/Musikk/TUCK-side/Radlinjer; autopause ved `blur` og `visibilitychange` (v2 hadde berre portrett). Landingsguiden er av i Bumsar (testa), og fargeblind-modus skiftar alle seks palettar (boost, fartsfelt, spor, trygg line, rail-hint, fare-ring).

## 3. Funn og avvik frå oppdraget

1. **Feilfri robot krasjar éin gong i 150 økter.** Økt 88 (Hodlekveskogen, omgang 9, Lokal, frø 1616). Same krasj i uendra v2-kode (same sim, same frø). Eg har ikkje røyrt fysikk eller robot (hard krav 3), så kravet «0 krasj» er *ikkje* oppfylt i streng forstand; `sim.mjs` har økt 88 som «kjend v2-funn» og feilar på alle andre krasj. Bør etterforskast i ein fysikk-oppgåve.
2. **Manglande filer i materialet.** `sim.mjs`, `manifest.webmanifest` og `LICENSE` fanst ikkje i det eg fekk. Eg skreiv dei på nytt. **`sim.mjs` er ny**: tala for økter, terreng, stress og mutasjon er difor ikkje direkte samanliknbare med v2-rapporten (t.d. min. tid att). Manifestet er laga for å tilfredsstille U11; det kan avvike frå originalen.
3. **Sidefelt-terskel** – sjå 2.
4. **Storleik L** er i praksis berre aktiv på høge skjermar. S-kolonna på 360 px høge skjermar er 236 px = 65,6 % av høgda (S er golvet 56 px, så 62 %-kravet kan ikkje haldast der).
5. **Rotasjon frå bakken:** `stepRun` nullstiller sin eigen `pre`-buffer (`clearTricks`) før hopplepp-oppstarten les han, så «via `pre`» (forslaget i 1.1) går ikkje utan å endre fysikken. Eg la mappinga i `ActionBuilder`: pop i trykk-rammen, rotasjon fyrste luft-ramme (≤ 14 rammer venting), berre viss ballistisk lufttid (`popAirTime`) rekk ≥ 85 % av rotasjonen. Same handlingsmodell for robot og tastatur.
6. **Ski-vinkelhopp:** første versjon hadde 41° hopp ved pop og landing (lufta brukte rå vinkel, bakken glatta). Retta med glatting av kroppsvinkel og glidande ski-vinkel mot måla (grab, nese/hale) – ingen fysikk.
7. **Løpar ute av skjermen i høge hopp** (oppdaga ved skjermbilete, ikkje av L1): kameraet klemde berre mot knappar. Løysaren krev no at heile figuren er innanfor skjermen; zoom-golvet er 0,28 (Big Jump med luftpute). Fast test i L1q.
8. **Fare-ringen kan ikkje slåast av.** «Utan radlinjer» på skjermbileta betyr utan radlinjer, men *med* ring (oppdraget kravde berre rolegare ring ved `reduceFx`).
9. **Kontrast ≥ 4,5:1 (S12)** er ikkje automatisk målt. HUD-tekst, rival-namn og verdsetikettar ligg på mørk plate (≈ 80 % `#0b1f3a`); hending-boksar er mørke; talebobler har mørk tekst på lys bakgrunn. Berre grunnmerka (L8.3) er kontrastmålte.
10. **Bail-risiko (N14).** Robot, 150–400 px/s: *flat mark* n = 150, *liten kicker* n = 78. Bail-andel er **0 %** både i v2-inngang (HOPP + flip éi ramme seinare), i v2.1 utan lufttid-sjekk og i v2.1 med lufttid-sjekk. Fullførte flippar: flat 100 % → 100 %; kicker 16,7 % (v2-emulering) → 100 %. Det siste skuldast at v2-emuleringa mi sender flippen før kicken har popa; ikkje ein ekte v2-menneskeprøve. Menneskeleg bail-andel er *ikkje* målt. Lufttid-sjekken gir ingen målbar forskjell for roboten, men er eit sikringsnett mot flipp med for kort lufttid.

## 4. Endringar i testar og toleransar (alle medvitne)

| Test | Endring | Grunn |
|---|---|---|
| U10 | CRT-standard: testen slår CRT *på* og ser at han lagrast, og sjekkar `ui = 2`, M, Prat lite, vChat 0,5 | Ny standard (S7/del 3) |
| U11 | Fjerna `data-btn="jump"`; lagt til: ingen HOPP-knapp, rekkjefølgje BACK/FRONT/360/GRAB, `#pad` utanfor `#stage`, CRT av, cache -v4, versjon 2.1.0 | 5.1 |
| N11 | `ab.poll()` i klassisk touch-test får `{air:true}` | `poll` tek tilstandsobjekt |
| N5 | **Styrkt:** magnet må samle frå 70 px innan 3 steg, og *ikkje* utan magnet | Mutant v2-15 overlevde (sjå 5) |
| E6 | CHECKPOINT-sjekken les `R.curB/R.bq` i staden for `R.shouts` | Hending-rad erstattar stabla tekst |
| E9 | Innstillingar i faner (`setTab`), CRT slått på før reload, cache -v4, selfie i Data-fana | S8 |
| E15 | Oppdateringssimulering til **-v5** (frå -v4) | Hard krav 5 |
| E16 | **Skriven om** etter oppdraget (pop + flipp, GRAB utan rotasjon, 360-retning, multitouch, TUCK + ▲, rail GRAB/BACK) | 5.1 |
| E17 | Eksport/import via Data-fana | S8 |
| N2, E11 | **Uendra** (kjørte grøne). N2 testar `stepRun` direkte; mappinga er testa i N13. | |
| N9 (replay) | Uendra; hash identisk | |

Ingen toleranse er løysa. Ingen test er sletta. e2e-testar som sjekka vertikale radposisjonar i piksel: ingen fanst.

## 5. Mutasjonstesting

**30/30 drepne** i siste køyring (utpakka ZIP). Første køyring: 28/30.
- **v2-15 (magnet) overlevde** (var òg svak i v2: løparen køyrer gjennom pickupen uansett). N5 styrkt, drepen.
- **v21-06 (HUD-sikring)** i fyrste form (`a=30, b=610`) overlevde L4 fordi HUD-stolpebreidda er klemt til 260 px, så mutanten var i praksis ekvivalent. Eg byte mutanten til `bw = 560` (L4 feilar då). Dette er ei omdefinering, ikkje ei testforsterking.
- **v21-03 (kamera-klemming):** første mønster vart ikkje utført (patch fanst ikkje); omskriven til «alltid godta glatta tilstand», drepen av L1q.
- **De 20 «v2-mutantane» er ikkje dei opphavlege:** `sim.mjs` mangla, så eg gjenskapte 20 mutantar i same område (hoppsone, rail, triks, gjeng, boost, tidsgrense, Bomb Hill, migrering, replay, prat, filtal, magnet, slow-mo, dommar, bomb-sone, knappestorleik, cache). 
- Nye v2.1-mutantar: v21-01 (pop-på-bakken borte → N13), 02 (bytta knapp-rekkjefølgje → U11), 03 (kamera → L1q), 04 (løparstorleik 1× → N16), 05 (TUCK til venstre for krysset → L9), 06 (HUD → L4), 07 (sidefelt-terskel → L9), 08 (autopause borte → S5/S6), **09 (ski teikna før rotasjon, v2-feilen → N15)**, **10 (radavstand 5,5 px → N16)**.

## 6. S-lista: kva eg gjorde

| | Status |
|---|---|
| ★ S1 render-smoketest (U14) | ✅ |
| ★ S2 treff-test (L6) | ✅ |
| ★ S4 ytelse | ✅ delvis: (a) himmel/fjellrygg offscreen, (b) tekst-atlas + bitmap-cache, (c) partikkel/spor-pool, (d) `skierPose` utan allokering; **p95 < 20 ms ikkje nådd**, sjå 7. Radlinjer allokerer ikkje nye objekt per ramme, men `setLineDash([])` og HUD-strengar gjer det. Ikkje heap-profilert per ramme. |
| ★ S5 første-gongs-hint | ✅ |
| ★ S6 pause-panel + autopause | ✅ |
| ★ S10 kalibrering | ⚠️ delvis, sjå 8 |
| S7 rolegare prat | ✅ (`vChat` 0,5, Prat «lite», migrering éin gong via `ui`-versjon) |
| S8 faner | ✅ Kontroll/Grafikk/Lyd/Tilgjenge/Data; `data-act`-ID-ar behaldne, `setTab` ny |
| S9 «NESTE KICKER» | ✅ vist når luftpute er aktiv (testa berre indirekte via U14) |
| S11 tilgjenge i e2e | ✅ |
| S12 kvalitetsmål | ✅ delvis (energibar, kompis-namn berre når dei snakkar, mørke plater); kontrast ikkje målt automatisk |

## 7. Ytelse (headless Chromium, programvare-rendering; ikkje ekte Android)

| Måling (4× CPU-throttling, Park, full gjeng) | v2 | v2.1 |
|---|---|---|
| JS per ramme (steg + teikning), p50 / p95 / maks | 4,7 / **211** / 296 ms | 5,3 / **50** / 763 ms |
| Berre teikning, p50 / p95 (CDP-profil, 240 rammer) | 5,0–5,5 / ca. 190–199 ms | 4,2–5,3 / 50–62 ms (dsf 1 / dsf 2) |
| rAF-intervall 4×, median / p95 / maks | 33,3 / 66,8 / 116,7 ms | 33,4 / **83,3** / 266,7 ms |
| rAF 1× (utan throttling), median / p95 / maks | 16,7 / 16,8 / 16,8 | 16,7 / 16,7 / 33,4 (éin spiss) |
| Heap (E13) | 2,7 / 3,1 / 3,5 MB | 3,1 / 3,7 / 4,3 MB |

**p95 < 20 ms er ikkje nådd.** JS-tida per ramme er 4× betre i p95, men rAF-p95 er ikkje betre (A/B: 83,3–100 ms i begge versjonar; 16,7 ms-kvantisering og søppelinnsamling dominerer, og tala svingar frå køyring til køyring). Ei samanlikning mot v2 på same kjøring gir difor ikkje ei påviseleg rAF-betring. 2× intern oppløysing kostar i målinga ca. +1 ms p50 og +12 ms p95. Målingar vart nokre gonger påverka av att-liggande Chromium-prosessar; eg rydda og køyrde om (tala over er frå rolege køyringar). «Minnetest med tvungen GC» er ikkje ein eigen test; E13 loggar heap, ikkje GC-tvang.

## 8. S10 – karakterkalibrering (n = 24 per kombinasjon, nivå 1, Lokal)

Grenser (uendra): D < 0,35 ≤ C < 0,65 ≤ B < 0,95 ≤ A < 1,3 ≤ S. Mål: skill 0,2 → D–C, 0,6 → C–B, 1 → A–S+. Andel som treff målet, **før → etter** (justert `par`):

| Strekk | par før → etter | skill 1 (A–S+) | skill 0,6 (C–B) | skill 0,2 (D–C) | minste tid att (feilfri) |
|---|---|---|---|---|---|
| holen | 104 000 → 94 100 | 54 → 67 % | 63 → 63 % | 100 → 100 % | 38,3 s |
| neuman | 99 000 → 118 300 | 83 → 63 % | 29 → 63 % | 100 → 100 % | 38,7 s |
| park | 204 000 → 177 500 | 46 → 63 % | 63 → 58 % | 100 → 100 % | 51,0 s |
| kalvavatni | 60 000 → 42 600 | 67 → 92 % | 75 → 79 % | 100 → 96 % | 42,7 s |
| hodlekveskogen | 126 000 → 151 800 | 79 → 75 % | 54 → 75 % | 100 → 100 % | **10,4 s** |
| gunvordalen | 160 000 → 196 000 | 92 → 58 % | 38 → 54 % | 83 → 92 % | 24,3 s |
| trakk | 64 000 (uendra) | 79 % | 50 % | 96 % | 32,0 s |
| bomb | 21 000 → 17 900 | 38 → 100 % | **63 → 0 %** | **100 → 0 %** | 26,3 s |
| pulk | 14 700 → 12 500 | 58 → 88 % | **50 → 17 %** | **100 → 0 %** | 21,7 s |

- Eg valde `par` per strekk ved å maksimere den svakaste skill-gruppa (rutenett over par-multiplikator). Same 24 frø vart brukt til tilpassing og måling, så **tala er optimistiske**; bør verifiserast på nye frø.
- Det blei **ikkje** ei jamn forbetring: på dei sju strekka der robot-skill har effekt (utan bomb/pulk) gjekk skill 0,6 frå 53 → 63 % og skill 0,2 held seg på ca. 97 %, medan skill 1 er uendra totalt (71 → 71 %): holen, park og kalvavatni gjekk opp, neuman og gunvordalen gjekk ned. 
- **Bomb Hill og Rødekorspulken:** roboten sin skill påverkar ikkje utfallet (alle tre skill gir identisk fordeling: A 23, S 1). Mål for skill 0,2 og 0,6 kan difor ikkje nåast med `par`; eg flytta berre `par` slik at feilfri robot får A–S. Det gir at 0,6/0,2 *bryt* målet der (0 %) – ein robot-artefakt, ikkje nødvendigvis eit menneskeproblem.
- **Minste tid att for feilfri robot per omgang** (sim, 150 økter): omg. 1 17,8 s · 2 17,4 · 3 8,4 · 4 13,1 · 5 4,3 · 6 8,7 · 7 5,6 · 8 13,8 · **9 2,8 s** · 10 12,0 s. (v2-rapporten: 3,2 s i omgang 7; ny `sim.mjs` og andre frø.) Dette er for knappe marginar for menneske. **Forslag etter menneskeleg speltest** (ikkje gjort): auk tidsgrensa med 10–15 % i omgang 5–10 på Hodlekveskogen (10,4 s margin ved omgang 1 for roboten) og vurder «feilfri robot ≈ A» som kalibreringsmål i staden for S.

## 9. Ikkje verifisert

- Ekte Android: tommel-rekkevidde, om TUCK-plasseringa kjennest rett, kva som skjer med ekte multitouch/palm rejection, haptikk, lyd (stemmer, musikk), batteri/varme, ytelse på ekte GPU og mellomklasse-CPU.
- Om 25 CSS-px mellom radene og fare-ringen *faktisk* gjer hinder lette å lese for eit menneske på ein telefon (målt: avstand, kontrast, 0 dekte hinder; ikkje: lesbarheit).
- Om skia ser rett ut i rask rotasjon for auga (skjermbilete og invariantar er sjekka; rørsla i 60 fps er ikkje vurdert av eit menneske).
- Om kamera-tilten (50 % av helninga) og zoomen gir kvalme eller uvante rørsler.
- Menneskeleg bail-andel for «pop + flip».
- L1 er målt med roboten (skill 1) på tre rader/fem rader som køyrer 'ideelt'; eit menneske som byter rad raskt kan gi andre kamerabanar. Radbyte vart ikkje fuzza i L1.
- Dei 20 gjenskapte v2-mutantane er ikkje dei same som i v2.
- Sidefelt-terskelen er ikkje binærsøkt.
- Ingen e2e køyrde med `RR_FULL=1` (fleire frø) – berre standardutvalet.
- Etter siste testkonstant-endring (v2-referanse 29,7 → 30,9 CSS-px) vart berre einingstestane og L2 køyrde på nytt, ikkje heile e2e (koden er byte-identisk med den fullt testa ZIP-en; berre testfilene endra seg).

## 10. Kva eg droppa eller forenkla
- «Skjermbilete av kvart strekk og kvar overgang på 892×412 og 800×360»: tatt for alle ni køyrestrekk, motbakke, tre bonusrundar, heis, buss, banner, resultat og tittel på begge viewportar. Ikkje kvar *kombinasjon* av forgreining/omgang.
- Rail-variantane (50-50, slide, nese, hale) er med som eigne skjermbilete og i eit nærbilete. Slide har svært korte ski i sideprofil, så han ser nesten ut som ein stilling utan ski – det er meint, men kan sjå rart ut.
- «Slapstick: eitt ski glir i ein liten sirkel»: implementert i bail-animasjonen (`phase`) og dekt av invariant-testane (N15), men ikkje vurdert visuelt.
- Tittel-/kartskjermane vart ikkje redesigna.

## 11. Lagra filer utanfor ZIP-en
Skjermbilete (63 enkeltbilete, tekne frå den utpakka ZIP-en) og to mosaikkar ligg utanfor ZIP-en: `MOSAIKK_hovud.png` (alle strekk, tilstandar, sidefelt, 5 rader med og utan radlinjer, hint, pause) og `MOSAIKK_ski_serier.png` (8 rammer av backflip, 360 og cork). Eg rekna ikkje med dei som bevis for riktig *kjensle*.

## 12. Speltestforslag (5–10 min, ekte Android, landskap)
1. **Tomlar (2 min):** Spel Holentrekket. Når tomlane alle knappar utan å flytte handa? Kjennest TUCK til venstre for GRAB rett – prøv TUCK-side venstre. Test M og S, og venstrehendt.
2. **Pop og bail (2 min):** Trykk BACK/FRONT/360 på flat mark og på små kickerar. Får du uønskte hopp eller bails? Trykk GRAB for «berre hopp».
3. **Løpar og kamera (1 min):** Er løparen godt synleg i alle stillingar? Dekkjer noko knapp noko viktig? Er framsynet nok ved full fart?
4. **Rader (2 min):** Gunnerun og Hodlekveskogen. Ser du kva rad kvart hinder står i? Hjelper fare-ringen, eller er han støy? Prøv Radlinjer Av/Lett/Tydeleg frå pausemenyen.
5. **Ski (1 min):** Backflip, 360, cork, grab og rails. Ser skia rette ut i rask rotasjon?
6. **Hint og prat (1 min):** Kjem hinta til rett tid og forsvinn dei? Er Prat «Lite» greitt?
7. **Ytelse (1 min):** Bomb Hill med full gjeng – hakkar det? Blir telefonen varm?

## 13. Ny releasetekst (nynorsk)

**Rindabotn Rampage v2.1 – «Rein styring, stor løpar og lesbare rader»**

Dette er ei oppgradering av v2 som ordnar opp i det som var vanskeleg å sjå og styre på ein ekte telefon.

- **Ingen HOPP-knapp lenger.** Trykk BACK, FRONT, 360 eller GRAB på bakken, så får du pop og triks i same trykk. GRAB gir berre hopp med grab.
- **Nytt knappeoppsett.** Fire triksknappar stabla til høgre, pluss-kryss til venstre, TUCK til venstre for GRAB (kan flyttast i Innstillingar). Meir lesbare knappar.
- **Mykje større løpar** med kontur og skugge. Kameraet zoomar inn rundt han og held han frå alle knappar.
- **Skia følgjer deg** i flippar, 360, cork og grab.
- **Tydelegare rader.** Minst 25 CSS-px mellom radene, grunnmerke under alle hinder, stipla radlinjer og ein stripa fare-ring.
- **Rein HUD.** Trikslinja og merke står ved løparen og blir køa i staden for å bli stabla.
- **CRT-filteret er av som standard.** Prat er «Lite» som standard.
- **Første-gongs-hint, nytt pause-panel og innstillingar i faner.**
- Appen autopausar når du byter fane.

Oppgradering: innstillingane blir justerte éin gong (CRT av, knappestorleik M, Prat lite). Framdrifta di blir behalden.

*Kjende avgrensingar: ikkje testa på ekte Android. Ytelsen på svake einingar er framleis ikkje innanfor målet. Feilfri robot kan krasje i éin av 150 økter (gammalt v2-funn).*

---

# Vedlegg: sluttrapport v2 (uendra frå v2-leveransen; tal og påstandar gjeld v2)

## Sluttrapport – Rindabotn Rampage v2 «Gjengen på Rindabotn»

Skriven 31.12.2026. Alle tal under kjem frå køyringar eg faktisk gjorde **mot den utpakka ZIP-fila** (`rindabotn-rampage-v2.zip`, 20 filer). Det som ikkje er køyrt, står under «Ikkje verifisert».

### 0. Utgangspunkt og avvik frå v1-materialet
- Eg fekk v1-filene `index.html`, `sw.js`, `package.json`, `data.js`, `engine.js`, `view.js`, `app.js`, `unit.test.js`, `e2e.py`, README, TECH, RAPPORT og research. **`sim.mjs`, `manifest.webmanifest`, ikona og `LICENSE` følgde ikkje med.** Eg har derfor skrive `sim.mjs` på nytt, laga nytt manifest, teikna nye ikon (enkel kode-generert teikning, ikkje v1-ikona) og lagt til MIT-lisens (Stein Olav Ness, 2026).
- Eg køyrde v1-testane først: v1 e2e var **13/13 grøn**. v1 U12 feila berre fordi `sim.mjs` mangla.
- Eg bygde v2 oppå v1-koden, ikkje frå null. `engine.js` er framleis rein (U11 sjekkar: ingen `Date`, `Math.random`, DOM).

### 1. Sluttresultat (utpakka ZIP)
| Kontroll | Resultat |
|---|---|
| Filer i ZIP | **20** (maks 20), U12 verifiserer |
| Einingstestar (`node --test`) | **24/24 grøne** (U1–U13 + N1–N12; 12 frå v1 + U13 + 11 nye N-testar) |
| Simulering | **300 av 300 økter fullførte**, 7 588 109 simuleringssteg, 720 terreng, 72 stress-køyringar, **0 NaN, 0 fastlåsingar, 0 umogelege hinder** |
| e2e (Playwright, Chromium, 892×412 touch) | **16/16 grøne** (13 v1-testar behaldne/tilpassa + E16, E17, E19) |
| Mutasjonstesting | **20/20 mutantar drepne** (sjå 3) |
| Ytelse | Sjå 4. **Målet p95 < 20 ms på 4× CPU-throttling er IKKJE nådd.** |

### 2. Kva som er kjeldebasert, tolka eller fiksjon
- **Kjeldebasert (frå v1, uendra):** 29 uttrykk med kjelde og sikkerheitsgrad, Rindabotn/Hodlekve, Neumantrekket, Kalvavatni, Vardafjellet, Kambafjellet, Blåfjellet, Stilledalen, trakkemaskina m.m. (research/). **Eg har ikkje køyrt nye nettsøk i v2**; ingenting nytt er påstått som «sikker».
- **Fiksjon (merkt «usikker/stilisert» i `research/elementtabell.md`, rad 20–28):** Slopestyle-parken, Bomb Hill, alle rails, alle hopptypar, kompisane (oppdikta namn), tilskodarar langs Bomb Hill.
- **Tolka:** **Gunnerun** er tolka som vidareutvikling av Gunvordalen-linja (som sjølv er usikker). Rødekorspulken er framleis tolking.
- **Replikkar:** 531 i alt (153 v1 + 216 gjeng + 60 samtalepar à 2–3 = 132 + 30 dommarkommentarar). Av dei 378 nye er **81 `uttrykk`, 1 `trekk` og 296 `forslag`** (kreativ blanding utan kjelde). Merkinga er maskinell (regex mot lista). **Replikkane må lesast av ein lokalkjend**; eg har ikkje verifisert uttale eller daglegbruk.

### 3. Testar som faktisk køyrde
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

### 4. Ytelse (faktiske tal; headless Chromium utan GPU, ikkje ekte Android)
| Måling | Resultat |
|---|---|
| rAF-intervall, full fart, park + 4 følgjarar | median 16,7 ms, **p95 16,8 ms**, maks 33,3 ms |
| rAF-intervall, 4× CPU-throttling | median 33,3 ms, **p95 66,8 ms**, maks 116,7 ms. **Mål (p95 < 20 ms) ikkje nådd.** v1 på same metode: p95 66,6 ms, så v2 er ikkje dårlegare, men heller ikkje betre. |
| JS-tid per ramme (steg + teikning) med 4× throttling | median 5,0 ms, p95 205,8 ms, maks 419 ms (spikar, truleg canvas-flush i programvare-rendring) |
| Partiklar | maks 327 (tak 400) |
| Adaptiv kvalitet | Skrudd ned til nivå 0 to gonger under 4× throttling (verkar) |
| Minne (tvungen GC) | heap 3,2 → 3,5 MB over 7 200 steg (grense +12 MB); E13: 2,7 → 3,5 MB |

Eg veit ikkje om dette gir 60 fps på mellomklasse Android. Sannsynlege flaskehalsar: tekst teikna glyf for glyf med `drawImage`, og bakgrunnslag som ikkje er førehandsrendra i offscreen-canvas.

### 5. Ikkje verifisert
- **Ytelse på ekte Android** og 60 fps der.
- **Lytta lydkvalitet.** E14 viser berre at AudioContext køyrer og at musikklag, effektar, stemmer, hall og jubel blir planlagde utan feil (lagstatus er sjekka i `stats.layers`). Eg har ikkje høyrt noko, og kompis-stemmene kan høyrast irriterande ut.
- **Haptikk** (mønster er definerte, ikkje kjende på ei hand).
- **Menneskeleg speltest og kjensle** av dei nye kontrollane, balansen på rails, treffsona og vanskegrad. Alt er kalibrert mot robotar. Robotane bruker handlingsmodellen, men ikkje fysiske tomlar.
- **Rundetid for menneske.** Roboten brukar 6,4–7,8 min per runde (15 strekk). Spesifikasjonen ba om 10–14 min; eg har ikkje klart å dokumentere det for menneske.
- Landingsguiden på Bumsar-nivå (skal vere av) er sett i data (`diff.guide = false`), men er ikkje testa i e2e.
- Fargeblind-palett er berre delvis dekt (boost, fartsfelt, spor og landingsguide, ikkje heile UI).
- Ingen nye nettsøk eller lokalkjend gjennomgang av replikkar.

### 6. Kva eg droppa eller forenkla, og kvifor
**Droppa (B-bonus, ikkje obligatorisk):** Sogndal Open (kvalifisering/finale), Dagens vri, Kveldsøkt (lysløype og fakkellys; nordlys finst berre i pulk-strekket), betre vêr (snøbyge/vind som eigne tilstandar), «la ein slått rival bli ven», poengkort med gjengen på (gjengbilete finst på resultat- og sluttskjermen, ikkje på det delbare kortet), eksplisitt gjeng-modus i hot-seat (kvar spelar får likevel eigen økt, eigen gjeng og eigen poengsum), animert tittelskjerm der gjengen *køyrer forbi* (no følgjer fire kompisar etter skiløparen, men animasjonen er enkel).
**Forenkla:**
- «Førehandsrendra parallakslag (offscreen canvas)» er ikkje gjort; det finst 4 fjellryggar og 3 tre-lag teikna direkte, pluss eit cacha ditra mønster (dithering).
- Bratte sider i Gunnerun gir fart og hip-hopp ut; «kasta tilbake» er berre ein melding (`wallBounce`) ved for låg fart.
- Gap-hopp med for låg fart: du glir over med fartstap og energi −2 (ikkje fall i hol).
- Luftpute gjeld hopp frå leppe (kicker), ikkje vanlege hopp over småhinder (testen N5 verifiserer +30 % pop på kicker).
- Boost-kommentarar nyttar same replikkpool for alle boost.
- Kommentarar har eigne boble-posisjonar over kompisane, men berre to samtidige (som spesifisert).

### 7. Endringar i testar og toleransar (alle gjort medvite)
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

### 8. Funn og feil undervegs
1. **Robot krasja etter rail/drop/hip** fordi lågt hinder kom rett etter landing → eg la inn ein «hopp-port» med ekstra avstand etter slike element og rekna hoppsonene mot verste fart (560 px/s).
2. **Boost plassert i blokkert rad** (N5 fanga det) → plassering blir utsett til neste ports trygge rad.
3. **Stress-krasj:** luftpute auka alle hopp, ikkje berre kickere, og roboten overskaut lågt hinder → luftpute gjeld no berre kicker.
4. **Replay avvik** fordi `lean` var kontinuerleg i simuleringa men 3-bit i loggen → kvantisering i `stepRun` (mutant #11 + N9 vakter dette).
5. **Manglande import (`K`) i view.js** knekte E2 under første køyring; eg lagde ein statisk kontroll av udefinerte namn (TypeScript-kompilatoren) som no gir 0 funn.
6. **Knapp-CSS (`#btnRamp`) kolliderte** med v1-regelen og la RAMPAGE-knappen utanfor eigen celle (trykk vart treft av GRAB) → v1-regelen vart gitt nytt namn (`#btnRampSide`).
7. **Kamera** hang etter ved cliff drops (spelaren vart gøymd bak knappane) → vertikal trygg sone.
8. **Samtalepar og kommentar-gjentak:** første versjon kunne gjenta replikkar innan 14 → par blir filtrerte mot sist-brukte (N7).

### 9. Sjekkforslag for menneskeleg speltest (5–10 min)
1. **Knappane (2 min):** Køyr Holentrekket. Treff HOPP + BACKFLIP samstundes. Hald GRAB + FRONTFLIP. Kjennest plasseringa naturleg for tomlane? Er TUCK for stor/liten? Prøv venstrehendt og S/L.
2. **Triks og lufttid (2 min):** Gjer Big Jump på Neumantrekket. Rekk du å sjå lufttidsmålaren og velje 1–3 triks? Kjennest bail rettferdig?
3. **Rails (2 min):** Slopestyle-parken. Pop på ei rail, hald balansen, GRAB, pop av. Er treffsona for lita/stor? Kjennest balansen som ein gøy ferdigheit, eller for sensitiv?
4. **Gjeng og prat (1 min):** Kjem kompisane inn i rett tempo? Er pratet morosamt eller for mykje? Prøv Prat: Lite.
5. **Bomb Hill og Gunnerun (2 min):** Er Bomb Hill nervepirrande utan å vere umogleg? Tør du ta ein drop, og er trygg line tydeleg?
6. **Lyd/ytelse (1 min):** Høyrest musikklaga og kompis-stemmene greie ut? Hakkar det? Merk alt du ikkje likar.
