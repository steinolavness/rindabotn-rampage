## Rindabotn Rampage 🎿 – v2.1 «Rein styring, stor løpar og lesbare rader»

#### Sogndal på ski, utan brems

Du er ein skibums på ei galskapsøkt i Sogndal Skisenter Hodlekve og fjella rundt. Du køyrer bakkane, grindar rails, tek Big Jump, kastar deg ned Bomb Hill og samlar ein gjeng som heng seg på. Alt er pikselkunst, chiptune og arkade-kjensle, spelt på mobilen i landskap.

▶️ **Spel no:** `[https:/steinolavness.github.io/rindabotn-rampage/](https:/steinolavness.github.io/rindabotn-rampage/)` _(bytt ut med di eiga adresse etter publisering)_. Det fungerer utan nett, utan konto og utan reklame. Legg det til på startskjermen i Chrome for å få det som ei eiga app.

**Spel, ikkje turplanlegging. Sjekk varsom.no før ekte fjellturar.**

### Kontrollar på telefon (v2.1: ingen HOPP-knapp)

Ha telefonen på sida. Alle knappar er minst 56 CSS-px og styrte med multitouch, så du kan halde fleire samstundes. På smale skjermar ligg knappane over spelflata (løparen og hindra du skal nå er alltid frie for knappar); på breie skjermar (store sidefelt) ligg dei utanfor spelflata.

| Side | Knapp | Gjer |
|---|---|---|
| Venstre (plussform) | **▲ / ▼** («RAD») | ▲ = fjernare rad (opp på skjermen), ▼ = nærare rad. Gjeld òg på skinner og i sidevegger. |
| Venstre (plussform) | **◄ / ►** («LEN») | Len bakover/framover i lufta (landingsvinkel) og hald balansen på rails. |
| Høgre, til venstre for GRAB | **TUCK** (hald) | Meir fart, mindre kontroll. Kan flyttast til venstre i Innstillingar. |
| Høgre kolonne, ovanfrå og ned | **BACK · FRONT · 360 · GRAB** | **Trykk på bakken = pop (hopp) + trikset.** GRAB på bakken = berre hopp med grab. I lufta: triks. 360 går i retninga du sist styrde (pila på knappen viser kva). |
| Over TUCK | **BOOST** / **RAMPAGE** | Dukkar opp når du har ein lagra boost / måleren er full. |

- **På bakken:** BACK, FRONT og 360 gir pop *og* køar rotasjonen (han startar første luft-ramme). Blir lufttida for kort til at rotasjonen blir ferdig, gir knappen berre pop. Hald nede ein triksknapp = ekstra pop på lepper.
- **Ved ei hopplepp, rail-kant eller drop:** trykket tel som pop for elementet, ikkje som eit ekstra hopp.
- **På rail:** GRAB = rail-trick (nese/hale etter lean), 360 = rail-spin, BACK/FRONT = pop av med flippen køa, ▲ = pop av utan trick.
- **Pulk:** kva som helst av dei fire knappane gir hopp.
- Du kan halde **GRAB** medan du trykker ein rotasjon, stable maks tre triks, og trykke 360 to gonger for 720. Triksknappane er framheva med gul glød medan du er i lufta eller på rail.
- Under **Innstillingar** (faner: Kontroll, Grafikk, Lyd, Tilgjenge, Data) kan du byte til **Klassisk** eller **Éin-knapp**, velje **TUCK-side** (høgre/venstre), slå på **venstrehendt** (speglar heile oppsettet inkl. TUCK), velje knappestorleik S/M/L (standard M; på låge skjermar blir den største storleiken som passar vald automatisk, aldri under 56 px) og gjennomsikt.

### Kontrollar på PC (tastatur)

Opne spelet i Chrome, Edge eller Firefox, klikk éin gong på spelflata (så tastaturet får fokus) og trykk **Enter** eller **Space** for å starte. Tastane følgjer fysisk plassering på tastaturet (også på norsk oppsett). Dei same handlingane som på telefon gjeld, så pop, trikslogikk og rails fungerer likt.

| Handling | Tast(ar) | Merknad |
|---|---|---|
| **Rad opp / ned** | **↑ / ↓** eller **W / S** | ↑ = fjernare rad, ↓ = nærare rad. Gjeld òg på skinner og i sidevegger. |
| **Len bakover / framover** | **← / →** eller **A / D** | Landingsvinkel i lufta og balanse på rail. Sist trykte retning styrer 360. |
| **Hopp (pop)** | **Space** | Same som å trykke ein triksknapp på bakken, men utan trick. |
| **Backflip** | **J** | På bakken: pop + backflip. I lufta: backflip. På rail: pop av med flippen køa. |
| **Frontflip** | **K** | Som J, men frontflip. |
| **360** | **L** | Held du **←** eller **→** når du trykker, går rotasjonen i den retninga. Trykk to gonger for 720. På rail: rail-spin. |
| **Grab** | **I** | På bakken: berre hopp med grab. I lufta: hald for grab. På rail: rail-trick. |
| **Tuck** | **Shift** (venstre eller høgre) | Hald nede på bakken for meir fart og mindre kontroll. |
| **Rampage** | **R** | Når Rampage-måleren er full. |
| **Boost** | **B** | Brukar den lagra boosten. |
| **Pause** | **Esc** eller **P** | Same tast set i gang att. Pausepanelet har snarvegar for CRT, Prat, Musikk, TUCK-side og Radlinjer. |

