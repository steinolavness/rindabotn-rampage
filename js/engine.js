// Rindabotn Rampage – engine.js: spelmotor utan DOM (kjerne, modus, robot, økt). Ingen Date, Math.random eller document.
import { STAGES, ROUTE, BRANCH, CONST, RIVALS, PAL, TRICKS, defaultProgress, trickUnlocked, perksFor, shortcutsFor } from './data.js';

// ======================= KJERNE (terreng og fysikk for nedfart/pulk – rein og deterministisk) =======================
// Rindabotn Rampage – spelkjerne for nedfart og pulk (rein og deterministisk: ingen DOM, Date eller Math.random).
export const W = 640, H = 360;
// Fysikk (verdsskala 640×360)
export const K = { G: 850, A: 430, DU: 0.9, DT: 0.55, DP: 0.8, VMIN: 70, VCAP: 430, JUMP: 270, LT_UP: 0.18, LT_TK: 0.34, LT_SLED: 0.22, HALF: 5 };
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
// ---------- Terreng ----------
export function makeTerrain(def, seed, level = 0, opt = {}) {
  const R = mulberry32(hash32(seed, def.id, 'T')), D = diffFor(level), dx = 8, sled = def.type === 'sled';
  const len = def.len, n = Math.ceil(len / dx) + 90, s = new Float32Array(n);
  const tot = def.slope.reduce((a, b) => a + b[0], 0);
  let i = 0;
  for (const [sl, s0, s1] of def.slope) { const m = Math.round((sl / tot) * (len / dx)); for (let k = 0; k < m && i < n; k++, i++) s[i] = lerp(s0, s1, k / Math.max(1, m - 1)); }
  while (i < n) s[i++] = def.slope[def.slope.length - 1][2];
  const ph = [R() * 6.28, R() * 6.28, R() * 6.28];
  for (let k = 0; k < n; k++) { const x = k * dx; s[k] = (s[k] + 0.04 * Math.sin(x / 310 + ph[0]) + 0.025 * Math.sin(x / 140 + ph[1])) * D.slope; if (s[k] < 0.14) s[k] = 0.14; }
  // Hopp (rampe → leppe → landingsbakke). Flate i heile tverrsnittet.
  const kick = [], nk = def.kick || 0, big = def.big || 0;
  for (let q = 0; q < nk; q++) {
    const isBig = big > 0 && q === Math.floor(nk / 2), base = 0.14 + (0.74 * (q + 0.5)) / nk, x0 = Math.round((base * len + (R() - 0.5) * 300) / dx) * dx;
    if (kick.some((c) => Math.abs(c.x0 - x0) < 900)) continue;
    const rs = isBig ? 11 : 8, a0 = Math.round(x0 / dx);
    for (let k = 0; k < rs; k++) s[a0 + k] = isBig ? -0.62 : -0.45;
    for (let k = 0; k < 4; k++) s[a0 + rs + k] = 1.25;
    for (let k = 0; k < 22; k++) s[a0 + rs + 4 + k] = (s[a0 + rs + 4 + k] || 0.4) + (isBig ? 0.55 : 0.4);
    kick.push({ x0, lip: (a0 + rs) * dx, big: isBig, land: (a0 + rs + 26) * dx, excl: (a0 + rs) * dx + (isBig ? 1500 : 1000) });
  }
  kick.sort((a, b) => a.x0 - b.x0);
  const y = new Float32Array(n + 1); for (let k = 0; k < n; k++) y[k + 1] = y[k] + s[k] * dx;
  const T = { id: def.id, def, level, seed, len, dx, s, y, sled, kick, lips: kick.map((c) => ({ x: c.lip, big: c.big })), obs: [], movers: [], picks: [], gates: [], cps: [], powder: [[], [], []], shortcuts: [], D };
  T.hAt = (x) => { const f = clamp(x, 0, len + 200) / dx, k = Math.floor(f); return lerp(y[k], y[k + 1], f - k); };
  T.sAt = (x) => s[Math.floor(clamp(x, 0, len + 200) / dx)];
  // Hoppsone: simuler verste tilfelle (maksfart med Rampage + voks, trykkpop) for kvar leppe, og hald portar unna landinga
  for (const k of kick) { const vx = K.VCAP * 1.12 * 1.25; let vy = k.big ? clamp(-(1.1 * vx + 250), -760, -480) : clamp(-(0.55 * vx + 120), -420, -200); vy *= 1.16; let x = k.lip, y = T.hAt(k.lip), t = 0; while (t < 6) { vy += K.G / 120; x += vx / 120 * (1 - 0.04 / 120 * t); y += vy / 120; t += 1 / 120; if (y >= T.hAt(x) && vy > 0) break; } k.excl = x + 260; }
  // Pudder: rad 2 (fjern) og delvis rad 1 på offpiste
  const pw = def.powder || 0;
  if (pw > 0) for (let lane = 1; lane <= 2; lane++) { const frac = lane === 2 ? pw : pw * 0.35; let x = 500; while (x < len - 400) { const L = 500 + R() * 700; if (R() < frac * 1.6) T.powder[lane].push([x, Math.min(len - 300, x + L)]); x += L + 300 + R() * 500; } }
  T.isPowder = (lane, x) => { const a = T.powder[lane]; for (let k = 0; k < a.length; k++) if (x >= a[k][0] && x <= a[k][1]) return true; return false; };
  // Porter: hindergrupper med garantert fri rad (kvar port har minst éi trygg rad og avstand ≥ reaksjons- og skiftetid)
  const vSp = (x) => clamp(((K.A * T.sAt(x)) / K.DT) * 0.9, 150, sled ? 430 : 400);
  const zone = (x) => kick.find((c) => x >= c.x0 - 260 && x <= c.excl);
  const blk = def.blk.map((p) => clamp(p + D.dens, 0, 0.95));
  let x = 480, safe = 1, gid = 0, lastLow = false, scIdx = 0;
  const scAt = def.shortcut ? Array.from({ length: Math.max(1, Math.min(3, (opt.shortcuts || 1))) }, (_, q) => Math.floor(((q + 1) * 12) / (Math.min(3, opt.shortcuts || 1) + 1))) : [];
  const push = (k, gx, lane, extra = {}) => { const d = OBS[k]; const o = { k, x: gx, w: d.w, h: d.h, m: 1 << lane, lane, d, id: T.obs.length, ...extra }; o.xe = o.x + o.w; if (d.mover) { o.osc = 26; o.ph = R() * 6.28; o.xe += o.osc; o.x -= o.osc; T.movers.push(o); } T.obs.push(o); return o; };
  let hadGold = false, gate = 0;
  while (x < len - 560) {
    const z = zone(x); if (z) { x = z.excl + 10; continue; }
    let kind = def.gates[Math.floor(R() * def.gates.length)]; if (sled && kind === 'stein') kind = 'snomann';
    const gx = Math.round(x), sl = T.sAt(gx);
    const g = { x: gx, xe: gx, mask: 0, low: false, soft: false, id: ++gid, kinds: [] };
    let newSafe = safe;
    if (kind === 'stein' || kind === 'fonn') {
      // lågt hinder over heile bredda: må hoppast (eller kjørast gjennom ved fonn)
      for (let lane = 0; lane < 3; lane++) { const o = push(kind, gx + Math.round((R() - 0.5) * 8), lane); g.xe = Math.max(g.xe, o.xe); g.kinds.push(kind); }
      g.low = true; g.soft = kind === 'fonn';
    } else {
      const opts = [safe - 1, safe, safe + 1].filter((l) => l >= 0 && l <= 2);
      let tot = 0; const wts = opts.map((l) => { const w = Math.max(0.05, 1.15 - blk[l] + (l === safe ? 0.25 : 0) + (T.powder[l].length && (T.isPowder(l, gx) || T.isPowder(l, gx + 250)) ? -0.6 : 0.15)); tot += w; return w; });
      let rr = R() * tot; newSafe = opts[opts.length - 1]; for (let q = 0; q < opts.length; q++) { rr -= wts[q]; if (rr <= 0) { newSafe = opts[q]; break; } }
      // Forgreining: force rad 1/2 rundt snarveg
      if ((scAt.includes(gate) || scAt.includes(gate - 1)) && newSafe === 0) newSafe = 1;
      const others = [0, 1, 2].filter((l) => l !== newSafe);
      let cntB = R() < 0.4 + D.dens + (def.dens === 2 ? 0.35 : 0) ? 2 : 1;
      let lanes = others.slice(); if (cntB === 1) { const pr = others.map((l) => blk[l] + 0.01); lanes = [R() * (pr[0] + pr[1]) < pr[0] ? others[0] : others[1]]; }
      for (const lane of lanes) {
        let k = kind;
        if (kind === 'bjork') k = R() < 0.25 ? 'smabjork' : 'bjork';
        else if (kind === 'tre') k = R() < 0.5 ? 'gran' : 'bjork';
        else if (kind === 'stup' && !(sl >= 0.38 && lane >= 1)) k = 'bjork';
        else if (kind === 'snomann') k = R() < 0.5 ? 'snomann' : 'gran';
        else if (kind === 'garasje' && lane !== 0 && lane !== 2) k = 'gran';
        if (k === 'garasje' && g.kinds.includes('garasje')) k = 'gran';
        const o = push(k, gx + Math.round((R() - 0.5) * 10), lane); g.xe = Math.max(g.xe, o.xe); g.kinds.push(k);
        g.mask |= 1 << lane;
      }
      // fyllhinder: små bjørker i tette skogar (aldri i trygg rad)
      if (def.dens === 2 && R() < 0.35) for (const lane of others) if (!(g.mask & (1 << lane)) && lane !== newSafe) { const o = push('smabjork', gx + 20, lane); g.xe = Math.max(g.xe, o.xe); g.mask |= 1 << lane; }
    }
    // Snarveg i fjern rad (offpiste): gir tid og poeng
    T.gates.push(g);
    // Plukk i trygg rad mellom portar
    let slMax = sl; for (let q = 100; q <= 700; q += 100) slMax = Math.max(slMax, T.sAt(gx + q)); const vv = vSp(gx), vw = Math.min(K.VCAP * 1.12, vv * 1.25), tAir = (K.JUMP + 0.08 * vw + slMax * vw) / (K.G / 2), step = Math.max(vv * (1.05 + 0.5 * Math.abs(newSafe - safe)) * D.gap, 150) + (g.low ? vw * Math.max(0.2, tAir - 0.29 + 0.4) : 0);
    const mx = g.xe + step * 0.5;
    if (scAt.includes(gate)) { const sx = Math.round(g.xe + step * 0.5); T.shortcuts.push({ x: sx, lane: 2 }); T.picks.push({ x: sx, lane: 2, k: 'snarveg', dy: 0, id: T.picks.length }); }
    if (R() < 0.5 && mx < len - 600) {
      const rr = R(); let k = rr < 0.5 ? 'lunsj' : rr < 0.64 ? 'briller' : rr < 0.8 ? 'voks' : 'termos';
      if (!hadGold && R() < 0.07 + gate * 0.004) { k = 'gullstav'; hadGold = true; }
      const lane = k === 'gullstav' ? 2 : newSafe;
      T.picks.push({ x: Math.round(mx), lane, k, dy: k === 'gullstav' ? 24 : R() < 0.2 ? 20 : 0, id: T.picks.length });
    }
    safe = g.low ? safe : newSafe; lastLow = g.low; gate++;
    x = g.xe + step;
    // sleddeporter: slalåmportar mellom hindera
    if (def.slalom) { const px = g.xe + step * 0.55; T.picks.push({ x: Math.round(px), lane: (gate * 7 + (R() * 3 | 0)) % 3, k: 'port', dy: 0, id: T.picks.length }); }
  }
  T.obs.sort((a, b) => a.x - b.x); T.obs.forEach((o, k) => { o.id = k; });
  T.picks.sort((a, b) => a.x - b.x); T.picks.forEach((p, k) => { p.id = k; });
  T.cps = [Math.round(len * 0.36), Math.round(len * 0.7)];
  // Tid: stipla veg med halv tuck, utan hinder
  let t = 0, vx = 70; for (let xx = 0; xx < len; ) { const sl = T.sAt(xx); const Dd = sled ? 0.45 : (K.DU + K.DT) / 2; vx = clamp(vx + ((sled ? 560 : K.A) * sl - Dd * vx) * (1 / 60), K.VMIN, K.VCAP); xx += vx / 60; t += 1 / 60; }
  T.est = t; T.cpBonus = Math.round(t * 0.12 * 10) / 10;
  T.timeLimit = Math.round((t * (sled ? 1.25 : def.offpiste ? 1.3 : 1.16) * D.time + 3) * 10) / 10;
  T.par = Math.round(def.par * (1 + 0.12 * D.L));
  T.weather = { w: def.pal === 'kvitt' ? 'kvitt' : def.pal === 'skog' ? 'tåke' : def.pal === 'maane' ? 'klart' : def.pal === 'morgon' ? 'sol' : 'snø', k: 0.4 + 0.2 * D.weather, wind: !!def.wind };
  if (def.chase) T.chase = { gap0: 330, v: 188 * D.chase };
  return T;
}
export const unlockedAll = () => true;

