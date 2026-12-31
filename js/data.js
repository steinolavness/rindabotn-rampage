// Rindabotn Rampage – data.js: reine data, framdrift/merke og lagring (localStorage). Ingen DOM-avhengnad utanom valfri localStorage.

// ======================= DATA (strekk, rute, kart, triks, uttrykk, replikkar, merke) =======================
// Rindabotn Rampage – reine data: strekk, rute, kart, triks, utstyr, merke, uttrykk og replikkar.
// Alt innhald er eige: ingen namn, grafikk, lyd eller kode frå andre spel.
export const NAMN = { spel: 'Rindabotn Rampage', under: 'Sogndal på ski, utan brems', kvikk: 'Kvikklunsj', versjon: 'rindabotn-rampage-v2' };
export const SAFETY = 'Spel, ikkje turplanlegging. Sjekk varsom.no før ekte fjellturar.';

// ---------- Strekk ----------
// type: alpine | sled | climb | lift | bus | bonus. len = lengd i pikslar (verdsskala 640×360).
// lane2 = korleis rad 2 (fjern, «risikolinja») er: 'pist' | 'pudder'. blk = sjanse for blokkert rad [nær, midt, fjern].
export const STAGES = {
  holen: { id: 'holen', type: 'alpine', name: 'Holentrekket-bakken', sub: 'Stao no pao! Her startar økta.', len: 14000, pal: 'morgon', par: 52000,
    slope: [[600, 0.22, 0.34], [2200, 0.36, 0.42], [2600, 0.34, 0.5], [2400, 0.42, 0.36], [2000, 0.36, 0.3]],
    gates: ['tre', 'stein', 'tre', 'fonn', 'skiar', 'tre', 'tarn'], kick: 4, powder: 0, blk: [0.3, 0.4, 0.5], dens: 1 },
  neuman: { id: 'neuman', type: 'alpine', name: 'Neumantrekket', sub: 'Hopp, tårn og eit Storhopp.', len: 15000, pal: 'dag', par: 95000,
    slope: [[600, 0.24, 0.36], [2400, 0.38, 0.46], [3000, 0.4, 0.52], [2800, 0.46, 0.38], [2000, 0.34, 0.3]],
    gates: ['tarn', 'stein', 'tre', 'fonn', 'skiar', 'tarn', 'stein'], kick: 4, big: 1, powder: 0, blk: [0.35, 0.45, 0.55], dens: 1 },
  kalvavatni: { id: 'kalvavatni', type: 'alpine', name: 'Kalvavatni', sub: 'Frosen flate, kvitt lys og vind.', len: 12500, pal: 'kvitt', par: 75000, wind: true, cameo: true,
    slope: [[700, 0.2, 0.3], [2000, 0.3, 0.4], [2400, 0.18, 0.22], [2600, 0.38, 0.5], [2300, 0.4, 0.3]],
    gates: ['stein', 'fonn', 'tre', 'skiar', 'stein', 'fonn'], kick: 3, powder: 0.15, blk: [0.3, 0.4, 0.5], dens: 1 },
  hodlekveskogen: { id: 'hodlekveskogen', type: 'alpine', name: 'Stilledalen → Hodlekveskogen', sub: 'Tett bjørkeli. Vel linja di med omhug.', len: 13400, pal: 'skog', par: 62000, offpiste: true,
    slope: [[700, 0.26, 0.36], [3000, 0.4, 0.5], [3400, 0.46, 0.56], [3400, 0.5, 0.42], [2900, 0.38, 0.3]],
    gates: ['bjork', 'bjork', 'stein', 'bjork', 'fonn', 'bjork', 'skiar'], kick: 3, powder: 0.5, blk: [0.25, 0.5, 0.75], dens: 2, lane2: 'pudder', shortcut: 1 },
  gunvordalen: { id: 'gunvordalen', type: 'alpine', name: 'Gunvordalen-linja', sub: 'Bratt, open og full av stup.', len: 16500, pal: 'ettermiddag', par: 90000, offpiste: true,
    slope: [[600, 0.3, 0.42], [3000, 0.5, 0.62], [3200, 0.6, 0.5], [3200, 0.5, 0.58], [2600, 0.42, 0.3]],
    gates: ['stup', 'stein', 'fonn', 'stup', 'tre', 'stein', 'bjork'], kick: 4, powder: 0.45, blk: [0.2, 0.45, 0.8], dens: 2, lane2: 'pudder', shortcut: 1 },
  trakk: { id: 'trakk', type: 'alpine', name: 'Hodlekve-løypa', sub: 'Trakkemaskina kjem bakfrå. Hald tempo!', len: 13500, pal: 'skumring', par: 90000, chase: true,
    slope: [[600, 0.3, 0.42], [2600, 0.42, 0.5], [3000, 0.46, 0.5], [2300, 0.5, 0.4], [1100, 0.34, 0.3]],
    gates: ['tre', 'stein', 'skiar', 'fonn', 'tre', 'stein'], kick: 3, powder: 0, blk: [0.3, 0.4, 0.5], dens: 1 },
  pulk: { id: 'pulk', type: 'sled', name: 'Rødekorspulken', sub: 'Pulk, støyt og slalåm. Heilskinna ned!', len: 14000, pal: 'maane', par: 16000,
    slope: [[500, 0.3, 0.42], [2300, 0.5, 0.62], [2600, 0.6, 0.52], [2000, 0.5, 0.4], [800, 0.34, 0.3]],
    gates: ['tre', 'stein', 'snomann', 'tre', 'garasje', 'snomann'], kick: 4, powder: 0, blk: [0.3, 0.4, 0.5], dens: 1, slalom: true },
  // Motbakke: N taktslag; tidsfaktor viser timelapse-lyd/-lys
  c_varda: { id: 'c_varda', type: 'climb', name: 'Vardafjellet', sub: 'Tapp vekselvis i takt. Motbakke!', pal: 'dag', lapse: 8, zig: false, hint: 'heisen stoppar, stavane tek over' },
  c_kamba: { id: 'c_kamba', type: 'climb', name: 'Kambafjellet 1220 moh', sub: 'Rygg opp mot varden. Hald takta.', pal: 'kvitt', lapse: 10, zig: false, hint: 'slakk stigning langs ein vid rygg' },
  c_skar: { id: 'c_skar', type: 'climb', name: 'Skaret – sikksakk', sub: 'Sikksakk i skaret mellom to fjell.', pal: 'kvitt', lapse: 10, zig: true, hint: 'skaret mellom Kambafjellet og Blåfjellet' },
  c_blaa: { id: 'c_blaa', type: 'climb', name: 'Blåfjellet 1397 moh', sub: 'Siste kneika mot toppvarden!', pal: 'gull', lapse: 12, zig: false, hint: 'flatt, så siste stigning til varden' },
  l1: { id: 'l1', type: 'lift', name: 'Opp igjen', pal: 'morgon', dur: 4, from: 'Holentrekket' },
  l2: { id: 'l2', type: 'lift', name: 'Opp igjen', pal: 'dag', dur: 4, from: 'Neumantrekket' },
  l3: { id: 'l3', type: 'lift', name: 'Heisen til toppen', pal: 'kvitt', dur: 4.4, from: 'Kalvavatni-trekket' },
  bus: { id: 'bus', type: 'bus', name: 'Skibuss frå Gunvordalen', pal: 'skumring', dur: 4.8 },
  b_tarn: { id: 'b_tarn', type: 'bonus', kind: 'tarn', name: 'Tårnhopp', sub: 'Hopp over heistårna i takt!', pal: 'dag', dur: 12 },
  b_lunsj: { id: 'b_lunsj', type: 'bonus', kind: 'lunsj', name: 'Kvikklunsj-jakt', sub: 'Samle fjellmat langs sporet.', pal: 'kvitt', dur: 12 },
  b_pudder: { id: 'b_pudder', type: 'bonus', kind: 'pudder', name: 'Pudderfangst', sub: 'Fang R-A-M-P-A-G-E!', pal: 'ettermiddag', dur: 13 },
};
// Sogndalsrunden. BRANCH = val mellom to offpiste-linjer; begge sluttar i same trakk-strekk og bussen frå Gunvordalen.
export const ROUTE = ['holen', 'l1', 'neuman', 'b_tarn', 'l2', 'kalvavatni', 'l3', 'b_lunsj', 'c_varda', 'c_kamba', 'c_skar', 'c_blaa', 'BRANCH', 'b_pudder', 'trakk', 'bus', 'pulk'];
export const BRANCH = ['hodlekveskogen', 'gunvordalen'];
export const ALL_NODES = ['holen', 'l1', 'neuman', 'b_tarn', 'l2', 'kalvavatni', 'l3', 'b_lunsj', 'c_varda', 'c_kamba', 'c_skar', 'c_blaa', 'hodlekveskogen', 'gunvordalen', 'b_pudder', 'trakk', 'bus', 'pulk'];
// Stilisert løypekart (0–100). Ikkje målestokk – ei teikning i Hodlekve-stil.
export const MAP = {
  nodes: [
    { id: 'holen', x: 10, y: 80, t: 'Holentrekket-bakken' }, { id: 'l1', x: 22, y: 66, t: 'Heis' }, { id: 'neuman', x: 34, y: 78, t: 'Neumantrekket' },
    { id: 'b_tarn', x: 44, y: 64, t: 'Tårnhopp' }, { id: 'l2', x: 52, y: 78, t: 'Heis' }, { id: 'kalvavatni', x: 62, y: 66, t: 'Kalvavatni' },
    { id: 'l3', x: 70, y: 54, t: 'Heis til toppen' }, { id: 'b_lunsj', x: 60, y: 44, t: 'Kvikklunsj' }, { id: 'c_varda', x: 48, y: 36, t: 'Vardafjellet' },
    { id: 'c_kamba', x: 36, y: 26, t: 'Kambafjellet' }, { id: 'c_skar', x: 26, y: 20, t: 'Skaret' }, { id: 'c_blaa', x: 14, y: 10, t: 'Blåfjellet' },
    { id: 'hodlekveskogen', x: 30, y: 44, t: 'Hodlekveskogen' }, { id: 'gunvordalen', x: 6, y: 40, t: 'Gunvordalen-linja' },
    { id: 'b_pudder', x: 18, y: 52, t: 'Pudderfangst' }, { id: 'trakk', x: 22, y: 90, t: 'Trakkemaskina' }, { id: 'bus', x: 40, y: 92, t: 'Skibuss' }, { id: 'pulk', x: 60, y: 90, t: 'Rødekorspulken' },
  ],
  edges: [['holen', 'l1'], ['l1', 'neuman'], ['neuman', 'b_tarn'], ['b_tarn', 'l2'], ['l2', 'kalvavatni'], ['kalvavatni', 'l3'], ['l3', 'b_lunsj'], ['b_lunsj', 'c_varda'],
    ['c_varda', 'c_kamba'], ['c_kamba', 'c_skar'], ['c_skar', 'c_blaa'], ['c_blaa', 'hodlekveskogen'], ['c_blaa', 'gunvordalen'], ['hodlekveskogen', 'b_pudder'],
    ['gunvordalen', 'b_pudder'], ['b_pudder', 'trakk'], ['trakk', 'bus'], ['bus', 'pulk']],
};

