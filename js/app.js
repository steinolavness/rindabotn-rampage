// Rindabotn Rampage v2.1 – app.js: inngang (knappar, tastatur, klassisk touch, éin-knapp), spelløkke (fast tidssteg), skjermflyt, PWA og testkrok (?test=1).
import { STAGES, ROUTE, BRANCH, ALL_NODES, CONST, BADGES, OUTFITS, NAMN, LINES, SECRET_HINTS, TRICKS, MATES, UTTRYKK, BOOSTS, store, ghostAt, applyStageToProgress, awardBadges, dayKey, dailySeed, touchDay, merkeFor, meets, cleanSettings, DEFAULT_SETTINGS } from './data.js';
import { Session, mulberry32, hash32, clamp, ActionBuilder, Gang, Talk, Replayer, judgeLines, popAirTime, respawn } from './engine.js';
import { Renderer, dom, screens, text, textW, drawPose, SKI_CORE_COLOR, skierPose, newPose, posePoints, poseBounds, laneStep, laneOffS, winTime, tfX, tfY, LANE_CSS, zoomForSpeed, FIG } from './view.js';
import { audio, trackFor } from './audio.js';
// ======================= INNGANG (touch, tastatur, éin-knapp) =======================
// Rindabotn Rampage – inngang: touch (venstre/høgre halvdel), tastatur (testing) og éin-knapps-modus.
const SW = 22; // sveipterskel i CSS-pikslar
export class Input {
  constructor(el, pad) {
    this.el = el; this.pad = pad; this.p = new Map(); this.pp = new Map(); this.keys = new Set(); this.e = this.fresh(); this.forced = null; this.oneButton = false; this.classic = false; this.simT = []; this.tokens = []; this.onToken = null; this.onTap = null; this.laneY = null;
    this.ab = new ActionBuilder(); this.ui = { next: false, cont: false };
    const opt = { passive: false };
    el.addEventListener('pointerdown', (e) => this.down(e), opt); el.addEventListener('pointermove', (e) => this.move(e), opt);
    const up = (e) => this.up(e); el.addEventListener('pointerup', up, opt); el.addEventListener('pointercancel', up, opt); el.addEventListener('lostpointercapture', up, opt);
    // Knappar: éin peikar-id per knapp (multitouch). Kvar knapp fangar sin eigen peikar og kan ikkje stele frå ein annan.
    if (pad) {
      pad.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-btn]'); if (!b || b.disabled) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* syntetisk */ } this.pp.set(e.pointerId, b.dataset.btn); this.ab.down(b.dataset.btn); b.classList.add('on'); }, opt);
      const rel = (e) => { const k = this.pp.get(e.pointerId); if (k == null) return; this.pp.delete(e.pointerId); let still = false; for (const v of this.pp.values()) if (v === k) still = true; if (!still) { this.ab.up(k); const b = pad.querySelector('[data-btn="' + k + '"]'); if (b) b.classList.remove('on'); } };
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, rel, opt);
    }
    addEventListener('keydown', (e) => this.kd(e)); addEventListener('keyup', (e) => { this.keys.delete(e.code); this.ab.key(e.code, false); }); addEventListener('blur', () => { this.p.clear(); this.keys.clear(); this.pp.clear(); this.ab.clear(); if (pad) pad.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); });
  }
  fresh() { return { pressL: 0, pressR: 0, press: 0, jump: 0, lane: 0, swipe: null, rampage: false, any: 0, next: false, cont: false, kU: false, kD: false, kL: false, kR: false }; }
  rel(e) { const r = this.el.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, w: r.width }; }
  down(e) {
    if (e.target.closest && e.target.closest('[data-ui]')) return; e.preventDefault(); try { this.el.setPointerCapture(e.pointerId); } catch { /* syntetisk */ }
    const q = this.rel(e), half = q.x < 0.5 ? 'L' : 'R', t = performance.now() / 1000;
    const o = { id: e.pointerId, half, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: t, nx: q.x, ny: q.y, sw: 0 }; this.p.set(e.pointerId, o);
    const E = this.e; E.any++; E.press++; if (half === 'L') E.pressL++; else E.pressR++; if (half === 'R') E.jump++;
    if (this.classic) this.ab.cDown(half);
    // Dobbelttrykk begge sider samtidig → Rampage (klassisk)
    for (const [id, other] of this.p) if (id !== e.pointerId && other.half !== half && Math.abs(t - other.t0) < 0.09) { this.simT.push(t); this.simT = this.simT.filter((x) => t - x < 0.6); if (this.simT.length >= 2) { E.rampage = true; this.simT = []; } }
    this.laneY = q.y;
  }
  move(e) {
    const o = this.p.get(e.pointerId); if (!o) return; e.preventDefault(); o.x = e.clientX; o.y = e.clientY; const q = this.rel(e); o.nx = q.x; o.ny = q.y; this.laneY = q.y;
    const dx = o.x - o.x0, dy = o.y - o.y0, ax = Math.abs(dx), ay = Math.abs(dy), E = this.e;
    if (Math.max(ax, ay) >= SW) {
      const dir = ax > ay ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
      if (o.half === 'L') { if (dir === 'U') E.lane = 1; else if (dir === 'D') E.lane = -1; if (dir !== 'L' && dir !== 'R') this.tok(dir); } else E.swipe = dir;
      if (this.classic) this.ab.cSwipe(o.half, dir);
      this.tok(dir); o.x0 = o.x; o.y0 = o.y; o.sw++;
    }
  }
  tok(d) { this.tokens.push(d); if (this.tokens.length > 12) this.tokens.shift(); if (this.onToken) this.onToken(this.tokens); }
  up(e) { const o = this.p.get(e.pointerId); this.p.delete(e.pointerId); if (o && this.classic) this.ab.cUp(o.half); if (o && o.sw === 0 && this.onTap && e.type === 'pointerup') this.onTap({ x: o.nx, y: o.ny, cx: e.clientX, cy: e.clientY }, o); }
  kd(e) {
    if (e.repeat) return; const k = e.code; this.keys.add(k); const E = this.e;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
    E.any++; E.press++;
    this.ab.key(k, true); if (k === 'KeyR') E.rampage = true;
    if (k === 'ArrowLeft' || k === 'KeyA') { E.pressL++; E.kL = true; } if (k === 'ArrowRight' || k === 'KeyD') { E.pressR++; E.kR = true; }
    if (k === 'Space') E.jump++;
    if (k === 'ArrowUp' || k === 'KeyW') { E.lane = 1; E.kU = true; } if (k === 'ArrowDown' || k === 'KeyS') { E.lane = -1; E.kD = true; }
    if (k === 'Enter') { E.next = true; E.cont = true; } if (k === 'Space') { E.next = true; E.cont = true; }
  }
  // Hent inngang for noverande modus. ctx: {type, air, grind, oneButton}. Gjev handlingar (newAction-format) for nedfart/pulk, v1-format elles.
  poll(ctx) {
    const E = this.e; this.e = this.fresh(); const f = this.forced; this.forced = null; const k = this.keys, ab = this.ab;
    const touchL = [...this.p.values()].some((o) => o.half === 'L'), any = this.p.size > 0 || this.pp.size > 0;
    const type = ctx.type;
    if (type === 'alpine' || type === 'sled') {
      let A; const st = { air: !!ctx.air, grind: !!ctx.grind, sled: type === 'sled', airT: ctx.airT };
      if (ctx.oneButton) { A = ab.poll({ air: st.air, grind: false, sled: false }); const held = [...this.p.values()].some((o) => performance.now() / 1000 - o.t0 > 0.18); A.tuck = held || k.has('ShiftLeft'); A.hopp = A.hopp || E.press > 0; A.hoppHold = A.hopp; A.rad = 0; }
      else if (type === 'sled' && this.classic) { A = ab.poll(st); A.rad = E.kU ? 1 : E.kD ? -1 : E.lane || (E.pressL > 0 && !E.kL ? 1 : E.pressR > 0 && !E.kR ? -1 : 0); }
      else A = ab.poll(st);
      if (this.classic && type === 'alpine' && !ctx.oneButton) { if (E.rampage) A.rampage = true; }
      A.next = E.press > 0 || E.next; A.cont = E.press > 0 || E.cont; A.skip = false; A.choose = null; if (f) Object.assign(A, f); return A;
    }
    const out = { tuck: false, jump: false, laneMove: 0, swipe: null, tapSide: null, rampage: !!E.rampage, lane: null, skip: false, next: E.press > 0 || E.next, cont: E.press > 0 || E.cont, choose: null };
    if (type === 'climb') { out.tapSide = ctx.oneButton ? (E.press > 0 ? 'L' : null) : (E.pressL > 0 ? 'L' : E.pressR > 0 ? 'R' : null); if (E.pressL > 0 && E.pressR > 0) out.tapSide = 'L'; }
    else if (type === 'bonus') { out.jump = E.press > 0; out.laneMove = E.kU ? 1 : E.kD ? -1 : 0; if (this.p.size && this.laneY != null) out.lane = this.laneY < 0.4 ? 2 : this.laneY > 0.68 ? 0 : 1; }
    else if (type === 'ride') { out.skip = any || k.has('Space'); }
    if (f) Object.assign(out, f);
    return out;
  }
}

