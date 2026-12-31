// Rindabotn Rampage v2.1 – engine.js: spelmotor utan DOM (kjerne, modus, robot, gjeng, økt). Ingen Date, Math.random eller document.
import { STAGES, ROUTE, BRANCH, CONST, RIVALS, PAL, TRICKS, RAILTRICKS, MOVES, JUMPS, RAILS, BOOSTS, MAX_ACTIVE_BOOSTS, DIFFS, MATES, GANG_TH, CREW, PAIRS, JUDGE, GEAR, QUESTS, defaultProgress, trickUnlocked, perksFor, shortcutsFor } from './data.js';

// ======================= KJERNE (terreng og fysikk – rein og deterministisk) =======================
export const W = 640, H = 360;
// Fysikk (verdsskala 640×360). VHARD = absolutt farstak (turbo, fartsfelt og Rampage kan ikkje stable over dette).
export const K = { G: 850, A: 430, DU: 0.9, DT: 0.55, DP: 0.8, VMIN: 70, VCAP: 430, VHARD: 560, JUMP: 270, LT_UP: 0.18, LT_TK: 0.34, LT_SLED: 0.22, HALF: 5 };
export const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function hash32(...p) { let h = 2166136261; for (const x of p) { const s = String(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 0x9e37; h = Math.imul(h, 16777619); } return h >>> 0; }
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const OBS = {
  bjork: { h: 46, w: 12, dmg: 22, tall: true }, gran: { h: 56, w: 16, dmg: 24, tall: true }, smabjork: { h: 26, w: 9, dmg: 12, small: true },
  stein: { h: 14, w: 20, dmg: 14, small: true, low: true }, bigstein: { h: 42, w: 26, dmg: 24, tall: true },
  fonn: { h: 10, w: 46, dmg: 6, small: true, low: true, soft: true }, skiar: { h: 28, w: 16, dmg: 14, small: true, mover: true },
  tarn: { h: 80, w: 10, dmg: 28, tall: true }, stup: { h: 4, w: 80, dmg: 34, tall: true, floor: true }, snomann: { h: 26, w: 14, dmg: 12, small: true },
  garasje: { h: 60, w: 44, dmg: 26, tall: true },
};
// Vanskegrad per omgang (0 = første). Raskare terreng, tettare hinder, kortare tid, strengare rytme, sterkare rival, hardare vêr.
export const diffFor = (level) => { const L = Math.max(0, level | 0); return { L, slope: 1 + 0.07 * L, gap: Math.max(0.8, 1 - 0.045 * L), time: Math.max(0.9, 1 - 0.02 * L), dens: Math.min(0.2, 0.04 * L), climbWin: Math.max(0.045, 0.075 - 0.009 * L), rival: Math.min(0.97, 0.62 + 0.09 * L), chase: 1 + 0.06 * L, weather: Math.min(3, L) }; };
const smooth = (u) => u * u * (3 - 2 * u);

// ======================= INNGANGSLAG (A1): eitt handlingsformat for knappar, tastatur, klassisk touch og robot =======================
// Handlingar: rad (−1/0/+1, kant), tuck (hald), hopp (kant), hoppHold (hald), lean (−1/0/+1, hald), trick.{back,front,spin} (kant), trick.grab (hald), rampage (kant), boost (kant)
export const newAction = () => ({ rad: 0, tuck: false, hopp: false, hoppHold: false, lean: 0, trick: { back: false, front: false, spin: false, grab: false }, rampage: false, boost: false });
export const isAction = (i) => !!i && (i.trick !== undefined || i.hopp !== undefined || i.rad !== undefined || i.lean !== undefined);
// v1-format ({tuck, jump, laneMove, swipe, rampage}) blir omsett til handlingar. U/D = back/front, L/R = 360 med retning; tuck + sveip = grab.
export function fromLegacy(i) {
  const a = newAction(); a.rad = i.laneMove || 0; a.tuck = !!i.tuck; a.hopp = !!i.jump; a.hoppHold = !!i.jump; a.rampage = !!i.rampage;
  if (i.swipe) { const s = i.swipe; if (s === 'U') a.trick.back = true; else if (s === 'D') a.trick.front = true; else { a.trick.spin = true; a.lean = s === 'L' ? -1 : 1; } if (i.tuck) a.trick.grab = true; }
  return a;
}
export const normAct = (i) => (isAction(i) ? i : fromLegacy(i || {}));
export const packAct = (a) => (a.rad + 1) | (a.tuck ? 4 : 0) | (a.hopp ? 8 : 0) | (a.hoppHold ? 16 : 0) | ((Math.round(clamp(a.lean, -1, 1) * 3) + 3) << 5) | (a.trick.back ? 256 : 0) | (a.trick.front ? 512 : 0) | (a.trick.spin ? 1024 : 0) | (a.trick.grab ? 2048 : 0) | (a.rampage ? 4096 : 0) | (a.boost ? 8192 : 0);
export function unpackAct(m, a = newAction()) {
  a.rad = (m & 3) - 1; a.tuck = !!(m & 4); a.hopp = !!(m & 8); a.hoppHold = !!(m & 16); a.lean = (((m >> 5) & 7) - 3) / 3; a.trick.back = !!(m & 256); a.trick.front = !!(m & 512); a.trick.spin = !!(m & 1024); a.trick.grab = !!(m & 2048); a.rampage = !!(m & 4096); a.boost = !!(m & 8192); return a;
}
export const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', KeyJ: 'back', KeyK: 'front', KeyL: 'spin', KeyI: 'grab', KeyR: 'rampage', KeyB: 'boost', ShiftLeft: 'tuck', ShiftRight: 'tuck' };
// Byggjer handlingar frå knappar (down/up), tastatur (key) og klassisk touch (cDown/cUp/cSwipe). Ingen DOM – kan testast i Node.
  // v2.1 – MAPPING FRÅ TRIKSKNAPPANE (back/front/spin/grab). Det finst ingen eigen HOPP-knapp; Space gir framleis hopp.
  //   bakken : nedtrykk = pop (hopp) + køar trikset. GRAB = pop med grab, utan rotasjon. Rotasjonen blir sendt ved fyrste luft-ramme (maks 14 rammer venting),
  //            slik at han òg følgjer med når poppen blir utsett til ei hopplepp (jumpBuf 0,13 s). Hald nede = hoppHold (ekstra pop på lepper).
  //   lufta  : berre trick (back/front/spin = kantar, grab = hald).
  //   rail   : GRAB = rail-trick (nese/hale frå lean), 360 = rail-spin, BACK/FRONT = pop av med flippen køa, ▲ (up) = pop av utan trick.
  //   pulk   : ingen triks; kva som helst av dei fire gir hopp (+ hoppHold medan han blir halden).
  //   rotasjon frå bakken blir berre køa viss lufttida (st.airT, frå popAirTime) rekk ≥ 85 % av rotasjonen – elles berre pop (unngår «gratis» bail).
  export const TRICK_BTNS = ['back', 'front', 'spin', 'grab'];
  export const ROT_DUR = { back: 0.62, front: 0.62, spin: 0.55 };
  export const FIT_FRAC = 0.85;
  export class ActionBuilder {
    constructor() { this.held = new Set(); this.ed = {}; this.lastLean = 0; this.a = newAction(); this.pulse = 0; this.cl = { L: 0, R: 0 }; this.pre = null; this.post = null; this.classic = false; }
    down(b) { if (this.held.has(b)) return; this.held.add(b); this.ed[b] = true; if (b === 'left') this.lastLean = -1; if (b === 'right') this.lastLean = 1; }
    up(b) { this.held.delete(b); }
    key(code, isDown) { const b = KEYMAP[code]; if (!b) return false; if (isDown) this.down(b); else this.up(b); return true; }
    clear() { this.held.clear(); this.ed = {}; this.cl.L = this.cl.R = 0; this.pulse = 0; this.pre = null; this.post = null; }
    // Klassisk (v1): venstre halvdel hald = tuck, sveip opp/ned = rad. Høgre halvdel trykk = hopp, sveip i lufta = triks (venstre hald samstundes = grab).
    cDown(half) { this.cl[half]++; if (half === 'L') this.down('tuck'); else { this.down('jump'); } }
    cUp(half) { this.cl[half] = Math.max(0, this.cl[half] - 1); if (this.cl[half] === 0) { if (half === 'L') this.up('tuck'); else this.up('jump'); } }
    cSwipe(half, dir) {
      if (half === 'L') { if (dir === 'U') this.ed.up = true; else if (dir === 'D') this.ed.down = true; return; }
      if (dir === 'U') this.ed.back = true; else if (dir === 'D') this.ed.front = true; else { this.ed.spin = true; this.pulse = dir === 'L' ? -1 : 1; this.lastLean = this.pulse; }
    }
    // st: tilstand frå spelet: {air, grind, sled, airT}. Boolsk verdi (v2) = air. airT = forventa lufttid (s) for ein pop frå bakken (valfri).
    poll(st = false) {
      const S = st && typeof st === 'object' ? st : { air: !!st };
      const h = this.held, e = this.ed, a = this.a, t = a.trick, classic = this.classic === true;
      const onRail = !!S.grind, inAir = !!S.air && !onRail, sled = !!S.sled, ground = !inAir && !onRail;
      let hopp = !!e.jump, hold = h.has('jump'), eb = !!e.back, ef = !!e.front, es = !!e.spin;
      a.rad = e.up ? 1 : e.down ? -1 : 0;
      if (!classic) {
        const anyPress = eb || ef || es || !!e.grab, anyHeld = h.has('back') || h.has('front') || h.has('spin') || h.has('grab');
        if (sled) { if (anyPress) hopp = true; if (anyHeld) hold = true; eb = ef = es = false; this.pre = null; this.post = null; }
        else if (onRail) {
          this.pre = null;
          if (e.up) { hopp = true; a.rad = 0; }                                   // ▲ på rail = pop av utan trick
          if (eb || ef) { hopp = true; this.post = { back: eb, front: ef, n: 8 }; eb = ef = false; }   // BACK/FRONT på rail = pop av med flippen køa
        } else if (ground) {
          if (anyPress) {
            // pop (hopp) no; rotasjonen blir sendt ved fyrste luft-ramme. (Engine sin «pre»-buffer blir nullstilt av clearTricks før hopplepp-oppstart les han, så han kan ikkje brukast her utan å endre stepRun.)
            hopp = true;
            const airT = S.airT == null ? Infinity : (typeof S.airT === 'function' ? S.airT() : S.airT);
            const q = { back: eb && airT >= ROT_DUR.back * FIT_FRAC, front: ef && airT >= ROT_DUR.front * FIT_FRAC, spin: es && airT >= ROT_DUR.spin * FIT_FRAC, n: 14 };
            this.post = (q.back || q.front || q.spin) ? q : null; eb = ef = es = false;
          }
          if (anyHeld) hold = true;
        } else { this.pre = null; }                                                // i lufta: kantar går rett gjennom
        if (inAir && this.post) { eb = this.post.back; ef = this.post.front; es = !!this.post.spin; this.post = null; }
        if (this.post && --this.post.n <= 0) this.post = null;
      }
      a.tuck = h.has('tuck'); a.hopp = hopp; a.hoppHold = hold;
      a.lean = this.pulse || ((h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0));
      t.back = eb; t.front = ef; t.spin = es; t.grab = !sled && (h.has('grab') || (classic && (inAir || onRail) && h.has('tuck')));
      a.rampage = !!e.rampage; a.boost = !!e.boost; this.ed = {}; this.pulse = 0; return a;
    }
  }
  // Forventa lufttid (s) for ein pop frå bakken i noverande tilstand: hopplepp innan pop-vindauget (simJump) eller vanleg hopp. Rein funksjon (endrar ikkje fysikken).
  export function popAirTime(r) {
    const T = r.T, lip = T.lips[r.li];
    if (lip && (lip.lane == null || Math.round(r.lp) === lip.lane) && lip.x - r.x > 0 && lip.x - r.x < r.vx * 0.15 && r.vx >= lip.vmin) return simJump(T, lip, r.vx, { pop: 1 }).t + (lip.x - r.x) * 0;
    let x = r.x, y = r.y, vx = r.vx, vy = -(K.JUMP + 0.08 * vx) * (1 + (r.perks.pop || 0)), t = 0; const h = 1 / 120;
    while (t < 4) { vy += K.G * h; vx *= 1 - 0.04 * h; x += vx * h; y += vy * h; t += h; if (y >= T.gAt(x, r.lp) && vy > 0) break; }
    return t;
  }
  // ---------- Rail-høgd (A3): høgd over snøen ved x ----------
export function railH(rl, x) {
  const t = clamp((x - rl.x) / (rl.xe - rl.x), 0, 1), d = rl.d;
  if (d.kink) return t < d.kink - 0.05 ? d.h0 : t > d.kink + 0.05 ? d.h1 : lerp(d.h0, d.h1, (t - d.kink + 0.05) / 0.1);
  return lerp(d.h0, d.h1, t);
}
// Ballistisk simulering av eit hopp frå leppa (brukt av generatoren og testane). o: {pop, pillow}
export function simJump(T, lip, vx0, o = {}) {
  let vy = clamp(-(lip.pa * vx0 + lip.pb), lip.lo, lip.hi); vy *= o.pillow ? 1.38 : o.pop ? 1.16 : 1;
  let x = lip.x, y = T.hAt(lip.x), vx = vx0, t = 0; const h = 1 / 120;
  while (t < 7) { vy += K.G * h; vx *= 1 - 0.04 * h; x += vx * h; y += vy * h; t += h; if (y >= T.hAt(x) && vy > 0) break; }
  return { x, t, vx, vy };
}
const EXT = { liten: 1950, table: 2000, big: 2500, stepup: 1950, stepdown: 1950, gap: 2100, double: 2150, trakk: 1950, roller: 1450, hip: 1950, wall: 2450, drop: 1300 };
// ---------- Terreng ----------
export function makeTerrain(def, seed, level = 0, opt = {}) {
  const R = mulberry32(hash32(seed, def.id, 'T')), D = diffFor(level), dx = 8, sled = def.type === 'sled', diff = DIFFS[opt.diff] || DIFFS.lokal;
  const nl = def.lanes || 3, FULL = (1 << nl) - 1, MID = nl >> 1;
  const len = def.len, n = Math.ceil(len / dx) + 90, s = new Float32Array(n);
  const tot = def.slope.reduce((a, b) => a + b[0], 0);
  let i = 0;
  for (const [sl, s0, s1] of def.slope) { const m = Math.round((sl / tot) * (len / dx)); for (let k = 0; k < m && i < n; k++, i++) s[i] = lerp(s0, s1, k / Math.max(1, m - 1)); }
  while (i < n) s[i++] = def.slope[def.slope.length - 1][2];
  const ph = [R() * 6.28, R() * 6.28, R() * 6.28];
  for (let k = 0; k < n; k++) { const x = k * dx; s[k] = (s[k] + 0.04 * Math.sin(x / 310 + ph[0]) + 0.025 * Math.sin(x / 140 + ph[1])) * D.slope; if (s[k] < 0.14) s[k] = 0.14; }
  const sRaw = (x) => s[Math.floor(clamp(x, 0, len + 200) / dx)];
  const vSp = (x) => clamp(((K.A * sRaw(x)) / K.DT) * 0.9, 150, sled ? 430 : 400);
  // ---- Element (hopp, rails, drops, veggar, rollers): reserver plass, bygg geometri ----
  const feats = [];
  if (def.seq) for (const tok of def.seq) feats.push(tok.startsWith('rail:') ? { kind: 'rail', type: tok.slice(5) } : { kind: JUMPS[tok].virtual ? 'virt' : JUMPS[tok].roll ? 'roller' : 'jump', type: tok });
  else {
    const jl = def.jumps || Array(def.kick || 0).fill('liten');
    jl.forEach((t) => feats.push({ kind: JUMPS[t].virtual ? 'virt' : JUMPS[t].roll ? 'roller' : 'jump', type: t }));
    (def.rails || []).forEach((t) => feats.push({ kind: 'rail', type: t }));
    for (let q = 0; q < (def.drops || 0); q++) feats.push({ kind: 'drop', type: 'drop' });
    for (let q = 0; q < (def.walls || 0); q++) feats.push({ kind: 'virt', type: 'wall' });
    for (let q = feats.length - 1; q > 0; q--) { const j = Math.floor(R() * (q + 1)); [feats[q], feats[j]] = [feats[j], feats[q]]; }
    if (def.big && !feats.some((f) => f.type === 'big')) feats.push({ kind: 'jump', type: 'big' });
  }
  const approach = 140 + 60 * nl, occ = [];
  const extOf = (f) => (f.kind === 'rail' ? approach + 2 * 330 + 300 : EXT[f.type] || 2000);
  const placeAll = () => {
    const N = feats.length, lo = 900, hi = len - 900, span = hi - lo;
    const tot2 = feats.reduce((a, f) => a + extOf(f), 0); let cur = lo; const gap = Math.max(60, (span - tot2) / (N + 1));
    // Fast rekkjefølgje når fyllgraden er høg: plassér element etter kvarandre; ellers spred jamt med litt sprik
    for (let q = 0; q < N; q++) {
      const f = feats[q], e = extOf(f); let a = def.seq || tot2 > span * 0.8 ? cur + gap * 0.5 : Math.round(lo + (span * (q + 0.5)) / N - e / 2 + (R() - 0.5) * Math.min(300, gap));
      a = Math.max(a, occ.length ? occ[occ.length - 1][1] + 120 : lo); a = Math.round(a / dx) * dx; f.a = a; f.e = e;
      if (a + e > hi) { f.skip = true; continue; }
      occ.push([a, a + e]); cur = a + e + 40;
    }
  };
  placeAll();
  const T = { id: def.id, def, level, seed, len, dx, nl, full: FULL, mid: MID, diff, s, sled, kick: [], lips: [], rails: [], drops: [], walls: [], rollers: [], buddies: [], zones: [], jumps: [], obs: [], movers: [], picks: [], gates: [], cps: [], powder: Array.from({ length: nl }, () => []), shortcuts: [], D };
  const set = (k, cnt, v, add) => { for (let q = 0; q < cnt; q++, k++) s[k] = add ? (s[k] || 0.4) + v : v; return k; };
  const rec = [];   // ventande hoppoppføringar (lippe, parametrar) før y er bygd
  const mkLip = (type, x, extra = {}) => { const J = JUMPS[type]; return { x, type, pa: J.pa, pb: J.pb, lo: J.lo, hi: J.hi, vmin: J.vmin, big: !!J.big, ...extra }; };
  for (const f of feats) {
    if (f.skip) continue;
    const a0 = Math.round((f.a + approach * (f.kind === 'rail' ? 0 : 0.35)) / dx);   // starten på geometrien
    if (f.kind === 'jump') {
      let type = f.type; if (type === 'gap' && vSp(f.a + 300) < 250) type = 'table'; const J = JUMPS[type];
      let k = a0; k = set(k, J.rs, J.rv); k = set(k, J.top, -0.02); const lipX = k * dx; const lips = [mkLip(type, lipX)];
      if (J.deck) { k = set(k, J.deck[0], J.deck[1]); k = set(k, J.deck[2], J.deck[3]); } else k = set(k, J.drop, J.dv || 1.25);
      let gap = null; if (J.gapW) { gap = { a: lipX, b: lipX + J.gapW }; k += Math.round(J.gapW / dx); lips[0].gap = gap; }
      k = set(k, J.land, J.le, true);
      if (J.two) { k = set(k, 10, 0.3); k = set(k, 8, -0.4); const l2 = k * dx; k = set(k, 4, 1.25); k = set(k, 22, 0.4, true); lips.push(mkLip('double', l2)); }
      rec.push({ f, type, x0: a0 * dx, lips, gap, big: !!J.big, a: f.a });
    } else if (f.kind === 'roller') {
      let k = a0; const base = k; for (let q = 0; q < 120; q++) s[base + q] += -0.17 * Math.sin((2 * Math.PI * q) / 20); k = base + 120;
      const rs = []; for (let j = 0; j < 6; j++) rs.push({ x: (base + 20 * j + 10) * dx, id: j }); rec.push({ f, type: 'roller', x0: base * dx, rollers: rs, a: f.a, endX: k * dx });
    } else if (f.kind === 'virt') {
      if (f.type === 'hip') { const L = (R() * nl) | 0; const to = L < MID ? L + 1 : L > MID ? L - 1 : (R() < 0.5 ? L - 1 : L + 1); rec.push({ f, type: 'hip', x0: a0 * dx, lips: [mkLip('hip', (a0 + 20) * dx, { lane: L, to })], a: f.a }); }
      else { const lane = R() < 0.5 ? 0 : nl - 1, wl = 360 + Math.round(R() * 160), wx = (a0 + 10) * dx; rec.push({ f, type: 'wall', x0: wx, wall: { x: wx, xe: wx + wl, lane }, lips: [mkLip('wall', wx + wl, { lane })], a: f.a }); }
    } else if (f.kind === 'drop') {
      const H_ = 50 + Math.round(R() * 100), L_ = Math.max(380, Math.round(H_ * 3.5 / dx) * dx), k0 = a0, cnt = Math.round(L_ / dx);
      for (let q = 0; q < cnt; q++) s[k0 + q] += H_ / L_;
      const far = R() < 0.55, c = nl > 3 ? 2 + (R() < 0.5 ? 1 : 0) : 1; let mask = 0; for (let q = 0; q < c; q++) mask |= 1 << (far ? nl - 1 - q : q);
      rec.push({ f, type: 'drop', x0: a0 * dx, drop: { xa: a0 * dx, xd: (a0 + cnt) * dx, H: H_, mask, pow: R() < 0.5 }, a: f.a });
    } else if (f.kind === 'rail') rec.push({ f, type: f.type, x0: f.a, a: f.a, rail: true });
  }
  const y = new Float32Array(n + 1); for (let k = 0; k < n; k++) y[k + 1] = y[k] + s[k] * dx;
  T.y = y;
  T.hAt = (x) => { const f = clamp(x, 0, len + 200) / dx, k = Math.floor(f); return lerp(y[k], y[k + 1], f - k); };
  T.sAt = (x) => s[Math.floor(clamp(x, 0, len + 200) / dx)];
  // Drops: lane-avhengig høgd. «Rundt»-rader følgjer terrenget (mjuk nedstigning). Stup-rader går på ei hylle og fell H ved xd.
  const laneW = (d, lp) => { const k0 = clamp(Math.floor(lp), 0, nl - 1), k1 = Math.min(nl - 1, k0 + 1), fr = lp - k0, w0 = (d.mask >> k0) & 1, w1 = (d.mask >> k1) & 1; return w0 + (w1 - w0) * clamp(fr, 0, 1); };
  T.dropOff = (x, lp) => { let o = 0; for (let q = 0; q < T.drops.length; q++) { const d = T.drops[q]; if (x >= d.xa && x < d.xd) { const w = laneW(d, lp); if (w > 0) o += d.H * ((x - d.xa) / (d.xd - d.xa)) * w; } } return o; };
  T.gAt = (x, lp) => (T.drops.length ? T.hAt(x) - T.dropOff(x, lp) : T.hAt(x));
  T.laneW = laneW;
  // ---- Ferdigstill element: leppar, soner, landingsmarginar ----
  const speeds = []; for (let v = 150; v <= K.VHARD; v += 25) speeds.push(v); speeds.push(K.VHARD);
  const addZone = (a, b, kind, extra = {}) => { const z = { a, b, kind, ...extra }; T.zones.push(z); return z; };
  let kickId = 0, railId = 0;
  for (const q of rec) {
    if (q.lips && q.type !== 'hip' && q.type !== 'wall') {
      for (const lip of q.lips) {
        if (lip.gap) { let vm = 150; for (; vm < 450; vm += 5) { const r_ = simJump(T, lip, vm); if (r_.x >= lip.gap.b + 14) break; } lip.vmin = Math.min(420, vm + 10); }
        let lmin = 1e9, lmax = 0; for (const v of speeds) { if (v < lip.vmin) continue; for (const pop of [0, 1]) for (const pil of [0, 1]) { const r_ = simJump(T, lip, v, { pop, pillow: pil }); lmin = Math.min(lmin, r_.x); lmax = Math.max(lmax, r_.x); } }
        lip.landMin = lmin; lip.landMax = lmax; const kk = { id: kickId++, type: q.type === 'double' ? 'double' : q.type, x0: q.x0, lip: lip.x, big: lip.big, land: lmin, landMin: lmin, landMax: lmax, excl: lmax + 260, vmin: lip.vmin, gap: lip.gap || null }; lip.kick = kk; T.kick.push(kk); T.lips.push(lip);
      }
      const ex = Math.max(...q.lips.map((l) => l.landMax)) + 260; for (const lip of q.lips) lip.kick.excl = ex;
      addZone(q.x0 - 260, ex, 'jump', { type: q.type, lips: q.lips }); if (q.gap) T.jumps.push({ type: 'gap', ...q.gap });
      if (q.big || q.type === 'gap' || q.type === 'stepdown') T.buddies.push({ x: q.lips[0].x - 60, id: T.buddies.length });
    } else if (q.type === 'hip' || q.type === 'wall') {
      const lip = q.lips[0]; let lmin = 1e9, lmax = 0; for (const v of speeds) { if (v < lip.vmin) continue; for (const pop of [0, 1]) for (const pil of [0, 1]) { const r_ = simJump(T, lip, v, { pop, pillow: pil }); lmin = Math.min(lmin, r_.x); lmax = Math.max(lmax, r_.x); } }
      lip.landMin = lmin; lip.landMax = lmax; const kk = { id: kickId++, type: q.type, x0: q.x0, lip: lip.x, big: false, land: lmin, landMin: lmin, landMax: lmax, excl: lmax + 260, vmin: lip.vmin, lane: lip.lane }; lip.kick = kk; T.kick.push(kk); T.lips.push(lip);
      if (q.wall) { q.wall.id = T.walls.length; T.walls.push(q.wall); } addZone(q.x0 - 300, lmax + 260, q.type, { lips: [lip] });
    } else if (q.type === 'roller') { T.rollers.push(...q.rollers); addZone(q.x0 - 200, q.endX + 240, 'roller'); }
    else if (q.drop) {
      const d = q.drop; d.id = T.drops.length; T.drops.push(d);
      if (d.pow) for (let l = 0; l < nl; l++) if ((d.mask >> l) & 1) T.powder[l].push([d.xd, d.xd + 320]);
      addZone(d.xa - 150, d.xd + 520, 'drop', { drop: d });
    } else if (q.rail) {
      const cnt = 1 + (R() < 0.5 && q.type !== 'bjork' ? 1 : 0), lane = R() < 0.7 ? nl - 1 : R() < 0.5 ? 0 : MID; let rx = q.a + approach;
      for (let c = 0; c < cnt; c++) { const tp = c === 0 ? q.type : (R() < 0.5 ? 'rett' : q.type), d = RAILS[tp]; const rl = { id: railId++, type: tp, d, x: rx, xe: rx + d.len, lane }; T.rails.push(rl); rx = rl.xe + 40 + Math.round(R() * 20); if (c === 0) T.buddies.push({ x: rl.x, id: T.buddies.length }); }
      const cl = T.rails.filter((r_) => r_.x >= q.a); for (const r_ of cl) r_.za = q.a; addZone(q.a, rx + 200, 'rail', { rails: cl });
    }
  }
  T.kick.sort((a, b) => a.x0 - b.x0); T.lips.sort((a, b) => a.x - b.x); T.rails.sort((a, b) => a.x - b.x); T.rails.forEach((r_, k) => { r_.id = k; });
  T.drops.sort((a, b) => a.xa - b.xa); T.walls.sort((a, b) => a.x - b.x); T.rollers.sort((a, b) => a.x - b.x); T.buddies.sort((a, b) => a.x - b.x);
  T.zones.sort((a, b) => a.a - b.a);
  // Wall-bandet må ikkje liggje i same rad som eit rail-/hopp-område; (vegg i ytterrad, rail ligg i andre soner, så ingen kollisjon)
  T.lips.forEach((l, k) => { l.i = k; });
  // Pudder: dei to fjerne radene (og delvis neste) på offpiste
  const pw = def.powder || 0;
  if (pw > 0) for (let lane = 1; lane < nl; lane++) { const frac = lane === nl - 1 ? pw : pw * 0.7 * lane / (nl - 1); let x = 500; while (x < len - 400) { const L_ = 500 + R() * 700; if (R() < frac * 1.6) T.powder[lane].push([x, Math.min(len - 300, x + L_)]); x += L_ + 300 + R() * 500; } }
  T.isPowder = (lane, x) => { const a = T.powder[lane]; for (let k = 0; k < a.length; k++) if (x >= a[k][0] && x <= a[k][1]) return true; return false; };
  // ---- Porter ----
  const zoneAt = (x) => { for (let q = 0; q < T.zones.length; q++) { const z = T.zones[q]; if (x >= z.a && x <= z.b) return z; } return null; };
  const blkA = def.blk.map((p) => clamp(p + D.dens, 0, 0.95)), blk = (l) => blkA[Math.min(l, blkA.length - 1)];
  let x = 480, safe = MID, gid = 0, scIdx = 0, gate = 0, hadGold = false, recover = false, prevLow = false, pend = null, lastXe = 0;
  const gm = def.gapMul || 1;
  const scAt = def.shortcut ? Array.from({ length: Math.max(1, Math.min(3, (opt.shortcuts || 1))) }, (_, q) => Math.floor(((q + 1) * 12) / (Math.min(3, opt.shortcuts || 1) + 1))) : [];
  const push = (k, gx, lane, extra = {}) => { const d = OBS[k]; const o = { k, x: gx, w: d.w, h: d.h, m: 1 << lane, lane, d, id: T.obs.length, ...extra }; o.xe = o.x + o.w; if (d.mover) { o.osc = 26; o.ph = R() * 6.28; o.xe += o.osc; o.x -= o.osc; T.movers.push(o); } T.obs.push(o); return o; };
  const bpool = BOOSTS.filter((b) => b.tier === 'weak').map((b) => b.id), strong = BOOSTS.filter((b) => b.tier === 'strong').map((b) => b.id);
  let bcount = 0;
  while (x < len - 560) {
    const z = zoneAt(x); if (z) { x = z.b + 10; if (z.kind === 'rail' || z.kind === 'drop' || z.kind === 'hip' || z.kind === 'wall') recover = true; continue; }
    let kind = def.gates[Math.floor(R() * def.gates.length)]; if (sled && kind === 'stein') kind = 'snomann';
    if (!recover) for (const zz of T.zones) if ((zz.kind === 'rail' || zz.kind === 'drop' || zz.kind === 'hip' || zz.kind === 'wall') && zz.b <= x && zz.b > lastXe) recover = true;
    const forceLow = recover && !sled; if (forceLow) kind = def.gates.includes('fonn') ? 'fonn' : 'stein';
    const gx = Math.round(x), sl = T.sAt(gx);
    const g = { x: gx, xe: gx, mask: 0, low: false, soft: false, id: ++gid, kinds: [], safe };
    let newSafe = safe;
    if (kind === 'stein' || kind === 'fonn') {
      for (let lane = 0; lane < nl; lane++) { const o = push(kind, gx + Math.round((R() - 0.5) * 8), lane); g.xe = Math.max(g.xe, o.xe); g.kinds.push(kind); }
      g.low = true; g.soft = kind === 'fonn';
    } else {
      let opts = [safe - 1, safe, safe + 1].filter((l) => l >= 0 && l < nl); if (prevLow) opts = [safe]; else if (def.chic) { const o2 = opts.filter((l) => l !== safe); if (o2.length) opts = o2; }
      let tot = 0; const wts = opts.map((l) => { const w = Math.max(0.05, 1.15 - blk(l) + (l === safe ? 0.25 : 0) + (T.powder[l].length && (T.isPowder(l, gx) || T.isPowder(l, gx + 250)) ? -0.6 : 0.15)); tot += w; return w; });
      let rr = R() * tot; newSafe = opts[opts.length - 1]; for (let q = 0; q < opts.length; q++) { rr -= wts[q]; if (rr <= 0) { newSafe = opts[q]; break; } }
      if ((scAt.includes(gate) || scAt.includes(gate - 1)) && newSafe < Math.min(1, nl - 2)) newSafe = Math.min(nl - 1, safe + 1);
      const others = []; for (let l = 0; l < nl; l++) if (l !== newSafe) others.push(l);
      let lanes; if (R() < 0.4 + D.dens + (def.dens === 2 ? 0.35 : 0)) lanes = others.slice();
      else { const pool = others.slice(), cnt = Math.max(1, Math.round(others.length / 2)); lanes = []; while (lanes.length < cnt && pool.length) { let tw = 0; const ws = pool.map((l) => { const w = blk(l) + 0.01; tw += w; return w; }); let r2 = R() * tw, pick = pool.length - 1; for (let q = 0; q < pool.length; q++) { r2 -= ws[q]; if (r2 <= 0) { pick = q; break; } } lanes.push(pool.splice(pick, 1)[0]); } }
      for (const lane of lanes) {
        let k = kind;
        if (kind === 'bjork') k = R() < 0.25 ? 'smabjork' : 'bjork';
        else if (kind === 'tre') k = R() < 0.5 ? 'gran' : 'bjork';
        else if (kind === 'stup' && !(sl >= 0.38 && lane >= 1)) k = 'bjork';
        else if (kind === 'snomann') k = R() < 0.5 ? 'snomann' : 'gran';
        else if (kind === 'garasje' && lane !== 0 && lane !== nl - 1) k = 'gran';
        if (k === 'garasje' && g.kinds.includes('garasje')) k = 'gran';
        const o = push(k, gx + Math.round((R() - 0.5) * 10), lane); g.xe = Math.max(g.xe, o.xe); g.kinds.push(k);
        g.mask |= 1 << lane;
      }
      if (def.dens === 2 && R() < 0.35) for (const lane of others) if (!(g.mask & (1 << lane)) && lane !== newSafe) { const o = push('smabjork', gx + 20, lane); g.xe = Math.max(g.xe, o.xe); g.mask |= 1 << lane; }
    }
    g.safe = g.low ? safe : newSafe;
    T.gates.push(g); lastXe = g.xe;
    if (pend && pend.x < g.x - 40) { T.picks.push({ x: pend.x, lane: g.low ? pend.lane : g.safe, k: pend.k, dy: 0, id: 0 }); pend = null; }
    let slMax = sl; for (let q = 100; q <= 700; q += 100) slMax = Math.max(slMax, T.sAt(gx + q));
    const vv = vSp(gx), vw = Math.min(K.VHARD, vv * 1.45), tAir = (K.JUMP + 0.08 * vw + slMax * vw) / (K.G / 2);
    let step = Math.max(vv * (1.05 + 0.5 * Math.abs(newSafe - safe)) * D.gap * gm, 150) + (g.low ? vw * Math.max(0.2, tAir - 0.29 + 0.4) : 0);
    if (forceLow) { step = Math.max(step, 0.34 * (nl - 1) * K.VHARD + 650); recover = false; }
    const mx = g.xe + step * 0.5;
    if (scAt.includes(gate)) { const sx = Math.round(g.xe + step * 0.5); const sl2 = Math.min(nl - 1, newSafe + 1); T.shortcuts.push({ x: sx, lane: sl2 }); T.picks.push({ x: sx, lane: sl2, k: 'snarveg', dy: 0, id: T.picks.length }); }
    if (R() < 0.5 && mx < len - 600) {
      const rr = R(); let k = rr < 0.5 ? 'lunsj' : rr < 0.64 ? 'briller' : rr < 0.8 ? 'voks' : 'termos';
      if (!hadGold && R() < 0.07 + gate * 0.004) { k = 'gullstav'; hadGold = true; }
      const lane = k === 'gullstav' ? Math.min(nl - 1, g.safe + 1) : g.safe;
      T.picks.push({ x: Math.round(mx), lane, k, dy: k === 'gullstav' ? 24 : R() < 0.2 ? 20 : 0, id: T.picks.length });
    }
    // Boost-ups (A7): svake i trygg rad, fartsfelt på Bomb Hill. Dei beste ligg i risikoelement (sjå under).
    if (!sled && mx < len - 600) {
      if (def.bomb && gate % 2 === 1) pend = { x: Math.round(g.xe + step * 0.5), lane: g.safe, k: 'fartsfelt' };
      else if (!def.bomb && R() < 0.14) { const bk = bpool[bcount++ % bpool.length]; pend = { x: Math.round(g.xe + step * 0.55), lane: g.safe, k: bk }; }
    }
    safe = g.low ? safe : newSafe; prevLow = g.low; gate++;
    x = g.xe + step;
    if (def.slalom) { const px = g.xe + step * 0.55; T.picks.push({ x: Math.round(px), lane: (gate * 7 + (R() * nl | 0)) % nl, k: 'port', dy: 0, id: T.picks.length }); }
  }
  // ---- Risikoboost: på rails, i gap, på drop-hyller og ved Big Jump. Aldri på ein stad som tvingar farleg line (sonene har ingen hinder) ----
  let sc = 0; const sp = (k, x_, lane, dy) => T.picks.push({ x: Math.round(x_), lane, k, dy, id: T.picks.length });
  if (!sled) {
    for (const rl of T.rails) { sp(strong[sc++ % strong.length], (rl.x + rl.xe) / 2, rl.lane, railH(rl, (rl.x + rl.xe) / 2) + 6); }
    for (const jp of T.jumps) sp(strong[sc++ % strong.length], (jp.a + jp.b) / 2, MID, 38);
    for (const d of T.drops) { for (let l = 0; l < nl; l++) if ((d.mask >> l) & 1) { sp(strong[sc++ % strong.length], d.xd - 70, l, 0); break; } }
    for (const lp of T.lips) if (lp.big) sp('fartsfelt', lp.x - 150, MID, 0);
  }
  T.picks.sort((a, b) => a.x - b.x); T.picks.forEach((p, k) => { p.id = k; });
  T.obs.sort((a, b) => a.x - b.x); T.obs.forEach((o, k) => { o.id = k; });
  T.cps = [Math.round(len * 0.36), Math.round(len * 0.7)];
  // margin til neste port for kvar landingssone
  for (const kk of T.kick) { const ng = T.gates.find((g) => g.x > kk.landMax); kk.margin = ng ? ng.x - kk.landMax : 1e9; }
  // Tid: stipla veg med halv tuck, utan hinder
  let t = 0, vx = 70; for (let xx = 0; xx < len;) { const sl = T.sAt(xx); const Dd = sled ? 0.45 : (K.DU + K.DT) / 2; vx = clamp(vx + ((sled ? 560 : K.A) * sl - Dd * vx) * (1 / 60), K.VMIN, K.VCAP); xx += vx / 60; t += 1 / 60; }
  T.est = t; T.cpBonus = Math.round(t * 0.12 * 10) / 10;
  T.timeLimit = Math.round((t * (sled ? 1.25 : def.offpiste ? 1.3 : def.park ? 1.3 : 1.16) * D.time * diff.time + 3) * 10) / 10;
  T.par = Math.round(def.par * (1 + 0.12 * D.L));
  T.weather = { w: def.pal === 'kvitt' ? 'kvitt' : def.pal === 'skog' ? 'tåke' : def.pal === 'maane' ? 'klart' : def.pal === 'morgon' ? 'sol' : 'snø', k: 0.4 + 0.2 * D.weather, wind: !!def.wind };
  if (def.chase) T.chase = { gap0: 330, v: 188 * D.chase };
  return T;
}
export const unlockedAll = () => true;

// ---------- Utføring ----------
const FXK = ['fartsfelt', 'turbo', 'dunjakke', 'magnet', 'x2', 'luftpute'];
const BOOST_BY = Object.fromEntries(BOOSTS.map((b) => [b.id, b]));
const MOVE_NAME = { B: 'Backflip', F: 'Frontflip', S: '360', H: '540', D: '720' };
export function newRun(T, o = {}) {
  const mid = T.mid;
  const r = {
    kind: o.kind || 'player', T, t: 0, tick: 0, x: 0, y: T.gAt(0, mid), vx: 70, vy: 0, air: false, airT: 0, lp: mid, laneFrom: mid, laneTo: mid, laneP: 1, tuck: false,
    energy: 100, stun: 0, invuln: 0, rampT: 0, rampTotal: CONST.RAMPAGE_SECS, rampMini: false, gangRamp: false, rampClean: true, meter: o.meter || 0, wax: 0, shades: 0, score: 0, chain: 0, chainT: 0, mult: 1,
    crashes: 0, near: 0, tricks: 0, perfects: 0, powderAcc: 0, timeLeft: T.timeLimit, done: null, dead: false, cp: 0, cpX: 0, finishT: null,
    gi: 0, hit: new Uint8Array(T.obs.length), got: new Uint8Array(T.picks.length), nearSeen: new Uint8Array(T.obs.length), oi: 0, pi: 0, li: 0, ri: 0, di: 0, rli: 0, jumpBuf: 0,
    events: [], ghost: [], nextGhost: 0, perks: o.perks || {}, trickOK: o.trickOK || ((d) => !d.need), assist: !!o.assist, diff: T.diff,
    groomerX: T.chase ? -T.chase.gap0 : null, groomerStop: 0, shortcuts: 0, smashed: 0, gold: 0, caught: 0, penalty: 0, lastCrash: -9, pow: false, pickCount: {}, airStart: 0, lastLandT: -9,
    // triks (A2)
    mv: [], mvI: 0, rotF: 0, spinA: 0, fBase: 0, sBase: 0, grabT: 0, grabbed: false, grabDir: 0, lnA: 0, lastLean: 0, pre: null, hopT: -9, airTricks: 0, maxAirTricks: 0, hist: [], lastLip: null, hipTo: null, dropping: null, tl: {}, trickLog: [], bestTrick: null, kinds: 0,
    // rails (A3)
    grind: null, railSkip: -1, railSkipT: 0, grinds: 0, fullRails: 0, longGrind: 0, grindT: 0, perfBal: 0, perfBalCur: 0, railFalls: 0, gangRail: false,
    // boost (A7)
    fx: { fartsfelt: 0, turbo: 0, dunjakke: 0, magnet: 0, x2: 0, kaffi: 0, luftpute: 0 }, slot: o.slot || null, boostN: 0, boostKinds: {}, shieldSaved: 0, kompisUsed: 0,
    // gjeng (A8)
    mates: (o.mateIds || []).length, mateIds: (o.mateIds || []).slice(), glow: o.glow || 0, glowMax: 0, bud: new Uint8Array(T.buddies.length), gangRampN: 0, lastTrickT: -9, gangMax: (o.mateIds || []).length, matePool: matePool(T.seed),
    // statistikk og dommarkort
    topV: 0, bombT: 0, bombZones: 0, bombAcc: 0, maxAir: 0, airSum: 0, bigSpin: 0, has720: false, hasCork: false, drops: 0, gaps: 0, hips: 0, bails: 0, landed: 0, pumps: 0, landQ: { perfect: 0, ok: 0, hard: 0, bail: 0 }, ampMax: 0, diffSum: 0, rotTot: 0, flowT: 0, rolDone: new Uint8Array(T.rollers.length), wallAcc: 0, gapNote: null, respawns: 0,
    log: o.log ? { rle: [], last: -1 } : null,
  };
  return r;
}
function matePool(seed) { const o = hash32(seed, 'mates') % MATES.length; return MATES.map((_, i) => MATES[(i + o) % MATES.length].id); }
const ev = (r, type, d) => { if (r.kind === 'rival') return; r.events.push(d ? { type, ...d } : { type }); };
const recalcMult = (r) => { const m = Math.min(8, 1 + Math.floor(r.chain / 3)); if (m > r.mult && r.kind !== 'rival') { ev(r, 'combo', { mult: m }); if (m >= 4) glowAdd(r, 8); } r.mult = m; if (m > (r.maxMult || 1)) r.maxMult = m; };
export function chainUp(r, n = 1) { r.chain += n; r.chainT = 0; recalcMult(r); if (r.chain > 0 && r.chain % 6 < n && n > 0) glowAdd(r, 4); }
export function award(r, pts, label) {
  if (r.kind === 'rival') return 0;
  const m = r.mult * (1 + 0.5 * r.mates) * (r.rampT > 0 ? (r.gangRamp ? 3 : 2) : 1) * (r.fx.x2 > 0 ? 2 : 1) * r.T.diff.score;
  const p = Math.round(pts * m); r.score += p; ev(r, 'pts', { pts: p, label }); return p;
}
export function meterAdd(r, n) { if (r.rampT > 0 || r.kind === 'rival') return; const was = r.meter; r.meter = Math.min(100, r.meter + n); if (r.meter >= 100 && was < 100) ev(r, 'meterFull'); }
export function startRampage(r) {
  if (r.meter < 100 || r.rampT > 0) return false;
  const gang = r.mates >= 4; r.rampT = gang ? 11 : CONST.RAMPAGE_SECS; r.rampTotal = r.rampT; r.gangRamp = gang; r.rampMini = false; r.rampClean = true;
  if (gang) { r.gangRampN++; ev(r, 'gangRampage'); glowAdd(r, 0); } ev(r, 'rampageStart'); ev(r, 'flash', { c: '#ffd45a' }); return true;
}
// ---------- Gjeng (A8): glød, rekruttering ----------
export function glowAdd(r, n) { if (r.kind === 'rival') return; r.glow = Math.min(100, r.glow + n); if (r.glow > r.glowMax) r.glowMax = r.glow; }
function recruit(r, how, force) {
  if (r.mates >= 4) return false; const id = r.matePool.find((m) => !r.mateIds.includes(m)); if (!id) return false;
  r.mateIds.push(id); r.mates++; r.gangMax = Math.max(r.gangMax, r.mates); ev(r, 'mate', { i: r.mates - 1, id, how }); glowAdd(r, 0); return true;
}
// Ein kompis hengjer seg på når du gjer eit triks nær eit kompis-punkt og gjengglød har nådd terskelen (25/50/75/100).
function tryRecruit(r) {
  if (r.kind === 'rival' || r.mates >= 4 || r.glow < GANG_TH[r.mates]) return;
  const B = r.T.buddies; for (let i = 0; i < B.length; i++) if (!r.bud[i] && Math.abs(B[i].x - r.x) < 300) { r.bud[i] = 1; recruit(r, 'spot'); return; }
}
// ---------- Boost (A7) ----------
export const activeBoosts = (r) => { const a = []; for (const k of FXK) if (r.fx[k] > 0) a.push(k); if (r.fx.kaffi > 0) a.push('kaffi'); if (r.rampMini && r.rampT > 0) a.push('mini'); return a; };
function applyBoost(r, id) {
  const B = BOOST_BY[id];
  if (id === 'tidsklokke') { r.timeLeft += 5; return; }
  if (id === 'kompis') { r.kompisUsed++; if (!recruit(r, 'call')) glowAdd(r, 25); else glowAdd(r, 10); return; }
  if (id === 'mini') { if (!(r.rampT > 0 && !r.rampMini)) { r.rampT = Math.max(r.rampT, 3); r.rampTotal = Math.max(r.rampTotal, 3); r.rampMini = true; r.rampClean = true; ev(r, 'rampageStart', { mini: true }); } return; }
  const act = activeBoosts(r);
  if (!act.includes(id) && act.length >= MAX_ACTIVE_BOOSTS) { let worst = act[0], wv = 1e9; for (const k of act) { const rem = k === 'mini' ? r.rampT / 3 : r.fx[k] / BOOST_BY[k].dur; if (rem < wv) { wv = rem; worst = k; } } if (worst === 'mini') { r.rampT = 0; r.rampMini = false; } else r.fx[worst] = 0; }
  r.fx[id] = B.dur;
  if (id === 'fartsfelt') r.vx = Math.min(K.VHARD, r.vx + 60);
}
function addBoost(r, id) {
  if (r.kind === 'rival') return;
  r.boostN++; r.boostKinds[id] = 1; glowAdd(r, 3); ev(r, 'boost', { id });
  if (BOOST_BY[id].store && !r.slot) { r.slot = id; ev(r, 'boostStored', { id }); return; }
  applyBoost(r, id); ev(r, 'boostOn', { id });
}
export function useBoost(r) { if (!r.slot) return false; const id = r.slot; r.slot = null; applyBoost(r, id); ev(r, 'boostOn', { id, stored: true }); return true; }
// ---------- Krasj ----------
function hurt(r, dmg, safe) { r.energy -= dmg; if (safe) r.energy = Math.max(1, r.energy); if (r.energy <= 0) { r.energy = 0; r.dead = true; ev(r, 'dead'); } }
function crash(r, kind, dmg, soft = false, safe = false) {
  if (r.invuln > 0 || r.done) return;
  if (r.fx.dunjakke > 0 && r.kind !== 'rival') { r.fx.dunjakke = 0; r.shieldSaved++; r.invuln = 1.2; ev(r, 'shield'); ev(r, 'shake', { a: 3 }); return; }
  r.crashes++; r.chain = 0; r.mult = 1; r.rampClean = false; r.lastCrash = r.t; r.glow = 0;
  r.stun = soft ? 0.35 : 0.8; r.invuln = soft ? 0.9 : 1.6; r.vx = Math.max(K.VMIN * 0.5, r.vx * (soft ? 0.6 : 0.28)); r.timeLeft -= soft ? 0.5 : 1.5; r.penalty += soft ? 0.5 : 1.5;
  if (r.air) { r.air = false; r.vy = 0; r.y = r.T.gAt(r.x, r.lp); } r.grind = null; clearTricks(r); r.airTricks = 0; r.jumpBuf = 0; r.dropping = null; r.hipTo = null;
  ev(r, 'crash', { kind, dmg, soft }); ev(r, 'shake', { a: soft ? 3 : 7 }); ev(r, 'hitstop', { ms: soft ? 40 : 70 }); ev(r, 'vibe', { ms: soft ? 20 : 45 }); if (r.mates) ev(r, 'gangLag');
  hurt(r, dmg, safe);
}
function clearTricks(r) { r.mv.length = 0; r.mvI = 0; r.rotF = 0; r.spinA = 0; r.fBase = 0; r.sBase = 0; r.grabT = 0; r.grabbed = false; r.kinds = 0; r.pre = null; }
// ---------- Triks: finn namn, poeng, fullføring ----------
function sameDirs(d, mv, n) { if (!d.dirs) return true; let k = 0; for (let i = 0; i < n; i++) if (mv[i].k === 'S') { if (d.dirs[k++] !== mv[i].dir) return false; } return true; }
export function findTrick(comp, grab, dirs, grabDir, ok) {
  for (const d of TRICKS) {
    if (!!d.grab !== grab || d.comp.length !== comp.length || !ok(d)) continue; let m = true; for (let i = 0; i < comp.length; i++) if (d.comp[i] !== comp[i]) { m = false; break; } if (!m) continue;
    if (d.dir != null) { if (comp.length === 0) { if (grabDir !== d.dir) continue; } else if (dirs[0] !== d.dir) continue; }
    if (d.dirs) { let k = 0, bad = false; for (let i = 0; i < comp.length; i++) if (comp[i] === 'S') { if (d.dirs[k++] !== dirs[i]) { bad = true; break; } } if (bad) continue; }
    return d;
  }
  return null;
}
export function genericTrick(comp, grab) { let p = 0; for (const k of comp) p += MOVES[k].pts; p = p * (1 + 0.25 * Math.max(0, comp.length - 1)) + (grab ? 150 : 0); return { id: 'g:' + comp.join('') + (grab ? 'g' : ''), n: comp.map((k) => MOVE_NAME[k]).join('+') + (grab ? ' + grab' : ''), pts: Math.round(p), risk: 6 + 5 * comp.length + (grab ? 2 : 0), generic: true }; }
function pushMove(r, k, dir) {
  const q = r.mv, last = q[q.length - 1];
  if (k === 'S' && last && last.k === 'S' && last.dir === dir && !last.merged && last.t < 0.3) { last.k = 'D'; last.dur = MOVES.D.dur; last.merged = true; return; }   // 360 to gonger = 720
  if (q.length >= 3) return;   // kø: maks 3 triks
  q.push({ k, dir, t: 0, dur: MOVES[k].dur, done: false, base: 0 });
}
function trickInput(r, A, dt) {
  const t = A.trick;
  if (t.back) pushMove(r, 'B', 0); if (t.front) pushMove(r, 'F', 0); if (t.spin) pushMove(r, r.tuck ? 'H' : 'S', A.lean ? (A.lean < 0 ? -1 : 1) : (r.lastLean || 1));
  if (t.grab) { if (r.grabT === 0) r.grabDir = A.lean ? (A.lean < 0 ? -1 : 1) : (r.lastLean || 1); r.grabT += dt; if (r.grabT >= 0.22) r.grabbed = true; }
}
// Fullfør triks ved landing/rail. Gjev { bail }.
function settleTricks(r, onRail) {
  const mv = r.mv; let done = r.mvI, bail = false, half = false;
  if (r.mvI < mv.length) { const m = mv[r.mvI], f = m.t / m.dur; if (f >= 0.85) { half = true; done++; } else if (f > 0.12) bail = true; }
  const comp = [], dirs = []; for (let i = 0; i < done; i++) { comp.push(mv[i].k); dirs.push(mv[i].dir); }
  const grabbed = r.grabbed, elems = comp.length + (grabbed ? 1 : 0);
  let out = null;
  if (!bail && elems > 0) {
    const d = findTrick(comp, grabbed, dirs, r.grabDir, r.trickOK) || genericTrick(comp, grabbed);
    let cnt = 0; for (const h of r.hist) if (h === d.id) cnt++;
    const vari = Math.max(0.35, 1 - 0.22 * cnt); let kinds = 0; for (const k of comp) kinds |= k === 'B' ? 1 : k === 'F' ? 2 : 4; if (grabbed) kinds |= 8; let nd = 0; for (let b = 1; b <= 8; b <<= 1) if (kinds & b) nd++;
    const base = d.pts * vari * (1 + 0.15 * Math.max(0, nd - 1)) * (half ? 0.5 : 1);
    const p = award(r, base, d.n); r.tricks += elems; r.airTricks += elems; r.landed += elems; chainUp(r, elems >= 3 ? 2 : 1); meterAdd(r, d.risk * (half ? 0.5 : 1)); glowAdd(r, 3 * elems);
    r.lastTrickT = r.t; r.hist.push(d.id); if (r.hist.length > 8) r.hist.shift(); r.diffSum += d.risk; r.rotTot += comp.length;
    const e = r.tl[d.id] || (r.tl[d.id] = { c: 0, b: 0, n: d.n }); e.c++; e.b = Math.max(e.b, p);
    r.trickLog.push({ id: d.id, n: d.n, pts: p, t: r.t }); if (r.trickLog.length > 40) r.trickLog.shift();
    if (!r.bestTrick || p > r.bestTrick.pts) r.bestTrick = { id: d.id, n: d.n, pts: p, t0: r.airStart, t1: r.t };
    if (comp.includes('D')) r.has720 = true; if (comp.some((k) => k === 'B' || k === 'F') && comp.some((k) => k === 'S' || k === 'H' || k === 'D')) r.hasCork = true;
    if (r.lastLip && r.lastLip.big && comp.some((k) => k === 'S' || k === 'H' || k === 'D')) r.bigSpin = 1;
    r.ampMax = Math.max(r.ampMax, r.t - r.airStart);
    ev(r, 'trick', { n: d.n, pts: p, mult: r.mult, id: d.id, sloppy: half, elems, comp: comp.join('') });
    if (r.mates >= 4 && r.t - r.airStart >= 1.0 && !onRail) ev(r, 'chorus');
    tryRecruit(r); out = d;
  }
  clearTricks(r);
  return { bail, trick: out };
}
// ---------- Landing ----------
function doLand(r, T) {
  const air = r.t - r.airStart, gy = T.gAt(r.x, r.lp), s = T.sAt(r.x), vA = Math.atan2(r.vy, Math.max(1, r.vx)), e = vA - Math.atan(s);
  const ang = Math.abs(e + 0.45 * r.lnA) + (r.tuck ? 0.06 : 0);
  let q = ang <= 0.55 ? 'perfect' : ang <= 0.9 ? 'ok' : 'hard';
  const drop = r.dropping; r.dropping = null; if (drop && T.isPowder(Math.round(r.lp), r.x) && q === 'hard') q = 'ok';
  r.air = false; r.y = gy; r.vy = 0; r.lastLandT = r.t; r.maxAir = Math.max(r.maxAir, air); r.airSum += air;
  if (r.hipTo != null) { r.lp = r.hipTo; r.laneFrom = r.laneTo = r.hipTo; r.laneP = 1; r.hipTo = null; r.hips++; ev(r, 'hip'); }
  if (r.lastLip && r.lastLip.gap && r.x >= r.lastLip.gap.b - 2) { r.gaps++; ev(r, 'gapClear'); award(r, 400, 'Gap'); glowAdd(r, 6); }
  if (drop) { r.drops++; ev(r, 'dropLand', { q, H: drop.H }); award(r, 300 + drop.H * 4, 'Drop'); glowAdd(r, 8); chainUp(r); }
  const res = settleTricks(r, false);
  r.maxAirTricks = Math.max(r.maxAirTricks, r.airTricks); r.airTricks = 0; r.lnA = 0;
  if (res.bail) { r.bails++; r.landQ.bail++; ev(r, 'bail'); crash(r, 'bail', 8, true, true); return; }
  if (air < 0.2) return;
  ev(r, 'land', { q, air }); r.landQ[q]++;
  if (air >= 1.0) { glowAdd(r, 12); ev(r, 'bigAir', { air }); }
  if (T.sled) { award(r, Math.round(air * 500), 'Støyt'); chainUp(r); meterAdd(r, 6); }
  if (q === 'hard') { r.vx *= 0.82; r.energy = Math.max(1, r.energy - 3); ev(r, 'hardLand'); } else if (q === 'ok') r.vx *= 0.95;
  if (q === 'perfect') { r.perfects++; award(r, 150, 'Landing'); chainUp(r); meterAdd(r, 5); glowAdd(r, 5); ev(r, 'shake', { a: 2 }); }
  else if (air > 0.5) chainUp(r, 0);
}
export function respawn(r) {
  const T = r.T; r.x = r.cpX; r.lp = r.laneFrom = r.laneTo = T.mid; r.laneP = 1; r.y = T.gAt(r.x, r.lp); r.vx = 70; r.vy = 0; r.air = false; r.energy = 60; r.dead = false; r.stun = 0; r.invuln = 2.2; r.respawns++;
  r.grind = null; clearTricks(r); r.jumpBuf = 0; r.rampT = 0; r.rampMini = false; r.gangRamp = false; r.meter = Math.min(r.meter, 40); r.timeLeft = Math.max(r.timeLeft, 12); r.dropping = null; r.hipTo = null; r.log = null;
  r.gi = 0; r.oi = 0; while (r.oi < T.obs.length && T.obs[r.oi].xe < r.x - 20) r.oi++; r.pi = 0; while (r.pi < T.picks.length && T.picks[r.pi].x < r.x - 14) r.pi++; r.li = 0; while (r.li < T.lips.length && T.lips[r.li].x <= r.x) r.li++;
  r.ri = 0; r.di = 0; while (r.di < T.drops.length && T.drops[r.di].xd < r.x) r.di++; r.rli = 0; while (r.rli < T.rollers.length && T.rollers[r.rli].x < r.x) r.rli++;
  if (T.chase) { r.groomerX = r.x - T.chase.gap0; r.groomerStop = 0; }
}
const occupies = (lp, lane) => Math.abs(lp - lane) < 0.62;
const near = (r, why) => { r.near++; award(r, 60, 'Nært'); chainUp(r); meterAdd(r, 5); glowAdd(r, 2); ev(r, 'near', { why }); };
// ---------- Rail (A3) ----------
function railCapture(r, dt) {
  const T = r.T, rs = T.rails, zm = r.diff.zone;
  while (r.ri < rs.length && rs[r.ri].xe < r.x - 10) r.ri++;
  for (let i = r.ri; i < rs.length; i++) {
    const rl = rs[i]; if (rl.x > r.x + 30) break; if (r.railSkip === rl.id && r.t < r.railSkipT) continue;
    if (Math.abs(r.lp - rl.lane) > 0.5 * zm || r.x < rl.x - 4 || r.x > rl.xe - 24) continue;
    const hp = T.gAt(r.x, r.lp) - r.y, rh = railH(rl, r.x), tol = 10 * zm, hpPrev = hp + r.vy * dt;
    if (r.vy > -60 && hp <= rh + tol && hpPrev >= rh - tol) return rl;
  }
  return null;
}
function startGrind(r, rl) {
  const R_ = mulberry32(hash32(r.T.seed, rl.id, 'bal'));
  r.grind = { rl, t: 0, b: 0, v: clamp(r.vx, 150, 330), acc: 0, pt: 0, streak: 0, lastTr: -9, grabHeld: true, spinHeld: true, a1: 0.7 + 0.3 * R_(), a2: 0.35 * R_(), w1: 1.6 + 0.8 * R_(), w2: 3.3 + 1.4 * R_(), p1: R_() * 6.28, p2: R_() * 6.28, tr: 0, end: false };
  r.air = false; r.vy = 0; r.lnA = 0; r.perfBalCur = 0; r.hipTo = null; r.dropping = null; ev(r, 'railOn', { rail: rl.type }); award(r, 150, 'Pop på'); chainUp(r); meterAdd(r, 3); glowAdd(r, 3);
  if (r.mates >= 4) r.gangRail = true;
}
export const railDist = (g, t, r) => (g.a1 * Math.sin(g.w1 * t + g.p1) + g.a2 * Math.sin(g.w2 * t + g.p2)) * r.diff.rail * (1 - (r.perks.rail || 0));
function leaveRail(r, kind) {
  const g = r.grind, rl = g.rl; r.grind = null; r.air = true; r.airStart = r.t; r.vx = g.v; clearTricks(r); r.railSkip = rl.id; r.railSkipT = r.t + 0.3;
  r.vy = kind === 'pop' ? -(K.JUMP * 0.85 + 0.06 * g.v) : kind === 'end' ? -90 : -20;
  r.grinds++; r.grindT += g.t; r.longGrind = Math.max(r.longGrind, g.t); if (kind === 'end' || g.end) { r.fullRails++; ev(r, 'railFull'); award(r, 300 * rl.d.pts, 'Heil rail'); glowAdd(r, 6); }
  ev(r, 'railOff', { kind, t: g.t });
}
function railFall(r) {
  const g = r.grind; r.grind = null; r.air = false; r.y = r.T.gAt(r.x, r.lp); r.vy = 0; r.grinds++; r.grindT += g.t; r.longGrind = Math.max(r.longGrind, g.t); r.railFalls++; r.bails++; ev(r, 'railFall'); crash(r, 'rail', 8, true, true);
}
function stepGrind(r, A, dt) {
  const g = r.grind, rl = g.rl, T = r.T; g.t += dt;
  g.v = Math.max(140, g.v - 5 * dt); const vg = g.v * (r.fx.turbo > 0 ? 1.12 : 1); r.x += vg * dt; r.vx = vg;
  const lean = clamp(A.lean, -1, 1); if (lean) r.lastLean = lean < 0 ? -1 : 1;
  g.b += (railDist(g, g.t, r) + 2.2 * lean) * dt;
  r.y = T.gAt(r.x, r.lp) - railH(rl, r.x);
  if (Math.abs(g.b) > 1) { railFall(r); return; }
  const good = Math.abs(g.b) < 0.3; g.acc += dt; while (g.acc >= 0.1) { g.acc -= 0.1; award(r, 9 * rl.d.pts * (good ? 1.5 : 1), ''); }
  if (good) { g.pt += dt; r.perfBalCur += dt; if (g.pt >= 1) { g.pt -= 1; g.streak++; award(r, 100 * g.streak, 'Balanse'); glowAdd(r, 2); ev(r, 'balance', { streak: g.streak }); } } else { g.pt = 0; g.streak = 0; r.perfBalCur = 0; }
  r.perfBal = Math.max(r.perfBal, r.perfBalCur);
  const gr = A.trick.grab; if (gr && !g.grabHeld && g.t - g.lastTr > 0.45) railTrick(r, g, rl, lean < -0.3 ? 'nose' : lean > 0.3 ? 'tail' : 'slide'); g.grabHeld = gr;
  const sp = A.trick.spin; if (sp && !g.spinHeld && g.t - g.lastTr > 0.45) railTrick(r, g, rl, 'spin'); g.spinHeld = sp;
  if (A.hopp) { leaveRail(r, 'pop'); return; }
  if (r.x >= rl.xe) { g.end = true; leaveRail(r, 'end'); }
}
function railTrick(r, g, rl, k) {
  const d = RAILTRICKS.find((t) => t.k === k && r.trickOK(t)) || RAILTRICKS.find((t) => t.k === 'slide'); let cnt = 0; for (const h of r.hist) if (h === d.id) cnt++;
  const p = award(r, d.pts * rl.d.pts * Math.max(0.35, 1 - 0.22 * cnt), d.n); g.lastTr = g.t; g.tr++; r.tricks++; r.airTricks++; r.landed++; chainUp(r); meterAdd(r, d.risk); glowAdd(r, 4); r.lastTrickT = r.t; r.hist.push(d.id); if (r.hist.length > 8) r.hist.shift(); r.diffSum += d.risk;
  const e = r.tl[d.id] || (r.tl[d.id] = { c: 0, b: 0, n: d.n }); e.c++; e.b = Math.max(e.b, p); r.trickLog.push({ id: d.id, n: d.n, pts: p, t: r.t });
  if (!r.bestTrick || p > r.bestTrick.pts) r.bestTrick = { id: d.id, n: d.n, pts: p, t0: r.t - 0.6, t1: r.t + 0.4 };
  ev(r, 'trick', { n: d.n, pts: p, mult: r.mult, id: d.id, rail: true, elems: 1 }); tryRecruit(r);
}
const logAct = (r, A) => { const m = packAct(A), L = r.log, a = L.rle; if (L.last === m) a[a.length - 1]++; else { a.push(m, 1); L.last = m; } };
const FLAGS = (r) => (Math.round(r.lp) & 7) | (r.air ? 8 : 0) | (r.tuck ? 16 : 0) | (r.stun > 0 ? 32 : 0);
export function giveBoost(r, id) { addBoost(r, id); }

export function stepRun(r, inp, dt = 1 / 60) {
  const T = r.T, sled = T.sled;
  if (r.done || r.dead) return;
  const A = normAct(inp); A.lean = Math.round(clamp(A.lean, -1, 1) * 3) / 3;   // handlingar blir kvantiserte (3 bit) slik at replay er nøyaktig
  if (r.log) logAct(r, A);
  const fx = r.fx;
  if (fx.kaffi > 0) { fx.kaffi = dec(fx.kaffi, dt); dt *= 0.5; }   // slow-motion: tida går i speltid
  r.t += dt; r.tick++; r.timeLeft -= dt;
  r.stun = Math.max(0, r.stun - dt); r.invuln = Math.max(0, r.invuln - dt); r.wax = Math.max(0, r.wax - dt); r.shades = Math.max(0, r.shades - dt); r.jumpBuf = Math.max(0, r.jumpBuf - dt);
  for (let q = 0; q < FXK.length; q++) { const k = FXK[q]; if (fx[k] > 0) fx[k] = dec(fx[k], dt); }
  r.chainT += dt; if (r.chain > 0 && r.chainT > 7) { r.chain = Math.max(0, r.chain - 3); r.chainT = 4; recalcMult(r); }
  if (r.kind !== 'rival') { if (r.glow > 0) r.glow = Math.max(0, r.glow - 1.0 * dt); if (r.chain > 0) r.flowT += dt; }
  if (r.rampT > 0) { r.rampT -= dt; if (!r.rampMini) r.meter = Math.max(0, (100 * r.rampT) / r.rampTotal); if (r.rampT <= 0) { r.rampT = 0; if (!r.rampMini) r.meter = 0; if (r.rampClean) r.rampCleanSeen = true; r.gangRamp = false; ev(r, 'rampageEnd', { clean: r.rampClean, mini: r.rampMini }); r.rampMini = false; } }
  const ctl = r.stun <= 0;
  r.tuck = !sled && ctl && !!A.tuck && !r.grind;
  if (A.lean) r.lastLean = A.lean < 0 ? -1 : 1;
  if (ctl && A.rampage) startRampage(r);
  if (ctl && A.boost && r.slot) useBoost(r);
  if (A.hopp) r.hopT = r.t;
  if (r.grind) { if (ctl) stepGrind(r, A, dt); else { railFall(r); } return finishStep(r, T, dt); }
  // Radbyte
  if (ctl && A.rad && !r.air && r.laneP >= 1) {
    const to = clamp(r.laneTo + A.rad, 0, T.nl - 1);
    if (to !== r.laneTo) {
      let wallBlock = false; for (let q = 0; q < T.walls.length; q++) { const w = T.walls[q]; if (w.lane === to && r.x > w.x - 60 && r.x < w.xe && r.vx < 150) wallBlock = true; }
      if (wallBlock) { ev(r, 'wallBounce'); }
      else {
        r.laneFrom = r.laneTo; r.laneTo = to; r.laneP = 0; r.vx *= 0.985;
        for (let i = r.oi; i < T.obs.length; i++) { const o = T.obs[i]; if (o.x > r.x + 60) break; if (o.x + o.w > r.x && o.lane === r.laneFrom && o.x - r.x < 56 && !OBS[o.k].low && !OBS[o.k].floor && !r.nearSeen[o.id]) { r.nearSeen[o.id] = 1; near(r, 'dodge'); break; } }
      }
    }
  }
  if (r.laneP < 1) { r.laneP = Math.min(1, r.laneP + dt / (sled ? K.LT_SLED : r.tuck ? K.LT_TK : K.LT_UP)); r.lp = lerp(r.laneFrom, r.laneTo, smooth(r.laneP)); }
  // Hopp
  if (ctl && A.hopp && !sled && !r.air) {
    const lip = T.lips[r.li], lipOK = lip && (lip.lane == null || Math.round(r.lp) === lip.lane);
    if (lipOK && lip.x - r.x < r.vx * 0.13 && lip.x - r.x > 0) r.jumpBuf = 0.13;
    else { r.vy = -(K.JUMP + 0.08 * r.vx) * popMul(r); r.air = true; r.airStart = r.t; r.airTricks = 0; r.lastLip = null; ev(r, 'jump'); const pr = r.pre; clearTricks(r); r.pre = null; if (pr && r.t - pr.t <= 0.12) { if (pr.back) pushMove(r, 'B', 0); if (pr.front) pushMove(r, 'F', 0); if (pr.spin) pushMove(r, 'S', pr.dir); } }
  } else if (!r.air && ctl && (A.trick.back || A.trick.front || A.trick.spin)) r.pre = { back: A.trick.back, front: A.trick.front, spin: A.trick.spin, dir: A.lean ? (A.lean < 0 ? -1 : 1) : (r.lastLean || 1), t: r.t };
  if (r.air && ctl && !sled) trickInput(r, A, dt);
  // Rørsle
  const px0 = r.x;
  if (r.air) {
    r.vy += K.G * dt; r.vx *= 1 - 0.04 * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    r.lnA += (A.lean * 0.8 - r.lnA) * Math.min(1, 9 * dt);
    if (r.hipTo != null) { const d = r.hipTo - r.lp; r.lp += clamp(d, -2.2 * dt, 2.2 * dt); }
    if (r.mvI < r.mv.length) {
      const m = r.mv[r.mvI], sp = r.tuck ? 1.14 : 1; m.t += dt * sp; const mo = MOVES[m.k], step = (dt * sp) / m.dur;
      if (mo.ax === 'f') r.rotF += mo.sg * 6.2832 * step; else r.spinA += m.dir * mo.turns * 6.2832 * step;
      if (m.t >= m.dur) { m.done = true; if (mo.ax === 'f') { r.fBase += mo.sg * 6.2832; r.rotF = r.fBase; } else { r.sBase += m.dir * mo.turns * 6.2832; r.spinA = r.sBase; } r.mvI++; r.airTricks++; ev(r, 'moveDone', { k: m.k }); }
    }
    let captured = null; if (T.rails.length && !sled && ctl) captured = railCapture(r, dt);
    if (captured) {
      const st = settleTricks(r, true); if (st.bail) { r.bails++; r.landQ.bail++; ev(r, 'bail'); r.air = false; r.y = T.gAt(r.x, r.lp); r.vy = 0; crash(r, 'bail', 8, true, true); }
      else startGrind(r, captured);
    } else if (r.y >= T.gAt(r.x, r.lp) && r.vy > 0) doLand(r, T);
  } else {
    r.lnA *= Math.max(0, 1 - 8 * dt);
    const sl = T.sAt(r.x), pu = T.isPowder(Math.round(r.lp), r.x); r.pow = pu;
    let Dg = sled ? 0.42 : r.tuck ? K.DT : K.DU; if (r.wax > 0) Dg *= 0.8; if (r.rampT > 0) Dg *= 0.78; if (fx.fartsfelt > 0) Dg *= 0.8; if (pu) Dg += K.DP * (1 - (r.perks.powder || 0));
    let a = (sled ? 640 : K.A) * sl - Dg * r.vx; const base = pu ? 105 : 150; if (!sled && r.vx < base) a += (base - r.vx) * 1.6;
    let wallOn = false; if (T.walls.length) { const rl = Math.round(r.lp); for (let q = 0; q < T.walls.length; q++) { const w = T.walls[q]; if (w.lane === rl && r.x >= w.x && r.x < w.xe) wallOn = true; } if (wallOn) { a += 140; r.wallAcc += dt; if (r.wallAcc >= 0.5) { r.wallAcc = 0; award(r, 40, 'Vegg'); glowAdd(r, 1); } } }
    if (T.jumps.length) { let ing = null; for (let q = 0; q < T.jumps.length; q++) { const g = T.jumps[q]; if (r.x >= g.a && r.x < g.b) ing = g; } if (ing) { a -= 3 * r.vx; if (r.gapNote !== ing) { r.gapNote = ing; ev(r, 'casing', { gap: true }); r.energy = Math.max(1, r.energy - 2); r.chain = Math.max(0, r.chain - 2); recalcMult(r); } } else r.gapNote = null; }
    if (r.stun > 0) r.vx = Math.max(20, r.vx * (1 - 2.6 * dt)); else r.vx += a * dt;
    const spd = Math.max(wallOn ? 1.06 : 1, 1), cap = Math.min(K.VHARD, (sled ? 470 : K.VCAP) * (1 + (r.perks.speed || 0)) * Math.max(r.wax > 0 ? 1.12 : 1, fx.turbo > 0 ? 1.12 : 1, fx.fartsfelt > 0 ? 1.1 : 1) * (r.rampT > 0 ? 1.25 : 1) * spd);
    r.vx = clamp(r.vx, r.stun > 0 ? 20 : K.VMIN, cap);
    r.x += r.vx * dt;
    // Cliff drop: på ei hylle fell du ved xd
    while (r.di < T.drops.length && T.drops[r.di].xd < r.x - 40) r.di++;
    const dr = T.drops[r.di];
    if (dr && px0 < dr.xd && r.x >= dr.xd && T.laneW(dr, r.lp) > 0.5) { r.air = true; r.airStart = r.t; r.vy = -40; r.dropping = dr; r.airTricks = 0; r.lastLip = null; clearTricks(r); ev(r, 'dropStart', { H: dr.H }); }
    else r.y = T.gAt(r.x, r.lp);
    const lip = T.lips[r.li];
    if (!r.air && lip && px0 < lip.x && r.x >= lip.x) {
      r.li++;
      if (lip.lane != null && Math.round(r.lp) !== lip.lane) { /* lane-spesifikt hopp: ikkje i denne rada */ }
      else if (r.vx < lip.vmin) { ev(r, 'casing', { gap: false }); r.vx *= 0.88; r.energy = Math.max(1, r.energy - 2); r.chain = Math.max(0, r.chain - 2); recalcMult(r); }
      else {
        const pop = r.jumpBuf > 0 || (A.hoppHold && ctl);
        let vy = clamp(-(lip.pa * r.vx + lip.pb), lip.lo, lip.hi); vy *= fx.luftpute > 0 ? (fx.luftpute = 0, ev(r, 'pillow'), 1.3) : pop ? 1.16 : 1; vy *= 1 + (r.perks.pop || 0);
        r.vy = vy; r.air = true; r.airStart = r.t; r.airTricks = 0; r.jumpBuf = 0; r.lastLip = lip; clearTricks(r); r.dropping = null; if (lip.to != null) r.hipTo = lip.to; ev(r, 'kick', { big: lip.big, pop, jt: lip.type });
        if (pop) { award(r, 100, 'Pop'); chainUp(r); meterAdd(r, 4); ev(r, 'shake', { a: 2 }); }
        const pr = r.pre; r.pre = null; if (pr && r.t - pr.t <= 0.12) { if (pr.back) pushMove(r, 'B', 0); if (pr.front) pushMove(r, 'F', 0); if (pr.spin) pushMove(r, 'S', pr.dir); }
      }
    } else while (r.li < T.lips.length && T.lips[r.li].x < r.x) r.li++;
    // Rollers: pump med HOPP i rett takt gjev fart
    while (r.rli < T.rollers.length && T.rollers[r.rli].x < r.x - 40) r.rli++;
    const ro = T.rollers[r.rli]; if (ro && !r.rolDone[r.rli] && px0 < ro.x && r.x >= ro.x) { r.rolDone[r.rli] = 1; if (r.t - r.hopT <= 0.22) { r.vx = Math.min(K.VHARD, r.vx + 16); r.pumps++; award(r, 40, 'Pump'); meterAdd(r, 2); glowAdd(r, 1); ev(r, 'pump'); } }
    if (pu && r.vx > 60) { r.powderAcc += dt; if (r.powderAcc >= 0.5) { r.powderAcc = 0; award(r, 15, 'Pudder'); meterAdd(r, 1.5); chainUp(r, 0); ev(r, 'powder'); } }
  }
  finishStep(r, T, dt, px0);
}
function finishStep(r, T, dt, px0) {
  if (px0 === undefined) px0 = r.x - r.vx * dt;
  const sled = T.sled;
  r.topV = Math.max(r.topV, r.vx);
  r.distAcc = (r.distAcc || 0) + (r.x - px0); if (r.distAcc >= 60) { r.distAcc -= 60; award(r, 4, ''); }
  // Bomb Hill: fartsbonus og bomb-sone
  if (T.def.bomb && !r.air && !r.grind) {
    const bv = T.def.bombV; if (r.vx >= bv) { r.bombT += dt; r.bombAcc += dt; if (r.bombAcc >= 0.5) { r.bombAcc = 0; award(r, Math.round((r.vx - bv) * 0.6 + 20), 'Fart'); } } else { r.bombT = 0; }
    if (r.bombT >= 10) { r.bombT = 0; r.bombZones++; award(r, 2500, 'Bomb-sone'); meterAdd(r, 35); glowAdd(r, 12); ev(r, 'bombZone'); }
  }
  const hp = Math.max(0, T.gAt(r.x, r.lp) - r.y), flying = r.air || !!r.grind;
  // Kollisjon: statiske og rørlege hinder (ikkje medan du grindar)
  const smash = r.rampT > 0, safeC = r.invuln > 0 || r.shades > 0;
  while (r.oi < T.obs.length && T.obs[r.oi].xe < r.x - 20) r.oi++;
  if (!r.grind) for (let i = r.oi; i < T.obs.length; i++) {
    const o = T.obs[i]; if (o.x > r.x + 20) break;
    if (r.hit[i]) continue;
    const ox = o.mover ? o.x + o.osc + o.osc * Math.sin(o.ph + r.t * 1.7) : o.x;
    if (r.x < ox - K.HALF || r.x > ox + o.w + K.HALF) continue;
    if (!occupies(r.lp, o.lane)) continue;
    if (hp >= o.h) { if (hp - o.h <= 9 && o.d.low && !r.nearSeen[i]) { r.nearSeen[i] = 1; near(r, 'over'); } continue; }
    if (smash && o.d.small) { r.hit[i] = 1; r.smashed++; award(r, 50, 'Smell'); meterAdd(r, 0); ev(r, 'smash', { k: o.k, x: o.x }); ev(r, 'shake', { a: 2 }); continue; }
    if (safeC) continue;
    r.hit[i] = 1;
    if (o.d.soft) { r.vx *= 0.55; r.energy -= 4; ev(r, 'drift'); ev(r, 'shake', { a: 1 }); if (r.energy <= 0) { r.energy = 0; r.dead = true; ev(r, 'dead'); } chainUp(r, 0); continue; }
    crash(r, o.k, o.d.dmg);
  }
  // Pickups
  const mag = r.fx.magnet > 0;
  while (r.pi < T.picks.length && T.picks[r.pi].x < r.x - 14 - (mag ? 100 : 0)) r.pi++;
  for (let i = r.pi; i < T.picks.length; i++) {
    const p = T.picks[i]; if (p.x > r.x + 14 + (mag ? 100 : 0)) break; if (r.got[i]) continue;
    const special = p.k === 'port' || p.k === 'snarveg';
    if (!special) {
      const pull = mag && r.kind !== 'rival' && Math.abs(r.lp - p.lane) <= 1.6 && Math.abs(p.x - r.x) <= 100;
      if (!pull) { if (!occupies(r.lp, p.lane)) continue; if (flying ? Math.abs(hp - p.dy) > 20 : p.dy > 16) continue; if (Math.abs(p.x - r.x) > 14) continue; }
    } else if (!occupies(r.lp, p.lane) || Math.abs(p.x - r.x) > 14) continue;
    r.got[i] = 1; r.pickCount[p.k] = (r.pickCount[p.k] || 0) + 1;
    if (p.k === 'lunsj') { r.energy = Math.min(100, r.energy + 25); award(r, 100, 'Fjellmat'); }
    else if (p.k === 'briller') { r.shades = 5; award(r, 100, 'Briller'); }
    else if (p.k === 'voks') { r.wax = 6; award(r, 100, 'Voks'); }
    else if (p.k === 'termos') { meterAdd(r, 40); award(r, 100, 'Termos'); }
    else if (p.k === 'gullstav') { r.gold++; award(r, 2000, 'Gullstav'); meterAdd(r, 25); }
    else if (p.k === 'snarveg') { r.shortcuts++; r.timeLeft += 4; award(r, 500, 'Snarveg'); chainUp(r); meterAdd(r, 10); }
    else if (p.k === 'port') { award(r, 300, 'Port'); chainUp(r); meterAdd(r, 4); }
    else if (BOOST_BY[p.k]) { addBoost(r, p.k); award(r, 150, BOOST_BY[p.k].n); }
    ev(r, 'pick', { k: p.k, x: p.x });
  }
  // Sjekkpunkt
  if (r.cp < T.cps.length && r.x >= T.cps[r.cp]) { r.cpX = T.cps[r.cp]; r.cp++; r.timeLeft += T.cpBonus; award(r, 250, 'Sjekkpunkt'); chainUp(r); ev(r, 'checkpoint', { bonus: T.cpBonus, i: r.cp }); ev(r, 'flash', { c: '#ffffff' }); }
  // Trakkemaskin
  if (T.chase && r.groomerX != null) {
    if (r.groomerStop > 0) r.groomerStop -= dt; else r.groomerX += T.chase.v * dt;
    if (r.groomerX >= r.x - 12 && r.stun <= 0 && r.invuln <= 0) { r.caught++; r.groomerStop = 1.8; r.groomerX = r.x - 240; crash(r, 'trakk', 30); r.vx = Math.max(r.vx, 150); }
    else if (r.groomerX >= r.x - 12) r.groomerX = r.x - 40;
  }
  if (r.kind === 'player' && r.t >= r.nextGhost) { r.nextGhost += 0.1; r.ghost.push(Math.round(r.x), Math.round(r.y), FLAGS(r)); }
  if (r.x >= T.len && !r.done) { r.done = 'finish'; r.finishT = r.t; const tb = Math.round(Math.max(0, r.timeLeft) * 30); r.score += tb; r.timeBonus = tb; ev(r, 'finish', { tb }); }
  else if (r.timeLeft <= 0 && !r.done) { r.timeLeft = 0; r.done = 'timeout'; ev(r, 'timeout'); }
  if (!isFinite(r.x) || !isFinite(r.y) || !isFinite(r.vx) || !isFinite(r.score)) throw new Error('NaN i kjerna');
  void sled;
}
// Luftmålar: tid att til landing (ballistisk) og predikert landingspunkt
export function airRemain(r) {
  const T = r.T; let x = r.x, y = r.y, vy = r.vy; const vx = r.vx;
  for (let t = 0; t < 3.5; t += 1 / 30) { vy += K.G / 30; x += vx / 30; y += vy / 30; if (y >= T.gAt(x, r.lp) && vy > 0) return { t: t + 1 / 30, x, y }; }
  return { t: 3.5, x, y };
}
export const moveTime = (r) => { let t = 0; for (let i = r.mvI; i < r.mv.length; i++) t += r.mv[i].dur - r.mv[i].t; return t; };

function popMul(r) { return 1 + (r.perks.pop || 0); }   // luftpute gjeld kicker-hopp (leppa), ikkje vanlege hopp over småhinder

const dec = (v, dt) => (v - dt < 1e-9 ? 0 : v - dt);
// ---------- Radplanlegging (delt av robot, assistanse og rival) ----------
// Finn rad for neste port ved dynamisk programmering over dei neste portane (N rader); returnerer {lane, gate, gs, path}
export function planLane(r, rangePx = 1100) {
  const T = r.T, nl = T.nl, gs = []; const vE = Math.max(120, r.vx);
  for (let i = r.gi || 0; i < T.gates.length; i++) { const g = T.gates[i]; if (g.xe < r.x - 8) { r.gi = i + 1; continue; } if (g.x > r.x + rangePx) break; gs.push(g); if (gs.length >= 5) break; }
  const LT = T.sled ? K.LT_SLED : K.LT_UP, INF = 1e9;
  if (!gs.length) return { lane: r.laneTo, gate: null, gs };
  const cost = new Array(nl).fill(INF), from = gs.map(() => new Array(nl).fill(-1));
  const need = (dist, steps) => dist / vE >= steps * (LT + 0.14);
  for (let l = 0; l < nl; l++) { const g = gs[0]; if (g.mask & (1 << l) && !g.low) continue; const steps = Math.abs(l - r.laneTo); if (steps === 0 || need(g.x - r.x, steps) || (g.x - r.x) < 0) cost[l] = steps * 1 + (l === T.mid ? 0 : 0.1); else cost[l] = steps * 1 + 6; }
  const pc = (g, l) => { let c = T.powder[l].length && (T.isPowder(l, g.x) || T.isPowder(l, g.xe + 200)) ? 0.9 : 0; for (let i = 0; i < T.picks.length; i++) { const p = T.picks[i]; if (p.x < g.x - 160) continue; if (p.x > g.xe + 160) break; if (p.lane === l && p.k !== 'port' && !r.got[i]) c -= p.k === 'gullstav' ? 1.2 : p.dy > 20 ? 0 : 0.35; else if (p.lane === l && p.k === 'port') c -= 0.8; } return c; };
  const costs = [cost.map((c, l) => c + pc(gs[0], l))];
  for (let i = 1; i < gs.length; i++) {
    const g = gs[i], pg = gs[i - 1], nc = new Array(nl).fill(INF), dist = g.x - pg.xe;
    for (let l = 0; l < nl; l++) { if (g.mask & (1 << l) && !g.low) continue; for (let pl = 0; pl < nl; pl++) { if (costs[i - 1][pl] >= INF) continue; const steps = Math.abs(l - pl); const c = costs[i - 1][pl] + steps * 0.8 + (need(dist, steps) ? 0 : 50) + pc(g, l); if (c < nc[l]) { nc[l] = c; from[i][l] = pl; } } }
    costs.push(nc);
  }
  const li = gs.length - 1; let best = 0; for (let l = 1; l < nl; l++) if (costs[li][l] < costs[li][best]) best = l;
  const path = []; let l = best; for (let i = gs.length - 1; i >= 0; i--) { path[i] = l; l = i > 0 ? from[i][l] : l; if (l < 0) l = 0; }
  return { lane: path[0], gate: gs[0], gs, path };
}
// ======================= ROBOT (attract, rival, assistanse, testar) =======================
// skill 1 = feilfri robot (brukt til å bevise at alle strekk er mogleg å fullføre); lågare skill = menneskeleg slurv.
// Robotar produserer dei same handlingane som knappar og tastatur (newAction-format).
const resetAct = (A) => { A.rad = 0; A.tuck = false; A.hopp = false; A.hoppHold = false; A.lean = 0; A.trick.back = A.trick.front = A.trick.spin = A.trick.grab = false; A.rampage = false; A.boost = false; return A; };
function hopLand(r, rl) {
  const T = r.T, tol = 8 * r.diff.zone; let x = r.x, y = r.y, vx = r.vx, vy = -(K.JUMP + 0.08 * vx) * (1 + (r.perks.pop || 0)); const h = 1 / 60; let hpPrev = T.gAt(x, r.lp) - y;
  for (let t = 0; t < 2; t += h) { vy += K.G * h; vx *= 1 - 0.04 * h; x += vx * h; y += vy * h; const g = T.gAt(x, r.lp), hp = g - y, rh = railH(rl, x); if (x > rl.x - 4 && x < rl.xe - 24 && vy > -60 && hp <= rh + tol && hpPrev >= rh - tol) return x; if (y >= g && vy > 0) return null; hpPrev = hp; }
  return null;
}
function botGrind(r, A, opt) {
  const g = r.grind, b = r.bot; const d = railDist(g, g.t, r);
  A.lean = clamp(-(g.b * 3 + d / 2.2), -1, 1);
  if (opt.tricks !== false && g.t > 0.5) { const ph = (g.t * 60 | 0) % 54; A.trick.grab = ph < 4; }
  void b; return A;
}
const NEXTMOVE = ['B', 'F', 'S', 'B'];
export function botAlpine(r, opt = {}) {
  const T = r.T, skill = opt.skill == null ? 1 : opt.skill;
  const b = r.bot || (r.bot = { rng: mulberry32(hash32(T.seed, r.kind, T.id, 'bot')), errGate: -1, err: false, A: newAction() });
  const A = resetAct(b.A);
  if (r.stun > 0 || r.dead || r.done) return A;
  if (r.grind) return botGrind(r, A, opt);
  const sled = T.sled;
  const p = planLane(r, 1250), g = p.gate; let lane = p.lane;
  if (g && b.errGate !== g.id) { b.errGate = g.id; b.err = skill < 1 && b.rng() < (1 - skill) * 0.7; }
  if (b.err && g && g.x - r.x < 260) lane = r.laneTo;
  // Rail: gå til rail-rada når me er i det hinderfrie området, og hopp slik at landinga treffer skinna
  let rail = null;
  if (!sled && opt.rails !== false && skill >= 0.5 && !r.air) {
    while (r.ri < T.rails.length && T.rails[r.ri].xe < r.x - 10) r.ri++;
    for (let i = r.ri; i < T.rails.length; i++) { const rl = T.rails[i]; if (rl.za - 20 > r.x) break; if (rl.xe > r.x + 60 && (!g || g.x > rl.za || g.xe < r.x)) { rail = rl; break; } }
    if (rail && (r.railSkip === rail.id && r.t < r.railSkipT)) rail = null;
    if (rail) lane = rail.lane;
  }
  // Drops: vel stup-rad eller rundt etter terningkast per drop (deterministisk)
  if (!sled && !rail) for (let i = r.di; i < T.drops.length; i++) { const d = T.drops[i]; if (d.xa - 500 > r.x) break; if (d.xd < r.x) continue; const wantCliff = hash32(T.seed, d.id, 'drop') % 2 === 0, w = T.laneW(d, r.laneTo); let tgt = null; if (wantCliff && w < 0.5) { for (let l = 0; l < T.nl; l++) if ((d.mask >> l) & 1) { tgt = l; break; } } else if (!wantCliff && w > 0.5) { for (let l = 0; l < T.nl; l++) if (!((d.mask >> l) & 1)) { tgt = l; if (l >= r.laneTo) break; } } if (tgt != null && !g) lane = tgt; break; }
  if (!r.air && r.laneP >= 1 && lane !== r.laneTo) {
    const dir = Math.sign(lane - r.laneTo), dest = r.laneTo + dir;
    const cur = T.gates.find((gg) => r.x >= gg.x - 12 && r.x <= gg.xe + 10);
    if (!(cur && !cur.low && (cur.mask & (1 << dest)))) A.rad = dir;
  }
  const dist = g ? g.x - r.x : 9999;
  if (!sled) {
    const lanesToGo = Math.abs(lane - r.laneTo) > 0;
    A.tuck = !lanesToGo && !(g && !g.low && dist < r.vx * 0.9 + 60 && (g.mask & (1 << r.laneTo))) && !r.pow && !(g && g.low && dist < r.vx * 0.6);
    if (r.air) A.tuck = false;
    if (g && g.low && !r.air && r.vx > 40) { const cx = (g.x + g.xe) / 2, tc = (cx - r.x) / r.vx; if (tc <= 0.33 && tc > -0.05 && !(skill < 1 && b.err)) A.hopp = true; }
    const lip = T.lips[r.li];
    if (lip && !r.air && (lip.lane == null || Math.round(r.lp) === lip.lane) && lip.x - r.x < r.vx * 0.075 && lip.x - r.x > 0) { A.hopp = true; A.hoppHold = true; }
    if (rail && !r.air && r.laneP >= 1 && Math.abs(r.lp - rail.lane) < 0.25 && r.stun <= 0) { A.tuck = false; const xl = hopLand(r, rail); if (xl != null && xl >= rail.x + 30) A.hopp = true; }
    if (r.air && opt.tricks !== false) {
      const rem = airRemain(r), left = moveTime(r);
      if (r.mv.length < 3 && rem.t > 0.7) {
        let k = NEXTMOVE[(b.rng() * 4) | 0]; const last = r.mv[r.mv.length - 1]; if (k === 'S' && last && last.k === 'S') k = 'B';
        if (left + MOVES[k].dur + 0.12 <= rem.t) { if (k === 'B') A.trick.back = true; else if (k === 'F') A.trick.front = true; else A.trick.spin = true; }
      }
      if (rem.t > 0.3 && r.grabT < 0.3) A.trick.grab = true;
      // landingsvinkel: lene mot skråninga når det ikkje er nye triks å starte
      if (!(A.trick.back || A.trick.front || A.trick.spin) && rem.t < 0.7) { const e = Math.atan2(r.vy, Math.max(1, r.vx)) - Math.atan(T.sAt(rem.x)); A.lean = clamp(-e / 0.36, -1, 1); }
    }
    if (opt.rampage !== false && r.meter >= 100 && r.rampT <= 0 && r.x < T.len - 1600) A.rampage = true;
    if (opt.boost !== false && r.kind === 'player' && r.slot && !r.air && r.t > 2) A.boost = true;
  }
  return A;
}
export function botClimb(c, opt = {}) {
  const skill = opt.skill == null ? 1 : opt.skill;
  const b = c.bot || (c.bot = { rng: mulberry32(hash32(c.id, c.level, 'cb')), next: CLIMB.BEAT, side: 'L' });
  const inp = {};
  if (c.t >= b.next) {
    inp.tapSide = b.side; b.side = b.side === 'L' ? 'R' : 'L';
    const iv = opt.interval || CLIMB.BEAT; const jit = (1 - skill) * 0.12 * (b.rng() * 2 - 1);
    b.next += iv + jit; if (opt.stopAfter != null && c.taps + 1 >= opt.stopAfter) b.next = 1e9;
  }
  return inp;
}
export function botBonus(bn) {
  const inp = {};
  if (bn.bk === 'tarn') { for (const it of bn.items) if (!it.res && bn.t >= it.t - 0.28 && bn.t < it.t) { inp.jump = true; break; } return inp; }
  let best = null; for (const it of bn.items) if (!it.res && !it.got && it.t >= bn.t - 0.05 && it.k !== 'stein') { best = it; break; }
  inp.lane = best ? best.lane : 1; return inp;
}
// Éin-knapps-assistanse: automatisk radval; spelaren styrer berre hopp (trykk) og tuck (hald).
export function assistLane(r) {
  const inp = { laneMove: 0 }; if (r.stun > 0 || r.air || r.grind || r.laneP < 1) return inp;
  const p = planLane(r, 900); const lane = p.lane;
  if (lane !== r.laneTo) { const dir = Math.sign(lane - r.laneTo), dest = r.laneTo + dir; const cur = r.T.gates.find((gg) => r.x >= gg.x - 12 && r.x <= gg.xe + 10); if (!(cur && !cur.low && (cur.mask & (1 << dest)))) inp.laneMove = dir; }
  return inp;
}
// ======================= MODUSAR (motbakke, bonusrundar, heis, buss) =======================
// Rindabotn Rampage – motbakke (tapping), bonusrundar og automatiske turar (heis, buss). Reint og deterministisk.
// ---------- Motbakke ----------
export const CLIMB = { N: 16, BEAT: 0.3125, STALL: 0.9, SLIP: 0.18, MAXT: 45, GAIN: { perfect: 1, good: 0.85, ok: 0.6, poor: 0.35 } };
export function newClimb(def, seed, level = 0, o = {}) {
  const D = diffFor(level);
  return { kind: 'climb', id: def.id, def, level, t: 0, p: 0, taps: 0, last: null, lastSide: null, streak: 0, bestStreak: 0, perfects: 0, goods: 0, oks: 0, poors: 0, same: 0, slips: 0, slipT: 0,
    done: null, doneT: null, score: 0, win: Math.max(0.03, D.climbWin - (o.perks && o.perks.climb || 0)), sideless: !!o.sideless, events: [], lapse: def.lapse, chainAdds: 0, judge: null, flash: 0 };
}
export function stepClimb(c, inp, dt = 1 / 60) {
  if (c.done) return;
  c.t += dt; c.flash = Math.max(0, c.flash - dt);
  const side = inp && inp.tapSide;
  if (side) {
    const d = c.last == null ? null : c.t - c.last;
    let q = 'perfect', gain = 1;
    if (d != null && d < 1.3) { const e = Math.abs(d - CLIMB.BEAT); q = e <= c.win ? 'perfect' : e <= 0.14 ? 'good' : e <= 0.25 ? 'ok' : 'poor'; gain = CLIMB.GAIN[q]; }
    const same = !c.sideless && c.lastSide === side;
    if (same) { gain *= 0.4; q = 'same'; c.same++; c.streak = 0; } else if (q === 'perfect') { c.perfects++; c.streak++; c.bestStreak = Math.max(c.bestStreak, c.streak); if (c.streak % 4 === 0) { c.chainAdds++; c.events.push({ type: 'chain' }); } } else { if (q === 'good') c.goods++; else if (q === 'ok') c.oks++; else c.poors++; c.streak = 0; }
    c.p = Math.min(1, c.p + gain / CLIMB.N); c.taps++; c.last = c.t; c.lastSide = side; c.judge = q; c.flash = 0.25;
    if (q === 'perfect') c.score += 25 + c.streak * 3;
    c.events.push({ type: 'tap', q, side });
  }
  if (c.last != null && c.t - c.last > CLIMB.STALL && c.p > 0) { c.p = Math.max(0, c.p - CLIMB.SLIP * dt); c.streak = 0; c.slipT += dt; if (c.slipT > 0.25) { c.slipT = 0; c.slips++; c.events.push({ type: 'slip' }); } }
  if (c.p >= 1 - 1e-9) { c.done = 'finish'; c.doneT = c.t; c.score += Math.max(0, Math.round((14 - c.t) * 60)); c.events.push({ type: 'finish' }); }
  else if (c.t >= CLIMB.MAXT) { c.p = 1; c.done = 'finish'; c.doneT = c.t; c.events.push({ type: 'finish', forced: true }); }
}
export const climbPerfectAll = (c) => c.taps === CLIMB.N && c.perfects === CLIMB.N;

// ---------- Bonusrundar (10–15 s, hoppbare) ----------
export const LETTERS = 'RAMPAGE';
export function newBonus(def, seed, level = 0, o = {}) {
  const R = mulberry32(hash32(seed, def.id, 'B')), D = diffFor(level), dur = def.dur, kind = def.kind, items = [];
  if (kind === 'lunsj') {
    let t = 1.3, lane = 1; while (t < dur - 1.3) { const nl = clamp(lane + Math.floor(R() * 3) - 1, 0, 2); const trap = R() < 0.12 && nl !== lane; items.push({ t, lane: nl, k: trap ? 'stein' : 'lunsj', got: false }); t += 0.26 * Math.abs(nl - lane) + 0.3 + R() * 0.12 - 0.01 * Math.min(D.L, 5); lane = nl; }
  } else if (kind === 'tarn') {
    const beat = Math.max(0.64, 0.82 - 0.03 * D.L); for (let t = 2.0, k = 0; t < dur - 0.6; t += beat, k++) items.push({ t, lane: 1, k: 'tarn', got: false, res: null });
  } else {
    let t = 1.6, lane = 1; for (let k = 0; k < 7; k++) { const nl = clamp(lane + Math.floor(R() * 3) - 1, 0, 2); items.push({ t, lane: nl, k: LETTERS[k], got: false }); t += 0.5 * Math.abs(nl - lane) + 0.9 + R() * 0.25; lane = nl; }
    // tøm for sein tid
    const maxT = dur - 0.8; if (items[6].t > maxT) { const sc = (maxT - 1.6) / (items[6].t - 1.6); items.forEach((it) => { it.t = 1.6 + (it.t - 1.6) * sc; }); }
  }
  return { kind: 'bonus', bk: kind, id: def.id, def, t: 0, dur, items, lp: 1, laneTarget: 1, air: false, airStart: -9, score: 0, got: 0, miss: 0, streak: 0, perfects: 0, done: null, events: [], letters: [], skippable: true, all: false, sideless: !!o.sideless };
}
const AIR = 0.56;
export function stepBonus(b, inp, dt = 1 / 60) {
  if (b.done) return;
  b.t += dt;
  if (inp) { if (inp.laneMove) b.laneTarget = clamp(b.laneTarget + inp.laneMove, 0, 2); if (inp.lane != null) b.laneTarget = clamp(inp.lane, 0, 2); }
  b.lp += clamp(b.laneTarget - b.lp, -9 * dt, 9 * dt);
  if (b.bk === 'tarn') {
    if (inp && inp.jump && !b.air && b.t - b.airStart > AIR + 0.12) { b.air = true; b.airStart = b.t; b.events.push({ type: 'jump' }); }
    if (b.air && b.t - b.airStart > AIR) b.air = false;
  }
  for (const it of b.items) {
    if (it.got || it.res) continue;
    if (b.t < it.t) continue;
    if (b.bk === 'tarn') {
      const a = b.airStart; const ok = b.air || (b.t - a <= AIR + 0.02);
      const clear = a <= it.t - 0.04 && a + AIR >= it.t + 0.04 && b.t - a >= 0;
      if (clear && ok) { const perfect = Math.abs(it.t - (a + AIR / 2)) <= 0.07; it.res = perfect ? 'perfect' : 'ok'; b.got++; b.streak++; if (perfect) b.perfects++; b.score += (perfect ? 250 : 150) * Math.min(4, 1 + Math.floor(b.streak / 3)); b.events.push({ type: perfect ? 'perfect' : 'good' }); }
      else { it.res = 'bonk'; b.miss++; b.streak = 0; b.events.push({ type: 'bonk' }); }
      continue;
    }
    if (Math.abs(b.lp - it.lane) < 0.65) {
      it.got = true;
      if (it.k === 'stein') { b.miss++; b.score = Math.max(0, b.score - 50); b.streak = 0; b.events.push({ type: 'bonk' }); }
      else { b.got++; b.streak++; b.score += (b.bk === 'lunsj' ? 100 : 200) * (b.bk === 'lunsj' ? Math.min(4, 1 + Math.floor(b.streak / 5)) : 1); if (b.bk === 'pudder') b.letters.push(it.k); b.events.push({ type: 'good', k: it.k }); }
    } else { it.res = 'miss'; if (it.k !== 'stein') { b.miss++; b.streak = 0; } }
  }
  if (b.t >= b.dur) {
    b.done = 'finish';
    if (b.bk === 'pudder' && b.letters.length === 7) { b.all = true; b.score += 2500; }
    if (b.bk === 'tarn' && b.got === b.items.length) b.all = true;
    b.events.push({ type: 'finish' });
  }
}
// ---------- Heis og skibuss: går av seg sjølv ----------
export function newRide(def, seed, o = {}) {
  const R = mulberry32(hash32(seed, def.id, 'R'));
  return { kind: def.type, id: def.id, def, t: 0, dur: def.dur, done: null, skipT: -1, line: Math.floor(R() * 8), line2: Math.floor(R() * 8), canSkip: !!o.canSkip, events: [], progress: 0 };
}
export function stepRide(r, inp, dt = 1 / 60) {
  if (r.done) return;
  r.t += dt;
  if (r.skipT < 0 && r.canSkip && inp && inp.skip && r.t > 0.25) { r.skipT = r.t; r.events.push({ type: 'skip' }); }
  r.progress = r.skipT >= 0 ? 1 : clamp(r.t / r.dur, 0, 1);
  if (r.skipT >= 0 ? r.t >= r.skipT + 0.35 : r.t >= r.dur) { r.done = 'finish'; r.events.push({ type: 'finish' }); }
}


// ======================= GJENG, KOMMENTARAR, DOMMARKORT OG REPLAY (rein logikk; eigne straumar, ingen verknad på fysikken) =======================
export const MATE_BY = Object.fromEntries(MATES.map((m) => [m.id, m]));
// Følgjarar: bufferer sporet ditt og følgjer med forseinking. Dei påverkar ikkje fysikken din og kan ikkje krasje med deg.
export class Gang {
  constructor(seed = 1) { this.rng = mulberry32(hash32(seed, 'gang')); this.N = 240; this.buf = new Float32Array(this.N * 6); this.head = 0; this.count = 0; this.f = []; this.t = 0; }
  reset(ids) { this.count = 0; this.head = 0; this.f = ids.map((id, i) => ({ id, i, lag: 0, tumble: 0, joinT: 0 })); }
  sync(run) { while (this.f.length < run.mateIds.length) { const i = this.f.length; this.f.push({ id: run.mateIds[i], i, lag: 0, tumble: 0, joinT: this.t }); } }
  update(run, dt, ev) {
    this.t += dt; const b = this.buf, k = this.head * 6; b[k] = run.x; b[k + 1] = run.y; b[k + 2] = run.lp; b[k + 3] = run.air || run.grind ? 1 : 0; b[k + 4] = run.rotF + run.spinA * 0.5; b[k + 5] = run.stun > 0 ? 1 : 0;
    this.head = (this.head + 1) % this.N; this.count = Math.min(this.N, this.count + 1); this.sync(run);
    for (const e of ev || []) if (e.type === 'gangLag') for (const f of this.f) f.lag = 0.5 + 0.4 * this.rng();
    for (const f of this.f) { f.lag = Math.max(0, f.lag - dt * 0.35); f.tumble = Math.max(0, f.tumble - dt); }
    for (let i = 0; i < this.f.length; i++) for (let j = i + 1; j < this.f.length; j++) { const a = this.pose(i), c = this.pose(j); if (a && c && !a.air && !c.air && Math.abs(a.x - c.x) < 16 && Math.abs(a.lp - c.lp) < 0.4 && this.rng() < 0.004) { this.f[i].tumble = this.f[j].tumble = 1.1; } }
  }
  pose(i) {
    const f = this.f[i]; if (!f || this.count < 2) return null; const delay = 0.32 * (i + 1) + f.lag * (i + 1) * 0.6, n = Math.min(this.count - 1, Math.round(delay * 60)), idx = (this.head - 1 - n + this.N * 2) % this.N, k = idx * 6, b = this.buf;
    return { x: b[k] - 0, y: b[k + 1], lp: b[k + 2] + (i % 2 ? 0.28 : -0.28) * (i + 1 > 2 ? 1 : 0.8), air: !!b[k + 3], rot: b[k + 4], stun: !!b[k + 5] || f.tumble > 0, tumble: f.tumble, id: f.id, i };
  }
}
// Kommentarar: maks 1 setning og 48 teikn, maks 2 bobler, minst 2,5 s mellom replikkar frå same trigger, ingen gjentak innan N replikkar. Eigen RNG-straum.
const CAT_OF = { bigAir: 'bigair', railFull: 'rail', balance: 'rail', land: 'perfekt', bail: 'bail', railFall: 'bail', near: 'naer', combo: 'kombo', rampageStart: 'rampage', boost: 'boost', mate: 'nykompis', bombZone: 'bomb', dropLand: 'drop', crash: 'krasj' };
export class Talk {
  constructor(seed = 1, mode = 'full') { this.rng = mulberry32(hash32(seed, 'talk')); this.mode = mode; this.recent = []; this.last = {}; this.active = []; this.pending = []; this.rr = 0; this.N = 14; this.lastAny = -9; }
  setMode(m) { this.mode = m; }
  pick(arr) { const ok = arr.filter((l) => !this.recent.includes(l.t)); const pool = ok.length ? ok : arr; const l = pool[Math.floor(this.rng() * pool.length) % pool.length]; this.recent.push(l.t); if (this.recent.length > this.N) this.recent.shift(); return l; }
  speaker(ids) { const id = ids[this.rr++ % ids.length]; return MATE_BY[id]; }
  expire(now) { this.active = this.active.filter((b) => now - b.t0 < b.life); }
  // Hent boblar for hending e. ids = namn på kompisane i gjengen. Gjev liste (ev. tom).
  onEvent(e, now, ids) {
    if (this.mode === 'off' || !ids.length) return [];
    this.expire(now); let cat = CAT_OF[e.type]; if (!cat) return [];
    if (e.type === 'land' && e.q !== 'perfect') return []; if (e.type === 'combo' && e.mult < 4) return []; if (e.type === 'boost' && false) return [];
    if (e.type === 'rampageStart' && e.mini) return [];
    const minGap = this.mode === 'lite' ? 7 : 2.5, ll = this.last[cat]; if (ll != null && now - ll < minGap) return [];
    if (this.mode === 'lite' && now - this.lastAny < 4) return [];
    if (this.active.length >= 2) return [];
    this.last[cat] = now; this.lastAny = now; const out = [];
    const wantPair = this.mode === 'full' && ids.length >= 2 && PAIRS[cat] && this.rng() < 0.28;
    if (wantPair) {
      const cand = PAIRS[cat].filter((p) => p.every((l) => !this.recent.includes(l.t))); const pr = cand.length ? cand[Math.floor(this.rng() * cand.length)] : null; if (pr) {
        for (const l of pr) { this.recent.push(l.t); if (this.recent.length > this.N) this.recent.shift(); }
        pr.forEach((l, k) => { const m = MATE_BY[ids[(this.rr + k) % ids.length]]; this.pending.push({ at: now + k * 1.5, line: l, mate: m, cat }); }); this.rr += pr.length;
        return this.flush(now);
      }
    }
    const l = this.pick(CREW[cat]), m = this.speaker(ids); const b = { str: l.t, line: l, mate: m, t0: now, life: 2.4, cat }; this.active.push(b); out.push(b);
    return out;
  }
  flush(now) { const out = []; this.expire(now); const rest = []; for (const p of this.pending) { if (p.at <= now && this.active.length < 2) { const b = { str: p.line.t, line: p.line, mate: p.mate, t0: now, life: 2.2, cat: p.cat, pair: true }; this.active.push(b); out.push(b); } else if (p.at > now - 3) rest.push(p); } this.pending = rest; return out; }
}
// ---------- Dommarkort (A4): same inndata gir same score. Alle kriterium 0–100. ----------
export function judgeCard(r) {
  const land = r.landQ.perfect + r.landQ.ok + r.landQ.hard + r.landQ.bail, avgAir = r.airSum / Math.max(1, land);
  const amp = Math.round(100 * clamp(0.6 * r.maxAir / 1.8 + 0.4 * avgAir / 0.8, 0, 1));
  const vans = Math.round(100 * (1 - Math.exp(-r.diffSum / 150)));
  const qual = (r.landQ.perfect + 0.7 * r.landQ.ok + 0.35 * r.landQ.hard) / Math.max(1, land);
  const utf = Math.round(100 * clamp(qual * (1 - 0.06 * r.railFalls) * (land ? 1 : 0.4) + 0.05 * Math.min(1, r.perfBal / 3), 0, 1));
  const ids = Object.keys(r.tl), tot = ids.reduce((a, k) => a + r.tl[k].c, 0);
  const vari = Math.round(100 * clamp(ids.length / Math.max(3, Math.min(8, tot)) * (ids.length >= 3 ? 1 : ids.length / 3), 0, 1));
  const flow = Math.round(100 * clamp(r.flowT / Math.max(1, r.t), 0, 1));
  return { amp, vans, utf, vari, flow, avg: Math.round((amp + vans + utf + vari + flow) / 5) };
}
export function judgeLines(card, seed) {
  const R_ = mulberry32(hash32(seed, 'judge')), out = [];
  for (const k of ['amp', 'vans', 'utf', 'vari', 'flow']) { const v = card[k], tier = v >= 70 ? 'hi' : v >= 40 ? 'mid' : 'lo', arr = JUDGE[k][tier]; out.push({ k, v, line: arr[Math.floor(R_() * arr.length)] }); }
  return out;
}
// ---------- Replay (B1): inndata-logg er nok fordi spelet er deterministisk ----------
export function makeReplay(run, o) {
  if (!run.log || run.respawns > 0) return null;
  const b = run.bestTrick; if (!b) return null;
  return { v: 1, id: o.id, seed: o.seed, level: o.level, shortcuts: o.shortcuts, diff: o.diff, perks: o.perks || {}, trickIds: o.trickIds, assist: !!o.assist, meter: o.meter || 0, mateIds: o.mateIds || [], glow: o.glow || 0, slot: o.slot || null, rle: run.log.rle.slice(), steps: run.tick, trick: { n: b.n, pts: b.pts, t0: Math.max(0, b.t0 - 1.2), t1: b.t1 + 1.2 }, score: run.score };
}
export class Replayer {
  constructor(rp) {
    const def = STAGES[rp.id], T = makeTerrain(def, rp.seed, rp.level, { shortcuts: rp.shortcuts, diff: rp.diff }), ids = new Set(rp.trickIds);
    this.rp = rp; this.T = T; this.def = def; this.A = newAction(); this.i = 0; this.c = 0; this.end = false;
    this.run = newRun(T, { perks: rp.perks, trickOK: (d) => !d.need || ids.has(d.id), assist: rp.assist, meter: rp.meter, mateIds: rp.mateIds, glow: rp.glow, slot: rp.slot });
  }
  // Eitt steg. Gjev false når loggen er slutt eller løpet er ferdig.
  step() {
    const rp = this.rp, r = this.run; if (this.end || r.done || r.dead) { this.end = true; return false; }
    while (this.i < rp.rle.length && this.c >= rp.rle[this.i + 1]) { this.i += 2; this.c = 0; }
    if (this.i >= rp.rle.length) { this.end = true; return false; }
    unpackAct(rp.rle[this.i], this.A); this.c++; stepRun(r, this.A, 1 / 60); return true;
  }
}
export function replayRun(rp, until = Infinity, onStep = null) { const p = new Replayer(rp); while (p.run.t < until && p.step()) { if (onStep) onStep(p.run); p.run.events.length = 0; } return p.run; }
// ======================= ØKT (rute, energi, fortsett, karakter, rival, spøkelse) =======================
// Rindabotn Rampage – økt: rute, overgangar, energi/fortsett, karakter, rival, spøkelse og poengsum. Rein logikk utan DOM.

export const gradeOf = (ratio, flawless, under) => (ratio >= 1.3 ? (flawless && under && ratio >= 1.5 ? 'S+' : 'S') : ratio >= 0.95 ? 'A' : ratio >= 0.65 ? 'B' : ratio >= 0.35 ? 'C' : 'D');
export const medalOf = (ratio) => (ratio >= 1.3 ? 3 : ratio >= 0.95 ? 2 : ratio >= 0.55 ? 1 : 0);
export const GRADES = ['D', 'C', 'B', 'A', 'S', 'S+'];
export const isDrive = (t) => t === 'alpine' || t === 'sled';

export class Session {
  constructor(o = {}) {
    this.mode = o.mode || 'round'; this.seed = (o.seed >>> 0) || 1; this.level = o.level || 0;
    this.route = o.route || (this.mode === 'round' ? ROUTE.slice() : [o.stage || 'holen']);
    this.prog = o.prog || defaultProgress(); this.set = o.settings || {}; this.ghosts = o.ghosts || {};
    this.autoAdvance = !!o.autoAdvance; this.maxLevel = o.maxLevel == null ? 0 : o.maxLevel; this.branchPick = o.branchPick; this.skillBot = o.bot == null ? null : o.bot; this.player = o.player || 'SPELAR';
    this.idx = 0; this.phase = 'banner'; this.t = 0; this.cur = null; this.rival = null; this.def = null; this.total = 0; this.penalty = 0; this.continues = 0;
    this.results = []; this.events = []; this.meter = 0; this.rivalStreak = 0; this.stat = { stages: 0, tricks: 0 }; this.final = null; this.roundDone = 0; this.ratios = [];
    this.diff = o.diff || 'lokal'; this.gang = { ids: (o.mateIds || []).slice(), glow: 0 }; this.slot = null; this.ua = newAction(); this.stageNo = 0; this.rivalDef = null; this.contT = 0; this.resultT = 0; this.bannerT = 0; this.rampSeen = false; this.ghostRun = null; this.over = null; this.choice = null;
    this.enter(this.route[0]);
  }
  ev(type, d) { this.events.push(d ? { type, ...d } : { type }); }
  get liveScore() { return Math.max(0, this.total + (this.cur && this.cur.score ? this.cur.score : 0) - this.penalty); }
  get node() { return this.route[this.idx]; }
  trickOK() { return (d) => trickUnlocked(d, this.prog); }
    trickIds() { return [...TRICKS, ...RAILTRICKS].filter((d) => trickUnlocked(d, this.prog)).map((d) => d.id); }
  enter(id) {
    if (id === 'BRANCH') { this.phase = 'choice'; this.choice = BRANCH.slice(); this.cur = null; this.def = null; this.ev('choice', { options: this.choice }); return; }
    const def = STAGES[id]; this.def = def; this.stageNo++; this.rival = null; this.ghostRun = null;
    const seed = hash32(this.seed, id, this.level);
    if (def.type === 'alpine' || def.type === 'sled') {
      const sc = shortcutsFor(this.prog), T = makeTerrain(def, seed, this.level, { shortcuts: sc, diff: this.diff });
      this.init = { id, seed, level: this.level, shortcuts: sc, diff: this.diff, perks: perksFor(this.prog), trickIds: this.trickIds(), assist: !!this.set.oneButton, meter: this.meter, mateIds: this.gang.ids.slice(), glow: this.gang.glow, slot: this.slot };
      this.cur = newRun(T, { perks: this.init.perks, trickOK: this.trickOK(), assist: this.init.assist, meter: this.meter, mateIds: this.gang.ids, glow: this.gang.glow, slot: this.slot, log: true });
      if (def.type === 'alpine' || def.type === 'sled') { const rd = RIVALS[(hash32(this.seed, id) + this.level) % RIVALS.length]; this.rivalDef = rd; this.rival = newRun(T, { kind: 'rival', perks: {}, trickOK: this.trickOK() }); }
      if (this.ghosts[id] && this.set.ghost !== false) this.ghostRun = this.ghosts[id];
    } else if (def.type === 'climb') this.cur = newClimb(def, seed, this.level, { perks: perksFor(this.prog), sideless: !!this.set.oneButton });
    else if (def.type === 'bonus') this.cur = newBonus(def, seed, this.level, { sideless: !!this.set.oneButton });
    else this.cur = newRide(def, seed, { canSkip: !!this.prog.seen[id] });
    this.bannerT = isDrive(def.type) ? 1.5 : def.type === 'climb' || def.type === 'bonus' ? 1.2 : 0;
    this.phase = this.bannerT > 0 ? 'banner' : 'play';
    this.ev('stageStart', { id, kind: def.type, level: this.level });
  }
  // Robot-inngang for noverande strekk (testar, attract og rival)
  autoInput(skill = 1) {
    const c = this.cur; if (!c) return {};
    if (isDrive(this.def.type)) return botAlpine(c, { skill });
    if (c.kind === 'climb') return botClimb(c, { skill });
    if (c.kind === 'bonus') return botBonus(c);
    return {};
  }
  update(dt, raw = {}) {
    this.t += dt; let inp = raw;
    if (this.skillBot != null && (this.phase === 'play')) inp = this.autoInput(this.skillBot);
    if (this.skillBot != null) { inp = { ...inp, next: true, cont: true, choose: this.branchPick == null ? (hash32(this.seed, this.level) & 1) : this.branchPick }; }
    switch (this.phase) {
      case 'banner': this.bannerT -= dt; if (inp.next || inp.skip || inp.jump || this.bannerT <= 0) this.phase = 'play'; break;
      case 'play': this.play(dt, inp); break;
      case 'continue': this.contT -= dt; if (inp.cont) this.doContinue(); else if (this.contT <= 0) this.gameOver('tid'); break;
      case 'result': this.resultT += dt; if (inp.next) this.nextQ = true; if ((this.nextQ && this.resultT > 0.5) || (this.autoAdvance && this.resultT > 0.3)) { this.nextQ = false; this.advance(); } break;
      case 'choice': if (inp.choose != null && (this.skillBot != null || raw.choose != null)) { const b = this.choice[inp.choose | 0] || this.choice[0]; this.route[this.idx] = b; this.enter(b); } break;
      case 'roundEnd': if (this.skillBot != null) { if (this.level >= this.maxLevel) this.quitRound(); else this.nextRound(); } break;
      default: break;
    }
  }
  play(dt, inp) {
    const c = this.cur, d = this.def;
    if (isDrive(d.type)) {
      let u = inp;
      if (c.assist) { const I = normAct(inp), a = assistLane(c), U = this.ua; resetUA(U); U.tuck = I.tuck; U.hopp = c.air ? false : I.hopp; U.hoppHold = I.hoppHold; U.rampage = I.rampage; U.boost = I.boost; U.rad = a.laneMove; if (c.air && I.hopp && c.mv.length < 2) { const tk = c.tick % 4; if (tk === 0) U.trick.back = true; else if (tk === 1) U.trick.spin = true; else if (tk === 2) U.trick.front = true; else U.trick.back = true; } if (c.grind) U.lean = I.lean; u = U; }
      stepRun(c, u, dt);
      if (this.rival) { const ri = botAlpine(this.rival, { skill: diffFor(this.level).rival, tricks: false, rampage: false, rails: false, boost: false }); stepRun(this.rival, ri, dt); if (this.rival.dead) respawn(this.rival); }
      for (const e of c.events) this.events.push(e); c.events.length = 0;
      if (c.dead) { if (this.continues >= CONST.MAX_CONT) this.gameOver('energi'); else { this.phase = 'continue'; this.contT = CONST.CONT_SECS; this.ev('continueStart', { n: this.continues + 1 }); } return; }
      if (c.done) this.endStage();
    } else if (c.kind === 'climb') { stepClimb(c, inp, dt); this.drain(c); if (c.done) this.endStage(); }
    else if (c.kind === 'bonus') { stepBonus(c, inp, dt); this.drain(c); if (c.done) this.endStage(); }
    else { stepRide(c, inp, dt); this.drain(c); if (c.done) { this.prog.seen[d.id] = 1; this.ev('ride', { id: d.id, kind: d.type }); this.advance(); } }
  }
  drain(c) { for (const e of c.events) this.events.push(e); c.events.length = 0; }
  doContinue() {
    this.continues++; const pen = 500 * this.continues; this.penalty += pen; respawn(this.cur); if (this.rival) { /* rival uavhengig */ }
    this.phase = 'play'; this.ev('continueUsed', { n: this.continues, pen });
  }
  gameOver(why) {
    this.phase = 'end'; this.over = why; const c = this.cur;
    if (c && isDrive(this.def.type)) this.total += c.score;
    this.finalize(false); this.ev('gameOver', { why });
  }
  endStage() {
    const c = this.cur, d = this.def; let res;
    if (isDrive(d.type)) {
      const T = c.T, ratio = c.score / T.par, flawless = c.crashes === 0 && c.done === 'finish', under = c.done === 'finish' && c.finishT <= T.est * 1.02;
      let grade = c.done === 'finish' ? gradeOf(ratio, flawless, under) : (['D', 'C'].includes(gradeOf(ratio, false, false)) ? gradeOf(ratio, false, false) : 'C');
      let medal = c.done === 'finish' ? medalOf(ratio) : Math.min(1, medalOf(ratio));
      if (c.done === 'finish' && grade === 'S+') medal = 3;
      // Rival: slå rivalen for bonus (finn finishtid; er rivalen ikkje ferdig, vinn spelaren om han finishar)
      let beatRival = false, rivalBonus = 0;
      if (this.rival) { const rf = this.rival.finishT; beatRival = c.done === 'finish' && (rf == null || c.finishT < rf); if (beatRival) { rivalBonus = 1000 * (1 + this.level); c.score += rivalBonus; } this.rivalStreak = beatRival ? this.rivalStreak + 1 : 0; }
      let beatGhost = false; const gb = this.ghosts[d.id + ':score']; if (gb != null && c.score > gb && c.done === 'finish') beatGhost = true;
      res = { id: d.id, type: d.type, name: d.name, score: c.score, time: c.finishT != null ? c.finishT : c.t, done: c.done, crashes: c.crashes, flawless, grade, medal, ratio, par: T.par, near: c.near, tricks: c.tricks, maxAirTricks: Math.max(c.maxAirTricks, c.airTricks), shortcuts: c.shortcuts, gold: c.gold, caught: c.caught,
        beatRival, rivalBonus, rival: this.rivalDef && this.rivalDef.n, rivalLine: this.rival ? (this.rivalDef.lines[beatRival ? 'lose' : 'win'][hash32(this.seed, d.id, 'rl') % this.rivalDef.lines.win.length].t) : '', rivalTime: this.rival ? this.rival.finishT : null, beatGhost, rampClean: !!c.rampCleanSeen, maxMult: c.maxMult || c.mult, timeBonus: c.timeBonus || 0, ghost: c.ghost, level: this.level, under, ...driveStats(c, T) };
      this.meter = c.rampT > 0 ? 0 : c.meter; this.gang.ids = c.mateIds.slice(); this.gang.glow = c.glow * 0.5; this.slot = c.slot;
        if (c.log && c.respawns === 0 && c.done === 'finish') res.replay = makeReplay(c, this.init);
    } else if (c.kind === 'climb') {
      const t = c.doneT, ratio = t <= 5.4 ? 1.6 : t <= 7 ? 1.25 : t <= 9.5 ? 0.95 : t <= 14 ? 0.6 : 0.3; const pa = climbPerfectAll(c);
      res = { id: d.id, type: 'climb', name: d.name, score: c.score, time: t, done: 'finish', crashes: 0, flawless: true, grade: gradeOf(ratio, pa, pa), medal: medalOf(ratio), ratio, perfectClimb: pa, taps: c.taps, perfects: c.perfects, tricks: 0, near: 0, level: this.level };
    } else {
      const ratio = c.bk === 'pudder' ? c.letters.length / 7 * 1.5 : c.got / Math.max(1, c.items.length) * 1.5;
      res = { id: d.id, type: 'bonus', name: d.name, score: c.score, time: c.t, done: 'finish', crashes: 0, flawless: c.miss === 0, grade: gradeOf(ratio, c.all, c.all), medal: medalOf(ratio), ratio, all: c.all, got: c.got, miss: c.miss, letters: c.letters.join(''), tricks: 0, near: 0, level: this.level };
      if (c.bk === 'pudder' && c.all) this.meter = 100; else if (c.bk === 'pudder') this.meter = Math.min(100, this.meter + c.letters.length * 8);
    }
    res.gradeIdx = GRADES.indexOf(res.grade);
      this.total += res.score; this.results.push(res); if (res.type !== 'bonus') this.ratios.push(res.ratio); this.stat.stages++; this.stat.tricks += res.tricks || 0;
    this.prog.seen[d.id] = 1; this.ev('stageEnd', { res }); this.phase = 'result'; this.resultT = 0;
  }
  advance() {
    this.idx++;
    if (this.idx >= this.route.length) { this.finishRound(); return; }
    this.enter(this.route[this.idx]);
  }
  finishRound() {
    if (this.mode === 'round') { this.roundDone++; this.phase = 'roundEnd'; this.finalize(true); this.ev('roundEnd', { level: this.level }); }
    else { this.phase = 'end'; this.over = 'ferdig'; this.finalize(true); this.ev('sessionEnd'); }
  }
  nextRound() { this.level++; this.idx = 0; this.route = this.mode === 'round' ? ROUTE.slice() : this.route; this.ev('nextRound', { level: this.level }); this.enter(this.route[0]); }
  skipBonus() { if (this.cur && this.cur.kind === 'bonus' && !this.cur.done) this.cur.t = Math.max(this.cur.t, this.cur.dur); }
  quitRound() { this.phase = 'end'; this.over = 'ferdig'; this.finalize(true); this.ev('sessionEnd'); }
  finalize(completed) {
    const rs = this.ratios; const avg = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0;
    const allFlawless = this.results.filter((r) => isDrive(r.type) || r.type === 'climb').every((r) => r.flawless && r.done === 'finish');
    let grade = gradeOf(avg, allFlawless, this.results.every((r) => r.grade === 'S' || r.grade === 'S+' || r.type === 'bonus') && allFlawless);
    this.final = { score: Math.max(0, this.total - this.penalty), grade, completed, stages: this.results.length, level: this.level, rounds: this.roundDone, continues: this.continues, avg };
  }
}

const resetUA = (U) => { U.rad = 0; U.tuck = false; U.hopp = false; U.hoppHold = false; U.lean = 0; U.trick.back = U.trick.front = U.trick.spin = U.trick.grab = false; U.rampage = false; U.boost = false; };
function driveStats(c, T) {
  const o = { left: Math.round(c.timeLeft * 10) / 10, grinds: c.grinds, longGrind: Math.round(c.longGrind * 10) / 10, grindT: c.grindT, perfBal: Math.round(c.perfBal * 10) / 10, fullRail: c.fullRails, gangMax: c.gangMax, gangRamp: c.gangRampN, gangRail: c.gangRail && c.grinds > 0, bombZones: c.bombZones, topKmh: Math.round(c.topV * 0.3), maxAir: Math.round(c.maxAir * 100) / 100, bigSpin: c.bigSpin, drops: c.drops, gaps: c.gaps, hips: c.hips, boosts: c.boostN, boostKinds: Object.keys(c.boostKinds), shieldSaved: c.shieldSaved, kompisUsed: c.kompisUsed, bails: c.bails, landed: c.landed, has720: c.has720, hasCork: c.hasCork, pumps: c.pumps, trickList: Object.entries(c.tl).map(([id, e]) => ({ id, c: e.c, b: e.b })), best: c.bestTrick ? { n: c.bestTrick.n, pts: c.bestTrick.pts } : null, landQ: { ...c.landQ } };
  if (T.def.park) { o.judge = judgeCard(c); o.judgeAvg = o.judge.avg; }
  return o;
}