// ---------- Palettar (avgrensa per strekk) ----------
export const PAL = {
  morgon: { sky: ['#7fb7e6', '#f5dcc0'], far: '#a9b8d8', mid: '#8d9fc4', hill: '#6d82ab', snow: '#f4f8fb', shade: '#c9d8ea', tree: '#2d5a45', dark: '#1f3d33', acc: '#ff8a1f', sun: '#fff1b8' },
  dag: { sky: ['#2e86d1', '#cfeaf7'], far: '#9fb7d6', mid: '#7f9cc4', hill: '#5c7ba8', snow: '#f4f8fb', shade: '#bcd0e6', tree: '#27573f', dark: '#1a3b2c', acc: '#ffd45a', sun: '#ffffff' },
  kvitt: { sky: ['#cfd8e3', '#f4f8fb'], far: '#dfe6ee', mid: '#c9d3df', hill: '#b4c0cf', snow: '#fbfdff', shade: '#d7dfea', tree: '#4a6a62', dark: '#33504a', acc: '#1e6fa8', sun: '#ffffff' },
  skog: { sky: ['#5d79a8', '#d7e0ee'], far: '#8ea2c4', mid: '#6f86ad', hill: '#4f678f', snow: '#eef4fa', shade: '#b7c7de', tree: '#e8e4dc', dark: '#2b2b33', acc: '#ff8a1f', sun: '#ffe9b0' },
  ettermiddag: { sky: ['#6e8fc4', '#ff9d4a'], far: '#b09ac0', mid: '#8f7fae', hill: '#6a5f92', snow: '#fff3e6', shade: '#e4c9c4', tree: '#35493a', dark: '#243228', acc: '#c8372d', sun: '#ffd27a' },
  skumring: { sky: ['#3a2e5a', '#ff8a1f'], far: '#6d5a86', mid: '#54456f', hill: '#3f3459', snow: '#e8e0f0', shade: '#a99bc4', tree: '#1d2f2a', dark: '#12201c', acc: '#ffd45a', sun: '#ffb04a' },
  maane: { sky: ['#0b1f3a', '#2b5083'], far: '#3a5a8c', mid: '#2c4a78', hill: '#223c66', snow: '#dce8f6', shade: '#8aa4cc', tree: '#12283a', dark: '#0a1824', acc: '#ffd45a', sun: '#f4f1d0' },
  gull: { sky: ['#4f8fd6', '#ffe3a8'], far: '#a9b9d4', mid: '#8aa0c4', hill: '#6a86b0', snow: '#fffaf0', shade: '#d6dff0', tree: '#2d5a45', dark: '#1f3d33', acc: '#ffd45a', sun: '#fff7d0' },
};

