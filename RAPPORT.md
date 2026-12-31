# Sluttrapport – Rindabotn Rampage (revisjon 2: maks 20 filer)

Skriven 31.12.2026. Tala kjem frå testkøyringar som faktisk vart gjorde. Ei mindre feilrapportering frå fyrste leveranse er retta nedanfor.

## Kva som er endra i denne revisjonen
**Filtalet gjekk frå 37 til 19** (grensa var 20, inkludert dokument og testar):

| Før | Etter |
|---|---|
| 16 JS-filer | 4 modular: `data.js` (data + framdrift + lagring), `engine.js` (kjerne, modus, robot, økt), `view.js` (font, figurar, teikning, lyd, skjermar), `app.js` (inngang + oppstart) |
| `css/style.css` | innebygd i `index.html` |
| 3 ikon | 2 ikon (192 og 512; 512 har trygg sone og er `any maskable`) |
| `package.json` | beholdt (treng `"type": "module"` for Node-testane) |
| 2 skjermbilete-mosaikkar + 5 resultat-JSON | 1 mosaikk; resultat blir generert til `tests/ut/` (ikkje i pakka), og tala står under |

**Filene (19):** `index.html`, `manifest.webmanifest`, `sw.js`, `package.json`, `icons/icon-192.png`, `icons/icon-512.png`, `js/data.js`, `js/engine.js`, `js/view.js`, `js/app.js`, `research/elementtabell.md`, `research/uttrykk.md`, `README.md`, `TECH.md`, `RAPPORT.md`, `tests/unit.test.js`, `tests/sim.mjs`, `tests/e2e.py`, `tests/skjermbilete-mosaikk.png`. Ei ny testkontroll (U12) feilar om prosjektet har fleire enn 20 filer.

Ingen spelreglar, tal eller grafikk er endra. Berre filstrukturen, cachenamnet (`rindabotn-rampage-v2`, fordi filsettet er nytt) og nokre testar.

## Feil og funn i revisjonen
1. **Samanslåinga skapte ein ekte feil som testane fanga:** `index.html` peikte framleis på `js/main.js`, som ikkje fanst lenger. Einingstest U11 feila på det og vart retta før noko vart levert (`js/app.js`).
2. **Samanslåing av modular:** namnekonfliktar mellom filer (`stars`, `fmt`, `MAP`, `R/disc/poly`, `clamp`, duplikate eksportar) vart løyste, og eg køyrde ei eiga statisk kontroll for ukjende identifikatorar på alle fire modulane (ingen funn; kontrollen vart verifisert mot ei fil med ein medvite feil, og er ikkje ein del av pakka).
3. **Retta test (ikkje spelkode):** E7 (hot-seat) kravde at spelar 2 (robot skill 0,8) skulle ha minst like mange poeng som spelar 3 (skill 0,5). Det er ikkje garantert, for hot-seat-frøet kjem frå `Date.now()`. Ei køyring feila med 92 825 mot 92 830. Testen krev no at den feilfrie spelaren slår begge dei andre og at vinnarskjermen nemner den med flest poeng. E7 vart køyrd tre gonger etterpå og var grøn alle tre.

## Kva er kjeldebasert, tolka og usikkert (uendra frå fyrste leveranse)
Heile kjeldegrunnlaget står i `research/`. Hovudpunkt:
- **Stadfesta:** fem skitrekk og 14 nedfartar, Dalalåven, Rindabotn (950 moh), Vardafjellet, Kambafjellet 1 220 moh, Blåfjellet 1 397 moh med varde, skaret, Stilledalen, Britasteinen, Høgehaug 980 moh, «E6», trakkemaskina, at skibuss finst, og dei fleste dialektuttrykka.
- **Rødekorspulken er tolka og usikker.** Eg fann ingen Røde Kors-hytte eller garasje ved skiheisen (berre «Rødekors-kassen» på ei anna rute).
- **Usikre:** Gunvordalen med parkering, ruta Gunvordalen → Rindabotn for skibussen (ingen rutenummer er påstått), namnet «Hodlekveskogen», og utsjånaden av alt (alt er stilisert).
- **Uttrykk:** 29 stykke, 18 sikre, 10 truleg og 1 usikker (*kefo*). Nr. 17–21 (Hafslo og Vik) er overtekne frå Fjøraflyg og ikkje kontrollerte på nytt. 153 replikkar (72 av dei oppdikta) bør lesast av ein lokalkjend.
- Nettsøka vart køyrde 31.12.2026. Dei to fyrste søka gav «Expired» i første leveranse, og då var påstanden om at kjeldene var gjennomgåtte feil. Dei vart køyrde om att og lukkast.

