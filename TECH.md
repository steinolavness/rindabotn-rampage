# TECH – Rindabotn Rampage

Vanilla JS (ES-modular) + Canvas 2D. Ingen rammeverk, ingen bygg-steg og ingen eksterne ressursar. Installerbar PWA med relative stiar (fungerer i ei undermappe på GitHub Pages, t.d. `https://BRUKAR.github.io/REPO/`).

**Pakka har 19 filer** (maks var 20, inkludert dokument og testar). Denne oversikta er komplett.

## Kom i gang
```bash
python3 -m http.server 8080        # opne http://localhost:8080/index.html   (?test=1 gir testkrok)
node --test tests/unit.test.js     # einingstestar U1–U12 (Node 18+)
node tests/sim.mjs --n=200         # fysikk-/balansesimulering utan nettlesar (--levels=0,1,2 --skill=0.5 --tag=namn)
python tests/e2e.py                # Playwright (Python); utval: python tests/e2e.py E1 E3
```
`CHROME_PATH` peiker på ein Chromium-binær om han ikkje blir funnen. Alle genererte resultat (skjermbilete, `e2e-resultat.json`, `sim-resultat*.json`) blir skrivne til `tests/ut/` og er ikkje ein del av pakka. U12 sjekkar at prosjektet (utan `tests/ut/`) har maks 20 filer.

## Filer
| Fil | Innhald |
|---|---|
| `index.html` | Skal, DOM-overlegg (panel, knappar) og **all CSS** (innebygd i `<style>`). |
| `js/data.js` | Strekk, rute, kart, palettar, triks, kledning, uttrykk, replikkar, rivalar, merke **+** framdrift/opplåsingar/merkereglar/dagleg frø **+** lagring (localStorage). Ingen DOM. |
| `js/engine.js` | Spelmotor utan DOM: terrenggenerator og fysikk (nedfart/pulk), motbakke, bonusrundar, heis/buss, robot (`botAlpine`, `planLane` m.fl.) og `Session` (rute, energi, fortsett, karakter, rival, spøkelse). Reint: ingen `Date`, `Math.random` eller `document`. |
| `js/view.js` | Pikselfont, figurar, `Renderer` (parallakse, juice, HUD), WebAudio (chiptune og effektar) og HTML-skjermar. Les berre tilstand. |
| `js/app.js` | Inngang (touch, tastatur, éin-knapp), spelløkke med fast tidssteg, skjermflyt, poengkort, PWA-registrering og testkrok. |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA: precache av alle filer, cache-først, offline-navigasjon. To ikon (192 og 512 med trygg sone, 512 er `any maskable`). |
| `package.json` | Berre `"type": "module"` og skript, slik at Node les `.js` som ES-modular. |
| `research/` | `elementtabell.md` og `uttrykk.md` med kjelder og sikkerheitsgrad. |
| `README.md`, `TECH.md`, `RAPPORT.md` | Spelarar, utviklarar og ærleg sluttrapport. |
| `tests/` | `unit.test.js`, `sim.mjs`, `e2e.py` og `skjermbilete-mosaikk.png`. |

Avhengnadane går éin veg: `data.js` ← `engine.js` ← `view.js` ← `app.js`. Berre `app.js` og `view.js` rører DOM, så `data.js` og `engine.js` kan importerast i Node.

## Arkitektur og kontrakt
- **Fast tidssteg** på 1/60 s. Speltilstanden endrar seg berre i `stepOnce()`. Teikninga les berre tilstand og hendingar (`events`).
- **Determinisme:** same frø gir same terreng og same utfall (`mulberry32`, `hash32`). Frø per strekk = `hash32(øktfrø, strekk-id, omgang)`. Dagleg utfordring brukar `FNV-1a(dato)`.
- **Terreng:** høgda blir bygd frå ei hellingskurve per strekk, og hopp-leppar blir sette inn. Hindera ligg i *portar* over tre rader. Kvar port har minst éi fri rad, avstanden mellom portar er minst reaksjons- og skiftetid, og låge hinder (stein, fonn) må hoppast. **Hoppsonar** blir rekna frå ein verste-tilfelle-bane (maksfart, Rampage, voks, pop), slik at landinga aldri kjem rett inn i ein port.
- **Vanskegrad:** `diffFor(omgang)` gir helling ×(1 + 0,07·L), portavstand ×(1 − 0,045·L), tidsgrense ×(1 − 0,02·L, min 0,9), hinder-tettleik (+0,04·L), rytmevindauge (0,075 → 0,045 s), rivalferdigheit og trakkemaskinfart (+6 %/omgang).
- **Motbakke:** 16 tak per strekk, taktslag 0,3125 s, perfekt vindauge ±75 ms (omgang 1). Same side to gonger gir straff, og stopp i over 0,9 s gir sleng tilbake.
- **Robot:** `planLane()` gjer dynamisk programmering over dei neste fem portane. Same planleggar brukast av rival, éin-knapps-assistanse og testane. `skill < 1` gir menneskelege feil.
- **Lagring** (`rr1:`-prefiks i localStorage): innstillingar, framdrift, topplister, spøkelse (Int16 → base64) og selfie (96×96 PNG data-URL). Korrupt lagring gir standardverdiar.
- **Service worker:** cachenamnet `rindabotn-rampage-v2` ligg både i `sw.js` og `NAMN.versjon` (U11 sjekkar at dei er like). **Auk versjonen når filer endrar seg**, elles får brukarane gamle filer frå cachen.
- **Testkrok:** `window.__rr` finst **berre** med `?test=1`.

## Val som ikkje stod i oppdraget
- **Tre rader** (nær, midt, fjern) for kollisjonar, med radbyte via vertikal sveip på venstre halvdel. I pulk-finalen byter ein rad med trykk på venstre (bort) eller høgre (mot deg) halvdel.
- **Tidsgrense** per strekk = estimert tid med halv tuck × 1,16 (alpint), ×1,3 (offpiste) eller ×1,25 (pulk) + 3 s, redusert per omgang.
- **Poengtak (par)** per strekk er kalibrert mot roboten; karakter = poeng/par (D < 0,35 ≤ C < 0,65 ≤ B < 0,95 ≤ A < 1,3 ≤ S).
- **Hopp-over av heis** er opna etter at ein har sett strekket éin gong.
- **Éin-knapps-modus:** automatisk radval, trykk = hopp, hald = tuck, triks blir velde automatisk.
- **Stol-heis** er teikna for å lese som «heis», sjølv om dei verkelege trekka truleg er skitrekk (sjå `research/elementtabell.md`).

## Kjende avgrensingar
- Ytelse og lyd er testa i **headless Chromium på ein dataserver**, ikkje på ein ekte Android-telefon.
- Chiptune-lyd er verifisert som *planlagde* noter og effektar, ikkje som lytta kvalitet.
- Ingen lisens er vald. Legg til ei `LICENSE`-fil før du publiserer (då går filtalet til 20, som er grensa).