// ---------- Triks (minst 12; namn med sogndalsk klang – oppdikta til leiken) ----------
// tokens: U/D/L/R = sveipretning, g = hald i tuck (grab). need = opplåsingskrav (stat >= verdi).
export const TRICKS = [
  { id: 'fosshaugflipp', n: 'Fosshaugflipp', tok: ['U'], pts: 300, risk: 8, dur: 0.28, rot: -1, need: null },
  { id: 'dalalaaven_dykk', n: 'Dalalåven-dykk', tok: ['D'], pts: 300, risk: 8, dur: 0.28, rot: 1, need: null },
  { id: 'kalvavatn_kvervel', n: 'Kalvavatn-kvervel', tok: ['L'], pts: 350, risk: 9, dur: 0.3, rot: -1, spin: true, need: null },
  { id: 'rindabotn_rull', n: 'Rindabotn-rull', tok: ['R'], pts: 350, risk: 9, dur: 0.3, rot: 1, spin: true, need: null },
  { id: 'hodlekve_hekta', n: 'Hodlekve-hekta', tok: ['gU'], pts: 450, risk: 11, dur: 0.3, rot: -1, grab: true, need: null },
  { id: 'stilledal_stille', n: 'Stilledal-stille', tok: ['gD'], pts: 450, risk: 11, dur: 0.3, rot: 1, grab: true, need: null },
  { id: 'haugane_grab', n: 'Haugane-grab', tok: ['gL'], pts: 400, risk: 10, dur: 0.28, rot: 0, grab: true, need: null },
  { id: 'gunvordal_grab', n: 'Gunvordal-grab', tok: ['gR'], pts: 400, risk: 10, dur: 0.28, rot: 0, grab: true, need: null },
  { id: 'stao_360', n: 'Stao-no-pao-360', tok: ['U', 'R'], pts: 800, risk: 14, dur: 0.55, rot: -2, spin: true, need: ['tricks', 25] },
  { id: 'saftkokar_salto', n: 'Saftkokar-salto', tok: ['U', 'U'], pts: 900, risk: 16, dur: 0.55, rot: -2, need: ['tricks', 60] },
  { id: 'maonaskin_spagat', n: 'Maonaskin-spagat', tok: ['L', 'R'], pts: 700, risk: 13, dur: 0.55, rot: 0, spin: true, need: ['badge', 'fyrste_blaafjell'] },
  { id: 'varde_vri', n: 'Varde-vri', tok: ['R', 'L'], pts: 700, risk: 13, dur: 0.55, rot: 2, spin: true, need: ['badge', 'fyrste_blaafjell'] },
  { id: 'britabu_bue', n: 'Britabu-bue', tok: ['D', 'U'], pts: 750, risk: 14, dur: 0.55, rot: 1, need: ['rounds', 1] },
  { id: 'kakaokork', n: 'Kakaokork', tok: ['gU', 'gD'], pts: 1000, risk: 18, dur: 0.6, rot: -2, grab: true, need: ['rounds', 1] },
  { id: 'gullstav_glid', n: 'Gullstav-glid', tok: ['gU', 'gU'], pts: 1200, risk: 20, dur: 0.6, rot: -2, grab: true, need: ['secret', 'konami'] },
];

