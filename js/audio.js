// Rindabotn Rampage v2 – audio.js: chiptune, lagdelt musikk, reaktive effektar, stemmer og haptikk generert med WebAudio. Ingen lydfiler.
import { clamp, mulberry32, hash32 } from './engine.js';
const SC = { pent: [0, 2, 4, 7, 9], minp: [0, 3, 5, 7, 10], major: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10] };
// Låtar: bpm, rot (Hz), skala, akkordrekkje (skalasteg), lead-bølgje, tettleik, trommer
export const TRACKS = {
  attract: { bpm: 124, root: 220, sc: 'major', prog: [0, 3, 4, 0], lead: 'square', dens: 0.75, drums: 1, seed: 1 },
  morgon: { bpm: 126, root: 196, sc: 'pent', prog: [0, 2, 3, 2], lead: 'square', dens: 0.7, drums: 1, seed: 2 },
  dag: { bpm: 132, root: 220, sc: 'major', prog: [0, 4, 3, 4], lead: 'square', dens: 0.75, drums: 1, seed: 3 },
  kvitt: { bpm: 104, root: 196, sc: 'pent', prog: [0, 3, 2, 3], lead: 'triangle', dens: 0.5, drums: 0, seed: 4 },
  skog: { bpm: 112, root: 164.8, sc: 'dor', prog: [0, 5, 3, 4], lead: 'square', dens: 0.65, drums: 1, seed: 5 },
  ettermiddag: { bpm: 130, root: 185, sc: 'minp', prog: [0, 3, 5, 3], lead: 'sawtooth', dens: 0.7, drums: 1, seed: 6 },
  skumring: { bpm: 152, root: 174.6, sc: 'minp', prog: [0, 0, 3, 4], lead: 'sawtooth', dens: 0.85, drums: 2, seed: 7 },
  maane: { bpm: 138, root: 207, sc: 'major', prog: [0, 3, 0, 4], lead: 'square', dens: 0.8, drums: 1, seed: 8 },
  gull: { bpm: 140, root: 233, sc: 'major', prog: [0, 4, 5, 3], lead: 'square', dens: 0.8, drums: 1, seed: 9 },
  lift: { bpm: 84, root: 196, sc: 'pent', prog: [0, 3, 2, 4], lead: 'triangle', dens: 0.4, drums: 0, seed: 10 },
  bus: { bpm: 98, root: 207, sc: 'dor', prog: [0, 3, 0, 4], lead: 'triangle', dens: 0.6, drums: 1, seed: 11 },
  bonus: { bpm: 156, root: 247, sc: 'major', prog: [0, 3, 4, 3], lead: 'square', dens: 0.9, drums: 2, seed: 12 },
  cont: { bpm: 136, root: 164.8, sc: 'minp', prog: [0, 0, 3, 0], lead: 'sawtooth', dens: 0.6, drums: 2, seed: 13 },
  fanfare: { bpm: 120, root: 261.6, sc: 'major', prog: [0, 4, 0, 4], lead: 'square', dens: 0.9, drums: 1, seed: 14 },
  park: { bpm: 128, root: 233, sc: 'dor', prog: [0, 3, 4, 3], lead: 'square', dens: 0.8, drums: 1, seed: 15 },
  bomb: { bpm: 160, root: 196, sc: 'minp', prog: [0, 0, 5, 4], lead: 'sawtooth', dens: 0.9, drums: 2, seed: 16 },
};
export const trackFor = (pal, type) => (type === 'lift' ? 'lift' : type === 'bus' ? 'bus' : type === 'bonus' ? 'bonus' : type === 'climb' ? 'gull' : pal === 'gull' ? 'gull' : TRACKS[pal] ? pal : 'dag');
export const HAPTICS = { land: [18], hard: [40, 20, 30], rail: [8, 14, 8, 14, 8], crash: [60, 30, 45], mate: [15, 30, 15], big: [25, 30, 40], trick: [14] };
class Audio {
  constructor() { this.ctx = null; this.music = true; this.sfxOn = true; this.track = null; this.step = 0; this.next = 0; this.ramp = false; this.gangRamp = false; this.stats = { notes: 0, sfx: 0, tracks: {}, voices: 0, layers: {} }; this.pat = {}; this.vol = { mus: 0.7, sfx: 0.8, chat: 0.8 }; this.paused = false; this.lay = { drums: 1, bass: 1, lead: 1, arp: 0, high: 0 }; this.grindOn = false; this.wind = 0; this.hiss = 0; this.kind = 'hard'; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return false;
    try { this.ctx = new AC(); } catch { return false; }
    const c = this.ctx; this.master = c.createGain(); this.master.gain.value = 0.7;
    // master-limiter: kompressor med hard knee/ratio + utgangsforsterking slik at ingenting klipper
    this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -10; this.lim.knee.value = 0; this.lim.ratio.value = 20; this.lim.attack.value = 0.002; this.lim.release.value = 0.12; this.master.connect(this.lim); this.lim.connect(c.destination);
    this.mus = c.createGain(); this.mus.connect(this.master); this.sfx = c.createGain(); this.sfx.connect(this.master); this.chat = c.createGain(); this.chat.connect(this.master);
    this.setVolumes(this.vol.mus, this.vol.sfx, this.vol.chat);
    const len = c.sampleRate; const b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let x = 1; for (let i = 0; i < len; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; } this.nbuf = b;
    // hall (generert impulsrespons)
    try { this.rev = c.createConvolver(); const n = Math.floor(c.sampleRate * 1.1), ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const dd = ir.getChannelData(ch); let y = 7 + ch; for (let i = 0; i < n; i++) { y = (y * 16807) % 2147483647; dd[i] = ((y / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 2.6); } } this.rev.buffer = ir; this.revSend = c.createGain(); this.revSend.gain.value = 0; this.revSend.connect(this.rev); this.rev.connect(this.master); } catch { this.rev = null; }
    // kontinuerlege lag: ski, vind, grind
    this.hissG = c.createGain(); this.hissG.gain.value = 0; this.hissF = c.createBiquadFilter(); this.hissF.type = 'bandpass'; this.hissF.frequency.value = 2500; this.hissF.Q.value = 0.7;
    this.windG = c.createGain(); this.windG.gain.value = 0; this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass'; this.windF.frequency.value = 500;
    for (const [g, f] of [[this.hissG, this.hissF], [this.windG, this.windF]]) { const s = c.createBufferSource(); s.buffer = this.nbuf; s.loop = true; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(); }
    this.grO = c.createOscillator(); this.grO.type = 'sawtooth'; this.grO.frequency.value = 300; this.grG = c.createGain(); this.grG.gain.value = 0; this.grO.connect(this.grG); this.grG.connect(this.sfx); this.grO.start();
    return true;
  }
  setVolumes(m, s, ch) { this.vol = { mus: m, sfx: s, chat: ch }; if (!this.ctx) return; const t = this.ctx.currentTime; this.mus.gain.setTargetAtTime(this.music ? 0.3 * m : 0, t, 0.03); this.sfx.gain.setTargetAtTime(this.sfxOn ? 0.7 * s : 0, t, 0.03); this.chat.gain.setTargetAtTime(0.45 * ch, t, 0.03); }
  setMusic(v) { this.music = !!v; this.setVolumes(this.vol.mus, this.vol.sfx, this.vol.chat); }
  setSfx(v) { this.sfxOn = !!v; this.setVolumes(this.vol.mus, this.vol.sfx, this.vol.chat); }
  tone(f0, f1, dur, type = 'square', vol = 0.3, delay = 0, bus = null, pan = 0) { const c = this.ctx; if (!c) return; this.tone_at(f0, f1, dur, type, vol, c.currentTime + delay, bus || this.sfx, pan); }
  tone_at(f0, f1, dur, type, vol, t, bus, pan = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(bus); } else g.connect(bus); o.start(t); o.stop(t + dur + 0.03); this.stats.notes++;
  }
  noise(dur, vol = 0.3, f = 1500, type = 'lowpass', delay = 0, bus = null, t0 = null, pan = 0) {
    const c = this.ctx; if (!c) return; const t = (t0 != null ? t0 : c.currentTime + delay), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nbuf; fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(bus || this.sfx); } else g.connect(bus || this.sfx); s.start(t, (this.stats.sfx * 0.137) % 0.5); s.stop(t + dur + 0.02);
  }
  reverb(amount = 0.5, ms = 900) { if (!this.rev) return; const t = this.ctx.currentTime; this.revSend.gain.cancelScheduledValues(t); this.revSend.gain.setTargetAtTime(amount, t, 0.02); this.revSend.gain.setTargetAtTime(0, t + ms / 1000, 0.3); }
  cheer(amount = 1) { const c = this.ctx; if (!c) return; const t = c.currentTime; for (let k = 0; k < 3; k++) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nbuf; f.type = 'bandpass'; f.frequency.setValueAtTime(900 + k * 500, t); f.frequency.linearRampToValueAtTime(1500 + k * 400, t + 0.9); f.Q.value = 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * amount, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); s.connect(f); f.connect(g); g.connect(this.sfx); if (this.revSend) g.connect(this.revSend); s.start(t, 0.1 * k); s.stop(t + 1.3); } this.stats.sfx++; }
  // Kontinuerleg tilstand: fart (0–1), underlag, grind. Kalla kvar ramme frå app.js.
  live(speed, kind, grind, air) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, sp = clamp(speed, 0, 1.3);
    const hiss = air ? 0.01 : (kind === 'powder' ? 0.2 : kind === 'ice' ? 0.12 : 0.15) * sp; this.hissG.gain.setTargetAtTime(this.sfxOn ? hiss : 0, t, 0.05); this.hissF.frequency.setTargetAtTime(kind === 'powder' ? 1500 : kind === 'ice' ? 4200 : 2800, t, 0.1);
    this.windG.gain.setTargetAtTime(this.sfxOn ? 0.03 + 0.2 * sp * sp : 0, t, 0.1); this.windF.frequency.setTargetAtTime(300 + 900 * sp, t, 0.1);
    this.grG.gain.setTargetAtTime(this.sfxOn && grind ? 0.06 : 0, t, 0.04); this.grO.frequency.setTargetAtTime(160 + 420 * sp, t, 0.05); this.grindOn = !!grind; this.stats.live = (this.stats.live || 0) + 1;
  }
  haptic(kind, on = true) { if (on && typeof navigator !== 'undefined' && navigator.vibrate && HAPTICS[kind]) { try { navigator.vibrate(HAPTICS[kind]); } catch { /* ingen */ } } this.stats.haptics = (this.stats.haptics || 0) + 1; }
  // Chiptune-stemme for kompisar: kort blip med eigen tonehøgd per replikk
  voice(mate, text, pan = 0) {
    if (!this.ctx || !mate) return; const n = Math.min(6, 2 + Math.floor(text.length / 8)), h = hash32(text), c = this.ctx;
    for (let i = 0; i < n; i++) { const f = mate.pitch * Math.pow(2, (((h >> (i * 3)) & 7) - 2) / 12); this.tone_at(f, f * 1.03, 0.07, mate.wave, 0.22, c.currentTime + i * 0.065, this.chat, pan); }
    this.stats.voices++;
  }
  chorus() { if (!this.ctx) return; for (let i = 0; i < 4; i++) { const f = 196 * Math.pow(2, [0, 4, 7, 12][i] / 12); for (let k = 0; k < 3; k++) this.tone(f, f, 0.22, 'square', 0.12, k * 0.25, this.chat); } this.cheer(0.8); this.stats.voices++; }
  // Effektar
  play(name, o = {}) {
    if (!this.ctx || !this.sfxOn) return; this.stats.sfx++; const pan = o.pan || 0, T = (f0, f1, d, ty, v, dl) => this.tone(f0, f1, d, ty, v, dl || 0, null, pan);
    switch (name) {
      case 'click': T(900, 1300, 0.05, 'square', 0.12); break;
      case 'jump': T(300, 700, 0.12, 'square', 0.14); break;
      case 'kick': T(200, 900, 0.18, 'square', 0.16); this.noise(0.1, 0.12, 3000, 'highpass', 0, null, null, pan); break;
      case 'trick': [660, 880, 1320].forEach((f, i) => T(f, f, 0.08, 'square', 0.14, i * 0.05)); break;
      case 'land': this.noise(0.12, 0.25, 700, 'lowpass', 0, null, null, pan); T(180, 90, 0.12, 'sine', 0.3); break;
      case 'perfect': [880, 1175, 1568].forEach((f, i) => T(f, f, 0.1, 'triangle', 0.2, i * 0.04)); break;
      case 'crash': this.noise(0.35, 0.45, 600, 'lowpass', 0, null, null, pan); T(220, 50, 0.4, 'sawtooth', 0.3); T(90, 40, 0.3, 'square', 0.2, 0.05); break;
      case 'pick': T(880, 1760, 0.12, 'triangle', 0.22); T(1320, 1760, 0.12, 'triangle', 0.16, 0.06); break;
      case 'gold': [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => T(f, f, 0.12, 'square', 0.18, i * 0.07)); break;
      case 'checkpoint': [523, 784, 1046].forEach((f, i) => T(f, f, 0.14, 'square', 0.2, i * 0.08)); break;
      case 'combo': T(600, 1200, 0.15, 'square', 0.15); break;
      case 'near': T(1400, 800, 0.08, 'triangle', 0.15); break;
      case 'smash': this.noise(0.15, 0.3, 2500, 'bandpass'); T(400, 120, 0.12, 'square', 0.2); break;
      case 'powder': this.noise(0.08, 0.1, 5000, 'highpass'); break;
      case 'ramp': [220, 330, 440, 660, 880].forEach((f, i) => T(f, f * 2, 0.14, 'sawtooth', 0.2, i * 0.06)); this.noise(0.5, 0.2, 2000, 'bandpass'); break;
      case 'rampEnd': T(800, 200, 0.4, 'sawtooth', 0.2); break;
      case 'full': [880, 1109, 1319, 1760].forEach((f, i) => T(f, f, 0.1, 'square', 0.15, i * 0.06)); break;
      case 'finish': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => T(f, f, 0.14, 'square', 0.18, i * 0.09)); break;
      case 'timeout': T(500, 120, 0.7, 'sawtooth', 0.25); break;
      case 'tick': T(o.hi ? 1500 : 1000, o.hi ? 1500 : 1000, 0.04, 'square', 0.18); break;
      case 'climb': T(o.q === 'perfect' ? 1200 : 700, o.q === 'perfect' ? 1500 : 600, 0.06, 'triangle', 0.18); break;
      case 'slip': T(300, 100, 0.25, 'sawtooth', 0.2); break;
      case 'bonk': T(200, 80, 0.2, 'square', 0.2); break;
      case 'lift': this.noise(0.6, 0.12, 400); break;
      case 'bus': T(70, 60, 0.35, 'sawtooth', 0.12); this.noise(0.3, 0.1, 300); break;
      case 'cont': T(o.n > 3 ? 660 : 880, o.n > 3 ? 660 : 440, 0.15, 'square', 0.25); break;
      case 'over': [392, 330, 262, 196].forEach((f, i) => T(f, f * 0.9, 0.25, 'sawtooth', 0.22, i * 0.2)); break;
      case 'newrec': [523, 659, 784, 1046, 1318, 1046, 1318, 1568].forEach((f, i) => T(f, f, 0.16, 'square', 0.2, i * 0.1)); this.tone(262, 262, 0.9, 'triangle', 0.2, 0); break;
      case 'secret': [784, 988, 1175, 1568, 1976].forEach((f, i) => T(f, f, 0.12, 'triangle', 0.2, i * 0.07)); break;
      // v2
      case 'railOn': T(1200, 600, 0.07, 'square', 0.2); this.noise(0.12, 0.2, 5000, 'highpass', 0, null, null, pan); break;
      case 'railOff': T(500, 1100, 0.1, 'square', 0.16); break;
      case 'railFall': T(500, 90, 0.35, 'sawtooth', 0.22); this.noise(0.25, 0.3, 900); break;
      case 'balance': T(1568, 1568, 0.06, 'triangle', 0.16); break;
      case 'bigair': this.cheer(1); this.reverb(0.6, 1200); [523, 784, 1046].forEach((f, i) => T(f, f, 0.18, 'triangle', 0.2, i * 0.09)); break;
      case 'casing': T(160, 90, 0.18, 'square', 0.2); this.noise(0.12, 0.25, 500); break;
      case 'pump': T(420, 640, 0.08, 'triangle', 0.18); break;
      case 'drop': T(700, 120, 0.4, 'triangle', 0.22); this.reverb(0.4, 900); break;
      case 'mate': [523, 659, 784, 1046].forEach((f, i) => T(f, f, 0.1, 'square', 0.18, i * 0.06)); break;
      case 'bombzone': [330, 440, 554, 740, 988].forEach((f, i) => T(f, f, 0.12, 'sawtooth', 0.18, i * 0.05)); break;
      case 'boost_fartsfelt': T(300, 1500, 0.3, 'sawtooth', 0.2); break;
      case 'boost_turbo': T(500, 1000, 0.25, 'square', 0.2); T(700, 1400, 0.25, 'square', 0.14, 0.08); break;
      case 'boost_dunjakke': T(200, 400, 0.3, 'triangle', 0.25); break;
      case 'boost_tidsklokke': T(1500, 1500, 0.05, 'square', 0.2); T(1500, 1500, 0.05, 'square', 0.2, 0.12); T(2000, 2000, 0.15, 'triangle', 0.2, 0.24); break;
      case 'boost_x2': T(660, 660, 0.1, 'square', 0.2); T(1320, 1320, 0.2, 'square', 0.2, 0.1); break;
      case 'boost_magnet': T(1000, 300, 0.3, 'sine', 0.25); break;
      case 'boost_kaffi': T(400, 200, 0.5, 'sine', 0.25); break;
      case 'boost_luftpute': T(250, 900, 0.3, 'sine', 0.25); break;
      case 'boost_kompis': [440, 554, 659].forEach((f, i) => T(f, f, 0.12, 'triangle', 0.22, i * 0.07)); break;
      case 'boost_mini': T(220, 880, 0.4, 'sawtooth', 0.22); break;
      case 'shield': T(900, 200, 0.35, 'triangle', 0.3); this.noise(0.2, 0.2, 3000, 'bandpass'); break;
      case 'pillow': T(300, 1000, 0.2, 'sine', 0.22); break;
      case 'stinger': [784, 988, 1175, 1568].forEach((f, i) => T(f, f, 0.1, 'triangle', 0.18, i * 0.05)); break;
      default: break;
    }
  }
  // Musikk
  setTrack(name, restart = false) { if (!TRACKS[name]) return; if (this.track === name && !restart) return; this.track = name; this.step = 0; this.next = this.ctx ? this.ctx.currentTime + 0.06 : 0; this.stats.tracks[name] = (this.stats.tracks[name] || 0) + 1; }
  setRampage(v, gang = false) { this.ramp = !!v; this.gangRamp = !!v && !!gang; }
  // Lagdelt musikk: rytme, bass, lead, arpeggio (+ «high» i Gjeng-Rampage) etter kombo, fart og gjengstorleik
  setIntensity(i) { const l = this.lay; l.drums = (i.speed > 0.3 || i.combo >= 2 || i.ramp) ? 1 : 0; l.bass = 1; l.lead = (i.combo >= 2 || i.mates >= 1 || i.ramp || i.speed > 0.55) ? 1 : 0; l.arp = (i.mates >= 2 || i.combo >= 4 || i.ramp) ? 1 : 0; l.high = i.gangRamp ? 1 : 0; this.stats.layers = { ...l }; }
  stop() { this.track = null; }
  pattern(name) {
    if (this.pat[name]) return this.pat[name]; const tr = TRACKS[name], R = mulberry32(hash32('mus', tr.seed)), sc = SC[tr.sc], lead = [], bass = [], arp = [];
    const deg = (d) => { const o = Math.floor(d / sc.length), k = ((d % sc.length) + sc.length) % sc.length; return sc[k] + 12 * o; };
    tr.prog.forEach((ch) => { let cur = ch + 7; const bar = []; for (let s = 0; s < 8; s++) { if (R() < tr.dens) { cur = clamp(cur + Math.floor(R() * 5) - 2, ch + 2, ch + 12); bar.push(deg(cur)); } else bar.push(null); } lead.push(bar); bass.push([deg(ch) - 12, deg(ch) - 12]); arp.push([deg(ch), deg(ch + 2), deg(ch + 4), deg(ch + 7)]); });
    return (this.pat[name] = { lead, bass, arp });
  }
  tick(dt) {
    const c = this.ctx; if (!c || !this.music || !this.track || this.paused || c.state !== 'running') return;
    const tr = TRACKS[this.track], p = this.pattern(this.track), l = this.lay, bpm = tr.bpm * (this.ramp ? 1.15 : 1) * (this.gangRamp ? 1.05 : 1), sl = 60 / bpm / 2, shift = this.gangRamp ? 2 : 0;   // Gjeng-Rampage: tonearts-endring
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.14) {
      const bar = Math.floor(this.step / 8) % tr.prog.length, s = this.step % 8, t = this.next, fr = (semi) => tr.root * Math.pow(2, (semi + shift) / 12);
      const ld = p.lead[bar][s]; if (l.lead && ld != null) this.tone_at(fr(ld + 12), fr(ld + 12), sl * 0.9, tr.lead, 0.22, t, this.mus);
      if (l.bass && s % 2 === 0) this.tone_at(fr(p.bass[bar][0]), fr(p.bass[bar][0]), sl * 1.8, 'triangle', 0.5, t, this.mus);
      if (l.arp) { const a = p.arp[bar][s % 4]; this.tone_at(fr(a + 24), fr(a + 24), sl * 0.45, 'square', 0.1, t, this.mus); }
      if (l.high && s % 2 === 1) this.tone_at(fr(p.arp[bar][(s >> 1) % 4] + 36), fr(p.arp[bar][(s >> 1) % 4] + 36), sl * 0.4, 'triangle', 0.09, t, this.mus);
      if (tr.drums && l.drums) { if (s % 4 === 0) this.tone_at(130, 45, 0.12, 'sine', 0.8, t, this.mus); if (s % 4 === 2) this.noise(0.09, 0.3, 1800, 'bandpass', 0, this.mus, t); if (tr.drums === 2 || this.ramp) this.noise(0.03, 0.1, 7000, 'highpass', 0, this.mus, t); }
      this.step++; this.next += sl;
    }
  }
}
export const audio = new Audio();