// ======================= OPPSTART, LØKKE, SKJERMFLYT, PWA OG TESTKROK =======================
// Rindabotn Rampage – oppstart, spelløkke (fast tidssteg), skjermflyt, lagring, PWA og testkrok (?test=1).

const TEST = new URLSearchParams(location.search).get('test') === '1';
const $ = (id) => document.getElementById(id);
const DT = CONST.DT, cv = $('spel'), stage = $('stage');
const R = new Renderer(cv), input = new Input(cv, $('pad'));
let set = store.settings(), prog = store.prog();
const G = { hintSeen: {}, setTab: 'kontroll', effSize: 'M', rs: 1, layout: null, mode: 'attract', sess: null, page: 0, pageT: 0, demo: null, demoN: 0, paused: false, hot: null, key: 'total', pend: [], lastRes: null, auto: null, manual: false, pendNext: false, pendCont: false, pendChoose: null, pendRamp: false,
  ini: ['S', 'O', 'G'], iniPos: 0, contN: -1, hitstop: 0, steps: 0, konami: 0, kbuf: [], seed0: null, scoreKey: 'total', rounds: 0, endShown: false, cardBlob: null, daily: null, dayKey: null, finished: false, lastTrack: '', ghostArr: {}, installEv: null, atten: 0, simTime: 0, gang: null, talk: null, replay: null, lastResult: null };