// ---------- Kledning og utstyr ----------
export const OUTFITS = [
  { id: 'raud', n: 'Raud kuldedress', c: ['#c8372d', '#8e1b2e', '#ffd45a'], need: null },
  { id: 'svartkvit', n: 'Supporterdress svart og kvit', c: ['#1b1b22', '#f4f8fb', '#ff8a1f'], need: ['badge', 'runde1'] },
  { id: 'blaa', n: 'Hodlekve-blå', c: ['#1e6fa8', '#0b3c5d', '#f4f8fb'], need: ['badge', 'fyrste_blaafjell'] },
  { id: 'oransje', n: 'Oransje varselvest', c: ['#ff8a1f', '#c8372d', '#1b1b22'], need: ['badge', 'pulk_heil'] },
  { id: 'gull', n: 'Gullskibums', c: ['#ffd45a', '#c9962b', '#fff7d0'], need: ['secret', 'konami'] },
];
export const GEAR = [
  { id: 'vanleg', n: 'Vanlege ski', perk: {}, need: null },
  { id: 'pudderski', n: 'Breie pudderski', perk: { powder: 0.25 }, need: ['badge', 'pudder_rampage'] },
  { id: 'vokssmurt', n: 'Vokssmurte ski', perk: { speed: 0.04 }, need: ['gold', 3] },
  { id: 'karbonstavar', n: 'Karbonstavar', perk: { climb: 0.015 }, need: ['badge', 'perfekt_kadens'] },
];

