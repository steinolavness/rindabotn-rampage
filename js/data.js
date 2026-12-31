// Rindabotn Rampage v2.1 – data.js: reine data, framdrift/merke og lagring (localStorage). Ingen DOM-avhengnad utanom valfri localStorage.
// Alt innhald er eige: ingen namn, grafikk, lyd eller kode frå andre spel.

export const NAMN = { spel: 'Rindabotn Rampage', under: 'Sogndal på ski, utan brems', kvikk: 'Kvikklunsj', versjon: 'rindabotn-rampage-v4', spelVersjon: '2.1.0' };
export const SAFETY = 'Spel, ikkje turplanlegging. Sjekk varsom.no før ekte fjellturar.';

// ---------- Rørsler og hopptypar (A2, A4) ----------
// Rotasjonsrørsler: B = backflip, F = frontflip, S = 360, H = 540, D = 720. dur = sekund (flip ca. 0,62 s, 360 ca. 0,55 s).
export const MOVES = { B: { dur: 0.62, ax: 'f', sg: -1, pts: 280 }, F: { dur: 0.62, ax: 'f', sg: 1, pts: 280 }, S: { dur: 0.55, ax: 's', turns: 1, pts: 320 }, H: { dur: 0.84, ax: 's', turns: 1.5, pts: 520 }, D: { dur: 1.1, ax: 's', turns: 2, pts: 850 } };
// Hopptypar: geometri (rs/rv = rampe, top = flat topp, drop = lippefall, land/le = landingsbakke), pop = -(pa·vx+pb) avgrensa til [lo, hi], vmin = minstefart (under: «casing»).
export const JUMPS = {
  liten: { n: 'Liten kicker', rs: 7, rv: -0.38, top: 0, drop: 4, land: 18, le: 0.35, pa: 0.5, pb: 110, lo: -380, hi: -180, vmin: 140 },
  table: { n: 'Medium table', rs: 9, rv: -0.45, top: 7, drop: 4, land: 22, le: 0.4, pa: 0.55, pb: 120, lo: -420, hi: -200, vmin: 170 },
  big: { n: 'Big Jump', rs: 12, rv: -0.62, top: 0, drop: 4, land: 30, le: 0.58, pa: 1.1, pb: 250, lo: -760, hi: -480, vmin: 230, big: true },
  stepup: { n: 'Step-up', rs: 9, rv: -0.5, top: 0, drop: 0, deck: [5, -0.2, 6, 0.05], land: 16, le: 0.3, pa: 0.6, pb: 140, lo: -460, hi: -230, vmin: 190 },
  stepdown: { n: 'Step-down', rs: 7, rv: -0.4, top: 0, drop: 14, dv: 0.95, land: 20, le: 0.45, pa: 0.5, pb: 100, lo: -380, hi: -180, vmin: 150 },
  gap: { n: 'Gap jump', rs: 9, rv: -0.45, top: 0, drop: 4, gapW: 150, land: 20, le: 0.4, pa: 0.62, pb: 150, lo: -480, hi: -260, vmin: 0 },
  double: { n: 'Dobbelthopp', rs: 7, rv: -0.38, top: 0, drop: 4, land: 8, le: 0.3, pa: 0.55, pb: 120, lo: -420, hi: -200, vmin: 190, two: true },
  trakk: { n: 'Trakkemaskin-hopp', rs: 8, rv: -0.4, top: 4, drop: 4, land: 18, le: 0.35, pa: 0.52, pb: 115, lo: -400, hi: -190, vmin: 150 },
  hip: { n: 'Hip jump', virtual: true, pa: 0.5, pb: 110, lo: -380, hi: -180, vmin: 150 },
  wall: { n: 'Sidevegg', virtual: true, pa: 0.55, pb: 120, lo: -420, hi: -200, vmin: 160 },
  roller: { n: 'Rollers', roll: true },
  drop: { n: 'Cliff drop', dropFeat: true },
};
// Rail-typar (A3): len = lengd i px, h0/h1 = høgd over snøen i start/slutt, kink = posisjon (0–1) der høgda hoppar.
export const RAILS = {
  rett: { n: 'Rett rail', len: 230, h0: 16, h1: 16, pts: 1 },
  ned: { n: 'Ned-rail', len: 270, h0: 30, h1: 8, pts: 1.15 },
  kinka: { n: 'Kinka rail', len: 310, h0: 14, h1: 26, kink: 0.5, pts: 1.3 },
  boks: { n: 'Boks', len: 150, h0: 10, h1: 10, pts: 0.9 },
  gjerde: { n: 'Gjerde-rail', len: 350, h0: 20, h1: 20, pts: 1.2 },
  bjork: { n: 'Bjørkestamme', len: 210, h0: 12, h1: 14, pts: 1.1 },
};