const fmtN = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const today = () => dayKey(new Date());
// ---------- Innstillingar og profil ----------
function outfitColors() { const o = OUTFITS.find((x) => x.id === prog.outfit && meets(x.need, prog)) || OUTFITS[0]; return o.c; }
function applySettings() {
  audio.setMusic && audio.ctx && audio.setMusic(set.music); audio.setSfx && audio.ctx && audio.setSfx(set.sfx); audio.music = set.music; audio.sfxOn = set.sfx; audio.setVolumes(set.vMus, set.vSfx, set.vChat);
  stage.classList.toggle('crt', !!set.crt); document.body.classList.toggle('reduce', !!set.reduceFx); document.body.classList.toggle('cb', !!set.cb); document.body.dataset.tsize = set.tsize;
  R.set.reduceFx = !!set.reduceFx; R.set.ghost = !!set.ghost; R.set.cb = !!set.cb; R.set.guide = !!set.guide; R.set.tsize = set.tsize; input.oneButton = !!set.oneButton; input.classic = set.ctl === 'classic' && !set.oneButton; R.setOutfit(outfitColors());
  const pad = $('pad'); pad.classList.toggle('lh', !!set.left); pad.classList.toggle('tl', set.tuck === 'left'); pad.style.setProperty('--bop', String(set.bop)); R.set.lines = set.lines; applySize(); layout(true);
  if (G.talk) G.talk.setMode(set.chat);
  if (!input.classic) input.ab.classic = false; else input.ab.classic = true;
}
function loadSelfie() { const url = store.selfie(); if (!url) { R.setFace(null); return; } const img = new Image(); img.onload = () => R.setFace(img); img.onerror = () => R.setFace(null); img.src = url; }
function saveProg() { store.saveProg(prog); }
const vib = (ms) => { if (set.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch { /* ingen */ } } };
// ---------- Økter ----------
function newSession(o) {
  const ghosts = {}; const ids = o.route || (o.mode === 'round' ? ROUTE : [o.stage]);
  for (const id of ids.concat(BRANCH)) { const g = store.ghost(id); if (g && g.a.length > 6) { ghosts[id] = g.a; ghosts[id + ':score'] = g.s; } }
  G.ghostArr = ghosts;
  const seed = o.seed != null ? o.seed : (TEST && G.seed0 != null ? G.seed0 : ((Date.now() ^ Math.floor(Math.random() * 4294967295)) >>> 0) || 1);
  return new Session({ ...o, seed, prog, settings: set, ghosts, bot: G.auto, autoAdvance: G.auto != null, maxLevel: G.maxLevel || 0, branchPick: G.branchPick, player: store.last(), diff: set.diff });
}
function beginSession(o) {
  audio.init(); applySettings(); G.sess = newSession(o); G.hintSeen = {}; R.hint = null; G.mode = 'play'; G.pend = []; G.finished = false; G.endShown = false; G.lastRes = null; G.paused = false; G.cameo = false; G.cameoGot = false; G.rankMsg = ''; G.merke = 0; dom.hide(); R.camY = 0;
  G.gang = new Gang(G.sess.seed); G.talk = new Talk(G.sess.seed, set.chat); G.simTime = 0; G.replay = null; R.gangObj = G.gang; $('rbar').hidden = true; updateChrome();
}
function startRound() { G.scoreKey = 'total'; G.daily = null; beginSession({ mode: 'round' }); }
function startFree(id) { G.scoreKey = 'free'; G.daily = null; beginSession({ mode: 'free', stage: id, route: [id] }); }
function dailyRoute(seed) { const pool = ['holen', 'neuman', 'kalvavatni', 'hodlekveskogen', 'gunvordalen', 'trakk', 'pulk']; const a = pool[seed % 7]; let b = pool[(seed >>> 3) % 7]; if (b === a) b = pool[(seed % 7 + 3) % 7]; const c = ['c_varda', 'c_kamba', 'c_blaa'][seed % 3]; return [a, c, b]; }
function startDaily() { const key = today(); const seed = dailySeed(key); G.daily = { key, seed }; G.scoreKey = 'daily:' + key; beginSession({ mode: 'daily', seed, route: dailyRoute(seed) }); }
const HOT_ROUTE = ['holen', 'c_varda', 'trakk'];
function hotShow() { const h = G.hot; dom.panel(screens.hotPass(h.idx, h.players[h.idx].n, h.players.length)); updateChrome(); }
function startHot(n) { const seed = (hash32(Date.now(), 'hot') >>> 0) || 1; G.hot = { n, seed, idx: 0, players: Array.from({ length: n }, (_, i) => ({ n: (G.hotNames && G.hotNames[i]) || 'SP' + (i + 1), score: 0, time: 0, done: false })) }; G.mode = 'hotpass'; G.sess = null; hotShow(); }
function hotGo() { const h = G.hot; G.scoreKey = 'hot'; beginSession({ mode: 'hot', seed: h.seed, route: HOT_ROUTE }); }
// ---------- Skjermflyt ----------
function toAttract() { G.mode = 'attract'; G.sess = null; G.page = 0; G.pageT = 0; G.demo = null; G.paused = false; dom.hide(); audio.setRampage(false); audio.setTrack('attract', true); updateChrome(); }
// ---------- Knappestorleik: standard M. Automatisk reduksjon (L → M → S) når trygge felt ikkje får plass; aldri under 56 px. ----------
export const SIZES = { S: { bh: 56, bw: 84, cs: 56, tw: 96 }, M: { bh: 60, bw: 90, cs: 60, tw: 100 }, L: { bh: 68, bw: 96, cs: 68, tw: 108 } };
const GAP = 4;
// Største storleik (≤ ønska) der knappekolonna og pluss-krysset ikkje tek meir enn 62 % av viewporthøgda. S er golvet (56 px) òg når han tek meir.
export function effSize(pref, vw, vh, tuckLeft) {
  const order = ['L', 'M', 'S']; for (let i = Math.max(0, order.indexOf(pref)); i < 3; i++) { const k = order[i], z = SIZES[k]; if (k === 'S') return 'S'; const colH = 4 * z.bh + 3 * GAP, crossH = 3 * z.cs + 2 * GAP + (tuckLeft ? z.bh + GAP : 0); if (colH <= 0.62 * vh && crossH <= 0.62 * vh) return k; } return 'S';
}
function applySize() { const k = effSize(set.bsize, innerWidth, innerHeight, set.tuck === 'left'), z = SIZES[k], pad = $('pad'); G.effSize = k; pad.dataset.size = k; pad.style.setProperty('--bh', z.bh + 'px'); pad.style.setProperty('--bw', z.bw + 'px'); pad.style.setProperty('--cs', z.cs + 'px'); pad.style.setProperty('--tw', z.tw + 'px'); }
// Intern oppløysing: 2× på skjermar med høg pikseltettleik (jamne piksel ved heiltalsskala), elles 1×. Kan overstyrast (testar).
function applyRS(force) { const rs = force || (devicePixelRatio >= 1.5 ? 2 : 1); if (cv.width !== 640 * rs) { cv.width = 640 * rs; cv.height = 360 * rs; } cv.style.imageRendering = rs > 1 ? 'auto' : 'pixelated'; R.setRS(rs); G.rs = rs; }
// layout: måler knappane med getBoundingClientRect, reknar om til canvas-koordinatar og gjev trygge felt (R.safe) til rendereren.
let layoutSig = '';
function layout(force) {
  const pad = $('pad'), on = !pad.hidden, sw = stage.clientWidth;
  const sig = [sw, on, pad.className, G.effSize, $('btnRamp').hidden, $('btnBoost').hidden, innerWidth, innerHeight].join('|'); if (!force && sig === layoutSig) return; layoutSig = sig;
  const st = stage.getBoundingClientRect(), u = st.width / 640 || 1;
  const safe = []; if (on) for (const b of pad.querySelectorAll('.pb')) { if (b.hidden) continue; const r = b.getBoundingClientRect(), x0 = (r.left - st.left) / u, y0 = (r.top - st.top) / u, x1 = (r.right - st.left) / u, y1 = (r.bottom - st.top) / u; if (x1 <= 0 || x0 >= 640 || y1 <= 0 || y0 >= 360) continue; safe.push({ x0: Math.max(0, x0), y0: Math.max(0, y0), x1: Math.min(640, x1), y1: Math.min(360, y1), id: b.dataset.btn }); }
  let a = 130, b = 510; for (const q of safe) if (q.y1 > 286) { if (q.x0 < 320) a = Math.max(a, q.x1 + 8); else b = Math.min(b, q.x0 - 8); } if (b - a < 220) { a = 150; b = Math.max(a + 220, 480); }
  const mL = st.left, mR = innerWidth - st.right;
  G.layout = { u, safe, padOn: on, span0: Math.round(a), span1: Math.round(b), mode: safe.length ? 'over' : 'side', size: G.effSize, vw: innerWidth, vh: innerHeight, marginL: mL, marginR: mR, stageW: st.width, stageH: st.height };
  R.setLayout(G.layout);
}
function updateChrome() {
  const play = G.mode === 'play' && G.sess; $('bar').hidden = G.mode !== 'attract' || !$('panel').hidden; const t = play && G.sess.def ? G.sess.def.type : '';
  $('btnPause').hidden = !(play && G.sess.phase === 'play'); $('btnSkip').hidden = !(play && G.sess.phase === 'play' && t === 'bonus');
  const run = play && G.sess.cur && G.sess.phase === 'play' && (t === 'alpine' || t === 'sled') ? G.sess.cur : null;
  const pad = $('pad'), showPad = !!run && !set.oneButton && set.ctl === 'buttons' && !G.paused; pad.hidden = !showPad;
  const showRamp = !!run && run.meter >= 100 && run.rampT <= 0; $('btnRamp').hidden = !(showRamp && (showPad ? true : false));
  $('btnRampSide').hidden = !(showRamp && !showPad && !!run);
  $('btnBoost').hidden = !(showPad && run && run.slot);
  if (showPad) {
    const act = run.air || !!run.grind; for (const b of pad.querySelectorAll('[data-trk]')) b.classList.toggle('air', act);
    const sp = pad.querySelector('[data-btn="spin"] i'); if (sp) sp.textContent = input.ab.lastLean < 0 ? '◄' : '►'; const bb = pad.querySelector('[data-btn="boost"] i'); if (bb && run.slot) bb.textContent = (BOOSTS.find((x) => x.id === run.slot) || {}).n || '';
    const ctr = $('ctr'), nl = run.T.nl; if (ctr.childElementCount !== nl) { ctr.innerHTML = ''; for (let i = 0; i < nl; i++) ctr.appendChild(document.createElement('i')); } const act2 = Math.round(run.lp); for (let i = 0; i < nl; i++) ctr.children[i].classList.toggle('on', nl - 1 - i === act2);
  }
  layout();
}
// ---------- Første-gongs-hint (S5): små, kontekstuelle, forsvinn av seg sjølve. Maks 2 visingar per hint (prog.flags['h:…']), éin gong per økt, aldri medan Rampage/kombo er aktiv. ----------
export const HINTS = { grab: 'Trykk GRAB for å hoppe', tuck: 'Hald TUCK på bakken for fart', air: 'Trykk ein triksknapp i lufta', rail: 'Hald ◄/► for balanse på rail', lane: 'Radene: ▲▼ byter rad,\nsjå etter ringen under hinder i di rad' };
function hintTick(s) {
  const r = s.cur; if (!r || !r.T || s.phase !== 'play' || G.paused || set.ctl !== 'buttons' || set.oneButton) return;
  const h = R.hint, busy = r.rampT > 0 || r.mult >= 2 || r.stun > 0;
  if (h) { if (busy || (h.id === 'grab' && (r.air || r.grind)) || (h.id === 'tuck' && r.tuck) || (h.id === 'air' && (r.mv.length || !r.air)) || (h.id === 'rail' && !r.grind) || (h.id === 'lane' && r.laneP < 1)) R.hint = null; return; }
  if (busy) return; const f = prog.flags, ok = (id) => (f['h:' + id] || 0) < 2 && !G.hintSeen[id]; let id = null;
  if (ok('grab') && r.t > 1.2 && r.t < 9 && !r.air && !r.grind) id = 'grab';
  else if (ok('tuck') && r.t > 4 && !r.air && !r.grind && r.vx < 340 && !r.T.sled) id = 'tuck';
  else if (ok('air') && r.air && !r.grind && r.t - r.airStart > 0.35 && !r.mv.length && r.t > 2) id = 'air';
  else if (ok('rail') && r.grind && r.grind.t > 0.35) id = 'rail';
  else if (ok('lane') && R.stats.nrings > 0 && r.t > 2.5 && r.laneP >= 1) id = 'lane';
  if (id) R.showHint(id, HINTS[id]);
}
R.onHint = (id) => { prog.flags['h:' + id] = (prog.flags['h:' + id] || 0) + 1; G.hintSeen[id] = 1; saveProg(); };
function trackFor2(def) { return trackFor(def.pal, def.type); }
function badgeNames(ids) { return ids.map((id) => BADGES.find((b) => b.id === id).n); }
function checkBadges(ctx) { const ids = awardBadges(prog, ctx, today()); if (ids.length) { saveProg(); applySettings(); } return ids; }
function onStageEnd(res) {
  const s = G.sess; const nyQ = applyStageToProgress(prog, res); G.lastRes = res;
  // Spøkelse: lagre beste økt per strekk (etter poeng)
  if ((res.type === 'alpine' || res.type === 'sled') && res.done === 'finish' && res.ghost && res.ghost.length > 6) { const old = store.ghost(res.id); if (!old || res.score > old.s) store.saveGhost(res.id, res.score, res.ghost); }
  // Replay: lagre beste klipp per strekk (inndata-logg)
  if (res.replay) { const old = store.replay(res.id); if (!old || res.replay.trick.pts > old.trick.pts) { store.saveReplay(res.id, res.replay); prog.stats.replays = (prog.stats.replays || 0) + 1; } }
  const rankStage = res.type !== 'bonus' ? store.rank('stage:' + res.id, res.score) : -1;
  if (res.type !== 'bonus' && res.score > 0) G.pend.push({ key: 'stage:' + res.id, e: { s: res.score, t: res.time, d: today() } });
  const ids = checkBadges({ res, ses: s, ev: 'stageEnd' }); saveProg();
  showResult(res, { rec: rankStage >= 0 && rankStage < 3, badges: badgeNames(ids), quests: nyQ, jlines: res.judge ? judgeLines(res.judge, s.seed) : null });
  audio.setTrack('fanfare', true); audio.play(rankStage === 0 ? 'newrec' : 'finish'); audio.setRampage(false); audio.cheer(res.judge && res.judge.avg >= 70 ? 1 : 0.5); updateChrome();
}
function qualifies() { const out = []; const s = G.sess, fin = s.final; if (!fin) return out; if (G.scoreKey === 'total') out.push({ key: 'total', e: { s: fin.score, t: 0, d: today() } }); if (G.daily) out.push({ key: 'daily:' + G.daily.key, e: { s: fin.score, t: 0, d: today() } });
  return out.concat(G.pend).filter((x) => store.rank(x.key, x.e.s) >= 0); }