// ---------- Uttrykk: kjelder og sikkerheit. Sjå research/uttrykk.md ----------
// grad: sikker | truleg | usikker. stad ≠ Sogndal må merkjast i spelet (nabobygder).
export const UTTRYKK = [
  { nr: 1, t: 'Stao no pao', tyding: 'slagordet til Sogndal Fotball', stad: 'Sogndal', grad: 'sikker', re: 'stao no pao' },
  { nr: 2, t: 'kest', tyding: 'kva (tradisjonelt spørjeord)', stad: 'Sogndal', grad: 'sikker', re: '\\bkest\\b' },
  { nr: 3, t: 'kelais', tyding: 'spørjeord, yngre (truleg «korleis»)', stad: 'Sogndal', grad: 'truleg', re: '\\bkelais\\b' },
  { nr: 4, t: 'koffør', tyding: 'spørjeord, yngre (truleg «kvifor»)', stad: 'Sogndal', grad: 'truleg', re: '\\bkoffør\\b' },
  { nr: 5, t: 'kefo', tyding: 'spørjeord, yngre – tydinga er ikkje stadfesta', stad: 'Sogndal', grad: 'usikker', re: '\\bkefo\\b' },
  { nr: 6, t: 'baot', tyding: 'båt (ao-lyd)', stad: 'Sogn', grad: 'sikker', re: '\\bbaot' },
  { nr: 7, t: 'pao', tyding: 'på (ao-lyd)', stad: 'Sogn', grad: 'truleg', re: '\\bpao\\b' },
  { nr: 8, t: 'jentao', tyding: 'jenta (tradisjonelt)', stad: 'Sogndal', grad: 'sikker', re: '\\bjentao\\b' },
  { nr: 9, t: 'soli', tyding: 'sola (tradisjonelt)', stad: 'Sogndal', grad: 'sikker', re: '\\bsoli\\b' },
  { nr: 10, t: 'bygdi / husi (og lufti, greini)', tyding: 'bygda / husa (i-ending; lufti og greini er utviding av same regel)', stad: 'Sogndal', grad: 'truleg', re: '\\b(bygdi|husi|lufti|greini)\\b' },
  { nr: 11, t: 'stoladn / bøkedn', tyding: 'stolane / bøkene (-adn/-edn)', stad: 'Sogndal', grad: 'sikker', re: '\\b(stoladn|bøkedn|fosshaugadn|saftkokaradn)\\b' },
  { nr: 12, t: 'kadla', tyding: 'kalla (dl for ll)', stad: 'Sogndal', grad: 'sikker', re: '\\bkadla' },
  { nr: 13, t: 'gjedne', tyding: 'gjerne (dn for rn)', stad: 'Sogndal', grad: 'truleg', re: '\\bgjedne\\b' },
  { nr: 14, t: 'finna / fara', tyding: 'finne / fare (a-infinitiv)', stad: 'Indre Sogn', grad: 'sikker', re: '\\b(finna|fara|kasta|koma|plukka)\\b' },
  { nr: 15, t: 'maonaskinstur', tyding: 'skitur i måneskin', stad: 'Sogndal', grad: 'sikker', re: 'maonaskin' },
  { nr: 16, t: '«E6»', tyding: 'kallenamn på turløypa til Høgehaug', stad: 'Sogndal', grad: 'sikker', re: '\\bE6\\b' },
  { nr: 17, t: 'tjo-hei, hælane i taket og tennene i veggen', tyding: 'full fest', stad: 'Hafslo, Luster', grad: 'truleg', re: 'tjo-hei' },
  { nr: 18, t: 'De tinga og me bringa', tyding: 'de bestiller, vi kjem med det', stad: 'Hafslo, Luster', grad: 'truleg', re: 'tinga og me bringa' },
  { nr: 19, t: 'hi sio', tyding: 'den andre sida (av vatnet)', stad: 'Hafslo, Luster', grad: 'truleg', re: '\\bhi sio\\b' },
  { nr: 20, t: 'bjaongsa', tyding: 'gå skeivt og tungt', stad: 'Vik', grad: 'truleg', re: 'bjaongsa' },
  { nr: 21, t: 'spraong', tyding: 'sprang', stad: 'Vik', grad: 'truleg', re: '\\bspraong\\b' },
  { nr: 22, t: 'ei veka / ei visa', tyding: 'a-ending på svake hokjønnsord', stad: 'Indre Sogn', grad: 'sikker', re: '\\bei (veka|visa)\\b' },
  { nr: 23, t: 'jædna', tyding: 'gjerne (a-målet i midtre/indre Sogn)', stad: 'Sogn', grad: 'sikker', re: 'jædna' },
  { nr: 24, t: 'Saftkokaradn', tyding: 'offisiell supportargruppe for Sogndal Fotball', stad: 'Sogndal', grad: 'sikker', re: 'saftkokaradn' },
  { nr: 25, t: 'Fosshaugadn', tyding: 'Fosshaugane (stadion)', stad: 'Sogndal', grad: 'sikker', re: 'fosshaugadn' },
  { nr: 26, t: 'når det lir fram på vinter og vår', tyding: 'når vinteren og våren går fram', stad: 'Sogndal Skisenter', grad: 'sikker', re: 'lir fram' },
  { nr: 27, t: 'trikkeskinner', tyding: 'preparerte skispor', stad: 'Sogndal Skisenter', grad: 'sikker', re: 'trikkeskinner' },
  { nr: 28, t: 'laussnø', tyding: 'lausnø (skisenteret skriv «laussnø…»)', stad: 'Sogndal Skisenter', grad: 'sikker', re: 'laussnø' },
  { nr: 29, t: 'sogndøl', tyding: 'person frå Sogndal', stad: 'Sogndal', grad: 'sikker', re: 'sogndøl' },
];
const UT_RE = UTTRYKK.map((u) => [new RegExp(u.re, 'i'), u]);
const MERKE = [/ao/i, /\b(kest|kelais|koffør|kefo)\b/i, /\b\w+(adn|edn)\b/i, /\b(bygdi|husi|soli|lufti|greini|jentao|gjedne|kadla\w*)\b/i, /\b(fara|finna|kasta|koma|plukka|vera|ropa|treffa|taka|stiga)\b/i];
// Gjer ei replikk om til {t, kjelde, stad, sikker}
function L(liste) {
  return liste.map((t) => {
    const hit = UT_RE.filter(([re]) => re.test(t)).map(([, u]) => u).sort((a, b) => b.nr - a.nr)[0];
    const r = { t, kjelde: hit ? 'uttrykk' : MERKE.some((re) => re.test(t)) ? 'trekk' : 'forslag', sikker: !/\bkefo\b/i.test(t) };
    if (hit && !/^Sogndal/.test(hit.stad)) r.stad = hit.stad;
    return r;
  });
}
// Kommentator og dialektpjatt. Maks éi setning per boble. Aldri kest og kelais i same replikk.
export const LINES = {
  trick: L(['RÅTT! Stao no pao!', 'SVAKT! Gjedne meir av det.', 'KJÆRE MIN, for eit triks!', 'Kest eit triks! Klappar for deg.', 'Kelais fekk du det til?', 'Triks pao triks, som smurt.',
    'Heile Hodlekve ropar for deg.', 'Fosshaugadn hadde ropt no!', 'Lufti er di, du.', 'Saftkokaradn ville stått pao beina.']),
  near: L(['Huff, det var nære!', 'Ein hårsbreidd frå skogen!', 'Kelais klarte du den?', 'Hjartet tok ein hopp, ja.', 'Nære nok til å kjenna bjørka.', 'Den suste i skjerfet!',
    'Kest var det? Berre så vidt!', 'Passerte med ein kvist att.']),
  crash: L(['Au! Bjørka stod i vegen.', 'Rett i skogen. Kest no?', 'Koffør svinga du ikkje?', 'Bomma pao, du.', 'Sjølve bakken tok deg.', 'Snøen smakar kaldt.', 'Det var ikkje planen.', 'Opp igjen, gjedne no!']),
  land: L(['Perfekt landing!', 'Mjuk som nysnø!', 'Som smurt pao landing.', 'Ei landing å vera stolt av.', 'Rett ned pao beina.', 'Landa som ei fjør.', 'Mjukt, sogndøl!', 'Stø landing, sjø.']),
  combo: L(['Kombo! Ikkje slepp no.', 'Kjeda held, hald fram!', 'Multiplikator opp, fart opp!', 'Ubroten kjede, imponerande.', 'Det gjeng som smurt no.', 'Fleire poeng pao rad!', 'Held du kjeda, held du poenga.', 'Gjedne ein til, kjeda er varm.']),
  rampage: L(['RAMPAGE! Full fres!', 'Tjo-hei, hælane i taket!', 'Ingen stoppar deg no!', 'Rampage! Småtteri forsvinn.', 'Stao no pao, full fart!', 'Utan brems og utan nåde.', 'Heile fjellet skal merka dette.', 'Brems er for andre dagar.']),
  checkpoint: L(['Sjekkpunkt! Tid pao klokka.', 'Fleire sekund i sekken!', 'Fint, ei bolk til.', 'Sjekkpunktet er teke.', 'Klokka gjev deg meir tid.', 'Halvvegs, ja, kanskje.', 'Kvilepuls og fleire sekund.', 'Stao no pao, tida går.']),
  finish: L(['I mål! Stao no pao!', 'Ferdig med den bolken.', 'Mål, og tid til overs.', 'Fint køyrt, sogndøl.', 'Neste strekk ventar.', 'Mål! Klappar frå Dalalåven.', 'Ei bolk til i boka.', 'Kelais gjekk det? Bra!']),
  timeout: L(['Tida er ute. Neste strekk.', 'Klokka vann denne gongen.', 'For tregt, ta neste bolk.', 'Ikkje denne gongen, nei.', 'Klokka er ikkje gjedne med deg.']),
  powder: L(['Pudder! Bremsar, men gjev poeng.', 'Laussnø til knes!', 'Pudderskya stig.', 'Kjenn kor mjukt det er.', 'Laussnø, gjedne meir!', 'Pudder pao pudder.']),
  pick: { lunsj: L(['Fjellmat! Energien kjem.', 'Sjokolade pao fjellet, ja!']), briller: L(['Solskinsbrillar pao!', 'Soli skin, du ser alt.']), voks: L(['Vokssmurt, fara no!', 'Glatt som ei isbane.']), termos: L(['Termos! Rampage fyller seg.', 'Varm kakao i termosen.']), gullstav: L(['GULLSTAV! Jackpot!', 'Ein gullstav, kjære min!']) },
  lift: L(['Heisen svingar oppover, soli i andletet.', 'Ingen hastverk i heisen, berre utsikt.', 'Under oss ligg skogen kvit som sukker.', 'Opp me deg, Rindabotn blir lita.', 'Stilt i trekket, berre vinden og tankane.', 'Fjella står stille medan du sviv forbi.', 'Bakken under deg blir mjuk og blank.', 'No lir det fram pao vinter og vår.']),
  bus: L(['Kelais gjekk det i dag, då?', 'Eg fall tre gongar og sa ingenting.', 'Koffør er alle so trøytte?', 'Han spraong etter bussen heile vegen.', 'Kest held du pao med, ski eller kaffi?', 'Laussnø, og eg gløymde hjelmen.', 'Berre pass pao at ingen søv.', 'Jentao fall i heile Hodlekveskogen.']),
  hidden: L(['Bjørka såg deg ikkje koma.', 'Bjaongsa du gjennom skogen, du?', 'Tre kvite stammer, ein raud lue.', 'Tjo-hei, hælane i taket og tennene i veggen!', 'Ein maonaskinstur trengst no.', 'Trikkeskinner er for dei trygge.']),
  cameo: L(['Hei, Fjøraflyg! Flyg forsiktig.', 'Ein jetpack over Kalvavatni!']),
  secret: L(['Gamal kode, ny drakt!', 'Gullskibums er klar.']),
};
export const BANNER = { start: 'Sogndalsrunden: Rindabotn → Blåfjellet → Rindabotn', gameover: 'Spelet er slutt. Stao no pao!' };