Andre tastar:
- **Enter / Space:** start frå tittelskjermen, gå vidare frå resultatet og fortsett etter «Tomt for energi». **C** fortset òg.
- **1 / 2:** vel forgreining på rutevalet når spelet spør.
- **Motbakke:** trykk **← / A** eller **→ / D** i takt med merket.
- **Bonusrundar:** **Space** hoppar, **↑ / ↓** (eller **W / S**) byter rad.
- **Heis og skibuss:** trykk ein tast for å hoppe over (berre etter at du har sett dei éin gong).
- **Namn på topplista:** skriv tre bokstavar, **Enter** stadfestar, **← / →** flyttar markøren.

Tips for PC:
- Du kan halde fleire tastar samstundes, til dømes **Shift + ↑** (tuck og radbyte) eller **L + →** (360 mot høgre). Eit tastatur med «ghosting» kan hoppe over nokre kombinasjonar; då hjelper det å bruke **WASD** i staden for piltastane.
- Dei store skjermknappane blir framleis vist på PC. Du treng ikkje bruke dei. Vel du **Innstillingar → Kontroll → Klassisk** eller **Éin-knapp**, forsvinn dei, men då gjeld den eldre mappinga: tastane J/K/L/I gir triks berre i lufta, og **Space** er den einaste hoppe-tasten på bakken. (Dette er lese frå koden og ikkje spesielt testa på PC.)
- Trykk **F11** for fullskjerm; spelet fyller flata og held 16:9.
- Spelet pausar av seg sjølv om du byter fane eller klikkar bort frå vindauget.

### Lesbarheit (v2.1)
- **Stor løpar:** kameraet zoomar inn rundt løparen (ca. 1,6× ved låg fart, ned mot 1,15× ved full fart), og løparen er teikna om med kontur, skugge og tydelege ski og stavar. **Skia følgjer kroppen** i flippar, 360, cork, grab, bail og på rails.
- **Rader:** det er alltid minst 25 CSS-px mellom nabo-rader, uansett zoom. Kvart hinder, kvar pickup og kvar rail har eit **grunnmerke** (skugge og kontur) i si rad. Tynne, stipla **radlinjer** viser radene, og løparen si rad (og naboane) er framheva. Hinder i di rad som kjem innan 0,6 s (0,45 s ved full fart) får ein stripa **fare-ring** (rolegare med «Mindre blink/risting»; fargeblind-modus endrar farge, ringen behold forma). Radlinjer kan vere Av/Lett/Tydeleg (òg frå pause-panelet).
- **Rein HUD:** poeng og multiplikator i midten, tid og fart til høgre, energi og gjeng til venstre. Trikslinja («Stao-cork-grab +2 340») og eitt merke ved sida av (BIG AIR, GRIND, PERFEKT …) står ved løparen; fleire hendingar blir køa. Talebobler ligg i eiga rad under poengteljaren.
- **CRT-filter er av som standard** (kan slåast på att). Intern oppløysing er 2× på skjermar med høg pikseltettleik.
- **Første-gongs-hint** (maks to gonger kvar, forsvinn av seg sjølve): «Trykk GRAB for å hoppe», «Hald TUCK på bakken for fart», «Trykk ein triksknapp i lufta», «Hald ◄/► for balanse på rail» og «Radene: ▲▼ byter rad, sjå etter ringen under hinder i di rad».
- **Pause-panelet** har snarvegar for CRT, Prat, Musikk, TUCK-side og Radlinjer. Spelet pausar av seg sjølv når fanen blir skjult eller mistar fokus, og i portrett.

### Triks og landing
- Eit triks må vere ferdig **før** du landar. Landar du midt i rotasjonen, blir det ein «bail» (litt tap, aldri død) eller halv poengsum om du var nesten ferdig.
- Lufttidsmålaren viser kor mange triks som rekk å bli ferdige. Landingsguiden (kryss på bakken) hjelper deg på Turist og Lokal.
- Poeng belønner **variasjon**: same triks igjen gir fallande poeng, nye triks i same hopp gir bonus.
- Nye triks (540, 720, cork, grab-variantar og rail-triks) blir låste opp etter kvart. **Triksboka** viser rekord og meistringsnivå (bronse, sølv, gull).