function finishSession() {
  if (G.finished) return; G.finished = true; const s = G.sess; if (!s.final) s.finalize(true); const fin = s.final;
  if (s.mode === 'hot') { const h = G.hot, p = h.players[h.idx]; p.score = fin.score; p.time = s.results.reduce((a, r) => a + (r.time || 0), 0); p.done = true; h.idx++; if (h.idx >= h.players.length) { prog.flags.hotseat = 1; checkBadges({ ev: 'hot' }); saveProg(); G.mode = 'hotwin'; dom.panel(screens.hotWin(h.players)); audio.play('finish'); } else { G.mode = 'hotpass'; hotShow(); } updateChrome(); return; }
  let merke = 0; if (s.mode === 'daily' && fin.completed) { const st = touchDay(prog, G.daily.key); merke = merkeFor(st); checkBadges({ ev: 'daily' }); }
  if (s.mode === 'round' && s.roundDone > 0) { prog.rounds = Math.max(prog.rounds, s.roundDone); }
  G.merke = merke; saveProg();
  G.pendEntries = qualifies();
  if (G.auto != null) { G.ini = ['B', 'O', 'T']; commitName(); return; }
  if (G.pendEntries.length) { G.ini = store.last().padEnd(3, 'A').slice(0, 3).split(''); G.iniPos = 0; const best = G.pendEntries[0]; dom.panel(screens.name(G.ini, best.key === 'total' ? 'Ny plassering på topplista totalt' : best.key.startsWith('daily') ? 'Ny plassering på dagens liste' : 'Ny plassering på strekklista')); audio.play('newrec'); G.mode = 'name'; }
  else showEnd();
  updateChrome();
}
function showEnd(titleOverride) {
  const s = G.sess, fin = s.final; G.mode = 'end'; const t = titleOverride || (s.over === 'ferdig' ? (s.mode === 'round' ? 'SOGNDALSRUNDEN FERDIG!' : 'ØKTA ER FERDIG') : 'SPELET ER SLUTT');
  dom.panel(screens.end(fin, { title: t, rank: G.rankMsg || '', merke: G.merke || 0, nextRound: false })); if (s.over && s.over !== 'ferdig') audio.play('over'); updateChrome();
}
function onRoundEnd() { const s = G.sess; prog.rounds = Math.max(prog.rounds, s.roundDone); checkBadges({ ev: 'roundEnd', ses: s }); saveProg(); G.mode = 'roundend'; dom.panel(screens.end(s.final, { title: 'SOGNDALSRUNDEN FERDIG!', nextRound: true, merke: 0 })); audio.setTrack('fanfare', true); audio.play('finish'); updateChrome(); }
function showResult(res, ex) {
  const s = G.sess; dom.panel(screens.result(res, ex)); G.lastResult = { res, ex };
  const cv = $('gangpic'); if (cv && s) R.drawGangPic(cv, s.gang.ids, outfitColors());
}function noteWord(line) { if (line && line.ut && !prog.words[line.ut]) { prog.words[line.ut] = 1; saveProg(); const u = UTTRYKK.find((x) => x.nr === line.ut); if (u) dom.toast('Nytt uttrykk i Ordsamlinga: ' + u.t, 2600); checkBadges({ ev: 'word' }); } }function say(e, s) {
  if (!G.talk || !s.cur || !s.cur.mateIds || !s.cur.mateIds.length) return;
  const bs = G.talk.onEvent(e, G.simTime, s.cur.mateIds); for (const b of bs) speak(b, s);
}function speak(b, s) { R.addBubble(b); const gp = G.gang, i = gp.f.findIndex((f) => f.id === b.mate.id), pz = i >= 0 ? gp.pose(i) : null; audio.voice(b.mate, b.str, pz && s.cur ? clamp((pz.x - s.cur.x) / 250, -0.8, 0.8) : 0); noteWord(b.line); }
function handle(evs) {
  const s = G.sess; R.onEvents(evs, s); const hap = set.haptics;
  for (const e of evs) {
    if (s.cur && s.cur.mateIds) say(e, s);
    switch (e.type) {
      case 'stageStart': { const d = STAGES[e.id]; audio.setTrack(trackFor2(d), true); audio.setRampage(false); R.reset(); R.rivalLast = -99; s.ghostPose = null; if (d.type === 'lift') audio.play('lift'); if (d.type === 'bus') audio.play('bus'); G.gang.reset(s.gang.ids); G.talk = new Talk(hash32(s.seed, e.id), set.chat); dom.hide(); updateChrome(); break; }
      case 'jump': audio.play('jump'); break; case 'kick': audio.play('kick'); if (e.big) audio.reverb(0.5, 1100); break; case 'trick': audio.play('trick'); audio.haptic('trick', hap); break;
      case 'land': audio.play(e.q === 'perfect' ? 'perfect' : 'land'); audio.haptic(e.q === 'hard' ? 'hard' : 'land', hap && e.q !== 'ok'); break;
      case 'crash': audio.play('crash'); audio.haptic('crash', hap); break;
      case 'pick': if (BOOSTS.find((b) => b.id === e.k)) audio.play('boost_' + e.k); else audio.play(e.k === 'gullstav' ? 'gold' : 'pick'); break;
      case 'checkpoint': audio.play('checkpoint'); vib(25); break; case 'combo': audio.play('combo'); break;
      case 'near': audio.play('near'); break; case 'smash': audio.play('smash'); break; case 'powder': G.atten++; if (G.atten % 3 === 0) audio.play('powder'); break;
      case 'rampageStart': audio.play('ramp'); audio.setRampage(true, s.cur && s.cur.gangRamp); vib(60); break; case 'rampageEnd': audio.play('rampEnd'); audio.setRampage(false); break; case 'meterFull': audio.play('full'); break;
      case 'gangRampage': audio.setRampage(true, true); audio.play('stinger'); break;
      case 'finish': audio.play('finish'); break; case 'timeout': audio.play('timeout'); break;
      case 'tap': audio.play('climb', { q: e.q }); break; case 'slip': audio.play('slip'); break; case 'good': audio.play('pick'); break; case 'perfect': audio.play('perfect'); break; case 'bonk': audio.play('bonk'); break;
      case 'railOn': audio.play('railOn'); audio.haptic('rail', hap); break; case 'railOff': audio.play('railOff'); break; case 'railFall': audio.play('railFall'); audio.haptic('crash', hap); break; case 'balance': audio.play('balance'); break;
      case 'bigAir': audio.play('bigair'); audio.haptic('big', hap); break; case 'casing': audio.play('casing'); break; case 'pump': audio.play('pump'); break; case 'dropLand': audio.play('drop'); break;
      case 'mate': audio.play('mate'); audio.haptic('mate', hap); break; case 'bombZone': audio.play('bombzone'); break; case 'shield': audio.play('shield'); break; case 'pillow': audio.play('pillow'); break;
      case 'boostOn': case 'boostStored': audio.play('boost_' + e.id); break;
      case 'chorus': audio.chorus(); R.shout('STAO NO PAO!', '#ffd45a', 3, 1.6, 'ch'); noteWord({ ut: 1 }); break;
      case 'continueStart': dom.panel(screens.cont(e.n), 'contfull'); audio.setTrack('cont', true); G.contN = 11; updateChrome(); break;
      case 'continueUsed': dom.hide(); audio.setTrack(trackFor2(s.def), true); updateChrome(); break;
      case 'stageEnd': onStageEnd(e.res); break;
      case 'choice': dom.panel(screens.branch()); audio.setTrack('dag', true); break;
      case 'ride': prog.seen[e.id] = 1; checkBadges({ ev: 'ride', id: e.id }); saveProg(); break;
      case 'roundEnd': onRoundEnd(); break;
      case 'nextRound': dom.hide(); G.mode = 'play'; break;
      case 'gameOver': case 'sessionEnd': finishSession(); break;
      case 'hitstop': G.hitstop = Math.max(G.hitstop, set.reduceFx ? 0 : e.ms); break;
      default: break;
    }
  }
}
// ---------- Handlingar (knappar) ----------
function act(name, el) {
  const d = el ? el.dataset : {}; audio.init(); if (name !== 'toggle' && name !== 'setval') audio.play('click');
  switch (name) {
    case 'map': { const un = prog.rounds >= 1; dom.panel(screens.map(prog, un), 'wide'); G.mode = 'panel'; updateChrome(); break; }
    case 'daily': startDaily(); break;
    case 'hot': G.hotN = G.hotN || 2; G.hotNames = G.hotNames || ['SP1', 'SP2', 'SP3', 'SP4']; dom.panel(screens.hotSetup(G.hotN, G.hotNames)); G.mode = 'panel'; updateChrome(); break;
    case 'hotN': G.hotN = +d.n; dom.panel(screens.hotSetup(G.hotN, G.hotNames)); break;
    case 'hotStart': startHot(G.hotN || 2); break; case 'hotGo': hotGo(); break; case 'hotAgain': startHot(G.hot.n); break;
    case 'scores': showScores('total'); G.mode = 'panel'; updateChrome(); break; case 'scoreTab': showScores(d.key); break;
    case 'badges': dom.panel(screens.badges(prog)); G.mode = 'panel'; updateChrome(); break;
    case 'book': dom.panel(screens.book('tricks', prog), 'wide'); G.mode = 'panel'; updateChrome(); break; case 'bookTab': dom.panel(screens.book(d.tab, prog), 'wide'); break;
    case 'settings': showSettings(); G.mode = 'panel'; updateChrome(); break;
    case 'close': if (G.mode === 'end' || G.mode === 'roundend' || G.mode === 'hotwin') { if (G.mode === 'roundend') { G.sess.quitRound(); G.mode = 'play'; dom.hide(); return; } toAttract(); } else toAttract(); break;
    case 'startNode': startFree(d.node); break;
    case 'setTab': G.setTab = d.tab; showSettings(); break;
    case 'toggle': set[d.key] = !set[d.key]; store.saveSettings(set); applySettings(); refreshPanel(); if (audio.ctx) { audio.setMusic(set.music); audio.setSfx(set.sfx); } break;
    case 'setval': { const k = d.key, v = d.val; if (k === 'ctlmode') { set.oneButton = v === 'one'; set.ctl = v === 'classic' ? 'classic' : 'buttons'; } else set[k] = k === 'bop' ? Number(v) : v; set = cleanSettings(set); store.saveSettings(set); applySettings(); refreshPanel(); break; }
    case 'outfit': prog.outfit = d.id; saveProg(); applySettings(); showSettings(); break; case 'gear': prog.gear = d.id; saveProg(); showSettings(); break;
    case 'clearSelfie': store.clearSelfie(); R.setFace(null); showSettings(); break;
    case 'resetData': store.reset(); prog = store.prog(); set = store.settings(); applySettings(); R.setFace(null); dom.toast('Data nullstilt'); showSettings(); break;
    case 'exportData': exportData(); break;
    case 'install': if (G.installEv) { G.installEv.prompt(); G.installEv = null; } break;
    case 'next': G.pendNext = true; break;
    case 'branch': G.pendChoose = +d.i; dom.hide(); break;
    case 'cont': G.pendCont = true; break;
    case 'nextRound': G.sess.nextRound(); G.mode = 'play'; dom.hide(); updateChrome(); break;
    case 'again': if (G.sess && G.sess.mode === 'round') startRound(); else if (G.sess && G.sess.mode === 'daily') startDaily(); else if (G.sess && G.sess.mode === 'free') startFree(G.sess.route[0]); else startRound(); break;
    case 'share': shareCard(); break;
    case 'pause': pause(); break; case 'resume': resume(); break; case 'quit': G.paused = false; if (G.sess) { G.sess.gameOver('avslutta'); } else toAttract(); break;
    case 'ramp': G.pendRamp = true; break; case 'skipBonus': if (G.sess) G.sess.skipBonus(); break;
    case 'replay': { const rp = G.lastResult && G.lastResult.res.replay; if (rp) startReplay(rp); break; } case 'replayEnd': endReplay(); break;
    case 'iniUp': case 'iniDn': { const i = +d.i; const c = G.ini[i].charCodeAt(0) - 65 + (name === 'iniUp' ? 1 : 25); G.ini[i] = String.fromCharCode(65 + (c % 26)); $('ini' + i).textContent = G.ini[i]; break; }
    case 'iniOk': commitName(); break;
    default: break;
  }
}
function exportData() {
  const blob = new Blob([store.exportAll()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rindabotn-rampage-framdrift.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); dom.toast('Framdrift eksportert');
}
function importData(file) {
  if (!file) return; const fr = new FileReader(); fr.onload = () => { const r = store.importAll(String(fr.result)); if (r.ok) { prog = store.prog(); set = store.settings(); applySettings(); loadSelfie(); dom.toast('Framdrift importert (' + r.n + ' felt)'); showSettings(); } else dom.toast('Import feila: ' + r.why, 3200); }; fr.onerror = () => dom.toast('Klarte ikkje lese fila'); fr.readAsText(file);
}
// ---------- Replay (B1): inndata-logg spelt av i sakte film ----------
function startReplay(rp) {
  G.replay = { rp, rep: null, acc: 0 }; G.mode = 'replay'; dom.hide(); resetReplay(); $('rbar').hidden = false; $('rbarT').textContent = 'REPLAY – BESTE TRIKS: ' + rp.trick.n.toUpperCase(); $('pad').hidden = true; $('btnPause').hidden = true; audio.setTrack('fanfare', true);
}
function resetReplay() {
  const rp = G.replay.rp; const rep = new Replayer(rp); while (rep.run.t < rp.trick.t0 && rep.step()) rep.run.events.length = 0;
  G.replay.rep = rep; G.replay.fake = { cur: rep.run, def: rep.def, phase: 'play', rival: null, rivalDef: null, liveScore: rep.run.score, ghostPose: null, node: rp.id };
  R.reset(); R.fade = 0; G.gang = new Gang(rp.seed); G.gang.reset(rep.run.mateIds); R.gangObj = G.gang;
}
function replayStep() {
  const rp = G.replay; if (!rp) return; const rep = rp.rep, r = rep.run;
  if (!rep.step() || r.t >= rp.rp.trick.t1) { resetReplay(); return; }
  const evs = r.events.splice(0); G.gang.update(r, DT, evs); rp.fake.liveScore = r.score; if (evs.length) R.onEvents(evs, rp.fake);
}
function endReplay() { G.replay = null; G.mode = 'play'; $('rbar').hidden = true; R.gangObj = G.gang; if (G.lastResult && G.sess) { G.gang = new Gang(G.sess.seed); G.gang.reset(G.sess.gang.ids); R.gangObj = G.gang; showResult(G.lastResult.res, G.lastResult.ex); } updateChrome(); }

function commitName() {
  const ini = G.ini.join(''); store.saveLast(ini); const ent = G.pendEntries || []; let top = '';
  for (const x of ent) { const i = store.addScore(x.key, { n: ini, ...x.e }); if (i === 0 && x.key === 'total') top = 'NY REKORD – PLASS 1!'; else if (i >= 0 && !top) top = 'PLASS ' + (i + 1); }
  G.rankMsg = top; G.pendEntries = []; showEnd();
}
function showScores(key) {
  const tabs = [['total', 'Totalt'], ['daily:' + today(), 'Dagleg']].concat(['holen', 'neuman', 'kalvavatni', 'hodlekveskogen', 'gunvordalen', 'trakk', 'pulk', 'c_blaa'].map((id) => ['stage:' + id, STAGES[id].name.split(' ')[0]]));
  const lab = (tabs.find((t) => t[0] === key) || tabs[0])[1]; dom.panel(screens.scores(key, tabs, store.scores(key), lab), 'wide');
}
function refreshPanel() { if (G.paused) dom.panel(screens.pause(set)); else showSettings(); }
function showSettings() { dom.panel(screens.settings(set, prog, !!store.selfie(), !!G.installEv, G.setTab || 'kontroll'), 'wide'); const f = $('selfieFile'); if (f) f.onchange = (e) => readSelfie(e.target.files && e.target.files[0]); const im = $('importFile'); if (im) im.onchange = (e) => importData(e.target.files && e.target.files[0]); }
function readSelfie(file) {
  if (!file) return; if (!file.type.startsWith('image/')) { dom.toast('Fila er ikkje eit bilete'); return; } if (file.size > 15 * 1024 * 1024) { dom.toast('Biletet er for stort'); return; }
  const img = new Image(), url = URL.createObjectURL(file); img.onload = () => { const s = Math.min(img.width, img.height), k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96); URL.revokeObjectURL(url); store.saveSelfie(k.toDataURL('image/png')); loadSelfie(); dom.toast('Selfie lagra – berre på denne eininga'); showSettings(); };
  img.onerror = () => { URL.revokeObjectURL(url); dom.toast('Klarte ikkje lese biletet'); }; img.src = url;
}
function pause() { if (G.mode !== 'play' || !G.sess || G.paused) return; if (G.sess.phase !== 'play' && G.sess.phase !== 'banner') return; G.paused = true; dom.panel(screens.pause(set)); audio.paused = true; updateChrome(); }
function resume() { G.paused = false; dom.hide(); audio.paused = false; if (audio.ctx) audio.ctx.resume(); updateChrome(); }
// ---------- Poengkort (canvas → PNG) ----------
export function makeCard(fin, name, date, extra = {}) {
  const k = document.createElement('canvas'); k.width = 1280; k.height = 720; const c = k.getContext('2d'); c.imageSmoothingEnabled = false; c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#2e86d1'); g.addColorStop(1, '#f5dcc0'); c.fillStyle = g; c.fillRect(0, 0, 640, 360);
  c.fillStyle = '#6d82ab'; for (let x = 0; x < 640; x += 4) c.fillRect(x, 190 - 40 * Math.abs(Math.sin(x / 90) + 0.4 * Math.sin(x / 31)), 4, 170); c.fillStyle = '#f4f8fb'; c.fillRect(0, 316, 640, 44);
  c.fillStyle = '#0b1f3a'; c.fillRect(60, 22, 520, 296); c.fillStyle = '#ffd45a'; c.fillRect(60, 22, 520, 4); c.fillRect(60, 314, 520, 4);
  text(c, 'RINDABOTN RAMPAGE', 320, 40, 3, '#ffd45a', 'c'); text(c, NAMN.under, 320, 70, 1, '#fff', 'c');
  text(c, name || 'SPELAR', 320, 104, 4, '#fff', 'c'); text(c, fmtN(fin.score) + ' POENG', 320, 150, 4, '#ffd45a', 'c', '#c8372d');
  const gr = fin.grade; c.fillStyle = gr === 'S+' || gr === 'S' ? '#ffd45a' : '#f4f8fb'; c.fillRect(270, 206, 100, 64); text(c, gr, 320, 218, 5, '#0b1f3a', 'c', null);
  text(c, 'KARAKTER', 320, 190, 1, '#9fb7d6', 'c'); text(c, (extra.line || ('OMGANG ' + (fin.level + 1) + ' – ' + fin.stages + ' STREKK')), 320, 290, 2, '#fff', 'c'); text(c, date, 80, 294, 1, '#9fb7d6'); text(c, 'SOGNDAL PAO SKI', 560, 294, 1, '#9fb7d6', 'r');
  return k;
}
function shareCard() {
  const s = G.sess; if (!s || !s.final) return; const name = store.last(), date = today(); const k = makeCard(s.final, name, date);
  k.toBlob(async (blob) => {
    G.cardBlob = blob; prog.flags.deling = 1; checkBadges({ ev: 'share' }); saveProg();
    const file = new File([blob], 'rindabotn-rampage-poengkort.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: NAMN.spel, text: `${name}: ${fmtN(s.final.score)} poeng, karakter ${s.final.grade}` }); dom.toast('Delt!'); return; } } catch { /* avbrote */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rindabotn-rampage-poengkort.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); dom.toast('Poengkort lagra');
  }, 'image/png');
}
// ---------- Løkke ----------
function inputType(s) { if (!s || s.phase !== 'play' || !s.def) return 'ui'; const t = s.def.type; return t === 'lift' || t === 'bus' ? 'ride' : t; }
function attractStep() {
  G.pageT += DT; const durs = [4.5, 14, 6, 4]; let adv = G.pageT > durs[G.page];
  if (G.page === 1) { if (!G.demo) { const ids = ['holen', 'neuman', 'kalvavatni', 'trakk', 'hodlekveskogen']; G.demo = new Session({ mode: 'free', stage: ids[G.demoN++ % ids.length], seed: 4242 + G.demoN * 17, bot: 0.92, autoAdvance: true, prog, settings: { ghost: false } }); G.demo.update(DT, {}); }
    G.demo.update(DT, {}); G.demo.events.length = 0; if (G.demo.phase === 'result' || G.demo.phase === 'end') adv = true; if (G.demo.cur && G.demo.cur.rampT > 0) audio.setRampage(true); else audio.setRampage(false); }
  if (adv) { G.page = (G.page + 1) % 4; G.pageT = 0; G.demo = null; if (G.page === 0) audio.setTrack('attract'); }
}
function stepOnce() {
  if (G.hitstop > 0) { G.hitstop -= DT * 1000; return; }
  G.steps++;
  if (G.mode === 'attract') attractStep();
  else if (G.mode === 'replay') replayStep();
  else if ((G.mode === 'play' || (G.mode === 'roundend' && G.auto != null)) && G.sess && !G.paused) {
    const s = G.sess; const type = inputType(s); let inp = {};
    if (G.auto == null) { inp = input.poll({ type, air: !!(s.cur && s.cur.air), grind: !!(s.cur && s.cur.grind), oneButton: set.oneButton, airT: s.cur && s.cur.T ? () => popAirTime(s.cur) : null }); if (type === 'ui') inp = { next: inp.next }; }
    if (G.pendNext) { inp.next = true; G.pendNext = false; } if (G.pendCont) { inp.cont = true; G.pendCont = false; } if (G.pendChoose != null) { inp.choose = G.pendChoose; G.pendChoose = null; } if (G.pendRamp) { inp.rampage = true; G.pendRamp = false; }
    s.update(DT, inp); G.simTime += DT;
    const evs = s.events.length ? s.events.splice(0) : null;
    if (s.cur && s.cur.T && s.cur.mateIds && (s.def.type === 'alpine' || s.def.type === 'sled')) { G.gang.update(s.cur, DT, evs); if ((G.steps & 7) === 0) for (const b of G.talk.flush(G.simTime)) speak(b, s); }
    if (evs) handle(evs);
    if (s.phase === 'continue') { const n = Math.max(0, Math.ceil(s.contT)); if (n !== G.contN) { G.contN = n; const e = $('contNum'); if (e) e.textContent = n; audio.play('cont', { n }); } }
    // spøkelse, lydtilstand og HUD-knappar
    if (s.cur && s.cur.T && G.ghostArr[s.def.id] && set.ghost) { const gp = ghostAt(G.ghostArr[s.def.id], s.cur.t); s.ghostPose = gp && !gp.done ? gp : null; } else s.ghostPose = null;
    if (s.phase === 'play' && s.cur && s.cur.T && (G.steps % 4) === 0) { const r = s.cur; audio.live(r.vx / 430, r.pow ? 'powder' : s.def.pal === 'kvitt' ? 'ice' : 'hard', !!r.grind, r.air); if ((G.steps % 20) === 0) audio.setIntensity({ speed: r.vx / 430, combo: r.mult, mates: r.mates, ramp: r.rampT > 0, gangRamp: r.gangRamp }); }
    if (s.phase === 'play' && (G.steps & 3) === 0) updateChrome(); if (s.phase === 'play' && (G.steps & 7) === 0) hintTick(s);
  } else input.poll({ type: 'ui' });
  audio.tick(DT);
}
let last = 0, acc = 0;
function frame(dt) {
  if (!G.manual) {
    // Big Jump: slow-motion på toppen (valfri; berre visning – simuleringa er den same)
    let ts = 1; const s = G.sess; if (set.slowmo && !set.reduceFx && G.mode === 'play' && s && s.cur && s.cur.air && s.cur.lastLip && s.cur.lastLip.big && Math.abs(s.cur.vy) < 170 && s.phase === 'play') ts = 0.55;
    if (G.mode === 'replay') ts = 0.4;
    acc += dt * ts; let n = 0; while (acc >= DT && n < 6) { stepOnce(); acc -= DT; n++; } if (n === 6) acc = 0;
  }
  render(dt);
}
function render(dt) {
  const s = G.sess, att = G.mode === 'attract';
  if (att) { const demo = G.page === 1 && G.demo && G.demo.cur ? G.demo : null; R.draw({ sess: demo, title: !demo, demo: !!demo, attract: true, page: G.page, scores: store.scores('total') }, dt); R.attract({ page: G.page, demo: !!demo, scores: store.scores('total') }); if (demo) { text(R.c, 'DEMO', 6, 336, 2, '#ffd45a'); } }
  else if (G.mode === 'replay' && G.replay) { R.draw({ sess: G.replay.fake, gang: G.gang, ghostPose: null }, dt); text(R.c, 'REPLAY', 6, 336, 2, '#ff6bd6'); }
  else if (G.mode === 'play' && s && s.cur) R.draw({ sess: s, ghostPose: s.ghostPose, gang: G.gang }, dt);
  else R.draw({ sess: null, title: true, page: 3 }, dt);
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; frame(dt); }
function fit() { const w = stage.clientWidth; document.documentElement.style.setProperty('--u', (w / 640).toFixed(3)); applyRS(); applySize(); layout(true); if (innerHeight > innerWidth) pause(); }
// ---------- Konami og cameo ----------
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
function unlockKonami() { if (prog.secrets.konami) { dom.toast('Du har alt koden'); return; } prog.secrets.konami = true; prog.outfit = 'gull'; checkBadges({ ev: 'secret' }); saveProg(); applySettings(); audio.init(); audio.play('secret'); dom.toast('GAMAL KODE, NY DRAKT! GULLSKIBUMS OPNA'); R.shout && R.shout('GAMAL KODE!', '#ffd45a', 3, 1.6); }
addEventListener('keydown', (e) => {
  if (e.repeat) return; G.kbuf.push(e.code); if (G.kbuf.length > 10) G.kbuf.shift(); if (G.kbuf.join() === KONAMI.join() && (G.mode === 'attract' || G.mode === 'panel')) unlockKonami();
  if (G.mode === 'attract' && $('panel').hidden && (e.code === 'Enter' || e.code === 'Space')) { audio.init(); startRound(); }
  if (G.mode === 'name') { if (/^Key[A-Z]$/.test(e.code)) { G.ini[G.iniPos] = e.code[3]; const el = $('ini' + G.iniPos); if (el) el.textContent = e.code[3]; G.iniPos = Math.min(2, G.iniPos + 1); } else if (e.code === 'Enter') commitName(); else if (e.code === 'ArrowLeft') G.iniPos = Math.max(0, G.iniPos - 1); else if (e.code === 'ArrowRight') G.iniPos = Math.min(2, G.iniPos + 1); }
  if ((e.code === 'Escape' || e.code === 'KeyP') && G.mode === 'play') { G.paused ? resume() : pause(); }
  if (G.mode === 'play' && G.sess && G.sess.phase === 'choice') { if (e.code === 'Digit1') { G.pendChoose = 0; dom.hide(); } if (e.code === 'Digit2') { G.pendChoose = 1; dom.hide(); } }
  if (G.mode === 'play' && G.sess && (G.sess.phase === 'result') && (e.code === 'Enter' || e.code === 'Space')) { G.pendNext = true; }
  if (G.mode === 'play' && G.sess && G.sess.phase === 'continue' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyC')) G.pendCont = true;
});
input.onToken = (t) => { if (G.mode !== 'attract') return; const need = 'UUDDLRLR'; if (t.slice(-8).join('') === need) { G.konami = 2; setTimeout(() => { G.konami = 0; }, 6000); dom.toast('B … A ?'); } };
input.onTap = (q, o) => {
  audio.init();
  if (G.mode === 'attract' && $('panel').hidden) { if (G.konami > 0) { G.konami--; if (G.konami === 0) unlockKonami(); return; } startRound(); return; }
  if (G.mode === 'play' && R.cameo && !G.paused) { const px = q.x * 640, py = q.y * 360, c = R.cameo; if (px >= c.x - 10 && px <= c.x + c.w + 10 && py >= c.y - 10 && py <= c.y + c.h + 10 && !G.cameoGot) { G.cameoGot = true; prog.flags.cameo = 1; if (G.sess.cur) G.sess.cur.score += 1000; checkBadges({ ev: 'cameo' }); saveProg(); audio.play('gold'); dom.toast('Hei, Fjøraflyg! +1000'); R.shout('HEI, FJØRAFLYG!', '#9fe8ff', 2, 1.4); } }
};
$('ui').addEventListener('input', (e) => { const sl = e.target.closest && e.target.closest('[data-slide]'); if (!sl) return; set[sl.dataset.slide] = Math.max(0, Math.min(1, Number(sl.value) / 100)); store.saveSettings(set); applySettings(); });
// Klikk i panel: delegering
$('ui').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { act(b.dataset.act, b); return; } if (e.target.closest('#panel') && G.sess && G.sess.phase === 'continue' && G.mode === 'play') act('cont', null); });
addEventListener('resize', fit); addEventListener('orientationchange', fit);
addEventListener('blur', () => pause()); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); document.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); G.installEv = e; });
// ---------- PWA ----------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const sw = navigator.serviceWorker, had = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (had) $('oppdater').hidden = false; });
  sw.register('./sw.js').catch(() => {});
}
$('btnReload').addEventListener('click', () => location.reload());
// ---------- Oppstart ----------
applySettings(); loadSelfie(); fit(); toAttract(); updateChrome();
if (TEST) {
  window.__rr = {
    respawn, view: { drawPose, SKI_CORE_COLOR, skierPose, newPose, posePoints, poseBounds, laneStep, laneOffS, winTime, tfX, tfY, LANE_CSS, zoomForSpeed, FIG }, layout: () => G.layout, relayout: () => layout(true), setRS: applyRS, effSize, SIZES, hintTick, HINTS, popAirTime,
    G, R, store, prog: () => prog, set: () => set, audio, input, STAGES, Session,
    sess: () => G.sess, state: () => ({ mode: G.mode, page: G.page, phase: G.sess && G.sess.phase, node: G.sess && G.sess.node, level: G.sess && G.sess.level, score: G.sess && G.sess.liveScore, steps: G.steps, paused: G.paused }),
    seed(n) { G.seed0 = n; }, step(n = 1) { for (let i = 0; i < n; i++) stepOnce(); }, render(dt = 1 / 60) { render(dt); },
    manual(v) { G.manual = !!v; }, auto(skill, maxLevel = 0) { G.auto = skill; G.maxLevel = maxLevel; }, act, startRound, startFree, startDaily, startHot, hotGo, toAttract, makeCard, shareCard, showScores, showSettings, readSelfie, finishSession, commitName,
    inject(o) { input.forced = o; }, gang: () => G.gang, talk: () => G.talk, pad: () => $('pad'), replay: () => G.replay, startReplay, endReplay, importData, exportData, Replayer, cleanSettings, setSet(o) { Object.assign(set, o); set = cleanSettings(set); store.saveSettings(set); applySettings(); }, setProg(p) { Object.assign(prog, p); saveProg(); applySettings(); }, reloadProg() { prog = store.prog(); set = store.settings(); applySettings(); }, today, unlockKonami,
  };
}
requestAnimationFrame((t) => { last = t; requestAnimationFrame(loop); });