// ---------- Rivalar (fiktive namn bygde på dei lokale uttrykka) ----------
export const RIVALS = [
  { id: 'jorun', n: 'Jentao-Jorun', short: 'Jorun', c: '#c8372d', lines: { start: L(['Soli er med meg i dag.', 'Eg køyrer fyrst pao baot.']), ahead: L(['Hi sio er langt bak deg!', 'Fara no, eg ventar ikkje.']), behind: L(['Du held Jorun att, du.', 'Raskt, men soli er mi.']), win: L(['Soli tok deg, gjedne.']), lose: L(['Du vann. Stao no pao!']) } },
  { id: 'kjetil', n: 'Kelais-Kjetil', short: 'Kjetil', c: '#1e6fa8', lines: { start: L(['Kelais skal du slå meg?', 'Koffør er du so seint ute?']), ahead: L(['Kelais går det bak der?', 'Koffør svinga du ikkje?']), behind: L(['Kelais greidde du det?', 'Koffør er du so rask?']), win: L(['Kelais kjentes det, då?']), lose: L(['Du slo meg. Kelais?!']) } },
  { id: 'magne', n: 'Maonaskin-Magne', short: 'Magne', c: '#6d5a86', lines: { start: L(['Maonaskinstur har eg alltid.', 'Natt eller dag, eg køyrer.']), ahead: L(['Eg ser deg i månen.', 'Maonaskin gjev meg fart.']), behind: L(['Du lyser opp bakken.', 'Raskt! Månen følgjer deg.']), win: L(['Månen vann i dag.']), lose: L(['Du slo Magne. Respekt.']) } },
  { id: 'sigurd', n: 'Saftkokar-Sigurd', short: 'Sigurd', c: '#1b1b22', lines: { start: L(['Stao no pao, men eg vinn.', 'Saftkokaradn heiar pao meg.']), ahead: L(['Fosshaugadn ropar for meg!', 'Svart og kvitt tek denne.']), behind: L(['Du var god, sogndøl.', 'Saftkokaradn skjønar deg.']), win: L(['Stao no pao! Eg tok den.']), lose: L(['Du tok meg, gjedne meir.']) } },
  { id: 'halvor', n: 'Hi-sio-Halvor', short: 'Halvor', c: '#ff8a1f', stad: 'Hafslo, Luster', lines: { start: L(['Tjo-hei, hælane i taket!', 'Frå hi sio kjem eg.']), ahead: L(['De tinga og me bringa!', 'Tjo-hei, eg er fyrst!']), behind: L(['Tjo-hei, du er raskare!', 'Bjaongsa eg etter deg.']), win: L(['De tinga, og eg bringa sigeren.']), lose: L(['Du tok meg, tjo-hei!']) } },
];