### Rails
Pop på ei skinne ved å treffe rada i rett høgd. Hald balansen med ◄/►, få poeng per sekund og «perfekt balanse»-streak, gjer GRAB-triks på skinna, og pop av med ▲/W (utan trick) eller BACK/FRONT (med flipp). Det finst seks typar: rett, ned-rail, kinka, boks, gjerde-rail og bjørkestamme. **Alle rails er valfrie** – rada ved sidan av er alltid trygg.

### Hopp
Kicker, table, **Big Jump** (kamera zoomar ut), step-up og step-down, **gap**, hip, rollers (pump med rett timing), dobbelthopp, drop og sidevegg, og eit trakkemaskin-hopp. Er du for treg, «casar» du med liten straff. Fartspilar før hoppet viser minstefart.

### Nye strekk
- **Slopestyle-parken** – rails, hopp og rytme. Etter målgang gir **dommarane** eit kort: Amplitude, Vanskegrad, Utføring, Variasjon og Flyt.
- **Bomb Hill** – bratt og rask. Hald nerva og hald fart over grensa i 10 s for bomb-sone-bonus.
- **Gunnerun** – drops, bratte sider og tettare skog. Vel trygg line rundt eller risiko rett ned.
- **Hodlekveskogen** er tettare og har bjørkestammer å grinde på.

### Boost
Kvikklunsj, solskinsbrillar, vokssmørjing, termos og gullstav, pluss ti nye: fartsfelt, turbo-voks, dunjakke, tidsklokke, ×2-stav, kvikklunsj-magnet, kaffikopp (slow-motion), luftpute, kompis-ropar og mini-Rampage. Maks tre er aktive samstundes. Éin boost kan lagrast og brukast med BOOST-knappen.

### Gjengen
Gjer kule triks (big air, kombo, lange grinds, perfekte landingar), så fyller **gjengglød**-måleren seg, og kompisar hengjer seg på ved store hopp og rails (opptil fire). Dei følgjer sporet ditt med litt forseinking, påverkar ikkje fysikken din, og gir **+50 % × multiplikator per kompis**. Krasjar du, glir dei litt frå deg og kjem att. Full gjeng og full måler gir **Gjeng-Rampage**. Kompisane snakkar (Prat: Full/Lite/Av i Innstillingar) og har kvar sin chiptune-stemme.

### Meir å finne på
- **Vanskegrad:** Turist, Lokal, Bumsar. **Oppdrag:** tre per strekk, med kosmetikk som belønning. **Replay** av beste triks etter strekket. **Ordsamling**, **statistikk** og **eksport/import** av framdrift (liten JSON-fil, ingen konto).
- Dagleg utfordring, hot-seat for 2–4, toppliste, spøkelse, 58 merke, poengkort, løypekart og selfie som ansikt (berre lokalt).
- **Hemmelegheiter:** ei gamal kode frå arkade-tida, skjulte uttrykk i skogen og ein kjapp gjest frå Fjøraflyg. Ingen hint.
- Tilgjenge: høgre-/venstrehendt, tekststorleik, mindre blinking, fargeblind-palett, tydelege knappeetikettar. Spelet pausar i portrett, ved blur og når fanen blir skjult.

### Språket
Prat er «Lite» som standard (kan setjast til Full eller Av). Kommentatorar, rivalar, kompisar og passasjerar snakkar ei blanding av sogndalsmål og nynorsk: _«Stao no pao!»_, _«Kelais gjekk det, då?»_. Uttrykka er henta frå opne kjelder (sjå research/uttrykk.md). **Dei fleste nye replikkane er oppdikta (`forslag`), og lista bør lesast gjennom av ein lokalkjend** før du deler spelet vidare.

### Om spelet
Alt er laga i kode: grafikk, lyd og musikk. Spelet brukar ingen namn, grafikk, lyd eller kode frå andre spel, og ingen eksterne fontar, bilete eller tenester. Stader og turmål er _stiliserte_. **Slopestyle-parken, Bomb Hill, Gunnerun, kompisane og alle rails er fiksjon** og er merkte «usikker/stilisert» i research/elementtabell.md. **Rødekorspulken er ei tolking.**

### Lagring
Framdrift blir lagra lokalt (`rr2:`). Innstillingane har ein versjon (`ui`): ved oppgradering frå v2 blir CRT slått av, knappestorleik sett til M og Prat til «Lite» éin gong; du kan endre dei att. Er du oppgradert frå v1, blir framdrift, toppliste, merke og selfie flytta automatisk frå `rr1:` (spøkelsa blir ikkje flytta, fordi terrenget er endra). Spelet sender ingen data ut av eininga.

### Lisens og forbehald
Koden er lisensiert under [MIT-lisensen](LICENSE) (Stein Olav Ness, 2026). Spelet er bygt med KI-hjelp og testa som beskrive i RAPPORT.md.
Rindabotn Rampage er eit uavhengig hobbyprosjekt og **er ikkje knytt til Sogndal Skisenter, Sogndal Fotball eller andre nemnde organisasjonar**.

_Spel, ikkje turplanlegging. Sjekk varsom.no før ekte fjellturar._