// ---------- Utføring ----------
export function newRun(T, o = {}) {
  const r = {
    kind: o.kind || 'player', T, t: 0, tick: 0, x: 0, y: T.hAt(0), vx: 70, vy: 0, air: false, airT: 0, lp: 1, laneFrom: 1, laneTo: 1, laneP: 1, tuck: false,
    energy: 100, stun: 0, invuln: 0, rampT: 0, rampClean: true, meter: o.meter || 0, wax: 0, shades: 0, score: 0, chain: 0, chainT: 0, mult: 1,
    crashes: 0, near: 0, tricks: 0, perfects: 0, powderAcc: 0, timeLeft: T.timeLimit, done: null, dead: false, cp: 0, cpX: 0, finishT: null,
    gi: 0, hit: new Uint8Array(T.obs.length), got: new Uint8Array(T.picks.length), nearSeen: new Uint8Array(T.obs.length), oi: 0, pi: 0, li: 0, jumpBuf: 0,
    trick: null, trickQ: [], airTricks: 0, maxAirTricks: 0, events: [], ghost: [], perks: o.perks || {}, trickOK: o.trickOK || ((d) => !d.need), assist: !!o.assist,
    groomerX: T.chase ? -T.chase.gap0 : null, groomerStop: 0, shortcuts: 0, smashed: 0, gold: 0, caught: 0, penalty: 0, lastCrash: -9, pow: false, pickCount: {}, airStart: 0, lastLandT: -9,
  };
  return r;
}
const ev = (r, type, d) => { if (r.kind === 'rival') return; r.events.push(d ? { type, ...d } : { type }); };
const recalcMult = (r) => { const m = Math.min(8, 1 + Math.floor(r.chain / 3)); if (m > r.mult && r.kind !== 'rival') ev(r, 'combo', { mult: m }); r.mult = m; if (m > (r.maxMult || 1)) r.maxMult = m; };
export function chainUp(r, n = 1) { r.chain += n; r.chainT = 0; recalcMult(r); }
export function award(r, pts, label) { if (r.kind === 'rival') return 0; const p = Math.round(pts * r.mult * (r.rampT > 0 ? 2 : 1)); r.score += p; ev(r, 'pts', { pts: p, label }); return p; }
export function meterAdd(r, n) { if (r.rampT > 0 || r.kind === 'rival') return; const was = r.meter; r.meter = Math.min(100, r.meter + n); if (r.meter >= 100 && was < 100) ev(r, 'meterFull'); }
export function startRampage(r) { if (r.meter < 100 || r.rampT > 0) return false; r.rampT = CONST.RAMPAGE_SECS; r.rampClean = true; ev(r, 'rampageStart'); ev(r, 'flash', { c: '#ffd45a' }); return true; }
function hurt(r, dmg) { r.energy -= dmg; if (r.energy <= 0) { r.energy = 0; r.dead = true; ev(r, 'dead'); } }
function crash(r, kind, dmg, soft = false) {
  if (r.invuln > 0 || r.done) return;
  r.crashes++; r.chain = 0; r.mult = 1; r.rampClean = false; r.lastCrash = r.t;
  r.stun = soft ? 0.35 : 0.8; r.invuln = soft ? 0.9 : 1.6; r.vx = Math.max(K.VMIN * 0.5, r.vx * (soft ? 0.6 : 0.28)); r.timeLeft -= soft ? 0.5 : 1.5; r.penalty += soft ? 0.5 : 1.5;
  if (r.air) { r.air = false; r.vy = 0; r.y = r.T.hAt(r.x); } r.trick = null; r.trickQ = []; r.airTricks = 0; r.jumpBuf = 0;
  ev(r, 'crash', { kind, dmg, soft }); ev(r, 'shake', { a: soft ? 3 : 7 }); ev(r, 'hitstop', { ms: soft ? 40 : 70 }); ev(r, 'vibe', { ms: soft ? 20 : 45 });
  hurt(r, dmg);
}
const findTrick = (tok, ok) => TRICKS.find((d) => d.tok.length === tok.length && d.tok.every((t, i) => t === tok[i]) && ok(d));
function startTrick(r, d) { r.trick = { def: d, t: 0, done: false }; ev(r, 'trickStart', { n: d.n, id: d.id }); }
function pushTrick(r, tok) {
  if (r.trick && !r.trick.done && r.trick.def.tok.length === 1 && r.trick.t < 0.3) {
    const c = findTrick([r.trick.def.tok[0], tok], r.trickOK); if (c) { r.trick.def = c; ev(r, 'trickStart', { n: c.n, id: c.id, combo: true }); return; }
  }
  if (!r.trick) { const d = findTrick([tok], r.trickOK) || findTrick([tok.replace('g', '')], r.trickOK); if (d) startTrick(r, d); }
  else if (r.trickQ.length < 5) r.trickQ.push(tok);
}
function doLand(r, T) {
  const air = r.t - r.airStart, s = T.sAt(r.x), ang = Math.abs(Math.atan2(r.vy, Math.max(1, r.vx)) - Math.atan(s));
  const q = ang <= 0.55 ? 'perfect' : ang <= 0.9 ? 'ok' : 'hard';
  r.air = false; r.y = T.hAt(r.x); const vyIn = r.vy; r.vy = 0; r.lastLandT = r.t; r.maxAirTricks = Math.max(r.maxAirTricks, r.airTricks);
  let bail = false, half = false;
  if (r.trick && !r.trick.done) { const f = r.trick.t / r.trick.def.dur; if (f >= 0.85) half = true; else bail = true; }
  const tk = r.trick; r.trick = null; r.trickQ = []; void vyIn;
  if (half && tk) { const p = award(r, tk.def.pts * 0.5, tk.def.n); r.tricks++; r.airTricks++; chainUp(r); meterAdd(r, tk.def.risk * 0.5); ev(r, 'trick', { n: tk.def.n, pts: p, mult: r.mult, sloppy: true }); }
  r.maxAirTricks = Math.max(r.maxAirTricks, r.airTricks); r.airTricks = 0;
  if (bail) { crash(r, 'bail', 12, true); return; }
  if (air < 0.2) return;
  ev(r, 'land', { q, air });
  if (T.sled) { award(r, Math.round(air * 500), 'Støyt'); chainUp(r); meterAdd(r, 6); }
  if (q === 'hard') r.vx *= 0.82; else if (q === 'ok') r.vx *= 0.95;
  if (q === 'perfect') { r.perfects++; award(r, 150, 'Landing'); chainUp(r); meterAdd(r, 5); ev(r, 'shake', { a: 2 }); }
  else if (air > 0.5) chainUp(r, 0);
}
export function respawn(r) {
  const T = r.T; r.x = r.cpX; r.y = T.hAt(r.x); r.vx = 70; r.vy = 0; r.air = false; r.energy = 60; r.dead = false; r.stun = 0; r.invuln = 2.2; r.laneTo = r.laneFrom = 1; r.lp = 1; r.laneP = 1;
  r.trick = null; r.trickQ = []; r.jumpBuf = 0; r.rampT = 0; r.meter = Math.min(r.meter, 40); r.timeLeft = Math.max(r.timeLeft, 12);
  r.gi = 0; r.oi = 0; while (r.oi < T.obs.length && T.obs[r.oi].xe < r.x - 20) r.oi++; r.pi = 0; while (r.pi < T.picks.length && T.picks[r.pi].x < r.x - 14) r.pi++; r.li = 0; while (r.li < T.lips.length && T.lips[r.li].x <= r.x) r.li++;
  if (T.chase) { r.groomerX = r.x - T.chase.gap0; r.groomerStop = 0; }
}
const occupies = (lp, lane) => Math.abs(lp - lane) < 0.62;
const near = (r, why) => { r.near++; award(r, 60, 'Nært'); chainUp(r); meterAdd(r, 5); ev(r, 'near', { why }); };