// ---------- Merke / prestasjonar (≥ 25) ----------
export const BADGES = [
  ['fyrste_blaafjell', 'Fyrste opp på Blåfjellet', 'Fullfør motbakken til Blåfjellet'],
  ['reint_skogen', 'Reint i Hodlekveskogen', 'Gjennom Hodlekveskogen utan krasj'],
  ['fem_triks', 'Fem triks utan å røre bakken', 'Fem triks i same hopp'],
  ['rival3', 'Slo rivalen tre gongar på rad', 'Slå rivalen tre strekk på rad'],
  ['rampage_clean', 'Rampage utan krasj', 'Ein full Rampage utan å krasje'],
  ['runde1', 'Heile Sogndalsrunden', 'Fullfør ei heil Sogndalsrunde'],
  ['runde2', 'Omgang to', 'Kom i gang med omgang to'],
  ['s_plus', 'S+ – gull utan feil', 'Gull, feilfritt og under måltid'],
  ['perfekt_kadens', 'Perfekt kadens', 'Fullfør ein motbakke med berre perfekte tak'],
  ['pudder_rampage', 'R-A-M-P-A-G-E', 'Fang alle sju bokstavane'],
  ['lunsj_20', 'Fjellmat til alle', 'Samle 15 kvikklunsj i bonusrunden'],
  ['tarn_perfekt', 'Tårnhopparen', 'Hopp over alle tårna'],
  ['gullstav', 'Gullstav!', 'Plukk ein gullstav'],
  ['snarveg', 'Snarvegen heim', 'Ta ein snarveg i offpiste'],
  ['pulk_heil', 'Heilskinna ned', 'Rødekorspulken utan krasj'],
  ['trakk_unnslapp', 'Trakkemaskina fekk ikkje tak', 'Kom heilt ned utan å bli teken'],
  ['bussen', 'Bussen gjekk', 'Ta skibussen'],
  ['heisen', 'Opp me deg', 'Ta ein skiheis'],
  ['daglegt', 'Dagens utfordring', 'Fullfør ei dagleg utfordring'],
  ['dagar_2', 'Sogndalsmerke i bronse', 'Spel 2 dagar på rad'],
  ['dagar_4', 'Sogndalsmerke i sølv', 'Spel 4 dagar på rad'],
  ['dagar_7', 'Sogndalsmerke i gull', 'Spel 7 dagar på rad'],
  ['konami', 'Gamal kode', 'Finn den gamle koden'],
  ['fjoraflyg_cameo', 'Hei, Fjøraflyg!', 'Fang cameoen over Kalvavatni'],
  ['hotseat', 'Heile stova spela', 'Fullfør ei hot-seat-økt'],
  ['deling', 'Del poengkortet', 'Lag eit poengkort'],
  ['hundre_triks', 'Hundre triks', 'Land 100 triks totalt'],
  ['kombo8', 'Fullt hus ×8', 'Nå multiplikator ×8'],
  ['nesten_25', 'Nesten, nesten', '25 nærpasseringar totalt'],
  ['ghost_slo', 'Slo spøkelset', 'Slå ditt eige spøkelse'],
].map(([id, n, d]) => ({ id, n, d }));
export const SECRET_HINTS = ['Bjørka såg deg ikkje koma.', 'Tre kvite stammer, ein raud lue.', 'Ein maonaskinstur trengst no.', 'Trikkeskinner er for dei trygge.', 'Tjo-hei, hælane i taket og tennene i veggen!', 'Bjaongsa du gjennom skogen, du?'];

export const CONST = { W: 640, H: 360, DT: 1 / 60, MAX_CONT: 3, CONT_SECS: 10, RAMPAGE_SECS: 8, TOP: 10 };