// ---------- Strekk ----------
// par = poengtak for karakter (v2.1: kalibrert mot robot skill 1/0,6/0,2, sjå RAPPORT.md S10). type: alpine | sled | climb | lift | bus | bonus. len = lengd i pikslar (verdsskala 640×360). lanes = tal rader (3 eller 5).
// blk = sjanse for blokkert rad [nær … fjern]. jumps = hopptypar i rekkjefølgje. rails = rail-typar. seq = fast rekkjefølgje av element (park).
export const STAGES = {
  holen: { id: 'holen', type: 'alpine', name: 'Holentrekket-bakken', sub: 'Stao no pao! Her startar økta.', len: 14000, pal: 'morgon', par: 94100,
    slope: [[600, 0.22, 0.34], [2200, 0.36, 0.42], [2600, 0.34, 0.5], [2400, 0.42, 0.36], [2000, 0.36, 0.3]],
    gates: ['tre', 'stein', 'tre', 'fonn', 'skiar', 'tre', 'tarn'], kick: 4, jumps: ['liten', 'table', 'roller', 'liten'], rails: ['rett', 'boks'], powder: 0, blk: [0.3, 0.4, 0.5], dens: 1 },
  neuman: { id: 'neuman', type: 'alpine', name: 'Neumantrekket', sub: 'Hopp, tårn og eit Storhopp.', len: 15000, pal: 'dag', par: 118300,
    slope: [[600, 0.24, 0.36], [2400, 0.38, 0.46], [3000, 0.4, 0.52], [2800, 0.46, 0.38], [2000, 0.34, 0.3]],
    gates: ['tarn', 'stein', 'tre', 'fonn', 'skiar', 'tarn', 'stein'], kick: 4, big: 1, jumps: ['liten', 'stepup', 'big', 'double'], rails: ['rett', 'kinka'], powder: 0, blk: [0.35, 0.45, 0.55], dens: 1 },
  park: { id: 'park', type: 'alpine', name: 'Slopestyle-parken', sub: 'Rails, hopp og rytme. Dommarane ser på.', len: 14500, pal: 'park', par: 177500, park: true, kick: 6,
    slope: [[700, 0.26, 0.32], [3000, 0.32, 0.38], [3500, 0.34, 0.4], [3500, 0.36, 0.34], [2500, 0.32, 0.28]],
    seq: ['liten', 'rail:rett', 'roller', 'rail:kinka', 'table', 'rail:boks', 'hip', 'rail:ned', 'stepup', 'rail:gjerde', 'gap', 'big'],
    gates: ['stein', 'fonn', 'snomann'], jumps: [], rails: [], powder: 0, blk: [0.2, 0.25, 0.3], dens: 1, gapMul: 1.3 },
  kalvavatni: { id: 'kalvavatni', type: 'alpine', name: 'Kalvavatni', sub: 'Frosen flate, kvitt lys og vind.', len: 14500, pal: 'kvitt', par: 42600, wind: true, cameo: true,
    slope: [[700, 0.2, 0.3], [2000, 0.3, 0.4], [2400, 0.18, 0.22], [2600, 0.38, 0.5], [2300, 0.4, 0.3]],
    gates: ['stein', 'fonn', 'tre', 'skiar', 'stein', 'fonn'], kick: 3, jumps: ['table', 'gap', 'hip'], rails: ['ned'], powder: 0.15, blk: [0.3, 0.4, 0.5], dens: 1 },
  bomb: { id: 'bomb', type: 'alpine', name: 'Bomb Hill', sub: 'Rett ned. Hald nerva, hald fart.', len: 16000, pal: 'bomb', par: 17900, bomb: true, bombV: 330, chic: true,
    slope: [[500, 0.4, 0.58], [3500, 0.62, 0.76], [3500, 0.68, 0.8], [3000, 0.64, 0.72], [2000, 0.55, 0.42]],
    gates: ['tre', 'bigstein', 'tarn'], kick: 0, jumps: [], rails: [], powder: 0, blk: [0.3, 0.45, 0.6], dens: 1, gapMul: 0.62 },
  hodlekveskogen: { id: 'hodlekveskogen', type: 'alpine', name: 'Stilledalen → Hodlekveskogen', sub: 'Tett bjørkeli. Vel linja di med omhug.', len: 13400, pal: 'skog', par: 151800, offpiste: true, lanes: 5,
    slope: [[700, 0.26, 0.36], [3000, 0.4, 0.5], [3400, 0.46, 0.56], [3400, 0.5, 0.42], [2900, 0.38, 0.3]],
    gates: ['bjork', 'bjork', 'stein', 'bjork', 'fonn', 'bjork', 'skiar'], kick: 3, jumps: ['liten', 'stepdown', 'hip'], rails: ['bjork', 'bjork', 'bjork'], powder: 0.5, blk: [0.25, 0.4, 0.55, 0.65, 0.75], dens: 2, lane2: 'pudder', shortcut: 1, gapMul: 0.82 },
  gunvordalen: { id: 'gunvordalen', type: 'alpine', name: 'Gunnerun', sub: 'Stup, bratte sider og trange hol.', len: 20000, pal: 'ettermiddag', par: 196000, offpiste: true, lanes: 5,
    slope: [[600, 0.3, 0.42], [3000, 0.5, 0.62], [3200, 0.6, 0.5], [3200, 0.5, 0.58], [2600, 0.42, 0.3]],
    gates: ['stup', 'stein', 'fonn', 'stup', 'tre', 'stein', 'bjork'], kick: 3, jumps: ['liten', 'stepdown', 'gap'], rails: ['kinka'], drops: 4, walls: 1, powder: 0.45, blk: [0.2, 0.35, 0.55, 0.7, 0.8], dens: 2, lane2: 'pudder', shortcut: 1, gapMul: 0.71 },
  trakk: { id: 'trakk', type: 'alpine', name: 'Hodlekve-løypa', sub: 'Trakkemaskina kjem bakfrå. Hald tempo!', len: 13500, pal: 'skumring', par: 64000, chase: true,
    slope: [[600, 0.3, 0.42], [2600, 0.42, 0.5], [3000, 0.46, 0.5], [2300, 0.5, 0.4], [1100, 0.34, 0.3]],
    gates: ['tre', 'stein', 'skiar', 'fonn', 'tre', 'stein'], kick: 3, jumps: ['trakk', 'table', 'liten'], rails: ['gjerde'], powder: 0, blk: [0.3, 0.4, 0.5], dens: 1 },
  pulk: { id: 'pulk', type: 'sled', name: 'Rødekorspulken', sub: 'Pulk, støyt og slalåm. Heilskinna ned!', len: 14000, pal: 'maane', par: 12500,
    slope: [[500, 0.3, 0.42], [2300, 0.5, 0.62], [2600, 0.6, 0.52], [2000, 0.5, 0.4], [800, 0.34, 0.3]],
    gates: ['tre', 'stein', 'snomann', 'tre', 'garasje', 'snomann'], kick: 4, jumps: ['liten', 'liten', 'liten', 'liten'], rails: [], powder: 0, blk: [0.3, 0.4, 0.5], dens: 1, slalom: true },
  // Motbakke: N taktslag; tidsfaktor viser timelapse-lyd/-lys
  c_varda: { id: 'c_varda', type: 'climb', name: 'Vardafjellet', sub: 'Tapp vekselvis i takt. Motbakke!', pal: 'dag', lapse: 8, zig: false, hint: 'heisen stoppar, stavane tek over' },
  c_kamba: { id: 'c_kamba', type: 'climb', name: 'Kambafjellet 1220 moh', sub: 'Rygg opp mot varden. Hald takta.', pal: 'kvitt', lapse: 10, zig: false, hint: 'slakk stigning langs ein vid rygg' },
  c_skar: { id: 'c_skar', type: 'climb', name: 'Skaret – sikksakk', sub: 'Sikksakk i skaret mellom to fjell.', pal: 'kvitt', lapse: 10, zig: true, hint: 'skaret mellom Kambafjellet og Blåfjellet' },
  c_blaa: { id: 'c_blaa', type: 'climb', name: 'Blåfjellet 1397 moh', sub: 'Siste kneika mot toppvarden!', pal: 'gull', lapse: 12, zig: false, hint: 'flatt, så siste stigning til varden' },
  l1: { id: 'l1', type: 'lift', name: 'Opp igjen', pal: 'morgon', dur: 4, from: 'Holentrekket' },
  l2: { id: 'l2', type: 'lift', name: 'Opp igjen', pal: 'dag', dur: 4, from: 'Slopestyle-parken' },
  l3: { id: 'l3', type: 'lift', name: 'Heisen til toppen', pal: 'kvitt', dur: 4.4, from: 'Bomb Hill' },
  bus: { id: 'bus', type: 'bus', name: 'Skibuss frå Gunnerun', pal: 'skumring', dur: 4.8 },
  b_tarn: { id: 'b_tarn', type: 'bonus', kind: 'tarn', name: 'Tårnhopp', sub: 'Hopp over heistårna i takt!', pal: 'dag', dur: 12 },
  b_lunsj: { id: 'b_lunsj', type: 'bonus', kind: 'lunsj', name: 'Kvikklunsj-jakt', sub: 'Samle fjellmat langs sporet.', pal: 'kvitt', dur: 12 },
  b_pudder: { id: 'b_pudder', type: 'bonus', kind: 'pudder', name: 'Pudderfangst', sub: 'Fang R-A-M-P-A-G-E!', pal: 'ettermiddag', dur: 13 },
};
// Sogndalsrunden. BRANCH = val mellom to offpiste-linjer; begge sluttar i same trakk-strekk og bussen.
export const ROUTE = ['holen', 'l1', 'neuman', 'b_tarn', 'park', 'l2', 'kalvavatni', 'bomb', 'l3', 'b_lunsj', 'c_varda', 'c_kamba', 'c_skar', 'c_blaa', 'BRANCH', 'b_pudder', 'trakk', 'bus', 'pulk'];
export const BRANCH = ['hodlekveskogen', 'gunvordalen'];
export const ALL_NODES = ['holen', 'l1', 'neuman', 'b_tarn', 'park', 'l2', 'kalvavatni', 'bomb', 'l3', 'b_lunsj', 'c_varda', 'c_kamba', 'c_skar', 'c_blaa', 'hodlekveskogen', 'gunvordalen', 'b_pudder', 'trakk', 'bus', 'pulk'];
// Stilisert løypekart (0–100). Ikkje målestokk – ei teikning i Hodlekve-stil.
export const MAP = {
  nodes: [
    { id: 'holen', x: 7, y: 82, t: 'Holentrekket-bakken' }, { id: 'l1', x: 15, y: 70, t: 'Heis' }, { id: 'neuman', x: 23, y: 82, t: 'Neumantrekket' },
    { id: 'b_tarn', x: 31, y: 70, t: 'Tårnhopp' }, { id: 'park', x: 39, y: 82, t: 'Slopestyle-parken' }, { id: 'l2', x: 47, y: 70, t: 'Heis' },
    { id: 'kalvavatni', x: 55, y: 82, t: 'Kalvavatni' }, { id: 'bomb', x: 63, y: 70, t: 'Bomb Hill' }, { id: 'l3', x: 71, y: 58, t: 'Heis til toppen' },
    { id: 'b_lunsj', x: 62, y: 46, t: 'Kvikklunsj' }, { id: 'c_varda', x: 50, y: 38, t: 'Vardafjellet' }, { id: 'c_kamba', x: 38, y: 28, t: 'Kambafjellet' },
    { id: 'c_skar', x: 27, y: 21, t: 'Skaret' }, { id: 'c_blaa', x: 15, y: 11, t: 'Blåfjellet' },
    { id: 'hodlekveskogen', x: 32, y: 48, t: 'Hodlekveskogen' }, { id: 'gunvordalen', x: 6, y: 42, t: 'Gunnerun' },
    { id: 'b_pudder', x: 18, y: 54, t: 'Pudderfangst' }, { id: 'trakk', x: 22, y: 92, t: 'Trakkemaskina' }, { id: 'bus', x: 42, y: 93, t: 'Skibuss' }, { id: 'pulk', x: 62, y: 92, t: 'Rødekorspulken' },
  ],
  edges: [['holen', 'l1'], ['l1', 'neuman'], ['neuman', 'b_tarn'], ['b_tarn', 'park'], ['park', 'l2'], ['l2', 'kalvavatni'], ['kalvavatni', 'bomb'], ['bomb', 'l3'], ['l3', 'b_lunsj'], ['b_lunsj', 'c_varda'],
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

PAL.park = { sky: ['#3b8fe0', '#e6f3fb'], far: '#a9b9d4', mid: '#8aa0c4', hill: '#6a86b0', snow: '#f8fbff', shade: '#c4d6ea', tree: '#2d5a45', dark: '#1f3d33', acc: '#7a3fb5', sun: '#ffffff' };
PAL.bomb = { sky: ['#1d3b6a', '#a9cdef'], far: '#8aa4cc', mid: '#6f89b4', hill: '#566f9a', snow: '#f1f6fb', shade: '#b4c6de', tree: '#27573f', dark: '#1a3b2c', acc: '#ff3b30', sun: '#fff1b8' };

// ---------- Triks (15 frå v1 + 12 nye; namn med sogndalsk klang – oppdikta til leiken) ----------
// comp = rørsler i rekkjefølgje (B/F/S/H/D), grab = GRAB halden, dir = 360-retning (−1 venstre, +1 høgre), dirs = retning per S-rørsle.
// need = opplåsingskrav. Namn utan krav er tilgjengelege frå start. Ukjende kombinasjonar får eit generelt namn og poeng frå rørslene.
export const TRICKS = [
  { id: 'fosshaugflipp', n: 'Fosshaugflipp', comp: ['B'], pts: 300, risk: 8, dur: 0.62, rot: -1, need: null },
  { id: 'dalalaaven_dykk', n: 'Dalalåven-dykk', comp: ['F'], pts: 300, risk: 8, dur: 0.62, rot: 1, need: null },
  { id: 'kalvavatn_kvervel', n: 'Kalvavatn-kvervel', comp: ['S'], dir: -1, pts: 350, risk: 9, dur: 0.55, rot: -1, spin: true, need: null },
  { id: 'rindabotn_rull', n: 'Rindabotn-rull', comp: ['S'], dir: 1, pts: 350, risk: 9, dur: 0.55, rot: 1, spin: true, need: null },
  { id: 'hodlekve_hekta', n: 'Hodlekve-hekta', comp: ['B'], grab: true, pts: 450, risk: 11, dur: 0.62, rot: -1, need: null },
  { id: 'stilledal_stille', n: 'Stilledal-stille', comp: ['F'], grab: true, pts: 450, risk: 11, dur: 0.62, rot: 1, need: null },
  { id: 'haugane_grab', n: 'Haugane-grab', comp: [], grab: true, dir: -1, pts: 400, risk: 10, dur: 0.3, rot: 0, need: null },
  { id: 'gunvordal_grab', n: 'Gunvordal-grab', comp: [], grab: true, dir: 1, pts: 400, risk: 10, dur: 0.3, rot: 0, need: null },
  { id: 'stao_360', n: 'Stao-no-pao-360', comp: ['B', 'S'], pts: 800, risk: 14, dur: 1.17, rot: -2, need: ['tricks', 25] },
  { id: 'saftkokar_salto', n: 'Saftkokar-salto', comp: ['B', 'B'], pts: 900, risk: 16, dur: 1.24, rot: -2, need: ['tricks', 60] },
  { id: 'maonaskin_spagat', n: 'Maonaskin-spagat', comp: ['S', 'S'], dirs: [-1, 1], pts: 700, risk: 13, dur: 1.1, rot: 0, need: ['badge', 'fyrste_blaafjell'] },
  { id: 'varde_vri', n: 'Varde-vri', comp: ['S', 'S'], dirs: [1, -1], pts: 700, risk: 13, dur: 1.1, rot: 2, need: ['badge', 'fyrste_blaafjell'] },
  { id: 'britabu_bue', n: 'Britabu-bue', comp: ['F', 'B'], pts: 750, risk: 14, dur: 1.24, rot: 1, need: ['rounds', 1] },
  { id: 'kakaokork', n: 'Kakaokork', comp: ['B', 'F'], grab: true, pts: 1000, risk: 18, dur: 1.24, rot: -2, need: ['rounds', 1] },
  { id: 'gullstav_glid', n: 'Gullstav-glid', comp: ['B', 'B'], grab: true, pts: 1200, risk: 20, dur: 1.24, rot: -2, need: ['secret', 'konami'] },
  // --- nye i v2 (540, 720, cork-variantar, grab-variantar) ---
  { id: 'fjordane_540', n: 'Fjordane-540', comp: ['H'], pts: 1100, risk: 15, dur: 0.84, need: ['tricks', 100] },
  { id: 'hodlekve_720', n: 'Hodlekve-720', comp: ['D'], pts: 1700, risk: 19, dur: 1.1, need: ['rounds', 2] },
  { id: 'dalalaaven_cork', n: 'Dalalåven-cork', comp: ['F', 'S'], pts: 1000, risk: 15, dur: 1.17, need: ['tricks', 150] },
  { id: 'stilledal_cork720', n: 'Stilledal-cork 720', comp: ['B', 'D'], pts: 2300, risk: 24, dur: 1.72, need: ['rounds', 3] },
  { id: 'fosshaug_trippel', n: 'Fosshaug-trippel', comp: ['B', 'B', 'B'], pts: 2400, risk: 26, dur: 1.86, need: ['badge', 'kombo8'] },
  { id: 'kvervel_grab', n: 'Kvervel-grab', comp: ['S'], dir: -1, grab: true, pts: 600, risk: 12, dur: 0.55, need: ['tricks', 200] },
  { id: 'rull_grab', n: 'Rull-grab', comp: ['S'], dir: 1, grab: true, pts: 600, risk: 12, dur: 0.55, need: ['tricks', 200] },
  { id: 'hodlekve_720_grab', n: 'Hodlekve-720-grab', comp: ['D'], grab: true, pts: 2100, risk: 22, dur: 1.1, need: ['rounds', 4] },
  { id: 'stao_cork_grab', n: 'Stao-cork-grab', comp: ['B', 'S'], grab: true, pts: 1250, risk: 18, dur: 1.17, need: ['tricks', 250] },
  { id: 'salto_rull', n: 'Salto-rull', comp: ['S', 'B'], pts: 950, risk: 15, dur: 1.17, need: ['badge', 'runde1'] },
  { id: 'dobbeldykk_grab', n: 'Dobbeldykk-grab', comp: ['F', 'F'], grab: true, pts: 1300, risk: 19, dur: 1.24, need: ['gang', 3] },
  { id: 'gjengflipp', n: 'Gjengflipp', comp: ['F', 'S', 'B'], pts: 2600, risk: 28, dur: 1.79, need: ['gang', 4] },
];
// Rail-triks (A3): GRAB på skinna. Retning (lean) vel variant. 50-50 er grunngrinden utan trick.
export const RAILTRICKS = [
  { id: 'fosshaug_5050', n: 'Fosshaug-femti', pts: 0, risk: 0, grind: true, need: null },
  { id: 'sidestong_slide', n: 'Sidestong-slide', k: 'slide', pts: 350, risk: 9, need: null },
  { id: 'nese_slide', n: 'Nese-slide', k: 'nose', pts: 450, risk: 11, need: null },
  { id: 'hale_slide', n: 'Hale-slide', k: 'tail', pts: 450, risk: 11, need: null },
  { id: 'skinne_sving', n: 'Skinne-sving', k: 'spin', pts: 700, risk: 14, need: ['rounds', 1] },
];

// ---------- Kledning og utstyr ----------
export const OUTFITS = [
  { id: 'raud', n: 'Raud kuldedress', c: ['#c8372d', '#8e1b2e', '#ffd45a'], need: null },
  { id: 'svartkvit', n: 'Supporterdress svart og kvit', c: ['#1b1b22', '#f4f8fb', '#ff8a1f'], need: ['badge', 'runde1'] },
  { id: 'blaa', n: 'Hodlekve-blå', c: ['#1e6fa8', '#0b3c5d', '#f4f8fb'], need: ['badge', 'fyrste_blaafjell'] },
  { id: 'oransje', n: 'Oransje varselvest', c: ['#ff8a1f', '#c8372d', '#1b1b22'], need: ['badge', 'pulk_heil'] },
  { id: 'gull', n: 'Gullskibums', c: ['#ffd45a', '#c9962b', '#fff7d0'], need: ['secret', 'konami'] },
  { id: 'park', n: 'Parkdress lilla', c: ['#7a3fb5', '#3a2e5a', '#9fe8ff'], need: ['quests', 3] },
  { id: 'gjeng', n: 'Gjengjakke grøn', c: ['#2f9e5b', '#17503a', '#ffd45a'], need: ['gang', 4] },
  { id: 'rosa', n: 'Rosa rampage', c: ['#ff6bd6', '#8e1b6e', '#ffffff'], need: ['quests', 12] },
];
export const GEAR = [
  { id: 'vanleg', n: 'Vanlege ski', perk: {}, need: null },
  { id: 'pudderski', n: 'Breie pudderski', perk: { powder: 0.25 }, need: ['badge', 'pudder_rampage'] },
  { id: 'vokssmurt', n: 'Vokssmurte ski', perk: { speed: 0.04 }, need: ['gold', 3] },
  { id: 'karbonstavar', n: 'Karbonstavar', perk: { climb: 0.015 }, need: ['badge', 'perfekt_kadens'] },
  { id: 'railsko', n: 'Rail-sko med grep', perk: { rail: 0.3 }, need: ['quests', 6] },
  { id: 'luftski', n: 'Luftski', perk: { pop: 0.06 }, need: ['quests', 20] },
];
// Kompis-kosmetikk (hattar) som blir låste opp av gjengstorleik
export const MATE_HATS = [{ id: 'lue', need: null }, { id: 'pannebaand', need: ['gang', 2] }, { id: 'krone', need: ['gang', 4] }];

// ---------- Boost-ups (A7). dur = sekund (0 = augneblinkleg). store = kan lagrast i boost-slot. tier: strong = ligg på risikolinjer ----------
export const BOOSTS = [
  { id: 'fartsfelt', n: 'Fartsfelt', dur: 1.5, col: '#ff3b30', sym: '>>', store: false, tier: 'pad', info: 'fartsspark i 1,5 s' },
  { id: 'turbo', n: 'Turbo-voks', dur: 6, col: '#ffd45a', sym: 'T', store: false, tier: 'strong', info: '+12 % toppfart, ekstra grind-fart' },
  { id: 'dunjakke', n: 'Dunjakke', dur: 20, col: '#1e6fa8', sym: 'D', store: false, tier: 'strong', info: 'skjold som tek ein heil krasj' },
  { id: 'tidsklokke', n: 'Tidsklokke', dur: 0, col: '#9fe870', sym: '+5', store: false, tier: 'weak', info: '+5 s på strekktida' },
  { id: 'x2', n: '×2-stav', dur: 8, col: '#ff8a1f', sym: '×2', store: true, tier: 'strong', info: 'dobbel poengsum' },
  { id: 'magnet', n: 'Kvikklunsj-magnet', dur: 8, col: '#c8372d', sym: 'M', store: false, tier: 'weak', info: 'trekkjer samleobjekt' },
  { id: 'kaffi', n: 'Kaffikopp', dur: 4, col: '#8d5a2a', sym: 'K', store: true, tier: 'weak', info: 'slow-motion, enklare triks-timing' },
  { id: 'luftpute', n: 'Luftpute', dur: 40, col: '#9fe8ff', sym: 'L', store: true, tier: 'weak', info: 'neste hopp +30 % pop' },
  { id: 'kompis', n: 'Kompis-ropar', dur: 0, col: '#ff6bd6', sym: 'G', store: true, tier: 'strong', info: 'ein kompis hoppar på gjengen' },
  { id: 'mini', n: 'Mini-Rampage', dur: 3, col: '#ff3b30', sym: 'R', store: true, tier: 'strong', info: '3 s Rampage utan å bruke måleren' },
];
export const BOOST_IDS = BOOSTS.map((b) => b.id);
export const MAX_ACTIVE_BOOSTS = 3;

// ---------- Vanskenivå (B1) ----------
// zone = rail-/landingssoner, time = tidsgrense, score = poengfaktor, guide = landingsguide tillaten, rail = forstyrring i rail-balanse
export const DIFFS = {
  turist: { id: 'turist', n: 'Turist', zone: 1.3, time: 1.2, score: 0.85, guide: true, rail: 0.75 },
  lokal: { id: 'lokal', n: 'Lokal', zone: 1, time: 1, score: 1, guide: true, rail: 1 },
  bumsar: { id: 'bumsar', n: 'Bumsar', zone: 0.75, time: 0.92, score: 1.3, guide: false, rail: 1.25 },
};

// ---------- Kompisar (A8): fiktive namn bygde på dei lokale uttrykka. pitch = tonehøgd (Hz) for chiptune-stemma ----------
export const MATES = [
  { id: 'baot', n: 'Baot-Birger', short: 'Birger', c: '#1e6fa8', c2: '#0b3c5d', pitch: 196, wave: 'square' },
  { id: 'soli', n: 'Soli-Solveig', short: 'Solveig', c: '#ffb62e', c2: '#c9702b', pitch: 294, wave: 'triangle' },
  { id: 'gjedne', n: 'Gjedne-Geir', short: 'Geir', c: '#2f9e5b', c2: '#17503a', pitch: 165, wave: 'sawtooth' },
  { id: 'pao', n: 'Pao-Pål', short: 'Pål', c: '#7a3fb5', c2: '#3a2e5a', pitch: 233, wave: 'square' },
  { id: 'fosshaug', n: 'Fosshaug-Frøydis', short: 'Frøydis', c: '#e0e0e8', c2: '#1b1b22', pitch: 330, wave: 'triangle' },
  { id: 'laussno', n: 'Laussnø-Lars', short: 'Lars', c: '#9fe8ff', c2: '#2c6f8f', pitch: 175, wave: 'sawtooth' },
  { id: 'trikke', n: 'Trikkeskinne-Trine', short: 'Trine', c: '#ff6bd6', c2: '#8e1b6e', pitch: 262, wave: 'square' },
  { id: 'dalalaav', n: 'Dalalåven-Dag', short: 'Dag', c: '#c8372d', c2: '#5b2a30', pitch: 208, wave: 'triangle' },
];
export const GANG_TH = [25, 50, 75, 100];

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
    const r = { t, kjelde: hit ? 'uttrykk' : MERKE.some((re) => re.test(t)) ? 'trekk' : 'forslag', sikker: !/\bkefo\b/i.test(t) }; if (hit) r.ut = hit.nr;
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
  combo: L(['Kombo, ikkje slepp no!', 'Kjeda held, hald fram!', 'Multiplikator opp, fart opp!', 'Ubroten kjede, imponerande.', 'Det gjeng som smurt no.', 'Fleire poeng pao rad!', 'Held du kjeda, held du poenga.', 'Gjedne ein til, kjeda er varm.']),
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


// ---------- Gjengen snakkar (A8). Maks éi setning og 48 teikn per boble. Kjelde: uttrykk | trekk | forslag (sett av L()) ----------
export const CREW = {
  bigair: L(['Stao no pao, for ei luft!', 'Du sveiv over Rindabotn som ein ørn!', 'Kjære min, kor lenge vart du i lufta?', 'Heile Hodlekve såg opp no!', 'Det der må ha vore rekord i lufta.', 'Gjedne ein til, den var gigantisk!', 'Soli blenda meg, men eg såg deg!', 'Fosshaugadn hadde stått opp for den!', 'Det var ikkje hopp, det var flyging!', 'Tjo-hei, hælane i taket og tennene i veggen!', 'Luftpost frå Rindabotn med full fart!', 'Bakken rakk ikkje opp til deg!', 'Kelais fekk du så mykje luft?', 'Du hang der oppe som ein vimpel.', 'Ein sogndøl kan flyge òg, ser eg.', 'Landinga får vente, eg ser berre himmel.', 'Pao toppen av luftboga stoppa tida.', 'Sjå så høgt, skyene måtte flytte seg!']),
  rail: L(['Du glei som smør pao skinna!', 'Rett som ein linjal, heile vegen.', 'Skinna song under deg.', 'Kest ein balanse, sogndøl!', 'Ikkje sleppe skinna no!', 'Balansen sit som ei klokke.', 'Eg trur skinna blei glad for deg.', 'Gjedne ein lengre grind, tusen takk!', 'Der gjekk trikkeskinner for ein gongs skuld!', 'Du held deg pao skinna som lim.', 'Rolig, rolig, ikkje pust for tungt.', 'Rail-kongen frå Hodlekve!', 'Den var jamn og pen heile vegen.', 'Fosshaugadn klappar for grinden din!', 'Stang, stolpe, sjølvtillit!', 'Skinna er di nye ven.', 'Gjerdet takkar for besøket.', 'Det var reine kunsten pao ei stong.']),
  perfekt: L(['Perfekt landing, som smurt!', 'Mjuk som laussnø!', 'Landa rett pao beina, sjø.', 'Ikkje ein skrubbsår i sikte.', 'Så stø at kaffikoppen ikkje skvulpa.', 'Pao baot og land, alt like fint.', 'Den landinga fortener ein klapp.', 'Kjære min, ei fjør hadde landa hardare.', 'Soli skein pao landinga di!', 'Skia dine kyssa snøen.', 'Presis, jamn og vakker landing!', 'Ingen tvil om den landinga.', 'Du landar betre enn eg parkerer.', 'Tre poeng frå dommarane, minst!', 'Eg landar aldri slik, men du gjer det.', 'Landing i Hodlekve-klasse!', 'Snøen tok deg imot som ein ven.', 'Pent, pent, sa Dalalåven.']),
  bail: L(['Au, men du smilte i fallet!', 'Det var ein fin saltomortale, då.', 'Snøen er mjuk nok i dag.', 'Opp igjen, opp igjen!', 'Det var pao prøve, ikkje pao alvor.', 'Kelais gjekk det med balansen?', 'Han landa pao ryggen med stil.', 'Bomma pao landinga, men ikkje pao moroa.', 'Slapp av, snøen tar imot deg.', 'Ein bail er berre ein halv trick.', 'Du rullar fint, må eg seie.', 'Skia stod att og ropa etter deg.', 'Ingen skade, berre litt stoltheit.', 'Sjå, snøen har eit ansikt no!', 'Det tel som ein sving, kanskje.', 'Neste gong sit det, trur eg.', 'Dei beste fell fyrst.', 'Rett opp og inn pao banen att!']),
  naer: L(['Huff, det var nære!', 'Du glei forbi ein hårsbreidd frå bjørka.', 'Kest var det som suste forbi?', 'Nære nok til å koma bjørka inn pao livet.', 'Eg lukka augo, men du klarte det.', 'Ein hårsbreidd, og ikkje meir.', 'Treet fekk ein skikkeleg skrekk.', 'Fotball ville kalla det eit nesten-mål.', 'Hjartet mitt gjekk ein sving.', 'Du dansa mellom trea som ei geit.', 'Nesten, men ikkje heilt, godt køyrt!', 'Den var nærare enn naboen min.', 'Det suste i skjerfet mitt!', 'Så vidt, så vidt, men det held!', 'Ingen kontakt, ingen skade.', 'Kvisten vinka, men du vinka ikkje att.', 'Kjære min, kor smal var den?', 'Der fann du ein veg, sjølv utan kart.']),
  kombo: L(['Kombo, ikkje slepp no!', 'Kjeda held, hald fram!', 'Multiplikatoren pustar over nakken din.', 'Ein pao ein, pao ein, pao ein!', 'Gjedne meir av den kjeda!', 'Heile bakken er din no.', 'Den poengsummen veks som snøfonner.', 'Kombo, kombo, kombo!', 'Fosshaugadn tel poenga saman med deg.', 'Kjeda er varm, ikkje øydelegg ho.', 'Ingen stoppar kjeda no!', 'Nok ein, og multiplikatoren blir tung.', 'Du er ei poengmaskin, sogndøl.', 'Ubroten kjede, ubroten kjensle.', 'Stao no pao med den kjeda!', 'Dommarane tel kvar eine.', 'Det her kan bli rekord, tenk det.', 'Fleire poeng, færre ord.']),
  rampage: L(['RAMPAGE, ingenting stoppar deg!', 'Tjo-hei, hælane i taket!', 'Heile fjellet skal merke dette!', 'Utan brems og utan frykt!', 'Eg kan ikkje sjå, så fort går det!', 'Rampage, ja takk, meir av det!', 'Stao no pao, full fres!', 'Dette er kva som kallast fest.', 'Sjå så raude me er!', 'Bjørkene bøyer seg for deg.', 'Snøen flyg i alle retningar!', 'Rampage-modus, ver klar for alt!', 'Ikkje sjå ned, berre fram!', 'Fart, fest og fosshaug!', 'Her er ingenting som held igjen.', 'No spelar me høgt!', 'Gjedne ein runde til, sa gjengen.', 'Småtteri forsvinn for deg no.']),
  boost: L(['Ein boost, gjedne meir av den!', 'Plukk den, plukk den!', 'Der kom hjelp frå himmelen!', 'Kjære min, kva var det?', 'Nytt verktøy i sekken, ja!', 'Koma med den, eg treng han!', 'Fint plukka, du tok han med stil.', 'Fart, skjold og skinn, takk!', 'Å fara med ein boost, det er liv.', 'Sjå, eit heldig funn!', 'Ein gåve frå fjellguden.', 'Boosten er din, bruk han klokt.', 'Heile gjengen heiar pao boosten!', 'Slik finn ein ein snarveg, det.', 'Ny kraft, nytt mot!', 'Gøy med meir kraft, ikkje sant?', 'Den boosten var venta pao.', 'Kast deg ut i det, no har du hjelp.']),
  nykompis: L(['Ein ny kompis hengte seg pao!', 'Velkomen i gjengen, sogndøl!', 'Stao no pao, gjengen veks!', 'Eg følgjer deg, kor du fer.', 'Nå er me fleire enn skia!', 'Plass til ein til pao baot!', 'Me heng med deg til mål!', 'Gjedne ein ny ven pao bakken.', 'Gjengen vaks, bakken skalv.', 'Ny i gjengen, men gamal i hjartet.', 'Ver velkomen, plukka du plassen sjølv.', 'Kompisen kom frå ingenting.', 'No er det ein heil gjeng her.', 'Takk for at eg fekk koma med!', 'Fleire folk, fleire poeng.', 'Han stod der og venta pao deg.', 'Pao gjengen, pao fjellet, pao deg!', 'Ei hand til er alltid kjærkomen.']),
  bomb: L(['Bomb Hill, ikkje bremse no!', 'Rett ned, rett inn, rett heim!', 'Hald nerva, ikkje mist ho.', 'Fart som får øyro til å suse.', 'Rolege hender, raske føter.', 'Dette er ikkje for dei svake.', 'Kjære min, kva fart er dette?', 'Ikkje sjå pao fartsmålaren, berre køyr.', 'Over hundre, i alle fall nesten.', 'Stao no pao, eg kan ikkje stoppa!', 'Sjå, trea blir til striper!', 'Tuck inn, tuck inn, tuck inn!', 'Bomb-sona er di, ta ho no.', 'Nerva stål, skia glatte.', 'Eg held pusten heile vegen ned.', 'Chikanen kom brått, du var klar.', 'Bakken vil ha fart, så gje han fart.', 'Heile Sogndal høyrer deg suse.']),
  drop: L(['Rett ned, du er gal, du!', 'Drop-kongen frå Sogndal!', 'Eg hadde teke svingen rundt, eg.', 'Kjære min, så høgt ned!', 'Nedturen var ei oppturs-kjensle.', 'Du hoppa av berget som ei fjør.', 'Landing i pudderet, jammen heldig!', 'Berget stod att og klappa.', 'Kelais torde du det?', 'Fall, flyging og fest!', 'Gjedne ein drop til, takk!', 'Hjartet mitt landa ein meter bak deg.', 'Du valde risikoen, og vann.', 'Ned kjem du alltid, spørsmålet er korleis.', 'Det var ein sveis av eit stup.', 'Pao kanten og rett over, stilig!', 'Berre dei modige tek den linja.', 'Trygg line er og ein line, då.']),
  krasj: L(['Au, bjørka stod i vegen!', 'Snøen smakar kaldt.', 'Heile gjengen ler, men heiar pao deg.', 'Det var ikkje planen, ikkje sant?', 'Koffør svinga du ikkje?', 'Stao no pao, me ventar pao deg!', 'Opp igjen, gjedne ein gong til!', 'Det var ein skikkeleg brakk, den.', 'Kjære min, du eksploderte nesten.', 'Me mista deg ei lita stund.', 'Ingen skade, berre mykje drama.', 'Sjølve bakken tok deg.', 'Det kjem ein ny sjanse snart.', 'Du landa som ei pannekake.', 'Kvilepuls og fart pao ein gong.', 'Gjengen kjem etter, ikkje gje opp.', 'Slapp av, det var berre ein bjørk.', 'Sjå, no ler heile fjellet med deg.']),
};
// Samtalepar: A seier, B svarar, ev. C avsluttar (5 per kategori = 60)
export const PAIRS = {
  bigair: [['Såg du den luftboga?', 'Eg såg ikkje ein gong bakken.'], ['Kor høgt var det?', 'Høgare enn Fosshaugadn.'], ['Du fløy, altså!', 'Berre ein liten hopp, eg.', 'Ja, vi i skyene.'], ['Var det fugl eller deg?', 'Fugl med skia pao.'], ['Kva sa du i lufta?', 'Stao no pao!']],
  rail: [['Eg kunne ikkje grinde slik.', 'Du må berre ikkje tenke.'], ['Kor lenge heldt du balansen?', 'Til skinna var slutt, kjære.'], ['Skinna var smal.', 'Du var smalare.', 'Takk for det!'], ['Kva er hemmeleg med rail?', 'Rolege knær, og gjedne mykje øving.'], ['Ho glei som om det var is.', 'Det var jo is, då.']],
  perfekt: [['Såg du landinga?', 'Eg tok bilete med hjartet.'], ['Ho landa perfekt.', 'Soli sa det same.'], ['Kva er hemmeleg?', 'Ver som laussnø.', 'Mjuk og kald.'], ['Ni av ti, kanskje ti.', 'Dommarane ropar alt.'], ['Den var smurt.', 'Med vokssmurt ski.']],
  bail: [['Au, det såg vondt ut.', 'Berre stoltheita sleit.'], ['Kor mange rull?', 'Fire, men tre med stil.'], ['Går det bra?', 'Ja, snøen fall mjukt.', 'Takk for lånet, snø!'], ['Sa nokon bail?', 'Eg sa heller sluttspurt.'], ['Du fall pent.', 'Eg øver pao det.']],
  naer: [['Det var nære!', 'Eg kjende bjørka sin ånde.'], ['Kest var det der?', 'Ein hårsbreidd mellom oss.'], ['Eg lukka augo.', 'Eg hadde dei opne, so eg vart redd.', 'Du er modig.'], ['Treet vart skremt.', 'Eller du var det.'], ['Du dukka godt.', 'Og trea dukka tilbake.']],
  kombo: [['Kombo pao kombo!', 'Gjedne meir av det.'], ['Kva er multiplikatoren?', 'Tung, men full av fest.'], ['Ikkje slepp kjeda.', 'Eg held ho som ein liten kanin.', 'Mjukt.'], ['Kor lenge til rekord?', 'Berre eit triks til.'], ['Kva skjer her?', 'Ei poengflaum, rett og slett.']],
  rampage: [['Rampage no!', 'Eg ser ingenting, men eg vil ha meir.'], ['Er det slik raud fart er?', 'Nei, raudare enn det.'], ['Ho brenn.', 'Ho flyg, vil eg seie.', 'Eller begge deler.'], ['Brems finst ikkje.', 'Eg har aldri høyrt om det.'], ['Heile fjellet rister.', 'Det er berre motoren i hjartet.']],
  boost: [['Kva fekk du?', 'Noko som blinkar og er gyllent.'], ['Er det ein boost?', 'Det er jo ein boost, no!'], ['Skal du bruke den no?', 'Eg ventar pao rett hopp.', 'Smart.'], ['Eg tok kaffikoppen.', 'Då går alt tregare, ho.'], ['Takk for dunjakka!', 'Alltid, bare ver varm.']],
  nykompis: [['Kven er den nye?', 'Han kom, han såg, han hengte seg pao.'], ['Er det plass til meg?', 'Alltid plass pao baot.'], ['Me er fire no!', 'Og alle heiar pao deg.', 'Stao no pao!'], ['Han spurde om han fekk fara med.', 'Sjølvsagt, gjengen veks.'], ['Gjengen er stor no.', 'Og framleis eit hjarte.']],
  bomb: [['Kor fort?', 'Eg slutta å telje.'], ['Nerva held?', 'Ho held som stål.'], ['Hald tuck!', 'Eg er ei kule!', 'Ei rask kule.'], ['Kjenner du pusten?', 'Berre vinden, kjære.'], ['Det er brått her.', 'Brått og brøytt, ja.']],
  drop: [['Skal me ta dropen?', 'Eg tek trygge line, takk.'], ['Rett ned?', 'Rett ned, rett til pudder.'], ['Kor mange meter?', 'Ti, kanskje femten.', 'Tolv, aldri meir.'], ['Du hoppa rett over.', 'Berre ein stor trapp.'], ['Landa du mjukt?', 'Mjukt som ein pute.']],
  krasj: [['Fall du?', 'Berre litt, litt.'], ['Kva skjedde?', 'Bjørka tok eit steg ut.'], ['Går det bra?', 'Ja, gjedne meir.', 'Då heiar me pao deg.'], ['Koffør stoppa du?', 'Eg ville kjenne snøen.'], ['Opp igjen!', 'Opp igjen, alltid opp igjen.']],
};
for (const k of Object.keys(PAIRS)) PAIRS[k] = PAIRS[k].map((p) => L(p));
// Dommarar (slopestyle): kommentarar per kriterium, høg/middels/låg
export const JUDGE = {
  amp: { hi: L(['Heile fjellet såg opp, for ei luft!', 'Amplituden var verkeleg Hodlekve-klasse.']), mid: L(['Greitt med luft, men det går an å fara høgare.', 'Fin høgd, men ikkje rekordhøg.']), lo: L(['Litt låge hopp i dag, kjære deg.', 'Meir pop, takk, ikkje så sjenert!']) },
  vans: { hi: L(['Rotasjonar og kombo, for eit pensum!', 'Vanskegraden var høgare enn Blåfjellet.']), mid: L(['Greie triks, men det finst meir i deg.', 'Midt i vegen, tryggje val.']), lo: L(['Prøv ein flipp eller to, pao baot!', 'Vanskegraden var nesten lik null.']) },
  utf: { hi: L(['Reine landingar, ikkje ein skrubbsår!', 'Utføringa var som smurt.']), mid: L(['Nokre små rykk, men det held.', 'Greitt utført, med eit par dryppar.']), lo: L(['Litt for mange bails, kjære.', 'Landingane trengte meir pust.']) },
  vari: { hi: L(['For ei breidd av triks, imponerande!', 'Ingen repeterte seg, gjedne meir!']), mid: L(['Litt variasjon, men sama triks kom att.', 'Fint, men kanskje to nye triks til.']), lo: L(['Same trick om og om att, no!', 'Prøv noko nytt neste gong.']) },
  flow: { hi: L(['Ei line utan stopp, heilt flytande!', 'Flyten var perfekt, som ei elv.']), mid: L(['Nokre hakk i flyten, men bra.', 'Bra flyt med eit lite avbrot.']), lo: L(['Flyten stoppa opp fleire gonger.', 'Hald fart og flyt, då går det betre.']) },
};
// Oppdrag (B1): 3 per drivstrekk. f = felt i strekkresultatet, v = minstekrav.
export const QUESTS = {
  holen: [{ id: 'q_holen_1', t: 'Land eit triks i lufta', f: 'tricks', v: 1 }, { id: 'q_holen_2', t: 'Grind ei rail', f: 'grinds', v: 1 }, { id: 'q_holen_3', t: 'Samle ein kompis', f: 'gangMax', v: 1 }],
  neuman: [{ id: 'q_neuman_1', t: 'Land ein 360 over Big Jump', f: 'bigSpin', v: 1 }, { id: 'q_neuman_2', t: 'Fem triks i same hopp', f: 'maxAirTricks', v: 4 }, { id: 'q_neuman_3', t: 'Køyr utan krasj', f: 'crashes', v: 0, max: true }],
  park: [{ id: 'q_park_1', t: 'Grind ei heil rail', f: 'fullRail', v: 1 }, { id: 'q_park_2', t: 'Samle gjengen (fire kompisar)', f: 'gangMax', v: 4 }, { id: 'q_park_3', t: 'Få 70 i snitt frå dommarane', f: 'judgeAvg', v: 70 }],
  kalvavatni: [{ id: 'q_kalv_1', t: 'Hopp over gapet', f: 'gaps', v: 1 }, { id: 'q_kalv_2', t: 'Ta eit sidehopp (hip)', f: 'hips', v: 1 }, { id: 'q_kalv_3', t: 'Plukk to boost', f: 'boosts', v: 2 }],
  bomb: [{ id: 'q_bomb_1', t: 'Hald bomb-sona i 10 s', f: 'bombZones', v: 1 }, { id: 'q_bomb_2', t: 'Nå 100 km/t', f: 'topKmh', v: 100 }, { id: 'q_bomb_3', t: 'Køyr utan krasj', f: 'crashes', v: 0, max: true }],
  hodlekveskogen: [{ id: 'q_hodl_1', t: 'Grind ei bjørkestamme', f: 'grinds', v: 1 }, { id: 'q_hodl_2', t: 'Reint gjennom skogen', f: 'crashes', v: 0, max: true }, { id: 'q_hodl_3', t: 'Ta ein snarveg', f: 'shortcuts', v: 1 }],
  gunvordalen: [{ id: 'q_gun_1', t: 'Ta ein drop utan krasj', f: 'drops', v: 1 }, { id: 'q_gun_2', t: 'Ta to drops', f: 'drops', v: 2 }, { id: 'q_gun_3', t: 'Kom i mål utan krasj', f: 'crashes', v: 0, max: true }],
  trakk: [{ id: 'q_trakk_1', t: 'Unngå trakkemaskina', f: 'caught', v: 0, max: true }, { id: 'q_trakk_2', t: 'Land eit trakkemaskin-hopp', f: 'tricks', v: 1 }, { id: 'q_trakk_3', t: 'Nå multiplikator ×4', f: 'maxMult', v: 4 }],
  pulk: [{ id: 'q_pulk_1', t: 'Heilskinna ned', f: 'crashes', v: 0, max: true }, { id: 'q_pulk_2', t: 'Nå multiplikator ×3', f: 'maxMult', v: 3 }, { id: 'q_pulk_3', t: 'Få karakter A eller betre', f: 'gradeIdx', v: 3 }],
};
export const QUEST_LIST = Object.entries(QUESTS).flatMap(([st, a]) => a.map((q) => ({ ...q, st })));
export function questDone(q, res) { const x = res && res[q.f]; if (x == null || (res.done && res.done !== 'finish')) return false; return q.max ? x <= q.v : x >= q.v; }

// ---------- Merke / prestasjonar (≥ 50: 30 frå v1 + 28 nye) ----------
export const BADGES = [
  ['fyrste_blaafjell', 'Fyrste opp på Blåfjellet', 'Fullfør motbakken til Blåfjellet'],
  ['reint_skogen', 'Reint i Hodlekveskogen', 'Gjennom Hodlekveskogen utan krasj'],
  ['fem_triks', 'Fem triks utan å røre snøen', 'Fem triks i same hopp (eller rail-kjede)'],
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
  // --- nye i v2 ---
  ['rail_fyrste', 'Fyrste grind', 'Grind ei rail'],
  ['rail_perfekt', 'Perfekt balanse', 'Hald perfekt balanse i 3 s på ei rail'],
  ['rail_gjeng', 'Heile gjengen på ein rail', 'Grind ei rail med full gjeng (4 kompisar)'],
  ['bomb_perfekt', 'Perfekt Bomb Hill', 'Bomb Hill utan krasj og med bomb-sona teken'],
  ['drop_reint', 'Drop utan krasj', 'Ta ein drop i Gunnerun utan krasj'],
  ['big_air', 'Big Air', 'Vere over 1,4 s i lufta'],
  ['trick_720', 'Dobbel sving', 'Land ein 720'],
  ['cork', 'Cork-meister', 'Land ein cork (flipp og 360 i same hopp)'],
  ['park_90', 'Parkmeister', 'Snitt 80 eller meir frå dommarane'],
  ['gjeng2', 'Gjengen vaks', 'Få to kompisar med deg'],
  ['gjeng4', 'Full gjeng', 'Få fire kompisar med deg'],
  ['gjeng_rampage', 'Gjeng-Rampage', 'Køyr ein Gjeng-Rampage'],
  ['boost_5', 'Boost-samlar', 'Plukk fem ulike boost totalt'],
  ['dunjakke_redda', 'Dunjakka redda deg', 'La dunjakka ta ein krasj'],
  ['kompis_ropar', 'Kompis-ropar', 'Bruk ein kompis-ropar'],
  ['gap_reint', 'Over gapet', 'Hopp over eit gap'],
  ['fart_100', 'Over 100 km/t', 'Nå 100 km/t'],
  ['oppdrag_5', 'Oppdragsjeger', 'Fullfør 5 oppdrag'],
  ['oppdrag_15', 'Oppdragsmeister', 'Fullfør 15 oppdrag'],
  ['oppdrag_alle', 'Alle oppdrag', 'Fullfør alle oppdrag'],
  ['replay_lagra', 'Beste klipp', 'Lagre eit replay'],
  ['vokabular_10', 'Ordsamlar', 'Møt 10 uttrykk i Ordsamlinga'],
  ['bumsar', 'Bumsar-løpar', 'Fullfør ei runde på Bumsar'],
  ['triksbok_gull', 'Gull i triksboka', 'Land same triks 25 gongar'],
  ['hip_hopp', 'Sidehopp', 'Ta eit hip jump'],
  ['oppdrag_park', 'Parken er din', 'Fullfør alle tre oppdrag i parken'],
  ['oppdrag_bomb', 'Bomb Hill-oppdrag', 'Fullfør alle tre oppdrag på Bomb Hill'],
  ['oppdrag_gunnerun', 'Gunnerun-oppdrag', 'Fullfør alle tre oppdrag i Gunnerun'],
].map(([id, n, d]) => ({ id, n, d }));
export const SECRET_HINTS = ['Bjørka såg deg ikkje koma.', 'Tre kvite stammer, ein raud lue.', 'Ein maonaskinstur trengst no.', 'Trikkeskinner er for dei trygge.', 'Tjo-hei, hælane i taket og tennene i veggen!', 'Bjaongsa du gjennom skogen, du?'];
export const CONST = { W: 640, H: 360, DT: 1 / 60, MAX_CONT: 3, CONT_SECS: 10, RAMPAGE_SECS: 8, TOP: 10 };

// ======================= FRAMDRIFT (opplåsingar, merke, dagleg frø) =======================
export const defaultStats = () => ({ maxGang: 0, topV: 0, longGrind: 0, bigAir: 0, bails: 0, grindT: 0, landed: 0, drops: 0, gaps: 0, hips: 0, boosts: 0, bombZones: 0, replays: 0 });
export const defaultProgress = () => ({ tricks: 0, rounds: 0, near: 0, gold: 0, badges: {}, secrets: {}, flags: {}, visited: {}, seen: {}, streak: 0, lastDay: null, medals: {}, grades: {}, outfit: 'raud', gear: 'vanleg', hiRound: 0, perStage: 0, quests: {}, book: {}, words: {}, stats: defaultStats(), maxGang: 0 });
export const questCount = (p) => Object.keys(p.quests || {}).length;
export function meets(need, prog) {
  if (!need) return true;
  const [k, v] = need;
  if (k === 'tricks') return (prog.tricks || 0) >= v; if (k === 'rounds') return (prog.rounds || 0) >= v;
  if (k === 'badge') return !!(prog.badges && prog.badges[v]); if (k === 'secret') return !!(prog.secrets && prog.secrets[v]);
  if (k === 'gold') return (prog.gold || 0) >= v; if (k === 'quests') return questCount(prog) >= v; if (k === 'gang') return (prog.maxGang || 0) >= v;
  return false;
}
export const trickUnlocked = (d, prog) => meets(d.need, prog);
export const unlockedTricks = (prog) => TRICKS.filter((d) => trickUnlocked(d, prog));
export const outfitOK = (o, prog) => meets(o.need, prog);
export const gearOK = (g, prog) => meets(g.need, prog);
export const shortcutsFor = (prog) => 1 + ((prog.rounds || 0) >= 1 ? 1 : 0) + ((prog.rounds || 0) >= 3 ? 1 : 0);
export function perksFor(prog) { const g = GEAR.find((x) => x.id === prog.gear && gearOK(x, prog)); return g ? g.perk : {}; }
const allQuests = (st) => (QUESTS[st] || []);
const questsAll = (p, st) => allQuests(st).every((q) => p.quests && p.quests[q.id]);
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
  rail_fyrste: (c) => c.res && c.res.grinds >= 1,
  rail_perfekt: (c) => c.res && c.res.perfBal >= 3,
  rail_gjeng: (c) => c.res && c.res.gangRail,
  bomb_perfekt: (c) => c.res && c.res.id === 'bomb' && c.res.done === 'finish' && c.res.flawless && c.res.bombZones >= 1,
  drop_reint: (c) => c.res && c.res.drops >= 1 && c.res.crashes === 0,
  big_air: (c) => c.res && c.res.maxAir >= 1.4,
  trick_720: (c) => c.res && c.res.has720,
  cork: (c) => c.res && c.res.hasCork,
  park_90: (c) => c.res && c.res.id === 'park' && c.res.judgeAvg >= 80,
  gjeng2: (c, p) => p.maxGang >= 2, gjeng4: (c, p) => p.maxGang >= 4,
  gjeng_rampage: (c) => c.res && c.res.gangRamp >= 1,
  boost_5: (c, p) => Object.keys(p.flags).filter((k) => k.startsWith('b:')).length >= 5,
  dunjakke_redda: (c) => c.res && c.res.shieldSaved >= 1,
  kompis_ropar: (c) => c.res && c.res.kompisUsed >= 1,
  gap_reint: (c) => c.res && c.res.gaps >= 1,
  fart_100: (c) => c.res && c.res.topKmh >= 100,
  oppdrag_5: (c, p) => questCount(p) >= 5, oppdrag_15: (c, p) => questCount(p) >= 15, oppdrag_alle: (c, p) => questCount(p) >= QUEST_LIST.length,
  replay_lagra: (c, p) => (p.stats && p.stats.replays) >= 1,
  vokabular_10: (c, p) => Object.keys(p.words).length >= 10,
  bumsar: (c) => c.ev === 'roundEnd' && c.ses && c.ses.diff === 'bumsar',
  triksbok_gull: (c, p) => Object.values(p.book).some((b) => b && b.c >= 25),
  hip_hopp: (c) => c.res && c.res.hips >= 1,
  oppdrag_park: (c, p) => questsAll(p, 'park'), oppdrag_bomb: (c, p) => questsAll(p, 'bomb'), oppdrag_gunnerun: (c, p) => questsAll(p, 'gunvordalen'),
};
// Gjev nye merke (muterer prog.badges)
export function awardBadges(prog, ctx, date = '') {
  const nye = [];
  for (const b of BADGES) { if (prog.badges[b.id]) continue; const f = RULES[b.id]; if (f && f(ctx, prog)) { prog.badges[b.id] = date || '1'; nye.push(b.id); } }
  return nye;
}
const GR = ['D', 'C', 'B', 'A', 'S', 'S+'];
export function applyStageToProgress(prog, res) {
  prog.tricks += res.tricks || 0; prog.near += res.near || 0;
  if (res.medal === 3) prog.gold = (prog.gold || 0) + 1;
  const old = prog.medals[res.id] || 0; if (res.medal > old) prog.medals[res.id] = res.medal;
  const og = prog.grades[res.id]; if (!og || GR.indexOf(res.grade) > GR.indexOf(og)) prog.grades[res.id] = res.grade;
  prog.visited[res.id] = 1;
  const st = prog.stats || (prog.stats = defaultStats());
  if (res.type === 'alpine' || res.type === 'sled') {
    st.topV = Math.max(st.topV, res.topKmh || 0); st.longGrind = Math.max(st.longGrind, res.longGrind || 0); st.bigAir = Math.max(st.bigAir, res.maxAir || 0);
    st.bails += res.bails || 0; st.grindT += res.grindT || 0; st.landed += res.landed || 0; st.drops += res.drops || 0; st.gaps += res.gaps || 0; st.hips += res.hips || 0; st.boosts += res.boosts || 0; st.bombZones += res.bombZones || 0;
    prog.maxGang = Math.max(prog.maxGang || 0, res.gangMax || 0); st.maxGang = prog.maxGang;
    for (const k of res.boostKinds || []) prog.flags['b:' + k] = 1;
    for (const t of res.trickList || []) { const b = prog.book[t.id] || (prog.book[t.id] = { c: 0, b: 0 }); b.c += t.c; b.b = Math.max(b.b, t.b); }
    for (const w of res.words || []) prog.words[w] = 1;
  }
  const nyeOppdrag = [];
  for (const q of allQuests(res.id)) if (!prog.quests[q.id] && questDone(q, res)) { prog.quests[q.id] = 1; nyeOppdrag.push(q); }
  return nyeOppdrag;
}
export const masteryOf = (b) => (!b ? 0 : b.c >= 25 ? 3 : b.c >= 10 ? 2 : b.c >= 3 ? 1 : 0);
export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dailySeed(key) { let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function touchDay(prog, key) {
  if (prog.lastDay === key) return prog.streak;
  const prev = prog.lastDay ? new Date(prog.lastDay + 'T12:00:00') : null; const cur = new Date(key + 'T12:00:00');
  const diff = prev ? Math.round((cur - prev) / 86400000) : null;
  prog.streak = diff === 1 ? (prog.streak || 0) + 1 : 1; prog.lastDay = key; return prog.streak;
}
export const merkeFor = (streak) => (streak >= 7 ? 3 : streak >= 4 ? 2 : streak >= 2 ? 1 : 0);

// ======================= LAGRING (localStorage, prefiks rr2:, migrering frå rr1:) =======================
const PFX = 'rr2:', OLD = 'rr1:';
const mem = {};
const ls = (() => {
  try { const t = globalThis.localStorage; t.setItem(PFX + 't', '1'); t.removeItem(PFX + 't'); return t; } catch {
    return { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  }
})();
const allKeys = () => { const a = []; try { for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k) a.push(k); } } catch { /* ingen */ } return a; };
// v2.1: ui = versjon på standardoppsettet. Éin gongs migrering (sjå store.settings): CRT av, knappestorleik M, Prat «lite», prat-volum 0,5.
  export const UI_VERSION = 2;
  export const DEFAULT_SETTINGS = { music: true, sfx: true, haptics: true, reduceFx: false, oneButton: false, crt: false, ghost: true, ctl: 'buttons', left: false, bsize: 'M', bop: 0.85, guide: true, chat: 'lite', diff: 'lokal', slowmo: true, vMus: 0.7, vSfx: 0.8, vChat: 0.5, cb: false, tsize: 'M', tuck: 'right', lines: 'lett', ui: UI_VERSION };
  export const SETTING_ENUMS = { ctl: ['buttons', 'classic'], bsize: ['S', 'M', 'L'], chat: ['full', 'lite', 'off'], diff: ['turist', 'lokal', 'bumsar'], tsize: ['S', 'M', 'L'], tuck: ['right', 'left'], lines: ['av', 'lett', 'tydeleg'] };
  export function cleanSettings(s) {
    const o = { ...DEFAULT_SETTINGS };
    if (s && typeof s === 'object') for (const k of Object.keys(DEFAULT_SETTINGS)) {
      const d = DEFAULT_SETTINGS[k], v = s[k];
      if (k === 'ui') { if (Number.isFinite(v) && v >= 0 && v <= 99) o.ui = Math.floor(v); else o.ui = 0; continue; }   // manglar ui = eldre (v2) innstillingar
      if (typeof d === 'boolean') { if (typeof v === 'boolean') o[k] = v; } else if (typeof d === 'number') { if (Number.isFinite(v)) o[k] = Math.min(1, Math.max(0, v)); } else if (SETTING_ENUMS[k] && SETTING_ENUMS[k].includes(v)) o[k] = v;
    }
    else o.ui = UI_VERSION;
    return o;
  }
  // Éin gongs migrering til ui-versjon 2: nye standardverdiar for dei som har eldre innstillingar. Brukaren kan slå CRT på att etterpå.
  export function migrateSettings(s) { const o = cleanSettings(s); if (o.ui < UI_VERSION) { o.crt = false; o.bsize = 'M'; o.chat = 'lite'; o.vChat = 0.5; o.ui = UI_VERSION; } return o; }
  export function cleanProg(p) {
  const d = defaultProgress(); if (!p || typeof p !== 'object' || Array.isArray(p)) return d;
  const o = { ...d, ...p };
  for (const k of ['badges', 'secrets', 'flags', 'visited', 'seen', 'medals', 'grades', 'quests', 'book', 'words']) if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {};
  for (const k of ['tricks', 'rounds', 'near', 'gold', 'streak', 'hiRound', 'maxGang']) if (!Number.isFinite(o[k])) o[k] = 0;
  o.stats = { ...defaultStats(), ...(o.stats && typeof o.stats === 'object' ? o.stats : {}) }; for (const k of Object.keys(o.stats)) if (!Number.isFinite(o.stats[k])) o.stats[k] = 0;
  if (typeof o.outfit !== 'string') o.outfit = 'raud'; if (typeof o.gear !== 'string') o.gear = 'vanleg';
  return o;
}
const cleanScores = (a) => (Array.isArray(a) ? a.filter((e) => e && typeof e.n === 'string' && Number.isFinite(e.s)).slice(0, 10) : []);
const parse = (raw) => { try { return raw == null ? undefined : JSON.parse(raw); } catch { return undefined; } };
const read = (k, d) => { try { const v = ls.getItem(PFX + k); if (v == null) return d; const j = JSON.parse(v); return j == null ? d : j; } catch { return d; } };
const write = (k, v) => { try { ls.setItem(PFX + k, JSON.stringify(v)); return true; } catch { return false; } };
// Migrering rr1 → rr2. Ikkje-destruktiv (rr1-data blir ståande). Korrupte felt blir hoppa over. Spøkelse (gh:) blir ikkje flytta fordi terrenget er endra.
export function migrateV1() {
  const info = { done: false, moved: [] };
  try {
    if (ls.getItem(PFX + 'migrated') != null) return info;
    const old = allKeys().filter((k) => k.startsWith(OLD));
    if (!old.length) return info;
    for (const k of old) {
      const key = k.slice(OLD.length), raw = ls.getItem(k);
      if (key === 'prog') { const j = parse(raw); if (j && typeof j === 'object' && !Array.isArray(j)) { write('prog', cleanProg(j)); info.moved.push('prog'); } }
      else if (key === 'settings') { const j = parse(raw); if (j && typeof j === 'object') { write('settings', cleanSettings(j)); info.moved.push('settings'); } }
      else if (key.startsWith('hs:')) { const j = cleanScores(parse(raw)); if (j.length) { write(key, j); info.moved.push(key); } }
      else if (key === 'selfie') { const j = parse(raw); if (typeof j === 'string' && j.startsWith('data:image/')) { write('selfie', j); info.moved.push('selfie'); } }
      else if (key === 'last') { const j = parse(raw); if (typeof j === 'string') { write('last', j.slice(0, 3)); info.moved.push('last'); } }
    }
    ls.setItem(PFX + 'migrated', JSON.stringify({ n: info.moved.length })); info.done = true;
  } catch { /* migrering feila stille: spelet startar med standardverdiar */ }
  return info;
}
const migInfo = migrateV1();
const KEY_OK = /^(settings|prog|last|selfie|hs:[\w:.\-]{1,40}|gh:[\w\-]{1,20}|rp:[\w\-]{1,20})$/;
export const store = {
  migInfo,
  settings() { const raw = read('settings', null), m = migrateSettings(raw); if (raw && (raw.ui == null || raw.ui < UI_VERSION)) write('settings', m); return raw == null ? { ...DEFAULT_SETTINGS } : m; },
  saveSettings(s) { return write('settings', s); },
  prog() { return cleanProg(read('prog', null)); },
  saveProg(p) { return write('prog', p); },
  scores(key) { return cleanScores(read('hs:' + key, [])); },
  rank(key, score) { const a = this.scores(key); let i = a.findIndex((e) => score > e.s); if (i < 0) i = a.length; return i < 10 && score > 0 ? i : -1; },
  addScore(key, e) { const a = this.scores(key); const i = this.rank(key, e.s); if (i < 0) return -1; a.splice(i, 0, e); write('hs:' + key, a.slice(0, 10)); return i; },
  ghost(id) { const g = read('gh:' + id, null); return g && typeof g.d === 'string' && Number.isFinite(g.s) ? { s: g.s, a: decodeGhost(g.d) } : null; },
  saveGhost(id, score, arr) { return write('gh:' + id, { s: score, d: encodeGhost(arr) }); },
  replay(id) { const g = read('rp:' + id, null); return g && g.v === 1 && Array.isArray(g.rle) ? g : null; },
  saveReplay(id, obj) { return write('rp:' + id, obj); },
  selfie() { return read('selfie', null); }, saveSelfie(url) { return write('selfie', url); }, clearSelfie() { try { ls.removeItem(PFX + 'selfie'); } catch { /* */ } },
  last() { return read('last', 'SOG'); }, saveLast(n) { write('last', n); },
  reset() { try { for (const k of allKeys()) if (k.startsWith(PFX) || k.startsWith(OLD)) ls.removeItem(k); } catch { /* */ } },
  // Eksport/import av framdrift (ingen konto, ingen opplasting)
  exportAll() { const data = {}; for (const k of allKeys()) if (k.startsWith(PFX) && KEY_OK.test(k.slice(PFX.length))) data[k.slice(PFX.length)] = ls.getItem(k); return JSON.stringify({ spel: 'rindabotn-rampage', v: 2, data }); },
  importAll(txt) {
    let o; try { o = JSON.parse(txt); } catch { return { ok: false, why: 'Fila er ikkje gyldig JSON' }; }
    if (!o || o.spel !== 'rindabotn-rampage' || o.v !== 2 || !o.data || typeof o.data !== 'object') return { ok: false, why: 'Fila høyrer ikkje til Rindabotn Rampage v2' };
    const ent = Object.entries(o.data);
    for (const [k, v] of ent) {
      if (!KEY_OK.test(k) || typeof v !== 'string' || v.length > 600000) return { ok: false, why: 'Ugyldig felt: ' + k.slice(0, 20) };
      if (k === 'prog' || k === 'settings' || k.startsWith('hs:')) { const j = parse(v); if (j == null || typeof j !== 'object') return { ok: false, why: 'Skadd felt: ' + k }; }
      if (k === 'selfie') { const j = parse(v); if (typeof j !== 'string' || !j.startsWith('data:image/')) return { ok: false, why: 'Skadd selfie' }; }
    }
    for (const [k, v] of ent) { if (k === 'prog') write('prog', cleanProg(parse(v))); else if (k === 'settings') write('settings', cleanSettings(parse(v))); else if (k.startsWith('hs:')) write(k, cleanScores(parse(v))); else { try { ls.setItem(PFX + k, v); } catch { /* */ } } }
    return { ok: true, n: ent.length };
  },
};
export function encodeGhost(arr) { const b = new Uint8Array(new Int16Array(arr).buffer); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
export function decodeGhost(str) { try { const s = atob(str), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return Array.from(new Int16Array(b.buffer)); } catch { return []; } }
// Spøkelse: finn posisjon ved tid t (3 tal per 0,1 s: x, y, flagg)
export function ghostAt(a, t) {
  const n = Math.floor(a.length / 3); if (n < 2) return null; const f = Math.max(0, t / 0.1), i = Math.min(n - 2, Math.floor(f)), u = Math.min(1, f - i);
  const x = a[i * 3] + (a[i * 3 + 3] - a[i * 3]) * u, y = a[i * 3 + 1] + (a[i * 3 + 4] - a[i * 3 + 1]) * u, fl = a[i * 3 + 2];
  return { x, y, lane: fl & 7, air: !!(fl & 8), tuck: !!(fl & 16), done: t > (n - 1) * 0.1 };
}