export function stepRun(r, inp, dt = 1 / 60) {
  const T = r.T, sled = T.sled;
  if (r.done || r.dead) return;
  r.t += dt; r.tick++; r.timeLeft -= dt;
  r.stun = Math.max(0, r.stun - dt); r.invuln = Math.max(0, r.invuln - dt); r.wax = Math.max(0, r.wax - dt); r.shades = Math.max(0, r.shades - dt); r.jumpBuf = Math.max(0, r.jumpBuf - dt);
  r.chainT += dt; if (r.chain > 0 && r.chainT > 7) { r.chain = Math.max(0, r.chain - 3); r.chainT = 4; recalcMult(r); }
  if (r.rampT > 0) { r.rampT -= dt; r.meter = Math.max(0, (100 * r.rampT) / CONST.RAMPAGE_SECS); if (r.rampT <= 0) { r.rampT = 0; r.meter = 0; if (r.rampClean) r.rampCleanSeen = true; ev(r, 'rampageEnd', { clean: r.rampClean }); } }
  const ctl = r.stun <= 0;
  r.tuck = !sled && ctl && !!inp.tuck;
  if (ctl && inp.rampage) startRampage(r);
  // Radbyte
  if (ctl && inp.laneMove && !r.air && r.laneP >= 1) {
    const to = clamp(r.laneTo + inp.laneMove, 0, 2);
    if (to !== r.laneTo) {
      r.laneFrom = r.laneTo; r.laneTo = to; r.laneP = 0; r.vx *= 0.985;
      for (let i = r.oi; i < T.obs.length; i++) { const o = T.obs[i]; if (o.x > r.x + 60) break; if (o.x + o.w > r.x && o.lane === r.laneFrom && o.x - r.x < 56 && !OBS[o.k].low && !OBS[o.k].floor && !r.nearSeen[o.id]) { r.nearSeen[o.id] = 1; near(r, 'dodge'); break; } }
    }
  }
  if (r.laneP < 1) { r.laneP = Math.min(1, r.laneP + dt / (sled ? K.LT_SLED : r.tuck ? K.LT_TK : K.LT_UP)); r.lp = lerp(r.laneFrom, r.laneTo, smooth(r.laneP)); }
  // Hopp
  if (ctl && inp.jump && !sled && !r.air) {
    const lip = T.lips[r.li];
    if (lip && lip.x - r.x < r.vx * 0.13 && lip.x - r.x > 0) r.jumpBuf = 0.13;
    else { r.vy = -(K.JUMP + 0.08 * r.vx); r.air = true; r.airStart = r.t; r.trick = null; r.trickQ = []; r.airTricks = 0; ev(r, 'jump'); }
  }
  if (ctl && r.air && inp.swipe && !sled) pushTrick(r, (inp.tuck ? 'g' : '') + inp.swipe);
  // Rørsle
  const px0 = r.x;
  if (r.air) {
    r.vy += K.G * dt; r.vx *= 1 - 0.04 * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.trick) { r.trick.t += dt; if (r.trick.t >= r.trick.def.dur) { const d = r.trick.def; const p = award(r, d.pts, d.n); r.tricks++; r.airTricks++; chainUp(r); meterAdd(r, d.risk); ev(r, 'trick', { n: d.n, pts: p, mult: r.mult, id: d.id }); ev(r, 'hitstop', { ms: 30 }); r.trick = null; if (r.trickQ.length) { const tk = r.trickQ.shift(); const dd = findTrick([tk], r.trickOK) || findTrick([tk.replace('g', '')], r.trickOK); if (dd) startTrick(r, dd); } } }
    if (r.y >= T.hAt(r.x) && r.vy > 0) doLand(r, T);
  } else {
    const sl = T.sAt(r.x), pu = T.isPowder(Math.round(r.lp), r.x); r.pow = pu;
    let Dg = sled ? 0.42 : r.tuck ? K.DT : K.DU; if (r.wax > 0) Dg *= 0.8; if (r.rampT > 0) Dg *= 0.78; if (pu) Dg += K.DP * (1 - (r.perks.powder || 0));
    let a = (sled ? 640 : K.A) * sl - Dg * r.vx; const base = pu ? 105 : 150; if (!sled && r.vx < base) a += (base - r.vx) * 1.6; // staking: farten sokk aldri under om lag 100 pikslar/s
    if (r.stun > 0) r.vx = Math.max(20, r.vx * (1 - 2.6 * dt)); else r.vx += a * dt;
    const cap = (sled ? 470 : K.VCAP) * (1 + (r.perks.speed || 0)) * (r.wax > 0 ? 1.12 : 1) * (r.rampT > 0 ? 1.25 : 1);
    r.vx = clamp(r.vx, r.stun > 0 ? 20 : K.VMIN, cap);
    r.x += r.vx * dt; r.y = T.hAt(r.x);
    const lip = T.lips[r.li];
    if (lip && px0 < lip.x && r.x >= lip.x) {
      r.li++; const pop = r.jumpBuf > 0;
      let vy = lip.big ? -(1.1 * r.vx + 250) : -(0.55 * r.vx + 120); vy = lip.big ? clamp(vy, -760, -480) : clamp(vy, -420, -200); if (pop) vy *= 1.16;
      r.vy = vy; r.air = true; r.airStart = r.t; r.trick = null; r.trickQ = []; r.airTricks = 0; r.jumpBuf = 0; ev(r, 'kick', { big: lip.big, pop });
      if (pop) { award(r, 100, 'Pop'); chainUp(r); meterAdd(r, 4); ev(r, 'shake', { a: 2 }); }
    } else while (r.li < T.lips.length && T.lips[r.li].x < r.x) r.li++;
    if (pu && r.vx > 60) { r.powderAcc += dt; if (r.powderAcc >= 0.5) { r.powderAcc = 0; award(r, 15, 'Pudder'); meterAdd(r, 1.5); chainUp(r, 0); ev(r, 'powder'); } }
  }
  r.distAcc = (r.distAcc || 0) + (r.x - px0); if (r.distAcc >= 60) { r.distAcc -= 60; award(r, 4, ''); }
  const hp = Math.max(0, T.hAt(r.x) - r.y);
  // Kollisjon: statiske og rørlege hinder
  const smash = r.rampT > 0, safe = r.invuln > 0 || r.shades > 0;
  while (r.oi < T.obs.length && T.obs[r.oi].xe < r.x - 20) r.oi++;
  for (let i = r.oi; i < T.obs.length; i++) {
    const o = T.obs[i]; if (o.x > r.x + 20) break;
    if (r.hit[i]) continue;
    const ox = o.mover ? o.x + o.osc + o.osc * Math.sin(o.ph + r.t * 1.7) : o.x;
    if (r.x < ox - K.HALF || r.x > ox + o.w + K.HALF) continue;
    const occ = occupies(r.lp, o.lane);
    if (!occ) continue;
    if (hp >= o.h) { if (hp - o.h <= 9 && o.d.low && !r.nearSeen[i]) { r.nearSeen[i] = 1; near(r, 'over'); } continue; }
    if (smash && o.d.small) { r.hit[i] = 1; r.smashed++; award(r, 50, 'Smell'); meterAdd(r, 0); ev(r, 'smash', { k: o.k, x: o.x }); ev(r, 'shake', { a: 2 }); continue; }
    if (safe) continue;
    r.hit[i] = 1;
    if (o.d.soft) { r.vx *= 0.55; r.energy -= 4; ev(r, 'drift'); ev(r, 'shake', { a: 1 }); if (r.energy <= 0) { r.energy = 0; r.dead = true; ev(r, 'dead'); } chainUp(r, 0); continue; }
    crash(r, o.k, o.d.dmg);
  }
  // Pickups
  while (r.pi < T.picks.length && T.picks[r.pi].x < r.x - 14) r.pi++;
  for (let i = r.pi; i < T.picks.length; i++) {
    const p = T.picks[i]; if (p.x > r.x + 14) break; if (r.got[i]) continue;
    if (p.k !== 'port' && p.k !== 'snarveg') { if (!occupies(r.lp, p.lane)) continue; if (r.air ? Math.abs(hp - p.dy) > 20 : p.dy > 16) continue; }
    else if (!occupies(r.lp, p.lane)) continue;
    r.got[i] = 1; r.pickCount[p.k] = (r.pickCount[p.k] || 0) + 1;
    if (p.k === 'lunsj') { r.energy = Math.min(100, r.energy + 25); award(r, 100, 'Fjellmat'); }
    else if (p.k === 'briller') { r.shades = 5; award(r, 100, 'Briller'); }
    else if (p.k === 'voks') { r.wax = 6; award(r, 100, 'Voks'); }
    else if (p.k === 'termos') { meterAdd(r, 40); award(r, 100, 'Termos'); }
    else if (p.k === 'gullstav') { r.gold++; award(r, 2000, 'Gullstav'); meterAdd(r, 25); }
    else if (p.k === 'snarveg') { r.shortcuts++; r.timeLeft += 4; award(r, 500, 'Snarveg'); chainUp(r); meterAdd(r, 10); }
    else if (p.k === 'port') { award(r, 300, 'Port'); chainUp(r); meterAdd(r, 4); }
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
  if (r.tick % 6 === 0 && r.kind === 'player') r.ghost.push(Math.round(r.x), Math.round(r.y), (Math.round(r.lp) & 3) | (r.air ? 4 : 0) | (r.tuck ? 8 : 0) | (r.stun > 0 ? 16 : 0));
  if (r.x >= T.len && !r.done) { r.done = 'finish'; r.finishT = r.t; const tb = Math.round(Math.max(0, r.timeLeft) * 30); r.score += tb; r.timeBonus = tb; ev(r, 'finish', { tb }); }
  else if (r.timeLeft <= 0 && !r.done) { r.timeLeft = 0; r.done = 'timeout'; ev(r, 'timeout'); }
  if (!isFinite(r.x) || !isFinite(r.y) || !isFinite(r.vx) || !isFinite(r.score)) throw new Error('NaN i kjerna');
}