// ======================= FRAMDRIFT (opplåsingar, merke, dagleg frø) =======================
// Rindabotn Rampage – framdrift, opplåsingar og merke (rein logikk, lagring ligg i store.js)
export const defaultProgress = () => ({ tricks: 0, rounds: 0, near: 0, gold: 0, badges: {}, secrets: {}, flags: {}, visited: {}, seen: {}, streak: 0, lastDay: null, medals: {}, grades: {}, outfit: 'raud', gear: 'vanleg', hiRound: 0, perStage: 0 });
export function meets(need, prog) {
  if (!need) return true;
  const [k, v] = need;
  if (k === 'tricks') return (prog.tricks || 0) >= v; if (k === 'rounds') return (prog.rounds || 0) >= v;
  if (k === 'badge') return !!(prog.badges && prog.badges[v]); if (k === 'secret') return !!(prog.secrets && prog.secrets[v]);
  if (k === 'gold') return (prog.gold || 0) >= v; return false;
}
export const trickUnlocked = (d, prog) => meets(d.need, prog);
export const unlockedTricks = (prog) => TRICKS.filter((d) => trickUnlocked(d, prog));
export const outfitOK = (o, prog) => meets(o.need, prog);
export const gearOK = (g, prog) => meets(g.need, prog);
export const shortcutsFor = (prog) => 1 + ((prog.rounds || 0) >= 1 ? 1 : 0) + ((prog.rounds || 0) >= 3 ? 1 : 0);
export function perksFor(prog) { const g = GEAR.find((x) => x.id === prog.gear && gearOK(x, prog)); return g ? g.perk : {}; }
// Merkereglar: ctx = { res (strekkresultat), ses (økt), ev (namn på hending) }
export const RULES = {
  fyrste_blaafjell: (c) => c.res && c.res.id === 'c_blaa' && c.res.done === 'finish',
  reint_skogen: (c) => c.res && c.res.id === 'hodlekveskogen' && c.res.flawless,
  fem_triks: (c) => c.res && c.res.maxAirTricks >= 5,
  rival3: (c) => c.ses && c.ses.rivalStreak >= 3,
  rampage_clean: (c) => c.res && c.res.rampClean,
  runde1: (c) => c.ev === 'roundEnd',
  runde2: (c) => c.ses && c.ses.level >= 1,
  s_plus: (c) => c.res && c.res.grade === 'S+',
  perfekt_kadens: (c) => c.res && c.res.perfectClimb,
  pudder_rampage: (c) => c.res && c.res.id === 'b_pudder' && c.res.all,
  lunsj_20: (c) => c.res && c.res.id === 'b_lunsj' && c.res.got >= 15,
  tarn_perfekt: (c) => c.res && c.res.id === 'b_tarn' && c.res.all,
  gullstav: (c) => c.res && c.res.gold > 0,
  snarveg: (c) => c.res && c.res.shortcuts > 0,
  pulk_heil: (c) => c.res && c.res.id === 'pulk' && c.res.flawless,
  trakk_unnslapp: (c) => c.res && c.res.id === 'trakk' && c.res.done === 'finish' && c.res.caught === 0,
  bussen: (c) => c.ev === 'ride' && c.id === 'bus',
  heisen: (c) => c.ev === 'ride' && /^l\d/.test(c.id),
  daglegt: (c) => c.ev === 'daily',
  dagar_2: (c, p) => p.streak >= 2, dagar_4: (c, p) => p.streak >= 4, dagar_7: (c, p) => p.streak >= 7,
  konami: (c, p) => !!p.secrets.konami,
  fjoraflyg_cameo: (c, p) => !!p.flags.cameo,
  hotseat: (c, p) => !!p.flags.hotseat,
  deling: (c, p) => !!p.flags.deling,
  hundre_triks: (c, p) => p.tricks >= 100,
  kombo8: (c) => c.res && c.res.maxMult >= 8,
  nesten_25: (c, p) => p.near >= 25,
  ghost_slo: (c) => c.res && c.res.beatGhost,
};
// Gjev nye merke (muterer prog.badges)
export function awardBadges(prog, ctx, date = '') {
  const nye = [];
  for (const b of BADGES) { if (prog.badges[b.id]) continue; const f = RULES[b.id]; if (f && f(ctx, prog)) { prog.badges[b.id] = date || '1'; nye.push(b.id); } }
  return nye;
}
export function applyStageToProgress(prog, res) {
  prog.tricks += res.tricks || 0; prog.near += res.near || 0;
  if (res.medal === 3) prog.gold = (prog.gold || 0) + 1;
  const old = prog.medals[res.id] || 0; if (res.medal > old) prog.medals[res.id] = res.medal;
  const order = ['D', 'C', 'B', 'A', 'S', 'S+']; const og = prog.grades[res.id]; if (!og || order.indexOf(res.grade) > order.indexOf(og)) prog.grades[res.id] = res.grade;
  prog.visited[res.id] = 1;
}
export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dailySeed(key) { let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function touchDay(prog, key) {
  if (prog.lastDay === key) return prog.streak;
  const prev = prog.lastDay ? new Date(prog.lastDay + 'T12:00:00') : null; const cur = new Date(key + 'T12:00:00');
  const diff = prev ? Math.round((cur - prev) / 86400000) : null;
  prog.streak = diff === 1 ? (prog.streak || 0) + 1 : 1; prog.lastDay = key; return prog.streak;
}
export const merkeFor = (streak) => (streak >= 7 ? 3 : streak >= 4 ? 2 : streak >= 2 ? 1 : 0);

// ======================= LAGRING (localStorage) =======================
// Rindabotn Rampage – lokal lagring (localStorage; alt blir verande på eininga). Feiltolerant: korrupt lagring gir standardverdiar.
const PFX = 'rr1:';
const mem = {};
const ls = (() => { try { const t = globalThis.localStorage; t.setItem(PFX + 't', '1'); t.removeItem(PFX + 't'); return t; } catch { return { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }; } })();
export const DEFAULT_SETTINGS = { music: true, sfx: true, haptics: true, reduceFx: false, oneButton: false, crt: true, ghost: true };
const read = (k, d) => { try { const v = ls.getItem(PFX + k); if (v == null) return d; const j = JSON.parse(v); return j == null ? d : j; } catch { return d; } };
const write = (k, v) => { try { ls.setItem(PFX + k, JSON.stringify(v)); return true; } catch { return false; } };
export const store = {
  settings() { const s = read('settings', {}); const o = { ...DEFAULT_SETTINGS }; if (s && typeof s === 'object') for (const k of Object.keys(DEFAULT_SETTINGS)) if (typeof s[k] === 'boolean') o[k] = s[k]; return o; },
  saveSettings(s) { return write('settings', s); },
  prog() { const p = read('prog', null), d = defaultProgress(); if (!p || typeof p !== 'object') return d; const o = { ...d, ...p }; for (const k of ['badges', 'secrets', 'flags', 'visited', 'seen', 'medals', 'grades']) if (!o[k] || typeof o[k] !== 'object') o[k] = {}; for (const k of ['tricks', 'rounds', 'near', 'gold', 'streak', 'hiRound']) if (!Number.isFinite(o[k])) o[k] = 0; return o; },
  saveProg(p) { return write('prog', p); },
  scores(key) { const a = read('hs:' + key, []); return Array.isArray(a) ? a.filter((e) => e && typeof e.n === 'string' && Number.isFinite(e.s)).slice(0, 10) : []; },
  rank(key, score) { const a = this.scores(key); let i = a.findIndex((e) => score > e.s); if (i < 0) i = a.length; return i < 10 && score > 0 ? i : -1; },
  addScore(key, e) { const a = this.scores(key); const i = this.rank(key, e.s); if (i < 0) return -1; a.splice(i, 0, e); write('hs:' + key, a.slice(0, 10)); return i; },
  ghost(id) { const g = read('gh:' + id, null); return g && typeof g.d === 'string' && Number.isFinite(g.s) ? { s: g.s, a: decodeGhost(g.d) } : null; },
  saveGhost(id, score, arr) { return write('gh:' + id, { s: score, d: encodeGhost(arr) }); },
  selfie() { return read('selfie', null); }, saveSelfie(url) { return write('selfie', url); }, clearSelfie() { try { ls.removeItem(PFX + 'selfie'); } catch { /* */ } },
  last() { return read('last', 'SOG'); }, saveLast(n) { write('last', n); },
  reset() { try { for (let i = ls.length - 1; i >= 0; i--) { const k = ls.key(i); if (k && k.startsWith(PFX)) ls.removeItem(k); } } catch { /* */ } },
};
export function encodeGhost(arr) { const b = new Uint8Array(new Int16Array(arr).buffer); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
export function decodeGhost(str) { try { const s = atob(str), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return Array.from(new Int16Array(b.buffer)); } catch { return []; } }
// Spøkelse: finn posisjon ved tid t (3 tal per 0,1 s: x, y, flagg)
export function ghostAt(a, t) {
  const n = Math.floor(a.length / 3); if (n < 2) return null; const f = Math.max(0, t / 0.1), i = Math.min(n - 2, Math.floor(f)), u = Math.min(1, f - i);
  const x = a[i * 3] + (a[i * 3 + 3] - a[i * 3]) * u, y = a[i * 3 + 1] + (a[i * 3 + 4] - a[i * 3 + 1]) * u, fl = a[i * 3 + 2];
  return { x, y, lane: fl & 3, air: !!(fl & 4), tuck: !!(fl & 8), done: t > (n - 1) * 0.1 };
}