## Testar som køyrde
**Einingstestar (`node --test`): 12/12 grøne** (U1–U12): data og replikkar, determinisme, 490 terreng utan umogleg hinder, fysikk med fuzz mot NaN og fastlåsing, motbakke, bonusrundar, heis/buss, heil økt (begge forgreiningar, omgang 2–3, FORTSETT?-nedteljing 10→0, tre fortset, sjekkpunkt, Rampage 8 s med dobbel poengsum, ×8, rival), framdrift og dagleg frø, lagring med korrupt data, statisk kontroll (relative stiar, ingen eksterne URL-ar, precache = filer, manifest, ikon, `engine.js` utan DOM og tilfeldigheit) og filtal ≤ 20.

**Simulering (`tests/sim.mjs`):**

| Køyring | Økter | Strekk | Krasj | Tidsavbrot | NaN | Fastlåst |
|---|---|---|---|---|---|---|
| Feilfri robot, omgang 1–5 | 200 | 2 600 | 0 | 0 | 0 | 0 |
| Feilfri robot, omgang 6–10 | 100 | 1 300 | 0 | 0 | 0 | 0 |
| Robot med mange feil (skill 0,5), omgang 1–5 | 200 | 2 600 | 974 | 0 | 0 | 0 |
| Svak robot (skill 0,1), omgang 1–5 | 40 | 520 | 358 | 0 | 0 | 0 (1 fortset brukt) |

Alle 7 020 strekk (inkludert motbakkar og bonusrundar) vart fullførte, ingen kom til spelslutt. Minste tid att for den feilfrie roboten var 11,8 s (omgang 1–5) og 9,5 s (omgang 6–10). Farten stig frå 261 til 366 px/s frå omgang 1 til 10, tidsgrensa fell frå ×1,25 til ×1,15 av estimert tid, og rytmevindauget fell frå 75 til 45 ms. Poeng/par for den feilfrie roboten fell frå 1,06 til 0,57, så S blir sjeldnare i seine omgangar.

**Motbakke:** perfekt kadens 4,98–5,03 s (krav 4,5–5,5), middels rytme 7,8–7,9 s, treg rytme 26 s, og stopp gir sleng tilbake (framdrift 0,375 → 0).

**End-til-end med Playwright (Chromium 149, 892×412 med touch, `page.clock`):** E1 attract og start, E2 heile runden i begge forgreiningar (13 strekk og pulk-finalen), E3 motbakke med ekte trykk, E4 heis og buss, E6 energi/FORTSETT?/sjekkpunkt/Rampage med to fingrar, E7 toppliste med initialar, spøkelse, rival, trakkemaskin, bonusrundar, hot-seat (3 spelarar) og dagleg utfordring med Sogndalsmerke, E8 poengkort-PNG og Web Share, E9 offline via service worker (9 filer i cachen), lagring og innstillingar, E11 styring (tuck 208 mot 146 px/s oppreist), E12 Konami, cameo og kartlåsing, E13 minne (heap 2,2 → 2,6 MB) og rAF-intervall (median 16,7 ms), E14 WebAudio-planlegging, E15 layout, portrett-pause og oppdateringsbanner med cache-opprydding. **Resultat: 13/13 grøne** i den siste verifiseringskøyringa på den utpakka ZIP-fila (sjå «Slik er leveransen verifisert»).

Skjermbilete av kvart strekk og kvar overgang: `tests/skjermbilete-mosaikk.png` (heile runda via Gunvordalen, pluss dei tre unike Hodlekveskogen-bileta).

## Ikkje verifisert
- **Ytelse på mellomklasse Android:** målt berre i headless Chromium. 60 fps på telefon er ikkje stadfesta.
- **Lyd og musikk** er testa som planlagde noter og effektar utan feil, ikkje lytta til. Haptikk, installering (`beforeinstallprompt`), ekte kamera og ekte Web Share på telefon, og Konami-koden på touch er ikkje testa. Tastaturvarianten av Konami er testa.
- **Om spelet er morosamt og passe vanskeleg.** Alt er kalibrert mot robotar, og ingen menneske har spelt det.
- **Rundetid:** roboten brukar 6,5–7 min speletid. README seier 7–10, spesifikasjonen sa 8–12.
- Mutasjonstesting er ikkje gjort.

## Avvik frå spesifikasjonen
- CRT-«krumming» er ein avrunda ramme med vignett, ikkje ekte tønnedistorsjon.
- Tre rader og radbyte er mine val.
- Heis-strekket viser ein stol, men dei verkelege trekka er skitrekk.
- Maks 3 fortset gjeld heile økta, også i omgang 2, 3 og så vidare.
- Dagleg utfordring: tre strekk frå fast frø per dato. Hot-seat: Holentrekket → Vardafjellet → Trakkemaskina. Ingen lisens er vald (ei `LICENSE`-fil ville gjort filtalet 20).