// ---------- Radplanlegging (delt av robot, assistanse og rival) ----------
// Finn rad for neste port ved dynamisk programmering over dei neste portane; returnerer {lane, jump: avstand til lågt hinder|null}
export function planLane(r, rangePx = 1100) {
  const T = r.T, gs = []; const vE = Math.max(120, r.vx);
  for (let i = r.gi || 0; i < T.gates.length; i++) { const g = T.gates[i]; if (g.xe < r.x - 8) { r.gi = i + 1; continue; } if (g.x > r.x + rangePx) break; gs.push(g); if (gs.length >= 5) break; }
  const LT = T.sled ? K.LT_SLED : K.LT_UP, INF = 1e9;
  if (!gs.length) return { lane: r.laneTo, gate: null, gs };
  let cost = [INF, INF, INF], from = gs.map(() => [-1, -1, -1]);
  const need = (dist, steps) => dist / vE >= steps * (LT + 0.14);
  for (let l = 0; l < 3; l++) { const g = gs[0]; if (g.mask & (1 << l) && !g.low) continue; if (g.low && false) continue; const steps = Math.abs(l - r.laneTo); if (steps === 0 || need(g.x - r.x, steps) || (g.x - r.x) < 0) cost[l] = steps * 1 + (l === 1 ? 0 : 0.1); else cost[l] = steps * 1 + 6; }
  const pc = (g, l) => { let c = T.powder[l].length && (T.isPowder(l, g.x) || T.isPowder(l, g.xe + 200)) ? 0.9 : 0; for (let i = 0; i < T.picks.length; i++) { const p = T.picks[i]; if (p.x < g.x - 160) continue; if (p.x > g.xe + 160) break; if (p.lane === l && p.k !== 'port' && !r.got[i]) c -= p.k === 'gullstav' ? 1.2 : 0.35; else if (p.lane === l && p.k === 'port') c -= 0.8; } return c; };
  const costs = [cost.map((c, l) => c + pc(gs[0], l))];
  for (let i = 1; i < gs.length; i++) {
    const g = gs[i], pg = gs[i - 1], nc = [INF, INF, INF], dist = g.x - pg.xe;
    for (let l = 0; l < 3; l++) { if (g.mask & (1 << l) && !g.low) continue; for (let pl = 0; pl < 3; pl++) { if (costs[i - 1][pl] >= INF) continue; const steps = Math.abs(l - pl); const c = costs[i - 1][pl] + steps * 0.8 + (need(dist, steps) ? 0 : 50) + pc(g, l); if (c < nc[l]) { nc[l] = c; from[i][l] = pl; } } }
    costs.push(nc);
  }
  let li = gs.length - 1, best = 0; for (let l = 1; l < 3; l++) if (costs[li][l] < costs[li][best]) best = l;
  const path = []; let l = best; for (let i = gs.length - 1; i >= 0; i--) { path[i] = l; l = i > 0 ? from[i][l] : l; if (l < 0) l = 0; }
  return { lane: path[0], gate: gs[0], gs, path };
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

// ======================= ROBOT (attract, rival, assistanse, testar) =======================
// Rindabotn Rampage – robot: attract-demo, rival, assistanse (éin-knapps-modus) og automatiske testar.
// skill 1 = feilfri robot (brukt til å bevise at alle strekk er mogleg å fullføre); lågare skill = menneskeleg slurv.
const AIRT = 0.56;
function remainingAir(r) { // tid til landing (ballistisk, stegvis mot terrenget)
  const T = r.T; let x = r.x, y = r.y, vy = r.vy; const vx = r.vx;
  for (let t = 0; t < 3; t += 1 / 30) { vy += K.G / 30; x += vx / 30; y += vy / 30; if (y >= T.hAt(x) && vy > 0) return t + 1 / 30; }
  return 3;
}
export function botAlpine(r, opt = {}) {
  const T = r.T, skill = opt.skill == null ? 1 : opt.skill;
  const b = r.bot || (r.bot = { rng: mulberry32(hash32(T.seed, r.kind, T.id, 'bot')), errGate: -1, err: false, swipeN: 0 });
  const inp = { tuck: false, jump: false, laneMove: 0, swipe: null, rampage: false };
  if (r.stun > 0 || r.dead || r.done) return inp;
  const sled = T.sled;
  const p = planLane(r, 1250), g = p.gate; let lane = p.lane;
  if (g && b.errGate !== g.id) { b.errGate = g.id; b.err = skill < 1 && b.rng() < (1 - skill) * 0.7; }
  if (b.err && g && g.x - r.x < 260) lane = r.laneTo;
  if (!r.air && r.laneP >= 1 && lane !== r.laneTo) {
    const dir = Math.sign(lane - r.laneTo), dest = r.laneTo + dir;
    const cur = T.gates.find((gg) => r.x >= gg.x - 12 && r.x <= gg.xe + 10);
    if (!(cur && !cur.low && (cur.mask & (1 << dest)))) inp.laneMove = dir;
  }
  const dist = g ? g.x - r.x : 9999;
  if (!sled) {
    const lanesToGo = Math.abs(lane - r.laneTo) > 0;
    inp.tuck = !lanesToGo && !(g && !g.low && dist < r.vx * 0.9 + 60 && (g.mask & (1 << r.laneTo))) && !r.pow && !(g && g.low && dist < r.vx * 0.6);
    if (r.air) inp.tuck = false;
    // Lågt hinder: hopp slik at midten av luftvindauget treffer hinderet
    if (g && g.low && !r.air && r.vx > 40) {
      const cx = (g.x + g.xe) / 2, tc = (cx - r.x) / r.vx;
      if (tc <= 0.33 && tc > -0.05 && !(skill < 1 && b.err)) inp.jump = true;
    }
    // Hopp: pop på leppa
    const lip = T.lips[r.li];
    if (lip && !r.air && lip.x - r.x < r.vx * 0.075 && lip.x - r.x > 0) inp.jump = true;
    // Triks i lufta (berre når dei rekk å bli ferdige)
    if (r.air && opt.tricks !== false && !r.trick) {
      const rem = remainingAir(r);
      if (rem > 0.28 + 0.1 && r.vy < 400) { const toks = ['U', 'D', 'L', 'R']; const tk = toks[Math.floor(b.rng() * 4)]; inp.swipe = tk; inp.tuck = false; r.trickPlan = rem; }
    } else if (r.air && r.trick && !r.trick.done && opt.tricks !== false && r.trickQ.length === 0) {
      const rem = remainingAir(r); if (rem > 0.28 + 0.12 && r.trick.t > 0.3) { inp.swipe = ['U', 'R', 'L', 'D'][Math.floor(b.rng() * 4)]; }
    }
    if (opt.rampage !== false && r.meter >= 100 && r.rampT <= 0 && r.x < T.len - 1600) inp.rampage = true;
  }
  return inp;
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
  const inp = { laneMove: 0 }; if (r.stun > 0 || r.air || r.laneP < 1) return inp;
  const p = planLane(r, 900); let lane = p.lane;
  if (lane !== r.laneTo) { const dir = Math.sign(lane - r.laneTo), dest = r.laneTo + dir; const cur = r.T.gates.find((gg) => r.x >= gg.x - 12 && r.x <= gg.xe + 10); if (!(cur && !cur.low && (cur.mask & (1 << dest)))) inp.laneMove = dir; }
  return inp;
}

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
    this.stageNo = 0; this.rivalDef = null; this.contT = 0; this.resultT = 0; this.bannerT = 0; this.rampSeen = false; this.ghostRun = null; this.over = null; this.choice = null;
    this.enter(this.route[0]);
  }
  ev(type, d) { this.events.push(d ? { type, ...d } : { type }); }
  get liveScore() { return Math.max(0, this.total + (this.cur && this.cur.score ? this.cur.score : 0) - this.penalty); }
  get node() { return this.route[this.idx]; }
  trickOK() { return (d) => trickUnlocked(d, this.prog); }
  enter(id) {
    if (id === 'BRANCH') { this.phase = 'choice'; this.choice = BRANCH.slice(); this.cur = null; this.def = null; this.ev('choice', { options: this.choice }); return; }
    const def = STAGES[id]; this.def = def; this.stageNo++; this.rival = null; this.ghostRun = null;
    const seed = hash32(this.seed, id, this.level);
    if (def.type === 'alpine' || def.type === 'sled') {
      const T = makeTerrain(def, seed, this.level, { shortcuts: shortcutsFor(this.prog) });
      this.cur = newRun(T, { perks: perksFor(this.prog), trickOK: this.trickOK(), assist: !!this.set.oneButton, meter: this.meter });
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
      if (c.assist) { const a = assistLane(c); u = { ...inp, laneMove: a.laneMove, swipe: inp.swipe || (c.air && inp.jump ? ['U', 'R', 'L', 'D'][c.tick % 4] : null), jump: c.air ? false : inp.jump }; }
      stepRun(c, u, dt);
      if (this.rival) { const ri = botAlpine(this.rival, { skill: diffFor(this.level).rival, tricks: false, rampage: false }); stepRun(this.rival, ri, dt); if (this.rival.dead) respawn(this.rival); }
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
        beatRival, rivalBonus, rival: this.rivalDef && this.rivalDef.n, rivalLine: this.rival ? (this.rivalDef.lines[beatRival ? 'lose' : 'win'][hash32(this.seed, d.id, 'rl') % this.rivalDef.lines.win.length].t) : '', rivalTime: this.rival ? this.rival.finishT : null, beatGhost, rampClean: !!c.rampCleanSeen, maxMult: c.maxMult || c.mult, timeBonus: c.timeBonus || 0, ghost: c.ghost, level: this.level, under };
      this.meter = c.rampT > 0 ? 0 : c.meter;
    } else if (c.kind === 'climb') {
      const t = c.doneT, ratio = t <= 5.4 ? 1.6 : t <= 7 ? 1.25 : t <= 9.5 ? 0.95 : t <= 14 ? 0.6 : 0.3; const pa = climbPerfectAll(c);
      res = { id: d.id, type: 'climb', name: d.name, score: c.score, time: t, done: 'finish', crashes: 0, flawless: true, grade: gradeOf(ratio, pa, pa), medal: medalOf(ratio), ratio, perfectClimb: pa, taps: c.taps, perfects: c.perfects, tricks: 0, near: 0, level: this.level };
    } else {
      const ratio = c.bk === 'pudder' ? c.letters.length / 7 * 1.5 : c.got / Math.max(1, c.items.length) * 1.5;
      res = { id: d.id, type: 'bonus', name: d.name, score: c.score, time: c.t, done: 'finish', crashes: 0, flawless: c.miss === 0, grade: gradeOf(ratio, c.all, c.all), medal: medalOf(ratio), ratio, all: c.all, got: c.got, miss: c.miss, letters: c.letters.join(''), tricks: 0, near: 0, level: this.level };
      if (c.bk === 'pudder' && c.all) this.meter = 100; else if (c.bk === 'pudder') this.meter = Math.min(100, this.meter + c.letters.length * 8);
    }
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
