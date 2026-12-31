// Rindabotn Rampage v2.1 – view.js: pikselfont, figurar (skierPose + drawPose), teikning (Canvas 2D) og skjermar. Les berre tilstand. Lyd ligg i audio.js.
import { W, H, K, hash32, mulberry32, clamp, lerp, CLIMB, LETTERS, railH, activeBoosts, airRemain, moveTime } from './engine.js';
import { PAL, STAGES, LINES, NAMN, SAFETY, TRICKS, RAILTRICKS, OUTFITS, GEAR, MAP, BADGES, UTTRYKK, ALL_NODES, MATES, BOOSTS, GANG_TH, QUESTS, QUEST_LIST, meets, masteryOf } from './data.js';
const BOOST_BY = Object.fromEntries(BOOSTS.map((b) => [b.id, b]));
export const MOVE_NAMES = { B: 'BACKFLIP', F: 'FRONTFLIP', S: '360', H: '540', D: '720' };
// ======================= PIKSELFONT =======================
// Rindabotn Rampage – 5×7 pikselfont laga i kode (ingen eksterne fontar). Store bokstavar, inkl. Æ Ø Å.
const G = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  ' ': '00000 00000 00000 00000 00000 00000 00000', '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00010 00100 00000 00100',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000', ':': '00000 01100 01100 00000 01100 01100 00000',
  '-': '00000 00000 00000 11111 00000 00000 00000', '+': '00000 00100 00100 11111 00100 00100 00000', '×': '00000 10001 01010 00100 01010 10001 00000',
  '/': '00001 00001 00010 00100 01000 10000 10000', '%': '11001 11010 00010 00100 01000 01011 10011', '(': '00010 00100 01000 01000 01000 00100 00010',
  ')': '01000 00100 00010 00010 00010 00100 01000', "'": '00100 00100 01000 00000 00000 00000 00000', '"': '01010 01010 10100 00000 00000 00000 00000',
  '→': '00000 00100 00010 11111 00010 00100 00000', '★': '00100 10101 01110 11111 01110 10101 00100', '<': '00010 00100 01000 10000 01000 00100 00010', '>': '01000 00100 00010 00001 00010 00100 01000',
  Æ: '01111 10100 10100 11111 10100 10100 10111', Ø: '01110 10011 10101 10101 10101 11001 01110', Å: '00100 01010 01110 10001 11111 10001 10001', '_': '00000 00000 00000 00000 00000 00000 11111',
  '=': '00000 11111 00000 11111 00000 00000 00000', '▲': '00000 00100 01110 11111 00000 00000 00000', '▼': '00000 00000 11111 01110 00100 00000 00000', '◄': '00010 00110 01110 11110 01110 00110 00010', '►': '01000 01100 01110 01111 01110 01100 01000', '#': '01010 11111 01010 01010 11111 01010 00000', '*': '00000 10101 01110 11111 01110 10101 00000',
};
const FMAP = { x: '×', '«': '"', '»': '"', '·': '.', '–': '-', '—': '-', '’': "'", '…': '.', ';': ',', 'é': 'E', 'è': 'E', 'ò': 'O', 'ô': 'O', 'ü': 'U', '’': "'" };
const cache = new Map();
function glyph(ch, col) {
  const key = ch + col; let c = cache.get(key); if (c) return c;
  const rows = (G[ch] || G['?']).split(' '); c = document.createElement('canvas'); c.width = 5; c.height = 7; const x = c.getContext('2d'); x.fillStyle = col;
  for (let y = 0; y < 7; y++) for (let k = 0; k < 5; k++) if (rows[y][k] === '1') x.fillRect(k, y, 1, 1);
  cache.set(key, c); return c;
}
export const textW = (s, sc = 1) => String(s).length * 6 * sc - sc;
const tcache = new Map(), tuse = new Map(), atl = new Map(); let trs = 1;
export function setTextRS(v) { if (v !== trs) { trs = v; tcache.clear(); atl.clear(); tuse.clear(); } }
const GLYPHS = Object.keys(G);
// Glyf-atlas: eitt canvas per (farge, skala) med alle teikn → ingen canvas-oppretting per ny streng (poeng, tid og fart endrar seg heile tida).
function atlasOf(col, k_) {
  const key = col + '|' + k_; let a = atl.get(key); if (a) return a;
  const cw = Math.ceil(5 * k_), ch = Math.ceil(7 * k_), cv = document.createElement('canvas'); cv.width = cw * GLYPHS.length; cv.height = ch; const x = cv.getContext('2d'); x.imageSmoothingEnabled = !Number.isInteger(k_);
  const idx = {}; GLYPHS.forEach((g, i) => { idx[g] = i; x.drawImage(glyph(g, col), i * cw, 0, 5 * k_, 7 * k_); });
  a = { cv, idx, cw, ch }; atl.set(key, a); return a;
}
function mkText(out, sc, col, sh) {
  const k_ = sc * trs, sd = sh ? Math.max(1, Math.round(sc / 3)) * trs : 0, w = Math.ceil(out.length * 6 * k_ - k_ + sd), h = Math.ceil(7 * k_ + sd), k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); x.imageSmoothingEnabled = !Number.isInteger(k_);
  for (let pass = sh ? 0 : 1; pass < 2; pass++) { let px = 0; for (let i = 0; i < out.length; i++) { const g = glyph(out[i], pass ? col : sh); x.drawImage(g, px + (pass ? 0 : sd), pass ? 0 : sd, 5 * k_, 7 * k_); px += 6 * k_; } }
  return k;
}
// Teiknar tekst (store bokstavar). Statiske strengar (utan siffer, brukt ≥ 30 gonger) blir cacha som éin bitmap; dynamiske strengar blir teikna frå glyf-atlaset.
// align: 'l' | 'c' | 'r'. sh = skuggefarge (valfri). sc kan vere 1,5: bitmap/atlas blir laga i intern oppløysing (trs), så kvart fontpiksel blir eit heiltal enhetspiksel ved 2×.
export function text(c, str, x, y, sc = 1, col = '#fff', align = 'l', sh = '#0b1f3a') {
  const s = String(str).toUpperCase(); let out = ''; for (const ch of s) out += G[ch] ? ch : (FMAP[ch] || (G[FMAP[ch]] ? FMAP[ch] : '?'));
  const w = out.length * 6 * sc - sc; if (align === 'c') x -= w / 2; else if (align === 'r') x -= w;
  const key = out + '|' + sc + '|' + col + '|' + (sh || ''); let b = tcache.get(key);
  if (b) { c.drawImage(b, Math.round(x * trs) / trs, Math.round(y * trs) / trs, b.width / trs, b.height / trs); return; }
  const dyn = /[0-9]/.test(out); let n = 0;
  if (!dyn) { n = (tuse.get(key) || 0) + 1; tuse.set(key, n); if (tuse.size > 3000) tuse.clear(); if (n >= 30) { b = mkText(out, sc, col, sh); tcache.set(key, b); if (tcache.size > 400) { let m = 0; for (const k of tcache.keys()) { tcache.delete(k); if (++m > 120) break; } } c.drawImage(b, Math.round(x * trs) / trs, Math.round(y * trs) / trs, b.width / trs, b.height / trs); return; } }
  const k_ = sc * trs, xr = Math.round(x * trs) / trs, yr = Math.round(y * trs) / trs;
  for (let pass = sh ? 0 : 1; pass < 2; pass++) { const a = atlasOf(pass ? col : sh, k_), off = pass ? 0 : Math.max(1, Math.round(sc / 3)); let px = xr + off; const yy = yr + off; for (let i = 0; i < out.length; i++) { const gi = a.idx[out[i]]; c.drawImage(a.cv, gi * a.cw, 0, a.cw, a.ch, px, yy, a.cw / trs, a.ch / trs); px += 6 * sc; } }
}
export function wrap(str, maxChars) { const w = String(str).split(' '); const lines = []; let cur = ''; for (const t of w) { if ((cur + ' ' + t).trim().length > maxChars) { lines.push(cur.trim()); cur = t; } else cur += ' ' + t; } if (cur.trim()) lines.push(cur.trim()); return lines; }

// ======================= FIGURAR =======================
// Rindabotn Rampage – pikselfigurar teikna i kode (alt originalt, ingen eksterne bilete).
const R = (c, f, x, y, w, h) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const disc = (c, f, x, y, r) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
const poly = (c, f, ...p) => { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const SKIN = '#f2c9a0';
export function dizzy(c, x, y, t) { for (let i = 0; i < 3; i++) { const a = t * 8 + i * 2.1; R(c, '#ffd45a', x + Math.cos(a) * 8, y - 22 + Math.sin(a) * 3, 2, 2); } }
export function birch(c, x, y, h, P) {
  R(c, '#eef2f4', x - 2, y - h, 3, h); for (let k = 6; k < h; k += 9) R(c, '#2b2b33', x - 2, y - k, 2, 1);
  for (let k = 0; k < 5; k++) { const by = y - h + k * 5; R(c, '#c9d2d8', x + 1, by, 3 + k % 2 * 2, 1); R(c, '#c9d2d8', x - 4 - k % 2 * 2, by + 2, 3 + k % 2 * 2, 1); }
  R(c, '#fff', x - 3, y - h - 1, 5, 2);
}
export function spruce(c, x, y, h, P) {
  R(c, '#4a3322', x - 1, y - 5, 3, 5);
  const n = 3; for (let i = 0; i < n; i++) { const w = h * (0.34 - i * 0.07), top = y - h + i * (h * 0.26), bot = top + h * 0.42; poly(c, i % 2 ? P.tree : P.dark, x, top, x + w, bot, x - w, bot); R(c, '#f4f8fb', x - w * 0.6, bot - 2, w * 1.2, 2); }
}
export function rock(c, x, y, w, h) { poly(c, '#7b8896', x - w / 2, y, x - w * 0.3, y - h, x + w * 0.1, y - h * 0.9, x + w / 2, y); R(c, '#f4f8fb', x - w * 0.3, y - h, w * 0.4, 2); R(c, '#5b6670', x + w * 0.1, y - h * 0.6, w * 0.3, h * 0.6); }
export function drift(c, x, y, w, h) { poly(c, '#ffffff', x - w / 2, y + 1, x - w * 0.2, y - h, x + w * 0.25, y - h * 0.9, x + w / 2, y + 1); R(c, '#bcd0e6', x - w / 2 + 3, y - 2, w - 6, 2); }
export function tower(c, x, y, h) { R(c, '#3a3f47', x - 1, y - h, 3, h); R(c, '#3a3f47', x - 9, y - h, 19, 3); R(c, '#c8372d', x - 10, y - h - 3, 4, 4); R(c, '#c8372d', x + 7, y - h - 3, 4, 4); R(c, '#9aa4ae', x - 8, y - h + 3, 2, 3); R(c, '#9aa4ae', x + 7, y - h + 3, 2, 3); }
export function cliff(c, x, y, w, t) { R(c, '#1c2432', x - w / 2, y - 3, w, 5); R(c, '#2e3a4e', x - w / 2, y - 1, w, 3); for (let i = 0; i < w; i += 8) { R(c, '#ffd45a', x - w / 2 + i, y - 4, 4, 1); R(c, '#e8f4ff', x - w / 2 + i + 2, y + 2, 1, 3 + (i % 3)); } }
export function snowman(c, x, y) { disc(c, '#fff', x, y - 4, 5); disc(c, '#fff', x, y - 11, 4); disc(c, '#fff', x, y - 17, 3); R(c, '#ff8a1f', x, y - 17, 5, 1); R(c, '#222', x - 1, y - 18, 1, 1); R(c, '#222', x + 1, y - 18, 1, 1); R(c, '#222', x - 4, y - 21, 7, 2); }
export function garage(c, x, y, w, h) { R(c, '#8e1b2e', x - w / 2, y - h, w, h); poly(c, '#5b2a30', x - w / 2 - 2, y - h, x, y - h - 10, x + w / 2 + 2, y - h); R(c, '#e8d9b0', x - 12, y - 22, 24, 22); for (let i = 0; i < 24; i += 4) R(c, '#c9b98a', x - 12 + i, y - 22, 1, 22); R(c, '#f4f8fb', x - w / 2, y - h - 1, w, 2); }
export function lunsj(c, x, y, t) { const b = Math.sin(t * 4 + x * 0.1) * 1.5; R(c, '#6a3a1e', x - 6, y - 4 + b, 12, 6); R(c, '#f4d03f', x - 6, y - 4 + b, 12, 2); R(c, '#c8372d', x - 3, y - 2 + b, 6, 3); R(c, '#fff', x - 6, y - 5 + b, 12, 1); }
export function briller(c, x, y, t) { const b = Math.sin(t * 4 + x) * 1.5; R(c, '#111', x - 7, y - 4 + b, 6, 4); R(c, '#111', x + 1, y - 4 + b, 6, 4); R(c, '#111', x - 1, y - 4 + b, 2, 1); R(c, '#ffd45a', x - 6, y - 4 + b, 2, 1); R(c, '#ffd45a', x + 2, y - 4 + b, 2, 1); }
export function voks(c, x, y, t) { const b = Math.sin(t * 4 + x * 0.3) * 1.5; R(c, '#ffd45a', x - 4, y - 8 + b, 8, 8); R(c, '#c9962b', x - 4, y - 8 + b, 8, 2); R(c, '#fff', x - 2, y - 5 + b, 4, 3); }
export function termos(c, x, y, t) { const b = Math.sin(t * 4 + x * 0.2) * 1.5; R(c, '#c8372d', x - 3, y - 11 + b, 6, 11); R(c, '#9aa4ae', x - 3, y - 13 + b, 6, 3); R(c, '#fff', x - 3, y - 6 + b, 6, 1); }
export function gullstav(c, x, y, t) { const b = Math.sin(t * 5) * 2; R(c, '#ffd45a', x - 1, y - 22 + b, 3, 22); R(c, '#fff7d0', x - 1, y - 22 + b, 1, 22); R(c, '#c9962b', x - 5, y - 24 + b, 11, 3); if (((t * 6) | 0) % 2) { R(c, '#fff', x + 5, y - 26 + b, 2, 2); R(c, '#fff', x - 7, y - 14 + b, 2, 2); } }
export function snarveg(c, x, y, lbl) { R(c, '#3a2e5a', x - 16, y - 28, 3, 28); R(c, '#3a2e5a', x + 14, y - 28, 3, 28); R(c, '#ff8a1f', x - 16, y - 30, 33, 6); for (let i = 0; i < 33; i += 6) R(c, '#fff', x - 16 + i, y - 30, 3, 6); }
export function port(c, x, y) { R(c, '#555', x - 14, y - 16, 1, 16); R(c, '#555', x + 14, y - 16, 1, 16); R(c, '#1e6fa8', x - 13, y - 16, 5, 4); R(c, '#c8372d', x + 9, y - 16, 5, 4); }
export function checkpoint(c, x, y, h, flag) { R(c, '#3a3f47', x - 2, y - h, 3, h + 24); R(c, '#3a3f47', x + 54, y - h, 3, h + 24); R(c, '#ffd45a', x - 2, y - h, 59, 8); for (let i = 0; i < 57; i += 8) R(c, '#222', x - 1 + i, y - h, 4, 8); }
export function finish(c, x, y, h) { R(c, '#3a3f47', x - 2, y - h, 3, h + 24); R(c, '#3a3f47', x + 70, y - h, 3, h + 24); for (let i = 0; i < 73; i += 6) for (let j = 0; j < 12; j += 6) R(c, ((i + j) / 6) % 2 ? '#111' : '#fff', x - 2 + i, y - h + j, 6, 6); }
export function groomer(c, x, y, t) {
  R(c, '#2b2f36', x - 26, y - 6, 52, 8); for (let i = 0; i < 52; i += 6) R(c, '#555d68', x - 26 + i, y - 5, 3, 6);
  R(c, '#c8372d', x - 22, y - 22, 36, 17); R(c, '#9aa4ae', x - 14, y - 30, 20, 9); R(c, '#bcd0e6', x - 12, y - 29, 16, 6);
  R(c, '#e8e8e8', x + 14, y - 14, 14, 4); R(c, '#e8e8e8', x + 24, y - 24, 4, 14); R(c, ((t * 8) | 0) % 2 ? '#ffd45a' : '#ff8a1f', x - 4, y - 34, 6, 4);
  R(c, '#ffffcc', x + 26, y - 16, 3, 3);
}
export function cabin(c, x, y, w, h, wall, roof, lit) { R(c, wall, x - w / 2, y - h, w, h); poly(c, roof, x - w / 2 - 3, y - h, x, y - h - w * 0.3, x + w / 2 + 3, y - h); R(c, '#f4f8fb', x - w / 2 - 3, y - h - 1, w + 6, 2); R(c, lit ? '#ffd45a' : '#bcd0e6', x - w * 0.25, y - h * 0.6, 4, 4); R(c, lit ? '#ffd45a' : '#bcd0e6', x + w * 0.1, y - h * 0.6, 4, 4); }
export function cairn(c, x, y) { R(c, '#7b8896', x - 8, y - 6, 16, 6); R(c, '#8d98a5', x - 6, y - 11, 12, 6); R(c, '#9aa4ae', x - 4, y - 15, 8, 5); R(c, '#7b8896', x - 2, y - 19, 4, 4); R(c, '#c8372d', x, y - 24, 1, 6); R(c, '#c8372d', x + 1, y - 24, 6, 3); }
export function fjoraflyg(c, x, y, t, face) { // cameo: ein smilefigur med jetpack og skjerf (originalteikning)
  R(c, '#0b3c5d', x - 9, y - 6, 5, 10); const f = ((t * 14) | 0) % 2; poly(c, '#ff8a1f', x - 8, y + 4, x - 6, y + 9 + f * 3, x - 4, y + 4); R(c, '#1e6fa8', x - 4, y - 2, 9, 8); R(c, '#c8372d', x - 5, y - 3, 11, 2); R(c, '#c8372d', x - 8, y - 3, 3, 6);
  disc(c, '#e8d9b0', x + 1, y - 7, 5); R(c, '#0b3c5d', x - 1, y - 8, 1, 1); R(c, '#0b3c5d', x + 3, y - 8, 1, 1); R(c, '#c8372d', x, y - 5, 3, 1);
}
export function bus(c, x, y, t, body = '#e8e8e8') {
  R(c, '#222', x - 38, y - 4, 76, 4); R(c, body, x - 38, y - 24, 76, 20); R(c, '#c8372d', x - 38, y - 12, 76, 3); for (let i = 0; i < 6; i++) R(c, '#9fc7e6', x - 34 + i * 11, y - 22, 8, 7);
  disc(c, '#111', x - 24, y - 3, 5); disc(c, '#111', x + 24, y - 3, 5); R(c, '#ffffcc', x + 36, y - 10, 3, 3); R(c, '#f4f8fb', x - 38, y - 25, 76, 2);
  for (let i = 0; i < 5; i++) R(c, '#3a2e5a', x - 30 + i * 11 + ((t * 2 + i) % 2 > 1 ? 1 : 0), y - 21, 4, 3);
}
export function chair(c, x, y, face, out, t) { R(c, '#3a3f47', x - 1, y - 40, 2, 34); R(c, '#c8372d', x - 10, y - 8, 22, 3); R(c, '#c8372d', x - 10, y - 14, 3, 7); R(c, '#9aa4ae', x - 12, y - 2, 25, 2); skierSit(c, x, y - 8, face, out, t); }
export function skierSit(c, x, y, face, out, t) { const [c0, c1, c2] = out; R(c, c0, x - 4, y - 14, 9, 11); R(c, c1, x - 4, y - 4, 11, 4); R(c, c1, x + 6, y - 3, 3, 8 + Math.sin(t * 3) * 1); R(c, '#1b1b22', x + 5, y + 5, 7, 2); if (face) c.drawImage(face, x - 4, y - 24, 9, 9); else { disc(c, SKIN, x, y - 19, 4); R(c, c2, x - 4, y - 24, 8, 3); } }

// ---- v2.1: figur = rein stilling (skierPose) + teiknar (drawPose). Ski og stavar er ein del av same hierarkiske transform som kroppen. ----
// Figurramme: origo = midt under føtene, +x = framover, y opp = negativ. Standhøgd ≈ 36 eingar (v2: 25). Tyngdepunktet (rotasjonssenteret) ligg i (0, FIG.PIV).
// Transformrekkjefølgje per punkt p:  p' = PIV + R(rot) · S(cos(spinA), 1) · (p − PIV)  → flipp om tyngdepunktet, spinn langs kroppsaksen, og alt heng med (cork).
export const FIG = { H: 36, PIV: -19, SKI: 28, SKI_T: 2.6, MINW: 0.22 };
const K_SKI = 0, K_RECT = 1, K_LIMB = 2, K_HEAD = 3, K_HAT = 4, K_HAND = 5, K_SLED = 6;
export const PK = { SKI: K_SKI, RECT: K_RECT, LIMB: K_LIMB, HEAD: K_HEAD, HAT: K_HAT, HAND: K_HAND, SLED: K_SLED };
const OUTL = '#0b1f3a', SKI_CORE = '#1b1b22', SKI_EDGE = '#e9eef4', POLE = '#2a2f3a', BOOT = '#14161c';
export const SKI_CORE_COLOR = SKI_CORE;
export function newPose() {
  const parts = []; for (let i = 0; i < 24; i++) parts.push({ k: 0, x: 0, y: 0, x2: 0, y2: 0, w: 0, h: 0, ang: 0, col: 0, side: 0, m: 1 });
  return { n: 0, parts, pivX: 0, pivY: FIG.PIV, xs: 1, sx: 1, rot: 0, anchX: 0, anchY: 0, skiLen: 0, bodyW: 0, sled: false, head: { x: 0, y: 0, rx: 5, ry: 5 }, headRef: null };
}
const J = { lift2x: 0, hx: 0, hy: 0, sx: 0, sy: 0, dx: 0, dy: 0, kx: 0, ky: 0, fx: 0, fy: 0, ax: 0, ay: 0, bx: 0, by: 0, tx: 0, ty: 0, ux: 0, uy: 0, kfx: 0, kfy: 0, ffx: 0, ffy: 0, skiY: -1, ski1: 0, ski2: 0, lift2: 0, skiLenK: 1, slideRail: false, poles: true };
const jset = (a, b, c, d, e, f, g, h, i, j2, k, l, m, n, o, p) => { J.hx = a; J.hy = b; J.sx = c; J.sy = d; J.dx = e; J.dy = f; J.kx = g; J.ky = h; J.fx = i; J.fy = j2; J.ax = k; J.ay = l; J.bx = m; J.by = n; J.tx = o; J.ty = p; };
// Leddpunkt per stilling: hofte(h), skulder(s), hovud(d), kne(k), fot(f), nær hand(a), fjern hand(b), stavspiss(t)
function joints(o) {
  J.skiY = -1.2; J.ski1 = 0; J.ski2 = 0; J.lift2 = 0; J.skiLenK = 1; J.poles = true; J.kfx = 0; J.kfy = 0; J.ffx = -1.6; J.ffy = 0;
  const L = clamp01(o.land || 0), ps = o.pole ? Math.sin(o.pole) * 3 : 0;
  if (o.sled) { jset(-2, -7, 0, -17, 1, -22.5, 7, -9, 12, -5, 8, -11, 3, -12, 8, -11); J.poles = false; J.skiY = -2; return; }
  if (o.rail) {
    jset(-1, -9, 2, -19, 3.5, -24.5, 3.5, -5.5, 1.5, -2.5, 10, -17, -7, -17, 0, 0); J.poles = false; J.skiY = -1.6;
    const k = o.rail;
    if (k === 'slide') { J.ski1 = Math.PI / 2; J.ski2 = Math.PI / 2; J.skiLenK = 1; }                       // tverrover: eigen skiLenK gjev sideprofil
    else if (k === 'nose' || k === 'tail') { J.ski1 = k === 'nose' ? 0.5 : -0.5; J.skiY = -5; J.lift2 = 7; const d = -3.4; J.hy += d; J.sy += d; J.dy += d; J.ky += d; J.fy += d; J.ay += d; J.by += d; }   // nese/hale: eitt ski på skinna, anna løfta
    return;
  }
  if (o.win) { jset(0, -15, 1, -26, 1.5, -31.5, 1.5, -8.5, 1, -2.5, 8, -38, -6, -38, 0, 0); J.poles = false; return; }
  if (o.bail) { jset(0, -13, -2, -22, -4.5, -27.5, 5, -8, 8, -2, -8, -30, 9, -28, 0, 0); J.poles = false; J.ffx = -6; J.ffy = -3; return; }
  if (o.grab && o.air) {   // knebøy: nær hand ned til skia, skia løfta og bøygde mot handa
    jset(-1, -13, 3, -22.5, 5.5, -27.5, 4, -8.5, 1.5, -6, 5, -7, -4, -22, 0, 0); J.poles = false; J.skiY = -5.2; J.ski1 = -0.17; J.ski2 = -0.08; J.ffy = 0; return;
  }
  if (o.pop) { jset(0, -17, 0, -29, 0.5, -35, 0.5, -9, 0, -2.5, 8, -34, -6.5, -34, 0, 0); J.poles = false; return; }
  if (o.tuck) { jset(-2, -11, 5, -19, 8.5, -23, 4, -7, 1, -2.5, 11.5, -14, 9, -14, -10, -2.5); return; }
  if (o.air) { jset(0, -16, 1, -27, 1.5, -32.5, 3, -9, 1, -3, 7.5, -22, -3, -22, -5 + ps, -8); return; }
  // oppreist på bakken
  jset(0, -15, 1, -26, 1.5, -31.5, 2, -8.5, 1, -2.5, 6.5, -17.5, -3.5, -18, -3 + ps, -1);
  if (L > 0) { J.hy = -15 + 3 * L; J.sy = -26 + 4.5 * L; J.dy = -31.5 + 4.5 * L; J.ky = -8.5 + 0.5 * L; J.kx = 2 + 2.5 * L; J.ay = -17.5 + 3.5 * L; J.by = -18 + 3.5 * L; }
}
// Målvinklar (relativt til kroppen) for ski i ulike stillingar – rendereren let dei gli inn over nokre rammer (ingen «snapping»)
export function skiTargets(o, out = [0, 0]) { out[0] = out[1] = 0; if (o.sled || o.win || o.bail || o.pop) return out; if (o.rail) { if (o.rail === 'nose') out[0] = 0.5; else if (o.rail === 'tail') out[0] = -0.5; return out; } if (o.grab && o.air) { out[0] = -0.17; out[1] = -0.08; } return out; }
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// Reint: fyller `P` frå stillingsparametrar o. Ingen allokering. o: {tuck, air, rot, spinA, grab, rail ('50'|'slide'|'nose'|'tail'|'spin'|false), land (0..1), bail, phase (0..1), win, pop, pole, sled, hat, sc}
let _cp = null, _sxv = 1, _m = 1, _cr = 1, _sr = 0, _ax = 1, _PY = FIG.PIV;
const tx_ = (x, y) => { const dx = x * _sxv, dy = y - _PY; return dx * _cr - dy * _sr; }, ty_ = (x, y) => { const dx = x * _sxv, dy = y - _PY; return _PY + dx * _sr + dy * _cr; };
function add_(k, x, y, x2, y2, w, h, ang, col, side) { const q = _cp.parts[_cp.n++]; q.k = k; q.x = x; q.y = y; q.x2 = x2; q.y2 = y2; q.w = w; q.h = h; q.ang = ang; q.col = col; q.side = side; q.m = _m; return q; }
function limb_(x1, y1, x2, y2, w, col, side) { return add_(K_LIMB, tx_(x1, y1), ty_(x1, y1), tx_(x2, y2), ty_(x2, y2), w, 0, 0, col, side); }
// lengda blir skalert med same faktor (ax) som kroppen – òg for tilta ski – og nesa følgjer speglinga (m)
function ski_(cx, cy, len, ang, side, lift) { const hl = len / 2 * _ax, c = Math.cos(ang), s = Math.sin(ang), y0 = cy - lift, X = tx_(cx, y0), Y = ty_(cx, y0), ddx = _m * c * hl, ddy = s * hl, ex = ddx * _cr - ddy * _sr, ey = ddx * _sr + ddy * _cr; return add_(K_SKI, X - ex, Y - ey, X + ex, Y + ey, FIG.SKI_T, 0, 0, 5, side); }
// Reint: fyller `P` frå stillingsparametrar o. Ingen allokering. o: {tuck, air, rot, spinA, grab, rail ('50'|'slide'|'nose'|'tail'|'spin'|false), land (0..1), bail, phase (0..1), win, pop, pole, sled, hat, sc, ski1, ski2}
export function skierPose(o, P = newPose()) {
  joints(o); if (o.ski1 != null) J.ski1 = o.ski1; if (o.ski2 != null) J.ski2 = o.ski2;
  const rot = o.rot || 0, sp = o.spinA || 0, cs = Math.cos(sp);
  const sxv = Math.abs(cs) < FIG.MINW ? (cs < 0 ? -FIG.MINW : FIG.MINW) : cs, ax = Math.abs(sxv), m = sxv < 0 ? -1 : 1, cr = Math.cos(rot), sr = Math.sin(rot);
  _cp = P; _sxv = sxv; _m = m; _cr = cr; _sr = sr; _ax = ax; _PY = FIG.PIV;
  P.n = 0; P.rot = rot; P.xs = ax; P.sx = sxv; P.sled = !!o.sled; P.pivX = 0; P.pivY = FIG.PIV;
  const slideRail = o.rail === 'slide'; let skiL = FIG.SKI; if (o.sled) skiL = 30;
  if (J.poles) limb_(J.bx, J.by, J.tx - 6, J.ty, 1.1, 4, 1);    // fjern stav (bak kroppen)
  if (slideRail) { // tverrover: skia peikar mot/frå kamera → sideprofil, korta
    const q1 = add_(K_SKI, tx_(-1.6, J.skiY), ty_(-1.6, J.skiY), tx_(1.6, J.skiY), ty_(1.6, J.skiY), FIG.SKI_T * 1.6, 0, 0, 5, 0);
    add_(K_SKI, tx_(-1.6, J.skiY - 2.6), ty_(-1.6, J.skiY - 2.6), tx_(1.6, J.skiY - 2.6), ty_(1.6, J.skiY - 2.6), FIG.SKI_T * 1.6, 0, 0, 5, 1);
    P.skiLen = Math.hypot(q1.x2 - q1.x, q1.y2 - q1.y); P.anchX = (q1.x + q1.x2) / 2; P.anchY = (q1.y + q1.y2) / 2;
  } else {
    // bail: eitt ski glir i ein liten sirkel og kjem tilbake (ren animasjon)
    let fdx = 0, fdy = 0; if (o.bail) { const ph = o.phase || 0, rho = 9 * Math.sin(Math.PI * ph), a = ph * 18.85; fdx = rho * Math.cos(a); fdy = rho * Math.sin(a) * 0.6; }
    ski_(0.8 + fdx, J.skiY - 0.4 + fdy, skiL, J.ski2, 1, J.lift2 || 0); const near = ski_(0, J.skiY, skiL, J.ski1, 0, 0);
    P.skiLen = Math.hypot(near.x2 - near.x, near.y2 - near.y); P.anchX = (near.x + near.x2) / 2; P.anchY = (near.y + near.y2) / 2;
    if (o.sled) { const sl = add_(K_SLED, tx_(0, -4.2), ty_(0, -4.2), 0, 0, 30 * ax, 3.6, rot, 0, 0); sl.m = m; }
  }
  // ---- bein (hofte → kne → fot) og støvlar ----
  limb_(J.hx - 0.9, J.hy, J.kx - 1.4 + J.kfx, J.ky + J.kfy, 4.2, 1, 1); limb_(J.kx - 1.4 + J.kfx, J.ky + J.kfy, J.fx + J.ffx, J.fy + J.ffy, 4.0, 1, 1);
  limb_(J.hx, J.hy, J.kx, J.ky, 4.6, 1, 0); limb_(J.kx, J.ky, J.fx, J.fy, 4.4, 1, 0);
  add_(K_RECT, tx_(J.fx + 0.6, J.fy + 0.6), ty_(J.fx + 0.6, J.fy + 0.6), 0, 0, 6.4 * ax, 2.8, rot, 4, 0);
  // ---- overkropp ----
  const bx = (J.hx + J.sx) / 2, by = (J.hy + J.sy) / 2, bl = Math.hypot(J.sx - J.hx, J.sy - J.hy) + 3, bang = Math.atan2(J.sx - J.hx, -(J.sy - J.hy));
  const torso = add_(K_RECT, tx_(bx, by), ty_(bx, by), 0, 0, 9.4 * ax, bl, rot + bang * m, 0, 0); P.bodyW = torso.w;
  add_(K_RECT, tx_(bx, by + bl * 0.3), ty_(bx, by + bl * 0.3), 0, 0, 9.6 * ax, 1.6, rot + bang * m, 2, 0);    // belte / stripe (aksentfarge)
  if (!o.win) limb_(J.sx - 0.6, J.sy + 1.5, J.bx, J.by, 3.2, 0, 1);
  const hd = add_(K_HEAD, tx_(J.dx, J.dy), ty_(J.dx, J.dy), 0, 0, 5.4 * Math.max(ax, 0.72), 5.4, rot, 3, 0);
  P.head.x = hd.x; P.head.y = hd.y; P.head.rx = hd.w; P.head.ry = hd.h;
  add_(K_HAT, hd.x, hd.y, 0, 0, hd.w, hd.h, rot, o.hat === 'krone' ? 7 : o.hat === 'pannebaand' ? 8 : 9, 0);
  limb_(J.sx + 0.8, J.sy + 1.5, J.ax, J.ay, 3.4, 0, 0);
  if (J.poles) limb_(J.ax, J.ay, J.tx, J.ty, 1.3, 4, 0);
  add_(K_HAND, tx_(J.ax, J.ay), ty_(J.ax, J.ay), 0, 0, 2.0, 2.0, 0, 3, 0);
  P.headRef = hd; return P;
}

// Teiknar lista (berre teikning). Plasserer figuren: translate(x,y) · scale(sc) · rotate(ang). out = [jakke, bukse, aksent].
export function drawPose(c, P, o) {
  const out = o.out || ['#c8372d', '#8e1b2e', '#ffd45a'], face = o.face || null;
  c.save(); c.translate(o.x, o.y); if (o.sc && o.sc !== 1) c.scale(o.sc, o.sc); if (o.ang) c.rotate(o.ang); if (o.alpha != null && o.alpha !== 1) c.globalAlpha = o.alpha;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const colOf = (i) => (i === 0 ? out[0] : i === 1 ? out[1] : i === 2 ? out[2] : i === 3 ? SKIN : i === 4 ? BOOT : i === 5 ? SKI_CORE : i === 7 ? '#ffd45a' : i === 8 ? '#ffffff' : out[0]);
  for (let i = 0; i < P.n; i++) {
    const q = P.parts[i];
    switch (q.k) {
      case K_SKI: { // lys kant, mørk kjerne, klår nese
        c.strokeStyle = SKI_EDGE; c.lineWidth = q.w + 1.6; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x2, q.y2); c.stroke();
        c.strokeStyle = SKI_CORE; c.lineWidth = q.w; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x2, q.y2); c.stroke();
        const dx = q.x2 - q.x, dy = q.y2 - q.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; c.fillStyle = SKI_EDGE; c.beginPath(); c.arc(q.x2 + ux * 0.2, q.y2 + uy * 0.2, q.w * 0.72, 0, 6.2832); c.fill(); c.fillStyle = '#ff8a1f'; c.beginPath(); c.arc(q.x2, q.y2, q.w * 0.38, 0, 6.2832); c.fill();
        break;
      }
      case K_LIMB: {
        c.strokeStyle = OUTL; c.lineWidth = q.w + 1.8; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x2, q.y2); c.stroke();
        c.strokeStyle = q.col === 4 ? POLE : colOf(q.col); c.lineWidth = q.w; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x2, q.y2); c.stroke();
        break;
      }
      case K_RECT: case K_SLED: {
        c.save(); c.translate(q.x, q.y); c.rotate(q.ang);
        if (q.k === K_SLED) { c.fillStyle = OUTL; c.fillRect(-q.w / 2 - 1, -q.h / 2 - 1, q.w + 2, q.h + 2); c.fillStyle = '#8d5a2a'; c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); c.fillStyle = '#c9962b'; c.fillRect(-q.w / 2 + q.m * q.w * 0.35, -q.h / 2, q.w * 0.12, q.h); }
        else { c.fillStyle = OUTL; c.fillRect(-q.w / 2 - 1, -q.h / 2 - 1, q.w + 2, q.h + 2); c.fillStyle = colOf(q.col); c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); }
        c.restore(); break;
      }
      case K_HEAD: {
        c.fillStyle = OUTL; c.beginPath(); c.ellipse(q.x, q.y, q.w + 1, q.h + 1, q.ang, 0, 6.2832); c.fill();
        if (face) { c.save(); c.beginPath(); c.ellipse(q.x, q.y, q.w, q.h, q.ang, 0, 6.2832); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(face, q.x - q.w, q.y - q.h, q.w * 2, q.h * 2); c.restore(); }
        else { c.fillStyle = SKIN; c.beginPath(); c.ellipse(q.x, q.y, q.w, q.h, q.ang, 0, 6.2832); c.fill(); }
        break;
      }
      case K_HAT: {
        c.save(); c.translate(q.x, q.y); c.rotate(q.ang);
        const col = q.col === 7 ? '#ffd45a' : q.col === 8 ? '#ffffff' : out[0];
        if (q.col === 7) { c.fillStyle = OUTL; c.fillRect(-q.w * 0.7, -q.h - 3.4, q.w * 1.4, 3.4); c.fillStyle = col; c.fillRect(-q.w * 0.6, -q.h - 2.6, q.w * 1.2, 2); c.fillRect(-q.w * 0.6, -q.h - 4.4, 1.4, 2); c.fillRect(-0.7, -q.h - 4.4, 1.4, 2); c.fillRect(q.w * 0.6 - 1.4, -q.h - 4.4, 1.4, 2); }
        else { c.fillStyle = OUTL; c.beginPath(); c.arc(0, -q.h * 0.15, q.w + 0.9, Math.PI, 0); c.lineTo(q.w + 0.9, -q.h * 0.15 + 1.6); c.lineTo(-q.w - 0.9, -q.h * 0.15 + 1.6); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, -q.h * 0.15, q.w, Math.PI, 0); c.lineTo(q.w, -q.h * 0.15 + 1.2); c.lineTo(-q.w, -q.h * 0.15 + 1.2); c.fill(); c.fillStyle = q.col === 8 ? out[0] : out[2]; c.fillRect(-q.w, -q.h * 0.15 - 0.2, q.w * 2, 1.4); if (q.col !== 8) { c.beginPath(); c.arc(0, -q.h * 0.15 - q.w, 1.5, 0, 6.2832); c.fill(); } }
        c.restore(); break;
      }
      case K_HAND: { c.fillStyle = OUTL; c.beginPath(); c.arc(q.x, q.y, q.w + 0.9, 0, 6.2832); c.fill(); c.fillStyle = SKIN; c.beginPath(); c.arc(q.x, q.y, q.w, 0, 6.2832); c.fill(); break; }
      default: break;
    }
  }
  c.restore();
}
// Kompatibel kallar (brukt av motbakke, bonus, tittel, props, resultatbilete). Same funksjon for spelar, kompisar, rival og pulk.
const _P = newPose();
export function skier(c, o) { skierPose(o, _P); drawPose(c, _P, o); }

const S = { skier, dizzy, birch, spruce, rock, drift, tower, cliff, snowman, garage, lunsj, briller, voks, termos, gullstav, snarveg, port, checkpoint, finish, groomer, cabin, cairn, fjoraflyg, bus, chair, skierSit };

export function boostIcon(c, id, x, y, t, col, sym) { const b = Math.sin(t * 4 + x * 0.1) * 1.5; disc(c, col, x, y - 8 + b, 8); disc(c, '#fff', x, y - 8 + b, 6); text(c, sym, x, y - 12 + b, 1, col, 'c', null); R(c, '#fff', x - 7, y - 17 + b, 2, 2); }
export function padArrows(c, x, y, t, col) { for (let i = 0; i < 3; i++) { const o = ((t * 6 + i) % 3) * 6; R(c, col, x - 14 + o, y - 3, 3, 1); R(c, col, x - 12 + o, y - 2, 3, 1); R(c, col, x - 10 + o, y - 1, 3, 1); R(c, col, x - 12 + o, y, 3, 1); R(c, col, x - 14 + o, y + 1, 3, 1); } }
export let lastChev = '';
export function chevrons(c, x, y, n, ok, cb) { const col = ok ? (cb ? '#00bfff' : '#9fe870') : (cb ? '#ff8a1f' : '#ff6b5a'); lastChev = col; for (let i = 0; i < n; i++) { const xx = x + i * 7; R(c, col, xx, y - 4, 2, 2); R(c, col, xx + 2, y - 2, 2, 2); R(c, col, xx + 4, y, 2, 2); R(c, col, xx + 2, y + 2, 2, 2); R(c, col, xx, y + 4, 2, 2); } }
export function cliffFace(c, x, yTop, h, loff) { R(c, '#5b6670', x, yTop, 4, h); R(c, '#7b8896', x - 1, yTop, 2, h); R(c, '#f4f8fb', x - 3, yTop - 1, 8, 2); for (let k = 8; k < h; k += 12) R(c, '#3a4450', x + 1, yTop + k, 3, 1); void loff; }
export function groomerSmall(c, x, y, t) { R(c, '#2b2f36', x - 10, y - 3, 20, 4); R(c, '#c8372d', x - 8, y - 11, 14, 8); R(c, '#bcd0e6', x - 4, y - 14, 8, 4); R(c, ((t * 8) | 0) % 2 ? '#ffd45a' : '#ff8a1f', x - 2, y - 16, 3, 2); }

// ======================= TEIKNING =======================
// Rindabotn Rampage v2.1 – teikning (Canvas 2D, logisk 640×360, intern oppløysing 1× eller 2×). Les berre tilstand; endrar han aldri.
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const ridgeTab = (seed, n = 512) => { const r = mulberry32(seed), p = [r() * 6, r() * 6, r() * 6, r() * 6], t = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / n) * 6.2832; t[i] = 0.5 + 0.28 * Math.sin(x * 2 + p[0]) + 0.16 * Math.sin(x * 5 + p[1]) + 0.1 * Math.sin(x * 11 + p[2]) + 0.06 * Math.sin(x * 23 + p[3]); } return t; };
const RT = [ridgeTab(11), ridgeTab(23), ridgeTab(37), ridgeTab(53)];
// ---- Rad-geometri (berre visuelt). Radavstanden er definert i SKJERMPIKSLAR (CSS-px), ikkje verdspikslar, og krympar difor aldri med zoom. ----
// LANE_CSS = avstand mellom grunnlinjene til to nabo-rader i CSS-px. Grunngjeving: 25 px gjev 100 px (24 % av 412) for 5 rader, og over kravet på 24 px med litt slingringsmonn for avrunding.
export const LANE_CSS = 25;
export const laneStep = (u) => LANE_CSS / u;                                   // canvas-px per rad
export const laneOffS = (k, nl, ls) => ((nl - 1) / 2 - k) * ls;                   // skjermoffset (canvas-px, positiv = nedover) for rad k, éin kjelde for alle teiknefunksjonar
export const winTime = (v) => (v <= 400 ? 0.6 : v >= 560 ? 0.45 : 0.6 - 0.15 * (v - 400) / 160);   // framsyn-vindauge (s)
const ZMAX = 1.62, ZMIN_SPEED = 1.15, ZFLOOR = 0.28;
export const zoomForSpeed = (v) => lerp(ZMAX, ZMIN_SPEED, clamp((v - 150) / 410, 0, 1));
const TILT = 0.5;     // kamera roterer mot 55 % av helninga slik at terrenget framover ikkje forsvinn bak knappane
const rectHit = (x0, y0, x1, y1, b) => x0 < b.x1 && x1 > b.x0 && y0 < b.y1 && y1 > b.y0;
// ---- Pose-punkt for tett, rotert avgrensing (inkl. ski og stavar) ----
const _pp = new Float32Array(256);
export function posePoints(P, buf = _pp) {
  let n = 0; const add = (x, y) => { buf[n++] = x; buf[n++] = y; };
  for (let i = 0; i < P.n; i++) {
    const q = P.parts[i];
    if (q.k === PK.SKI || q.k === PK.LIMB) { const r = q.w * 0.5 + 1; add(q.x - r, q.y); add(q.x + r, q.y); add(q.x, q.y - r); add(q.x, q.y + r); add(q.x2 - r, q.y2); add(q.x2 + r, q.y2); add(q.x2, q.y2 - r); add(q.x2, q.y2 + r); }
    else if (q.k === PK.HEAD) { add(q.x - q.w - 1, q.y); add(q.x + q.w + 1, q.y); add(q.x, q.y - q.h - 1); add(q.x, q.y + q.h + 1); }
    else if (q.k === PK.HAT) { add(q.x, q.y - q.h - 4); }
    else if (q.k === PK.HAND) { add(q.x - 2, q.y); add(q.x + 2, q.y); add(q.x, q.y - 2); add(q.x, q.y + 2); }
    else { const c = Math.cos(q.ang), s = Math.sin(q.ang), hw = q.w / 2 + 1, hh = q.h / 2 + 1; add(q.x - hw * c + hh * s, q.y - hw * s - hh * c); add(q.x + hw * c + hh * s, q.y + hw * s - hh * c); add(q.x + hw * c - hh * s, q.y + hw * s + hh * c); add(q.x - hw * c - hh * s, q.y - hw * s + hh * c); }
  }
  return n;
}
export function poseBounds(P, out) { const n = posePoints(P); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n; i += 2) { const x = _pp[i], y = _pp[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } out.x0 = x0; out.y0 = y0; out.x1 = x1; out.y1 = y1; return out; }
// ---- Kamera-transform: skjerm = A + z·R(rot)·(verd − anker) + R(rot)·(0, d)  (d = skjermoffset for rad, uavhengig av zoom) ----
const newTf = () => ({ ax: 0, ay: 0, rot: 0, z: 1, rx: 0, ry: 0, c: 1, s: 0 });
const setTf = (t, ax, ay, rot, z, rx, ry) => { t.ax = ax; t.ay = ay; t.rot = rot; t.z = z; t.rx = rx; t.ry = ry; t.c = Math.cos(rot); t.s = Math.sin(rot); return t; };
export const tfX = (t, wx, wy, d = 0) => t.ax + t.z * (t.c * (wx - t.rx) - t.s * (wy - t.ry)) - t.s * d;
export const tfY = (t, wx, wy, d = 0) => t.ay + t.z * (t.s * (wx - t.rx) + t.c * (wy - t.ry)) + t.c * d;
const RIDER_MARGIN_CSS = 8;
const RAIL_KIND = Object.fromEntries(RAILTRICKS.filter((t) => t.k).map((t) => [t.id, t.k]));
const lite = (col, k = 0.55) => { const n = parseInt(col.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, m = (v) => Math.round(v + (255 - v) * k); return '#' + ((1 << 24) | (m(r) << 16) | (m(g) << 8) | m(b)).toString(16).slice(1); };
const PICK_FOOT = { lunsj: 6, briller: 7, voks: 5, termos: 4, gullstav: 5, snarveg: 15, port: 14, fartsfelt: 14 };
export class Renderer {
  constructor(cv) {
    this.cv = cv; this.c = cv.getContext('2d'); this.rs = 1; this.c.imageSmoothingEnabled = false; this.shake = 0; this.flashA = 0; this.flashC = '#fff'; this.bubble = null;
    this.snow = []; for (let i = 0; i < 90; i++) this.snow.push({ x: (i * 97) % W, y: (i * 53) % H, v: 30 + (i % 7) * 9, d: 0.5 + (i % 5) * 0.3 }); this.camX = 0; this.camY = 0; this.face = null; this.outfit = OUTFITS[0].c;
    this.time = 0; this.set = { reduceFx: false, ghost: true, cb: false, guide: true, lines: 'lett', tsize: 'M' }; this.cmtI = 0; this.rivalLast = -99; this.lastBubbleT = -9; this.cameo = null; this.rampPulse = 0; this.fade = 0; this.bannerT = 0; this.lastSess = null;
    this.q = 2; this.ftEma = 16; this.slowT = 0; this.qDowns = 0; this.ex = 0; this.bub = []; this.gangObj = null; this.mono = 0; this.pickFlash = null;
    // partikkelpool (ingen allokering i hot loop)
    this.POOL = 420; this.pp = []; for (let i = 0; i < this.POOL; i++) this.pp.push({ x: 0, y: 0, vx: 0, vy: 0, l: 0, m: 1, c: '#fff', s: 1 }); this.np = 0; this._pl = { length: 0 };
    // spor i snøen (ring av tal)
    this.TRK = 520; this.tkx = new Float32Array(this.TRK); this.tky = new Float32Array(this.TRK); this.tkl = new Float32Array(this.TRK); this.tkh = 0; this.tkn = 0; this.lastTrackX = -99;
    this.trl = []; this.TRL = 60; for (let i = 0; i < this.TRL; i++) this.trl.push({ x: 0, y: 0, c: '#fff', t: 0 }); this.trh = 0;
    // hendingar: éi trikslinje + éin merkelapp/«shout» (maks to sentertekstar), resten blir køa
    this.lq = []; this.bq = []; this.curL = null; this.curB = null;
    // kamera
    this.tf = newTf(); this.tf2 = newTf(); this.zs = 1.5; this.rotS = 0; this.axS = 0.27 * W; this.ayS = 0.47 * H; this.sS = 0.3; this.cam = { z: 1.5, rot: 0, ax: 0.27 * W, ay: 0.47 * H, solved: true, relaxed: 0 };
    this.layout = { u: 1, safe: [], padOn: false, span0: 130, span1: 510 };
    this.ls = 22; this.nl = 3; this.rr = { x0: 0, y0: 0, x1: 0, y1: 0 }; this._bb = { x0: 0, y0: 0, x1: 0, y1: 0 };
    this.PS = []; for (let i = 0; i < 7; i++) this.PS.push({ ang: 0, rot: 0, spin: 0, stunMax: 0.8, init: false }); this.po = []; for (let i = 0; i < 7; i++) this.po.push({ ski1: 0, ski2: 0, x: 0, y: 0, ang: 0, rot: 0, spinA: 0, tuck: false, air: false, grab: false, pop: false, land: 0, bail: false, phase: 0, win: false, rail: false, pole: 0, sled: false, hat: '', out: null, face: null, alpha: 1, sc: 1 }); this.pose = newPose(); this.pose2 = newPose();
    this.stats = { objs: 0, marks: 0, markPts: new Float32Array(512), nmp: 0, rings: [], ringIds: new Int32Array(64), nrings: 0, centerTexts: 0, ringAlpha: 0, guide: false, col: { boost: '', pad: '', track: '', chev: '', rail: '', ring: '' } };
    this.hr = []; for (let i = 0; i < 40; i++) this.hr.push({ k: '', x0: 0, y0: 0, x1: 0, y1: 0, h: 0 }); this.nhr = 0;
    this.hint = null; this.onHint = null; this.hintOK = 0; this.win = []; this.nwin = 0; this.dash = [0, 0]; this.fdash = [0, 0]; this._st = [0, 0];
    this.bgc = new Map();
  }
  cap() { return [90, 240, 400][this.q] + 20; }
  adapt(dt) { this.ftEma = this.ftEma * 0.96 + dt * 1000 * 0.04; if (this.ftEma > 20 && this.q > 0) { this.slowT += dt; if (this.slowT > 2) { this.q--; this.slowT = 0; this.qDowns++; this.ftEma = 16; } } else this.slowT = Math.max(0, this.slowT - dt); }
  setRS(rs) { this.rs = rs; setTextRS(rs); }
  setLayout(l) { this.layout = l; }
  setFace(img) { if (!img) { this.face = null; return; } const k = document.createElement('canvas'); k.width = k.height = 32; const x = k.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(img, 0, 0, 32, 32); this.face = k; }
  setOutfit(c) { this.outfit = c; }
  // ---------- partiklar (pool). Verdskoordinatar. ----------
  burst(x, y, n, col, sp = 60, up = 0) { const cap = Math.min(this.POOL, this.cap()); for (let i = 0; i < n && this.np < cap; i++) { const a = (i * 2.399 + this.time * 3) % 6.2832, s = sp * (0.4 + ((i * 37) % 10) / 10), p = this.pp[this.np++]; p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - up; p.l = 0.5 + ((i * 13) % 5) / 10; p.m = 0.8; p.c = col; p.s = 1 + (i % 2); } this._pl.length = this.np; }
  get parts() { this._pl.length = this.np; return this._pl; }
  // ---------- hendingar: køa, ikkje stabla ----------
  line(name, pts) { if (this.lq.length >= 3) this.lq.shift(); this.lq.push({ str: String(name).toUpperCase() + ' +' + fmt(pts), t: 0, life: 1.25 }); }
  badge(str, col = '#ffd45a', icon = 0, key = '', big = false, life = 1.1) {
    for (let i = 0; i < this.bq.length; i++) if (this.bq[i].key === key && key) { this.bq[i].t = 0; this.bq[i].str = str; return; }
    if (this.curB && this.curB.key === key && key) { this.curB.t = 0; return; }
    if (this.bq.length >= 3) this.bq.shift(); this.bq.push({ str, col, icon, key, big, t: 0, life });
  }
  txt(str, x, y, col = '#fff', sc = 1, life = 0.9) { this.badge(str, col, 1, 'f' + str, false, life); }
  shout(str, col = '#ffd45a', sc = 3, life = 1.1, key = '') { this.badge(str, col, 0, key || str, sc >= 3, life); }
  reset() { this.fade = 1; this.lq.length = 0; this.bq.length = 0; this.curL = this.curB = null; this.bubble = null; this.np = 0; this.camY = 0; this.shake = 0; this.flashA = 0; this.cameo = null; this.rivalT = 0; this.tkn = 0; this.tkh = 0; this.bub = []; this.zs = zoomForSpeed(150); this.rotS = 0; this.lastTrackX = -99; for (const s of this.PS) s.init = false; this.hint = this.hint && this.hint.keep ? this.hint : null; for (const q of this.trl) q.t = 0; }
  rivalSay(rv, arr) { if (!arr || !arr.length || this.time - this.rivalLast < 6) return; this.rivalLast = this.time; const l = arr[this.cmtI++ % arr.length]; this.bubble = { str: rv.short.toUpperCase() + ': ' + l.t, t: 0, life: 2.6, col: rv.c }; }
  say(arr, pri = false) { if (!arr || !arr.length) return; if (this.gangObj && this.gangObj.f.length) return; if (!pri && this.time - this.lastBubbleT < 2.2) return; this.lastBubbleT = this.time; const l = arr[this.cmtI++ % arr.length]; this.bubble = { str: l.t, t: 0, life: 2.2 }; }
  addBubble(b) { this.bub.push({ ...b, t: 0 }); if (this.bub.length > 2) this.bub.shift(); }
  showHint(id, str, life = 4.2) { if (this.hint && this.hint.id === id) return; this.hint = { id, str, t: 0, shown: 0, life, counted: false }; }
  // Verd → skjerm (for hendingar). Radoffset d (canvas-px).
  w2s(wx, wy, d = 0, out = this._w2s || (this._w2s = { x: 0, y: 0 })) { out.x = tfX(this.tf, wx, wy, d); out.y = tfY(this.tf, wx, wy, d); return out; }
  onEvents(evs, sess) {
    const r = sess.cur; if (!r || !r.T) return; const reduce = this.set.reduceFx;
    const wx = r.x, wy = r.y - 10;
    for (const e of evs) {
      switch (e.type) {
        case 'trick': this.line(e.n, e.pts); this.burst(wx, wy, 10, '#ffd45a', 70); this.say(LINES.trick); break;
        case 'crash': this.burst(wx, wy + 8, 18, '#f4f8fb', 90, 40); this.badge('AU!', '#ff6b5a', 2, 'crash'); if (!reduce) this.shake = Math.max(this.shake, e.soft ? 2 : 6); this.say(e.kind === 'bjork' && sess.def.id === 'hodlekveskogen' && (this.cmtI++ % 2) ? LINES.hidden : LINES.crash, true); break;
        case 'pick': this.burst(wx, wy, 8, '#fff', 50); if (!BOOST_BY[e.k]) this.say(e.k === 'snarveg' ? LINES.hidden : (LINES.pick[e.k] || null), e.k === 'gullstav' || e.k === 'snarveg'); if (e.k === 'gullstav') this.badge('GULLSTAV!', '#ffd45a', 3, 'gold', true, 1.4); break;
        case 'boostOn': case 'boostStored': { const b = BOOST_BY[e.id]; this.badge((e.type === 'boostStored' ? 'LAGRA: ' : '') + b.n.toUpperCase(), b.col, 3, 'bst'); this.pickFlash = { c: b.col, t: 0.35 }; this.burst(wx, wy, 14, b.col, 80); break; }
        case 'checkpoint': this.badge('CHECKPOINT!', '#fff', 4, 'cp', true, 1.2); this.badge('+' + e.bonus.toFixed(0) + ' S', '#9fe870', 4, 'cpb'); this.say(LINES.checkpoint, true); break;
        case 'combo': this.badge('×' + e.mult, '#ff8a1f', 5, 'combo'); this.say(LINES.combo); if (!reduce) { this.flashA = 0.2; this.flashC = e.mult >= 5 ? '#ff8a1f' : '#ffd45a'; } break;
        case 'rampageStart': this.badge(e.mini ? 'MINI-RAMPAGE!' : 'RAMPAGE!', '#ff3b30', 6, 'ramp', true, 1.4); this.say(LINES.rampage, true); break;
        case 'gangRampage': this.badge('GJENG-RAMPAGE!', '#ff6bd6', 6, 'gr', true, 1.8); break;
        case 'meterFull': this.badge('RAMPAGE KLAR!', '#ffd45a', 6, 'mf'); break;
        case 'powder': this.burst(wx - 4, wy + 6, 4, '#ffffff', 40, 20); if (this.np % 5 === 0) this.say(LINES.powder); break;
        case 'land': if (e.q === 'perfect') { this.badge('PERFEKT', '#9fe870', 7, 'land'); this.say(LINES.land); } else if (e.q === 'hard') this.badge('HARD', '#ff8a1f', 7, 'land', false, 0.7); this.burst(wx, wy + 10, 8, '#f4f8fb', 50, 20); break;
        case 'kick': this.burst(wx, wy + 10, 8, '#f4f8fb', 60, 20); if (e.big) this.badge('BIG JUMP!', '#9fe8ff', 8, 'big', true, 1.2); break;
        case 'near': this.badge('NÆRE', '#9fe8ff', 9, 'near', false, 0.7); this.say(LINES.near); break;
        case 'smash': this.burst(e.x, wy, 14, '#ffd45a', 90); break;
        case 'shake': if (!reduce) this.shake = Math.max(this.shake, e.a); break;
        case 'flash': if (!reduce) { this.flashA = 0.5; this.flashC = e.c; } break;
        case 'finish': this.badge('I MÅL!', '#fff', 0, 'fin', true, 1.4); this.say(LINES.finish, true); break;
        case 'timeout': this.badge('TIDA ER UTE', '#ff6b5a', 0, 'to', true, 1.4); this.say(LINES.timeout, true); break;
        case 'continueUsed': this.badge('FORTSETT!', '#ffd45a', 0, 'cu', true, 1); break;
        case 'drift': this.burst(wx, wy + 8, 10, '#f4f8fb', 70, 20); break;
        case 'railOn': this.badge('GRIND', '#9fe870', 10, 'rl'); this.burst(wx, wy + 10, 6, '#ffd45a', 60, 10); break;
        case 'railFull': this.badge('HEIL RAIL', '#ffd45a', 10, 'rl', false, 1.1); break;
        case 'railFall': this.badge('FALL', '#ff6b5a', 2, 'rl'); this.burst(wx, wy, 10, '#f4f8fb', 70, 30); break;
        case 'bail': this.badge('BAIL', '#ff8a1f', 2, 'bail'); break;
        case 'mate': this.badge('NY KOMPIS', '#ff6bd6', 11, 'mt'); break;
        case 'bigAir': this.badge('BIG AIR', '#9fe8ff', 8, 'ba'); break;
        case 'dropLand': this.badge(e.q === 'hard' ? 'HARD DROP' : 'DROP', e.q === 'hard' ? '#ff8a1f' : '#9fe870', 7, 'drop'); this.burst(wx, wy + 10, 12, '#fff', 80, 30); break;
        case 'gapClear': this.badge('GAP', '#ffd45a', 8, 'gap'); break;
        case 'casing': this.badge(e.gap ? 'KANT' : 'FOR LÅG FART', '#ff8a1f', 2, 'cas'); break;
        case 'bombZone': this.badge('BOMB-SONE!', '#ff3b30', 6, 'bz', true, 1.4); break;
        case 'shield': this.badge('DUNJAKKA REDDA DEG!', '#9fd0ff', 3, 'sh', true, 1.2); this.burst(wx, wy, 16, '#9fd0ff', 80); break;
        case 'pump': this.badge('PUMP', '#ffd45a', 12, 'pump', false, 0.6); break;
        case 'balance': this.badge('BALANSE ' + e.streak, '#9fe870', 10, 'bal', false, 0.8); break;
        case 'wallBounce': this.badge('FOR LÅG FART', '#ff8a1f', 2, 'wb', false, 0.8); break;
        default: break;
      }
    }
  }
  // ---------- Hovudteikning ----------
  draw(g, dt) {
    const c = this.c, sess = g.sess; this.time += dt; this.lastSess = sess; this.gangObj = g.gang || null; this.adapt(dt); this.mono++; const rs = this.rs;
    c.save(); c.setTransform(rs, 0, 0, rs, 0, 0); c.imageSmoothingEnabled = false; this.nhr = 0; this.bgBottom = H + 200;
    this.shx = 0; this.shy = 0; if (this.shake > 0.1) { this.shx = Math.round((Math.sin(this.time * 91)) * this.shake * 2); this.shy = Math.round((Math.cos(this.time * 77)) * this.shake * 2); c.translate(this.shx, this.shy); this.shake *= 0.86; } else this.shake = 0;
    if (g.title || !sess || !sess.cur) this.drawTitle(g); else {
      const t = sess.def.type;
      if (t === 'alpine' || t === 'sled') this.drawDrive(sess, g, dt); else if (t === 'climb') this.drawClimb(sess); else if (t === 'bonus') this.drawBonus(sess); else this.drawRide(sess);
      this.drawEvents(dt, t); this.drawBubbles(g, dt);
      if (sess.phase === 'banner') this.drawBanner(sess);
      if (this.fade > 0.01) { c.globalAlpha = this.fade; R(c, '#0b1f3a', 0, 0, W, H); c.globalAlpha = 1; this.fade -= dt * 2.2; }
    }
    if (this.flashA > 0.01) { c.globalAlpha = this.flashA; R(c, this.flashC, 0, 0, W, H); c.globalAlpha = 1; this.flashA *= 0.84; }
    c.restore();
  }
  // Førehandsrendra himmel (gradient + dither) per palett
  sky(P) {
    const c = this.c, key = 'sky' + P.sky[0] + P.sky[1] + this.rs; let b = this.bgc.get(key);
    if (!b) { b = document.createElement('canvas'); b.width = W * this.rs; b.height = H * this.rs; const x = b.getContext('2d'), g = x.createLinearGradient(0, 0, 0, b.height); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); x.fillStyle = g; x.fillRect(0, 0, b.width, b.height); this.bgc.set(key, b); }
    c.drawImage(b, 0, 0, W, H);
    if (this.q >= 1) { if (!this.dpat) { const k = document.createElement('canvas'); k.width = 4; k.height = 4; const x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2); x.fillRect(2, 2, 2, 2); this.dpat = c.createPattern(k, 'repeat'); } c.globalAlpha = 0.1; c.fillStyle = this.dpat; c.fillRect(0, 90, W, 130); c.globalAlpha = 1; }
  }
  // Fjellrygg: éin førehandsrendra stripe (periodisk, 2048 px) som blir teikna med drawImage og fylt nedover
  ridge(tab, off, base, amp, col, step = 4) {
    const c = this.c, n = tab.length, key = 'rg' + tab[3] + col + amp + step + this.rs; let b = this.bgc.get(key);
    if (!b) { const per = n * step; b = document.createElement('canvas'); b.width = per * this.rs; b.height = Math.ceil(amp + 2) * this.rs; const x = b.getContext('2d'); x.scale(this.rs, this.rs); x.fillStyle = col; x.beginPath(); x.moveTo(0, amp + 2); for (let i = 0; i <= n; i++) { const y = Math.round(amp - tab[i % n] * amp); x.lineTo(i * step, y); x.lineTo(i * step + step, y); } x.lineTo(per, amp + 2); x.closePath(); x.fill(); b.per = per; this.bgc.set(key, b); }
    const per = b.per, y0 = Math.round(base - amp), o = ((off % per) + per) % per; for (let sx = -o; sx < W; sx += per) c.drawImage(b, sx, y0, per, Math.ceil(amp + 2));
    const yb = y0 + Math.ceil(amp + 2) - 1, hb = (this.bgBottom || H + 200) - yb; c.fillStyle = col; if (hb > 0) c.fillRect(0, yb, W, hb);
  }
  // ---------- pose-tilstand (glatting slik at ski/kropp aldri «snappar» ved landing) ----------
  poseFor(i, r, T, rival) {
    const st = this.PS[i], o = this.po[i], slope = Math.atan(T.sAt(r.x));
    const tA = r.air ? Math.atan2(r.vy, r.vx) * 0.35 : slope;
    const k = 0.4;
    if (!st.init) { st.ang = tA; st.rot = 0; st.spin = 0; st.init = true; }
    st.ang += (tA - st.ang) * k;
    let rot = 0, spin = 0, tum = 0, phase = 0, bail = false, rail = false;
    if (r.air || r.grind) { const mv = r.mvI < r.mv.length || r.mv.length; rot = mv ? r.rotF : 0; spin = mv ? r.spinA : 0; rot += (r.air ? r.lnA * 0.35 : 0); }
    if (r.air) { st.rot = rot; st.spin = spin; } else { st.rot -= 6.2832 * Math.round(st.rot / 6.2832); st.spin -= 6.2832 * Math.round(st.spin / 6.2832); st.rot += (0 - st.rot) * k; st.spin += (0 - st.spin) * k; }
    if (r.grind) { const L = r.trickLog, last = L.length ? L[L.length - 1] : null, kind = last && r.t - last.t < 0.5 ? RAIL_KIND[last.id] : null; rail = kind || '50'; if (kind === 'spin') st.spin = ((r.t - last.t) / 0.5) * 6.2832; }
    if (r.stun > 0 && !rival) { bail = true; if (r.stun > st.stunMax) st.stunMax = r.stun; phase = clamp(1 - r.stun / st.stunMax, 0, 1); tum = 12.566 * phase; } else st.stunMax = 0.35;
    o.ang = st.ang; o.rot = st.rot + tum; o.spinA = st.spin; o.air = !!r.air; o.tuck = !r.air && !!r.tuck && !r.grind; o.grab = !!(r.grabbed || r.grabT > 0) && !!r.air; o.pop = !!r.air && r.t - r.airStart < 0.12; o.land = (!r.air && !r.grind) ? clamp(1 - (r.t - r.lastLandT) / 0.14, 0, 1) : 0;
    o.bail = bail; o.phase = phase; o.win = r.done === 'finish'; o.rail = rail; o.sled = !!T.sled; o.pole = r.t * 9;
    if (r.air && !r.grab && r.mv.length === 0) o.spinA = st.spin;
    skiTargets(o, this._st); st.s1 = (st.s1 || 0) + (this._st[0] - (st.s1 || 0)) * 0.25; st.s2 = (st.s2 || 0) + (this._st[1] - (st.s2 || 0)) * 0.25; o.ski1 = st.s1; o.ski2 = st.s2;
    return o;
  }
  // ---------- Nedfart og pulk ----------
  // Kamera: vel zoom, helling-tilt og ankerpunkt slik at (1) heile løparen (inkl. ski/stavar, rotert) + 8 px alltid er utanfor knappane,
  // (2) hinder og pickups i framsyn-vindauget (0,6 s ≤ 400 px/s, 0,45 s ved 560) ikkje er dekt av knappar og (3) radbandet ligg i fritt felt.
  camUpdate(sess, dt) {
    const r = sess.cur, T = r.T, L = this.layout, u = L.u || 1, nl = T.nl, ls = laneStep(u), safe = L.safe, ns = L.padOn ? safe.length : 0, c0 = this.cam;
    this.ls = ls; this.nl = nl; this.nwin = 0;
    // tilt: 55 % av gjennomsnittleg helling dei neste ~240 px
    let s = 0; for (let k = 0; k <= 4; k++) s += T.sAt(r.x + k * 60); s /= 5; this.sS += (s - this.sS) * Math.min(1, 3 * dt); const ang = Math.atan(this.sS), rotT = -TILT * ang;
    this.rotS += (rotT - this.rotS) * Math.min(1, 4 * dt); const rot = this.rotS;
    const big = r.air && ((r.lastLip && r.lastLip.big) || r.dropping), bigF = big ? (this.set.reduceFx ? 0.9 : 0.78) : 1;
    const rt = Math.min(r.air ? 400 : 0, 0); void rt;
    const ground = T.gAt(r.x, r.lp), hAir = Math.max(0, ground - r.y);
    const speed = Math.max(r.vx, 120), zt0 = zoomForSpeed(speed) * bigF, zAir = clamp((0.64 * H) / (hAir + 44), ZFLOOR, 3);
    const zt = Math.min(zt0, zAir), Tw = winTime(speed), dist = speed * Tw + 70;
    // vindauget: hinder/pickups framover (verdskoordinatar, bunnpunkt per rad)
    this.nwin = 0; const wl = this.win; const first = this.firstObs(T, r.x - 30);
    for (let i = first; i < T.obs.length; i++) { const o = T.obs[i]; if (o.x > r.x + dist) break; const ox = o.mover ? o.x + o.osc + o.osc * Math.sin(o.ph + r.t * 1.7) : o.x; if (ox + o.w < r.x - 30) continue; const q = wl[this.nwin] || (wl[this.nwin] = { x0: 0, x1: 0, gy: 0, h: 0, k: 0, d: 0 }); this.nwin++; q.x0 = ox; q.x1 = ox + o.w; q.gy = T.gAt(ox + o.w / 2, o.lane); q.h = o.h; q.k = o.lane; if (this.nwin > 60) break; }
    for (let i = 0; i < T.picks.length && this.nwin < 80; i++) { const p = T.picks[i]; if (p.x < r.x - 30) continue; if (p.x > r.x + dist) break; if (r.got[i]) continue; const q = wl[this.nwin] || (wl[this.nwin] = { x0: 0, x1: 0, gy: 0, h: 0, k: 0, d: 0 }); this.nwin++; q.x0 = p.x - 8; q.x1 = p.x + 8; q.gy = T.gAt(p.x, p.lane) - p.dy; q.h = 18; q.k = p.lane; }
    // rider-bbox i figurramma (tett, inkl. ski og stavar) → verd
    const o = this.po[0]; skierPose(o, this.pose); const n = posePoints(this.pose), fa = o.ang, fc = Math.cos(fa), fs = Math.sin(fa);
    const mg = RIDER_MARGIN_CSS / u; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    const rider = this.rr, rx0 = r.x, ry0 = ground, rWy = r.y;
    const feas = (z, ax, ay, rt2, lvl = 0) => {
      setTf(this.tf2, ax, ay, rt2, z, rx0, ry0); const t = this.tf2; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < n; i += 2) { const px = _pp[i] * fc - _pp[i + 1] * fs, py = _pp[i] * fs + _pp[i + 1] * fc, wx = rx0 + px, wy = rWy + py, X = tfX(t, wx, wy), Y = tfY(t, wx, wy); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      bx0 = x0 - mg; by0 = y0 - mg; bx1 = x1 + mg; by1 = y1 + mg;
      if (y0 < 6 || y1 > H - 4 || x0 < 4) return false;   // heile løparen (inkl. ski og stavar) skal vere innanfor skjermen, òg i høge hopp
      for (let b = 0; b < ns; b++) if (rectHit(bx0, by0, bx1, by1, safe[b])) return false;
      // framsyn: avstand frå løparen til neste knapp framfor han (i radbandet) delt på (zoom × fart) skal vere ≥ framsyn-vindauget (0,6 s ≤ 400 px/s, 0,45 s ved 560)
      if (lvl <= 1) { const tx1 = bx1 - mg, yT = tfY(t, rx0, ry0, (r.lp - (nl - 1)) * ls) - 4, yB = tfY(t, rx0, ry0, r.lp * ls) + 4, q0 = Math.min(by0 + mg, yT), q1 = Math.max(by1 - mg, yB), need = z * speed * Tw; for (let b = 0; b < ns; b++) { const bb = safe[b]; if (bb.x0 >= tx1 && bb.y0 < q1 && bb.y1 > q0 && bb.x0 - tx1 < need - 1e-6) return false; } }
      if (lvl >= 2) return true;
      for (let q = 0; q < this.nwin; q++) { const w = wl[q]; if (lvl >= 1 && Math.abs(w.k - r.lp) > 1.01) continue; const d = (r.lp - w.k) * ls; const xa = tfX(t, w.x0, w.gy, d), xb = tfX(t, w.x1, w.gy, d), xc = tfX(t, w.x0, w.gy - w.h, d), xd = tfX(t, w.x1, w.gy - w.h, d), ya = tfY(t, w.x0, w.gy, d), yb = tfY(t, w.x1, w.gy, d), yc = tfY(t, w.x0, w.gy - w.h, d), yd = tfY(t, w.x1, w.gy - w.h, d);
        const qx0 = Math.min(xa, xb, xc, xd), qx1 = Math.max(xa, xb, xc, xd), qy0 = Math.min(ya, yb, yc, yd), qy1 = Math.max(ya, yb, yc, yd); for (let b = 0; b < ns; b++) if (rectHit(qx0, qy0, qx1, qy1, safe[b])) return false; }
      // radbandet: grunnlinjene til alle rader (nivå 0) eller rad ±1 (nivå 1) ved løparen og 90/180 px framover må ligge innanfor skjermen og utanfor knappane
      for (let k = 0; k < nl; k++) { if (lvl >= 1 && Math.abs(k - r.lp) > 1.01) continue; const d = (r.lp - k) * ls; for (let q = 0; q < 3; q++) { const wx = rx0 + q * 90, wy = T.gAt(wx, k), X = tfX(t, wx, wy, d), Y = tfY(t, wx, wy, d); if (X > W) continue; if (Y < 0 || Y > H) return false; for (let b = 0; b < ns; b++) { const bb = safe[b]; if (X > bb.x0 - 2 && X < bb.x1 + 2 && Y > bb.y0 - 2 && Y < bb.y1 + 2) return false; } } }
      return true;
    };
    // prefererte ankerpunkt
    const prefAy0 = 0.47 * H, axC = [0.28, 0.3, 0.25, 0.32, 0.27], ayD = [0, 14, -14, 28, -28, 44, -44, 64, -64, 90];
    let found = false, zs = zt, aX = this.axS, aY = this.ayS, lv = 0;
    // glatta tilstand først
    const zUp = Math.min(zt, this.zs + 0.9 * dt);   // zoom går sakte opp, ned går raskt
    let zsm = Math.min(zUp, zt); if (r.air) { const prefAy = clamp(prefAy0 + Math.max(0, (66 - (prefAy0 - zsm * (hAir + 40)))), 0.3 * H, 0.8 * H); this.ayS += (prefAy - this.ayS) * Math.min(1, 6 * dt); } else this.ayS += (prefAy0 - this.ayS) * Math.min(1, 5 * dt);
    this.axS += (axC[0] * W - this.axS) * Math.min(1, 4 * dt);
    if (feas(zsm, this.axS, this.ayS, rot, 0)) { zs = zsm; aX = this.axS; aY = this.ayS; found = true; }
    if (!found) {
      // reserveregel: nivå 0 = alle krav (rider, alle rader i vindauget, radband); 1 = løparen + hinder i rad ±1; 2 = berre løparen. Løparen si rad og ±1 har alltid prioritet.
      const prefFor = (z) => (r.air ? clamp(prefAy0 + Math.max(0, (66 - (prefAy0 - z * (hAir + 40)))), 0.3 * H, 0.8 * H) : prefAy0);
      outer: for (lv = 0; lv < 3; lv++) for (let z = zt; z >= ZFLOOR - 1e-6; z -= 0.04) { for (let ai = 0; ai < axC.length; ai++) for (let di = 0; di < ayD.length; di++) { const ax = axC[ai] * W, ay = clamp(prefFor(z) + ayD[di], 0.22 * H, 0.82 * H); if (feas(z, ax, ay, rot, lv)) { zs = z; aX = ax; aY = ay; found = true; break outer; } } }
      if (!found) { lv = 2; zs = ZFLOOR; aX = 0.27 * W; aY = prefAy0; feas(zs, aX, aY, rot, 2); }
      this.axS = aX; this.ayS = aY;
    } else feas(zs, aX, aY, rot, 0);
    c0.lvl = lv; c0.nframes = (c0.nframes || 0) + 1; c0.lv = c0.lv || [0, 0, 0]; c0.lv[lv]++; c0.relaxed = c0.lv[1] + c0.lv[2];
    this.zs = zs; c0.z = zs; c0.rot = rot; c0.ax = aX; c0.ay = aY; c0.solved = found;
    setTf(this.tf, aX, aY, rot, zs, rx0, ry0);
    rider.x0 = bx0; rider.y0 = by0; rider.x1 = bx1; rider.y1 = by1;
    this.camX = r.x - 170;
  }
  // Berre kamera/geometri (utan teikning): brukt av L1–L3-testane. Same kode som draw().
  geom(sess, dt = 1 / 60) { const r = sess.cur; this.rlp = r.lp; this.poseFor(0, r, r.T, false); this.camUpdate(sess, dt); return this; }
  firstObs(T, x) { let a = 0, b = T.obs.length; while (b > a) { const m = (a + b) >> 1; if (T.obs[m].x < x) a = m + 1; else b = m; } return Math.max(0, a - 6); }
  // Fotavtrykk: fylt skugge (før objektet) + tynn kontur (etter alle objekt, slik at han er synleg òg bak høge hinder i naboraden)
  foot(x, y, rx, ry) { const c = this.c, z = this.tf.z, st = this.stats; c.fillStyle = 'rgba(11,31,58,0.5)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.fill(); if (st.nmp < 256) { st.markPts[st.nmp * 2] = tfX(this.tf, x, y); st.markPts[st.nmp * 2 + 1] = tfY(this.tf, x, y); st.nmp++; } st.marks++; }
  ring(x, y, rx, ry, col) { const c = this.c, z = this.tf.z; c.strokeStyle = '#0b1f3a'; c.lineWidth = 2.6 / z; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.stroke(); c.strokeStyle = col; c.lineWidth = 1.2 / z; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.stroke(); }
  drawDrive(sess, g, dt) {
    const c = this.c, r = sess.cur, T = r.T, def = sess.def, P = PAL[def.pal] || PAL.dag, sled = T.sled, cb = this.set.cb, nl = T.nl;
    this.stats.objs = 0; this.stats.marks = 0; this.stats.nmp = 0; this.stats.nrings = 0; this.stats.centerTexts = 0; this.stats.guide = false;
    this.rlp = r.lp; this.poseFor(0, r, T, false);
    this.camUpdate(sess, dt);
    const tf = this.tf, z = tf.z, ls = this.ls, rel = (k) => (r.lp - k) * ls / z, prog = clamp(r.x / T.len, 0, 1), camX = this.camX;
    // ---------- bakgrunn (skjermrom, parallakse) ----------
    this.sky(P);
    if (def.pal === 'maane') { for (let i = 0; i < 46; i++) R(c, ((i * 53 + this.time * 3) | 0) % 5 ? '#fff' : '#9fb7d6', (i * 97) % W, (i * 41) % 170, 1, 1); this.sun(P, 520, 56, 12); disc(c, P.sky[0], 526, 52, 10); this.aurora(); } else this.sun(P, 500 - prog * 60, 70 + prog * 30, def.pal === 'kvitt' ? 22 : 14);
    this.clouds(this.time * 4 + camX * 0.02, 40, def.pal === 'skumring' ? '#ffd2a8' : '#ffffff', def.pal === 'kvitt' ? 7 : 4);
    const vo = (tf.ay - 0.47 * H) * 0.5, topAt = (xs) => clamp(tf.ay - ((nl - 1) / 2) * ls - 14 + (xs - tf.ax) * Math.tan(Math.atan(this.sS) + tf.rot), 60, 330);
    this.topAt = topAt; this.bgBottom = Math.min(H, Math.max(topAt(0), topAt(W)) + 8);   // bakgrunnslag treng ikkje fyllast under terrenglina (terrenget dekkjer det)
    if (this.q >= 1) this.ridge(RT[3], camX * 0.03 + 40, 120 - prog * 12 + vo * 0.3, 80, P.far, 6);
    this.ridge(RT[0], camX * 0.05, 150 - prog * 20 + vo * 0.4, 90, P.far, 4); this.ridge(RT[1], camX * 0.1 + 80, 190 - prog * 40 + vo * 0.6, 70, P.mid, 4);
    this.props(def, T, camX, 0, P, prog);
    this.ridge(RT[2], camX * 0.2 + 200, 230 - prog * 70 + vo * 0.8, 50, P.hill, 4);
    if (this.q >= 1) { if (def.pal === 'skog') this.trees(camX * 0.25, 240 - prog * 70 + vo * 0.8, P.dark, 20, 22, P, true, null); }
    if (def.pal === 'skog') this.trees(camX * 0.3, 250 - prog * 70 + vo * 0.9, P.tree, 14, 26, P, true, P.hill); else this.trees(camX * 0.3, 250 - prog * 70 + vo * 0.9, P.dark, 16, 24, P, false, P.hill);
    if (def.offpiste || def.pal === 'dag') this.trees(camX * 0.5, 285 - prog * 60 + vo, P.tree, 22, 34, P, def.pal === 'skog', P.mid);
    // ---------- verd (roterert og zooma) ----------
    c.save(); c.translate(tf.ax, tf.ay); c.rotate(tf.rot); c.scale(z, z); c.translate(-tf.rx, -tf.ry);
    // synleg verdsområde (invers transform av skjermhjørna)
    let wx0 = 1e9, wx1 = -1e9; for (let i = 0; i < 4; i++) { const sx = (i & 1) ? W + 30 : -30, sy = (i & 2) ? H + 30 : -30, dx = sx - tf.ax, dy = sy - tf.ay, X = tf.rx + (tf.c * dx + tf.s * dy) / z; if (X < wx0) wx0 = X; if (X > wx1) wx1 = X; }
    const hAt = T.hAt, top = (x) => hAt(x) + rel(nl - 1) - 9 / z, sn = P.snow, sh = P.shade;
    c.fillStyle = sn; c.beginPath(); c.moveTo(wx0, hAt(wx0) + 3000 / z);
    const stp = 7; for (let x = wx0; x <= wx1 + stp; x += stp) c.lineTo(x, top(x)); c.lineTo(wx1 + stp, hAt(wx1) + 3000 / z); c.closePath(); c.fill();
    // snøbånd (annan kvar rad) og kantlinje
    c.fillStyle = sh; c.globalAlpha = 0.28;
    for (let k = 1; k < nl; k += 2) { c.beginPath(); for (let x = wx0; x <= wx1 + stp; x += stp) { const y = T.gAt(x, k) + rel(k) - ls / 2 / z; if (x === wx0) c.moveTo(x, y); else c.lineTo(x, y); } for (let x = wx1 + stp; x >= wx0; x -= stp) c.lineTo(x, T.gAt(x, k) + rel(k) + ls / 2 / z); c.closePath(); c.fill(); }
    c.globalAlpha = 1; c.strokeStyle = sh; c.lineWidth = 1.2 / z; c.beginPath(); for (let x = wx0; x <= wx1 + stp; x += stp) { const y = hAt(x) + rel(0) + 9 / z; if (x === wx0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
    // glitter (statisk; blinkar berre utan «mindre blinking»)
    if (this.q >= 1) { c.fillStyle = '#ffffff'; const gs = 53; for (let gx = Math.floor(wx0 / gs) * gs; gx < wx1; gx += gs) { const h = hash32(gx, 5), k = h % nl, y = hAt(gx) + rel(k) + (((h >> 5) % 11) - 5) / z; if (this.set.reduceFx || ((this.time * 2 + (h & 7)) | 0) % 5) c.fillRect(gx, y, 1.3 / z, 1.3 / z); } }
    // pudder
    for (let lane = 1; lane < nl; lane++) for (const zz of T.powder[lane]) { if (zz[1] < wx0 || zz[0] > wx1) continue; const a = Math.max(wx0, zz[0]), b = Math.min(wx1, zz[1]), t0 = rel(lane) - 10 / z, t1 = rel(lane) + 6 / z;
      c.fillStyle = '#ffffff'; c.beginPath(); for (let x = a; x <= b; x += 8) { const y = T.gAt(x, lane) + t0; if (x === a) c.moveTo(x, y); else c.lineTo(x, y); } for (let x = b; x >= a; x -= 8) c.lineTo(x, T.gAt(x, lane) + t1); c.closePath(); c.fill();
      c.fillStyle = '#bcd0e6'; for (let x = a - (a % 14); x <= b; x += 14) c.fillRect(x, T.gAt(x, lane) + t0 + (3 + ((x * 7) % 7)) / z, 1.2 / z, 1.2 / z); }
    // radlinjer: tynne, stipla; rolegare ved «mindre blinking»; ikkje i pudder; aktiv rad og naboar (±1) framheva
    const lm = this.set.lines || 'lett';
    if (lm !== 'av') {
      const act = Math.round(r.lp), base = lm === 'tydeleg' ? 0.32 : 0.2, nb = lm === 'tydeleg' ? 0.46 : 0.3, ac = lm === 'tydeleg' ? 0.72 : 0.46, rd = this.set.reduceFx ? 0.75 : 1;
      this.dash[0] = 7 / z; this.dash[1] = 6 / z; c.setLineDash(this.dash); c.lineWidth = 1.2 / z;
      for (let k = 0; k < nl; k++) { const d = Math.abs(k - act), a = (d === 0 ? ac : d === 1 ? nb : base) * rd; c.strokeStyle = 'rgba(20,50,95,' + a.toFixed(3) + ')'; c.beginPath(); let pen = false; for (let x = wx0; x <= wx1 + 12; x += 12) { const inP = k > 0 && T.powder[k].length && T.isPowder(k, x); if (inP) { pen = false; continue; } const y = T.gAt(x, k) + rel(k); if (!pen) { c.moveTo(x, y); pen = true; } else c.lineTo(x, y); } c.stroke(); }
      c.setLineDash([]);
      // markør under løparen i aktiv rad
      const mx = r.x, my = T.gAt(mx, Math.round(r.lp)) + rel(Math.round(r.lp)) + 7 / z, a = 8 / z; c.fillStyle = 'rgba(20,50,95,0.75)'; c.beginPath(); c.moveTo(mx, my - a * 0.4); c.lineTo(mx - a * 0.8, my + a * 0.6); c.lineTo(mx + a * 0.8, my + a * 0.6); c.closePath(); c.fill();
    }
    // spor i snøen
    this.stats.col.track = cb ? '#7fa6d6' : '#aebfd6'; c.fillStyle = this.stats.col.track; for (let i = 0; i < this.tkn; i++) { const j = (this.tkh - 1 - i + this.TRK * 2) % this.TRK, x = this.tkx[j]; if (x < wx0 || x > wx1) continue; const y = this.tky[j] + rel(this.tkl[j]); c.fillRect(x, y - 1.5 / z, 2.4 / z, 1.2 / z); c.fillRect(x, y + 1.5 / z, 2.4 / z, 1.2 / z); }
    // sjekkpunkt og mål
    for (let i = 0; i < T.cps.length; i++) { const x = T.cps[i]; if (x > wx0 - 90 && x < wx1 + 90) S.checkpoint(c, x, hAt(x) + rel(nl - 1) - 14 / z, 54, r.cp > i); }
    { const x = T.len; if (x > wx0 - 90 && x < wx1 + 90) { S.finish(c, x, hAt(x) + rel(nl - 1) - 14 / z, 54); text(c, 'MÅL', x + 36, hAt(x) - 76 + rel(nl - 1), 1, '#111', 'c', null); } }
    this.drawFeatures(T, r, wx0, wx1, rel, cb); this.stats.col.chev = lastChev;
    // ---------- objekt per rad (fjern → nær) ----------
    this.cameo = null; const first = this.firstObs(T, wx0 - 80), gp = this.gangObj, st = this.stats, rr = this.rr, ringOn = !sled || true, tw = winTime(Math.max(r.vx, 120)), rLane = Math.round(r.lp);
    st.ringAlpha = this.set.reduceFx ? 0.8 : 0.7 + 0.2 * Math.sin(this.time * 4);
    let ringBuf = this.rbuf || (this.rbuf = []); ringBuf.length = 0; const fpBuf = this.fbuf || (this.fbuf = []); fpBuf.length = 0;
    for (let lane = nl - 1; lane >= 0; lane--) {
      const lo = rel(lane);
      for (const rl of T.rails) { if (rl.lane !== lane || rl.xe < wx0 - 20 || rl.x > wx1 + 20) continue; const near_ = rl.za != null && rl.x - r.x > 0 && rl.x - r.x < 700; this.drawRailObj(rl, lo, near_ && !r.grind, cb, hAt, wx0, wx1, T, fpBuf); st.objs++; st.col.rail = cb ? '#00bfff' : '#9fe870'; }
      for (let i = first; i < T.obs.length; i++) { const o = T.obs[i]; if (o.x > wx1 + 40) break; if (o.lane !== lane) continue; const ox = o.mover ? o.x + o.osc + o.osc * Math.sin(o.ph + r.t * 1.7) : o.x; this.obstacle(o, ox, T, lo, r, fpBuf, ringBuf, tw, rLane); }
      for (let i = 0; i < T.picks.length; i++) { const p = T.picks[i]; if (p.x < wx0 - 40) continue; if (p.x > wx1 + 40) break; if (p.lane !== lane || r.got[i]) continue; this.pickup(p, T, lo, r, fpBuf); }
      if (sess.rival && sess.rival.x > wx0 - 30 && sess.rival.x < wx1 + 30 && Math.round(sess.rival.lp) === lane) this.entity(sess.rival, T, sess, true, 1);
      if (g && g.ghostPose && Math.round(g.ghostPose.lane) === lane) this.drawGhost(g.ghostPose, T, rel);
      if (gp) for (let i = gp.f.length - 1; i >= 0; i--) { const pz = gp.pose(i); if (pz && Math.round(clamp(pz.lp, 0, nl - 1)) === lane) this.follower(pz, T, i, rel); }
      if (rLane === lane) this.entity(r, T, sess, false, 0);
    }
    // fotavtrykk-konturar og fare-ringar over alt
    for (let i = 0; i < fpBuf.length; i += 4) { const x = fpBuf[i], y = fpBuf[i + 1], rx = fpBuf[i + 2], ry = fpBuf[i + 3]; c.strokeStyle = 'rgba(11,31,58,0.85)'; c.lineWidth = 1.3 / z; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.stroke(); }
    if (lm !== 'av' || true) { const a = st.ringAlpha; for (let i = 0; i < ringBuf.length; i += 4) { c.globalAlpha = a; this.dash[0] = 5 / z; this.dash[1] = 3 / z; c.setLineDash(this.dash); this.ring(ringBuf[i], ringBuf[i + 1], ringBuf[i + 2], ringBuf[i + 3], cb ? '#00bfff' : '#ff6b3a'); c.setLineDash([]); this.stats.col.ring = cb ? '#00bfff' : '#ff6b3a'; } c.globalAlpha = 1; }
    if (T.chase && r.groomerX != null) { const gx = r.groomerX; if (gx > wx0 - 60 && gx < wx1 + 60) S.groomer(c, gx, hAt(gx) + 8 + rel(1), this.time); }
    if (def.cameo && prog > 0.3 && prog < 0.7) { c.restore(); this.drawCameo(r, sess); c.save(); c.translate(tf.ax, tf.ay); c.rotate(tf.rot); c.scale(z, z); c.translate(-tf.rx, -tf.ry); }
    this.stepParticles(dt, wx0, wx1); this.sprayAndTracks(r, T, g);
    c.restore();
    if (T.chase && r.groomerX != null && r.x - r.groomerX < 160) { c.globalAlpha = 0.25 + 0.2 * Math.sin(this.time * 14); R(c, '#ffd45a', 0, 0, 6, H); c.globalAlpha = 1; }
    // ---------- skjermrom: snø, fart, vêr ----------
    this.drawSnow(P, T.weather, camX, r.vx); if (r.vx > 260 || r.rampT > 0) this.speedLines(r.vx, r.rampT > 0);
    if (r.rampT > 0) { c.globalAlpha = 0.12 + 0.06 * Math.sin(this.time * 18); R(c, r.gangRamp ? '#ff6bd6' : '#ff3b30', 0, 0, W, H); c.globalAlpha = 1; this.rampPulse = 1; }
    if (T.weather.w === 'tåke') { if (!this.fogG) { this.fogG = c.createLinearGradient(0, 110, 0, 290); this.fogG.addColorStop(0, 'rgba(235,242,250,0)'); this.fogG.addColorStop(0.5, 'rgba(235,242,250,0.34)'); this.fogG.addColorStop(1, 'rgba(235,242,250,0)'); } c.globalAlpha = 0.85 + 0.15 * Math.sin(this.time * 0.5); c.fillStyle = this.fogG; c.fillRect(0, 110, W, 180); c.globalAlpha = 1; }
    if (T.weather.w === 'kvitt') { const ph = (this.time % 11) / 11, wo = ph > 0.86 ? Math.sin((ph - 0.86) / 0.14 * 3.1416) * (this.set.reduceFx ? 0.15 : 0.5) : 0; c.globalAlpha = 0.16 + 0.08 * Math.sin(this.time * 0.7) + wo; R(c, '#ffffff', 0, 0, W, H); c.globalAlpha = 1; }
    if (this.pickFlash && this.pickFlash.t > 0 && !this.set.reduceFx) { c.globalAlpha = this.pickFlash.t * 0.5; R(c, this.pickFlash.c, 0, 0, W, H); c.globalAlpha = 1; this.pickFlash.t -= 0.03; }
    if (sess.rival && sess.phase === 'play') { const d = (r.x - sess.rival.x) / 10; if (r.t > 3 && Math.abs(d) > 18) this.rivalSay(sess.rivalDef, d > 0 ? sess.rivalDef.lines.behind : sess.rivalDef.lines.ahead); else if (r.t > 0.6 && r.t < 1.5 && this.rivalLast < this.time - 50) this.rivalSay(sess.rivalDef, sess.rivalDef.lines.start); }
    this.hud(sess, r, T, def);
  }
  // ---------- skjermrom-tekst for verdsobjekt (skarp, ikkje skalert med zoom) ----------
  stext(str, wx, wy, sc, col, align = 'c', sh = null) { const c = this.c, x = tfX(this.tf, wx, wy), y = tfY(this.tf, wx, wy), w = textW(str, sc), h = 7 * sc, x0 = align === 'c' ? x - w / 2 : align === 'r' ? x - w : x; c.save(); c.setTransform(this.rs, 0, 0, this.rs, this.shx * this.rs, this.shy * this.rs); c.globalAlpha = 0.82; c.fillStyle = '#0b1f3a'; c.fillRect(x0 - 2, y - 2, w + 4, h + 4); c.globalAlpha = 1; text(c, str, x, y, sc, col, align, sh); c.restore(); }
  relOf(lp) { return (this.rlp - lp) * this.ls / this.tf.z; }
  // Rail-/hopp-/drop-/vegg-element på bakken. Alle rad-avhengige element bruker same radoffset (rel).
  drawFeatures(T, r, wx0, wx1, rel, cb) {
    const c = this.c, z = this.tf.z, hAt = T.hAt;
    for (const j of T.jumps) { if (j.b < wx0 - 20 || j.a > wx1 + 20) continue; const lo = rel(T.mid); for (let x = Math.floor(j.a / 4) * 4; x < j.b; x += 4) R(c, '#141c2a', x, hAt(x) + lo - 24, 4, 50); R(c, '#ffd45a', j.a, hAt(j.a) + lo - 24, 3, 50); R(c, '#ffd45a', j.b - 3, hAt(j.b) + lo - 24, 3, 50); this.stext('GAP', (j.a + j.b) / 2, hAt((j.a + j.b) / 2) + lo - 40, 1.5, '#ffd45a'); }
    for (const w of T.walls) { if (w.xe < wx0 - 20 || w.x > wx1 + 20) continue; const lo = rel(w.lane); for (let x = Math.floor(w.x / 4) * 4; x < w.xe; x += 4) { const y = hAt(x) + lo; R(c, '#0b1f3a', x, y - 13.2, 4, 16.4); R(c, '#bcd8f0', x, y - 12, 4, 14); R(c, '#fff', x, y - 12, 4, 2); } this.stext('VEGG', (w.x + w.xe) / 2, hAt((w.x + w.xe) / 2) + lo - 30, 1.5, '#fff'); }
    for (const d of T.drops) { if (d.xd < wx0 - 20 || d.xa > wx1 + 20) continue; for (let l = 0; l < T.nl; l++) if ((d.mask >> l) & 1) { const lo = rel(l); for (let x = Math.floor(d.xa / 4) * 4; x < d.xd; x += 4) { const y = hAt(x) - T.dropOff(x, l) + lo; R(c, '#0b1f3a', x, y - 3.2, 4, 3.4); R(c, '#ffffff', x, y - 2, 4, 2); } const yt = hAt(d.xd) - T.dropOff(d.xd - 1, l) + lo; cliffFace(c, d.xd, yt, Math.round(d.H), 0); } }
    for (const lp of T.lips) {
      if (lp.x < wx0 - 40 || lp.x > wx1 + 160) continue; const ok = r.vx >= lp.vmin, n = lp.vmin < 170 ? 1 : lp.vmin < 230 ? 2 : 3;
      if (lp.lane == null) { const lo = rel(T.mid); chevrons(c, lp.x - 92, hAt(lp.x - 80) + lo - 2, n, ok, cb); if (lp.big) this.stext('BIG JUMP', lp.x - 30, hAt(lp.x) + lo - 66, 1.5, '#9fe8ff'); }
      else if (lp.type === 'hip') { const y = hAt(lp.x) + rel(lp.lane); poly(c, '#0b1f3a', lp.x - 23.5, y + 1, lp.x, y - 11.5, lp.x + 5.5, y + 1); poly(c, '#cfe3f5', lp.x - 22, y, lp.x, y - 10, lp.x + 4, y); R(c, '#fff', lp.x - 4, y - 10, 6, 2); chevrons(c, lp.x - 60, y - 3, 1, ok, cb); this.stext(lp.to > lp.lane ? 'HIP ▲' : 'HIP ▼', lp.x - 14, y - 28, 1.5, '#cfe3f5'); }
      else if (lp.type === 'wall') { const y = hAt(lp.x) + rel(lp.lane); poly(c, '#0b1f3a', lp.x - 15.5, y + 1, lp.x, y - 13.5, lp.x + 5.5, y + 1); poly(c, '#cfe3f5', lp.x - 14, y, lp.x, y - 12, lp.x + 4, y); }
      if (lp.type === 'trakk' || (lp.kick && lp.kick.type === 'trakk')) groomerSmall(c, lp.x + 40, hAt(lp.x + 40) + rel(T.mid) - 18, this.time);
    }
  }
  // Rail: kraftig kontrast, støtter, grunnmerke (tynn mørk line + føter)
  drawRailObj(rl, lo, hot, cb, hAt, wx0, wx1, T, fp) {
    const c = this.c, z = this.tf.z, type = rl.type, col = { rett: '#c9d2de', ned: '#ff8a1f', kinka: '#ffd45a', boks: '#e0453a', gjerde: '#b9824a', bjork: '#f2f5f7' }[type], dark = '#0b1f3a', step = 5, a = Math.max(rl.x, wx0), b = Math.min(rl.xe, wx1);
    c.fillStyle = 'rgba(11,31,58,0.45)'; c.fillRect(rl.x, T.gAt(rl.x, rl.lane) + lo - 1.6 / z, rl.xe - rl.x, 3.2 / z);   // grunnmerke: skugge langs heile skinna
    { const st = this.stats, mx = (rl.x + rl.xe) / 2, my = T.gAt(mx, rl.lane) + lo; if (st.nmp < 256) { st.markPts[st.nmp * 2] = tfX(this.tf, mx, my); st.markPts[st.nmp * 2 + 1] = tfY(this.tf, mx, my); st.nmp++; } st.marks++; }
    for (let wx = a; wx <= b; wx += step) {
      const gy = T.gAt(wx, rl.lane) + lo, h = railH(rl, wx), y = gy - h;
      if ((((wx - rl.x) / 40) | 0) !== ((((wx - step) - rl.x) / 40) | 0) || wx === a) { R(c, dark, wx - 1, y, 4.6, h + 0.6); R(c, '#7b8896', wx, y, 2.6, h); fp.push(wx + 1, gy, 4.2, 2.1); }
      if (type === 'boks') { R(c, dark, wx, y - 1.2, step, h + 2.4); R(c, col, wx, y, step, h); R(c, '#fff', wx, y, step, 2); }
      else if (type === 'bjork') { R(c, dark, wx, y - 4.2, step, 7); R(c, col, wx, y - 3, step, 5); if (((wx / 18) | 0) % 2) R(c, '#2b2b33', wx, y - 1, 2, 1); }
      else if (type === 'gjerde') { R(c, dark, wx, y - 3.2, step, 5); R(c, col, wx, y - 2, step, 3); if ((((wx - rl.x) / 30) | 0) !== ((((wx - step) - rl.x) / 30) | 0)) { R(c, dark, wx - 1, y - 3.2, 5, h + 4); R(c, col, wx, y - 2, 3, h + 2); } }
      else { R(c, dark, wx, y - 2.2, step, 5.4); R(c, col, wx, y - 1, step, 3); R(c, '#ffffff', wx, y - 1, step, 0.9); }
    }
    if (hot) { const sx = rl.x, y = T.gAt(rl.x, rl.lane) + lo - railH(rl, rl.x) - 10; R(c, dark, sx - 3, y - 1, 4, 10); R(c, cb ? '#00bfff' : '#9fe870', sx - 2, y, 2, 8); }
  }
  obstacle(o, ox, T, lo, r, fp, rg, tw, rLane) {
    const c = this.c, z = this.tf.z, x = ox + o.w / 2, gy = T.gAt(x, o.lane) + lo; if (x < r.x - 700 || x > r.x + 900) return; this.stats.objs++; const P = PAL[T.def.pal] || PAL.dag, rx = Math.max(o.w / 2 + 4, 9);
    this.foot(x, gy, rx, 3.8); fp.push(x, gy, rx, 3.8);
    // alfa ved overlapp med løparen (nær rad teiknar etter han)
    let al = 1; if (o.lane < rLane) { const t = this.tf, hh = o.h, X0 = Math.min(tfX(t, x - o.w / 2, gy), tfX(t, x + o.w / 2, gy - hh)), X1 = Math.max(tfX(t, x + o.w / 2, gy), tfX(t, x - o.w / 2, gy - hh)), Y0 = Math.min(tfY(t, x, gy), tfY(t, x, gy - hh)), Y1 = Math.max(tfY(t, x, gy), tfY(t, x, gy - hh)); if (rectHit(X0, Y0, X1, Y1, this.rr)) al = 0.42; }
    const draw = () => { switch (o.k) {
      case 'bjork': case 'smabjork': S.birch(c, x, gy, o.h, P); break; case 'gran': S.spruce(c, x, gy, o.h, P); break;
      case 'stein': S.rock(c, x, gy, 20, 14); break; case 'bigstein': S.rock(c, x, gy, 28, 32); break; case 'fonn': S.drift(c, x, gy, 40, 9); break;
      case 'skiar': S.skier(c, { x, y: gy, ang: Math.atan(T.sAt(ox)), out: ['#1e6fa8', '#0b3c5d', '#ff8a1f'], tuck: false, pole: r.t * 6 + o.ph, sc: 0.8 }); break;
      case 'tarn': S.tower(c, x, gy, o.h); break; case 'stup': S.cliff(c, x, gy, o.w, r.t); break; case 'snomann': S.snowman(c, x, gy); break; case 'garasje': S.garage(c, x, gy, 44, 40); break; default: break; } };
    if (al < 1) { c.globalAlpha = al; draw(); c.globalAlpha = 1; }
    else { const k = 1.5 * this.rs; c.save(); c.shadowColor = '#0b1f3a'; c.shadowBlur = 0; c.shadowOffsetX = k; c.shadowOffsetY = k; draw(); if (o.k === 'stein' || o.k === 'bigstein' || o.k === 'fonn' || o.k === 'snomann') { c.shadowOffsetX = -k; c.shadowOffsetY = -k; draw(); } c.restore(); }
    // fare-ring: hinder i løparen si rad innan framsyn-vindauget (og berre der)
    if (o.lane === rLane && x - r.x > -12 && x - r.x < r.vx * tw + 30) { rg.push(x, gy, rx + 3, 5.2); const s = this.stats; if (s.nrings < 64) s.ringIds[s.nrings++] = o.id; }
  }
  pickup(p, T, lo, r, fp) {
    const c = this.c; let wx = p.x; if (r && r.fx.magnet > 0 && p.k !== 'snarveg' && p.k !== 'port') { const d = Math.abs(p.x - r.x); if (d < 100) wx = lerp(p.x, r.x, 1 - d / 100); }
    const gy = T.gAt(p.x, p.lane) + lo, y = gy - p.dy, t = this.time, cb = this.set.cb, fr = PICK_FOOT[p.k] || 6; this.stats.objs++; if (p.k === 'fartsfelt') this.stats.col.pad = cb ? '#00bfff' : '#ff3b30'; else if (BOOST_BY[p.k]) this.stats.col.boost = cb ? '#ff8a1f' : BOOST_BY[p.k].col;
    this.foot(wx, gy, fr, 2.8); fp.push(wx, gy, fr, 2.8);
    const k = 1.2 * this.rs; c.save(); c.shadowColor = '#0b1f3a'; c.shadowBlur = 0; c.shadowOffsetX = k; c.shadowOffsetY = k;
    switch (p.k) { case 'lunsj': S.lunsj(c, wx, y, t); break; case 'briller': S.briller(c, wx, y, t); break; case 'voks': S.voks(c, wx, y, t); break; case 'termos': S.termos(c, wx, y, t); break; case 'gullstav': S.gullstav(c, wx, y, t); break; case 'snarveg': S.snarveg(c, wx, y); this.stext('SNARVEG', wx, y - 40, 1.5, '#ff8a1f'); break; case 'port': S.port(c, wx, y); break;
      case 'fartsfelt': padArrows(c, wx, y, t, cb ? '#00bfff' : '#ff3b30'); break;
      default: { const b = BOOST_BY[p.k]; if (b) boostIcon(c, b.id, wx, y, t, cb ? '#ff8a1f' : b.col, b.sym); } }
    c.restore();
  }
  // ---------- figurar ----------
  entity(r, T, sess, rival, idx) {
    const c = this.c, lane = r.lp, lo = rival ? this.relOf(lane) : 0, x = r.x, y = r.y + lo, gy = T.gAt(x, lane) + lo;
    if (!rival && r.invuln > 0 && r.stun <= 0 && ((this.time * 14) | 0) % 2 && r.fx.dunjakke <= 0) return;
    const out = rival ? [sess.rivalDef.c, '#222', '#fff'] : this.outfit, o = rival ? this.poseFor(1, r, T, true) : this.po[0], h = Math.max(0, gy - y);
    // skugge på snøen (blir mindre og svakare med høgd)
    c.globalAlpha = 0.34 * clamp(1 - h / 260, 0.25, 1); c.fillStyle = '#0b1f3a'; c.beginPath(); c.ellipse(x, gy, 15 * (1 - 0.25 * Math.min(1, h / 160)), 3.6, 0, 0, 6.2832); c.fill(); c.globalAlpha = rival ? 0.9 : 1;
    o.x = x; o.y = y; o.out = out; o.face = rival ? null : this.face; o.sc = 1; o.alpha = 1; o.hat = rival ? '' : (this.hat || '');
    skierPose(o, this.pose); drawPose(c, this.pose, o);
    if (rival) this.stext(sess.rivalDef.short, x, y - 50, 1.5, lite(sess.rivalDef.c));
    if (!rival && r.stun > 0) S.dizzy(c, x, y - 12, this.time);
    if (!rival && r.fx.dunjakke > 0) { c.globalAlpha = 0.4; disc(c, '#9fd0ff', x, y - 17, 26); c.globalAlpha = 1; }
    if (!rival && r.rampT > 0) { c.globalAlpha = 0.45; disc(c, r.gangRamp ? '#ff6bd6' : '#ff3b30', x, y - 17, 24 + 3 * Math.sin(this.time * 20)); c.globalAlpha = 1; }
    if (!rival && r.shades > 0) R(c, '#111', x - 2, y - (r.tuck ? 26 : 34), 9, 2.4);
    if (!rival && r.wax > 0 && ((this.time * 10) | 0) % 2) R(c, '#ffd45a', x - 18, y - 3, 5, 1.4);
    if (!rival && r.grind && this.q >= 1 && this.mono % 2 === 0) this.burst(x + 10, y, 1, '#ffd45a', 40, 30);
    if (!rival) {
      if (r.air && (r.mv.length || r.spinA) && this.q >= 1) { const mc = this.gangObj && this.gangObj.f.length ? (MATES.find((m_) => m_.id === this.gangObj.f[this.mono % this.gangObj.f.length].id) || {}).c : '#ffd45a', q = this.trl[this.trh]; this.trh = (this.trh + 1) % this.TRL; q.x = r.x; q.y = r.y - 18; q.c = mc || '#ffd45a'; q.t = 0.5; }
      for (const q of this.trl) { if (q.t <= 0) continue; q.t -= 0.016; c.globalAlpha = Math.max(0, q.t); c.fillStyle = q.c; c.fillRect(q.x, q.y + this.relOf(r.lp), 4, 4); } c.globalAlpha = 1;
    }
    if (rival) c.globalAlpha = 1;
  }
  follower(pz, T, i, rel) {
    const m = MATES.find((x) => x.id === pz.id) || MATES[0], c = this.c, lp = clamp(pz.lp, 0, T.nl - 1), lo = this.relOf(lp), y = pz.y + lo, gy = T.gAt(pz.x, lp) + lo; if (pz.x < this.tf.rx - 600 || pz.x > this.tf.rx + 800) return;
    const st = this.PS[2 + (i % 4)], o = this.po[2 + (i % 4)], tA = pz.air ? 0 : Math.atan(T.sAt(pz.x)); if (!st.init) { st.ang = tA; st.rot = 0; st.init = true; } st.ang += (tA - st.ang) * 0.4;
    if (pz.air) st.rot = pz.rot; else { st.rot -= 6.2832 * Math.round(st.rot / 6.2832); st.rot += (0 - st.rot) * 0.4; }
    o.x = pz.x; o.y = y; o.ang = st.ang; o.rot = st.rot; o.spinA = 0; o.air = !!pz.air; o.tuck = !pz.air && pz.i % 2 === 0; o.grab = false; o.pop = false; o.land = 0; o.bail = !!pz.stun; o.phase = pz.stun ? (this.time * 2) % 1 : 0; o.win = false; o.rail = false; o.sled = !!T.sled; o.pole = this.time * 8 + pz.i; o.out = [m.c, m.c2, '#fff']; o.face = null; o.sc = 1; o.alpha = 0.95; o.hat = pz.i >= 3 ? 'krone' : pz.i >= 1 ? 'pannebaand' : 'lue';
    c.globalAlpha = 0.28; c.fillStyle = '#0b1f3a'; c.beginPath(); c.ellipse(pz.x, gy, 13, 3.2, 0, 0, 6.2832); c.fill(); c.globalAlpha = 1;
    skierPose(o, this.pose2); drawPose(c, this.pose2, o);
    for (const b of this.bub) if (b.mate && b.mate.id === pz.id && b.t < b.life) { this.stext(m.short, pz.x, y - 50, 1.5, lite(m.c, 0.6)); break; }   // namn berre når kompisen snakkar
  }
  drawGhost(gp, T, rel) { const c = this.c, o = this.po[6], lo = this.relOf(gp.lane); o.x = gp.x; o.y = gp.y + lo; o.ang = Math.atan(T.sAt(gp.x)); o.rot = 0; o.spinA = 0; o.air = !!gp.air; o.tuck = !!gp.tuck; o.grab = false; o.pop = false; o.land = 0; o.bail = false; o.win = false; o.rail = false; o.sled = !!T.sled; o.pole = 0; o.out = ['#ffffff', '#bcd0e6', '#ffffff']; o.face = null; o.sc = 1; o.alpha = 0.4; o.hat = ''; skierPose(o, this.pose2); drawPose(c, this.pose2, o); }
  drawGangPic(cv, ids, outfit) {   // gjengbilete (canvas) til resultat-/sluttskjermen
    const k = cv.getContext('2d'); k.imageSmoothingEnabled = false; k.clearRect(0, 0, cv.width, cv.height); k.fillStyle = '#dfeaf6'; k.fillRect(0, 0, cv.width, cv.height); k.fillStyle = '#f4f8fb'; k.fillRect(0, cv.height - 22, cv.width, 22); k.fillStyle = '#9fb7d6'; k.fillRect(0, cv.height - 22, cv.width, 1);
    const all = [{ out: outfit || this.outfit, name: 'DU', hat: 'lue' }, ...ids.map((id, i) => { const m = MATES.find((x) => x.id === id); return { out: [m.c, m.c2, '#fff'], name: m.short, hat: i >= 2 ? 'krone' : 'pannebaand' }; })];
    const sp = Math.min(70, (cv.width - 30) / Math.max(1, all.length)); all.forEach((a, i) => { const x = 28 + i * sp, y = cv.height - 14; skier(k, { x, y, out: a.out, win: true, hat: a.hat, face: i === 0 ? this.face : null, sc: 0.95 }); k.save(); k.font = '9px monospace'; k.fillStyle = '#0b1f3a'; k.textAlign = 'center'; k.fillText(a.name, x, cv.height - 3); k.restore(); });
  }
  stepParticles(dt, wx0, wx1) {
    const c = this.c, z = this.tf.z, pp = this.pp;
    for (let i = 0; i < this.np;) { const p = pp[i]; p.l -= dt; if (p.l <= 0) { const last = pp[this.np - 1]; pp[this.np - 1] = p; pp[i] = last; this.np--; continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; c.globalAlpha = clamp(p.l / p.m, 0, 1); c.fillStyle = p.c; const s = 1.4 * p.s / z * 1.1; c.fillRect(p.x, p.y, s, s); i++; }
    c.globalAlpha = 1; this._pl.length = this.np;
  }
  sprayAndTracks(r, T, g) {
    if (r.air || r.grind || r.stun > 0) return;
    if (r.x - this.lastTrackX > 7) { this.lastTrackX = r.x; const j = this.tkh; this.tkx[j] = r.x; this.tky[j] = r.y; this.tkl[j] = r.lp; this.tkh = (j + 1) % this.TRK; this.tkn = Math.min(this.q >= 1 ? this.TRK : 160, this.tkn + 1); }
    if (r.vx > 170 && this.mono % (this.q >= 2 ? 2 : 4) === 0) { const pow = r.pow; this.burst(r.x - 8, r.y - 2, pow ? 3 : 1, pow ? '#ffffff' : '#dbe8f6', 30 + r.vx * 0.15, 12 + (pow ? 20 : 0)); }
  }
  // ---------- hending-rad: éi trikslinje (over løparen) + éin merkelapp/shout. Maks to sentertekstar samtidig; resten står i kø. ----------
  // Fri plassering av eit rektangel: prøver over, under, til sida av og over midten; unngår løparen (+4), knappar, HUD-element og andre hending-boksar. Returnerer [x0, y0].
  place(w, h, others, pref) {
    const rr = this.rr, L = this.layout, ns = L.padOn ? L.safe.length : 0, cx = (rr.x0 + rr.x1) / 2, TOP = 98, cands = [];
    if (pref) cands.push(pref);
    cands.push([cx - w / 2, rr.y0 - h - 6], [cx - w / 2, rr.y1 + 6], [rr.x1 + 8, (rr.y0 + rr.y1) / 2 - h / 2], [rr.x0 - w - 8, (rr.y0 + rr.y1) / 2 - h / 2], [320 - w / 2, TOP], [320 - w / 2, TOP + 26], [320 - w / 2, 250], [W - w - 6, TOP]);
    let best = null;
    for (const [px, py] of cands) { const x0 = clamp(Math.round(px), 4, W - w - 4), y0 = clamp(Math.round(py), TOP, H - h - 34), x1 = x0 + w, y1 = y0 + h; let hit = rectHit(x0, y0, x1, y1, { x0: rr.x0 - 4, y0: rr.y0 - 4, x1: rr.x1 + 4, y1: rr.y1 + 4 }); for (let b = 0; b < ns && !hit; b++) if (rectHit(x0, y0, x1, y1, L.safe[b])) hit = true; for (let k = 0; k < this.nhr && !hit; k++) { const q = this.hr[k]; if (q.k !== 'linje' && q.k !== 'merke' && rectHit(x0, y0, x1, y1, q)) hit = true; } for (let k = 0; k < others.length && !hit; k++) if (rectHit(x0, y0, x1, y1, others[k])) hit = true; if (!hit) return [x0, y0]; if (!best) best = [x0, y0]; }
    return best;
  }
  // ---------- hending-rad: éi trikslinje + éin merkelapp/«shout». Maks to sentertekstar samtidig; resten står i kø. Plasserast fritt (aldri over løparen, knappar eller HUD). ----------
  drawEvents(dt, type) {
    const c = this.c; this.evRect = this.evRect || { x0: 0, y0: 0, x1: 0, y1: 0, on: false }; this.evRect.on = false; this.stats.centerTexts = 0; const noR = this._noR || (this._noR = []); noR.length = 0;
    if (!this.curL && this.lq.length) this.curL = this.lq.shift(); if (!this.curB && this.bq.length) this.curB = this.bq.shift();
    const L = this.curL, B = this.curB; if (L) { L.t += dt; if (L.t > L.life) this.curL = null; } if (B) { B.t += dt; if (B.t > B.life) this.curB = null; }
    const l = this.curL, b = this.curB; let lineR = null;
    if (l) {
      const sc = 1.5, w = textW(l.str, sc) + 10, h = 7 * sc + 6, a = clamp(Math.min(1, (l.life - l.t) * 4, l.t * 8 + 0.3), 0, 1);
      l.pos = this.place(w, h, noR, null); const x0 = l.pos[0], y0 = l.pos[1];
      c.globalAlpha = 0.86 * a; R(c, '#0b1f3a', x0, y0, w, h); c.globalAlpha = a; R(c, '#ffd45a', x0, y0 + h - 1.5, w, 1.5); text(c, l.str, x0 + 5, y0 + 3, sc, '#ffd45a', 'l', null); c.globalAlpha = 1;
      lineR = this.evRect; lineR.x0 = x0; lineR.y0 = y0; lineR.x1 = x0 + w; lineR.y1 = y0 + h; lineR.on = true; this.stats.centerTexts++; const q = this.hr[this.nhr++]; if (q) { q.k = 'linje'; q.x0 = x0; q.y0 = y0; q.x1 = x0 + w; q.y1 = y0 + h; q.h = 99; }
    }
    if (b) {
      const a = clamp(Math.min(1, (b.life - b.t) * 4, b.t * 8 + 0.3), 0, 1), sc = b.big ? 3 : 1.5, tw = textW(b.str, sc), w = b.big ? tw + 12 : tw + 20, h = 7 * sc + 6; const avoid = lineR ? [{ x0: lineR.x0 - 3, y0: lineR.y0 - 3, x1: lineR.x1 + 3, y1: lineR.y1 + 3 }] : noR;
      b.pos = this.place(w, h, avoid, lineR ? [lineR.x1 + 6, lineR.y0] : (b.big ? [320 - w / 2, 106] : null)); const x0 = b.pos[0], y0 = b.pos[1];
      if (b.big) { c.globalAlpha = 0.78 * a; R(c, '#0b1f3a', x0, y0, w, h); c.globalAlpha = a; text(c, b.str, x0 + 6, y0 + 3, sc, b.col, 'l', null); c.globalAlpha = 1; }
      else { c.globalAlpha = 0.86 * a; R(c, '#0b1f3a', x0, y0, w, h); c.globalAlpha = a; R(c, b.col, x0, y0 + h - 1.5, w, 1.5); this.icon(b.icon, x0 + 4, y0 + 3, b.col); text(c, b.str, x0 + 17, y0 + 3, sc, b.col, 'l', null); c.globalAlpha = 1; }
      this.stats.centerTexts++; const q = this.hr[this.nhr++]; if (q) { q.k = 'merke'; q.x0 = x0; q.y0 = y0; q.x1 = x0 + w; q.y1 = y0 + h; q.h = 99; }
    }
  }
  icon(i, x, y, col) {  // 9×9 merke-ikon (ikkje farge åleine: ulike former)
    const c = this.c; c.fillStyle = col;
    switch (i) {
      case 1: R(c, col, x + 3, y, 3, 6); R(c, col, x + 3, y + 7, 3, 2); break;                                   // !
      case 2: for (let k = 0; k < 9; k++) { R(c, col, x + k, y + k, 2, 1.4); R(c, col, x + 8 - k, y + k, 2, 1.4); } break;   // ×
      case 3: R(c, col, x + 1, y + 1, 7, 7); R(c, '#0b1f3a', x + 3, y + 3, 3, 3); break;                           // boks
      case 4: R(c, col, x + 1, y, 1.5, 9); R(c, col, x + 2.5, y + 1, 6, 4); break;                                 // flagg
      case 5: poly(c, col, x + 4.5, y, x + 9, y + 9, x, y + 9); break;                                              // trekant
      case 6: poly(c, col, x + 4.5, y, x + 8, y + 5, x + 6, y + 9, x + 3, y + 9, x + 1, y + 5); break;              // flamme
      case 7: R(c, col, x, y + 5, 3, 2); R(c, col, x + 2, y + 7, 3, 2); R(c, col, x + 4, y + 3, 3, 2); R(c, col, x + 6, y + 1, 3, 2); break;   // hake
      case 8: poly(c, col, x + 4.5, y, x + 9, y + 5, x, y + 5); R(c, col, x + 3, y + 5, 3, 4); break;               // pil opp
      case 9: poly(c, col, x + 4.5, y, x + 9, y + 4.5, x + 4.5, y + 9, x, y + 4.5); break;                          // ruter
      case 10: R(c, col, x, y + 6, 9, 2); R(c, col, x + 1, y + 3, 2, 3); R(c, col, x + 6, y + 3, 2, 3); break;      // rail
      case 11: disc(c, col, x + 4.5, y + 2.5, 2.4); R(c, col, x + 2, y + 5, 5, 4); break;                           // person
      case 12: R(c, col, x + 1, y + 4, 7, 2); R(c, col, x + 3, y + 1, 3, 8); break;                                 // pluss
      default: break;
    }
  }
  // ---------- HUD (kompakt, utan overlapp). Registrerer kvart element i this.hr for L4. ----------
  // HUD-tekst ligg på ei mørk, delvis gjennomsiktig plate (kontrast ≥ 4,5:1 mot himmel og snø). Registrerer plata i this.hr (L4).
  ht(k, str, x, y, sc, col, align = 'l', sh = null) { const c = this.c, w = textW(str, sc), h = 7 * sc, x0 = align === 'c' ? x - w / 2 : align === 'r' ? x - w : x; c.globalAlpha = 0.8; c.fillStyle = '#0b1f3a'; c.fillRect(x0 - 2, y - 2, w + 4, h + 4); c.globalAlpha = 1; text(c, str, x, y, sc, col, align, sh); const q = this.hr[this.nhr++]; if (q) { q.k = k; q.x0 = x0 - 2; q.y0 = y - 2; q.x1 = x0 + w + 2; q.y1 = y + h + 2; q.h = h; } return w; }
  hb(k, x0, y0, x1, y1) { const q = this.hr[this.nhr++]; if (q) { q.k = k; q.x0 = x0; q.y0 = y0; q.x1 = x1; q.y1 = y1; q.h = 99; } }
  hud(sess, r, T, def) {
    const c = this.c, cb = this.set.cb, L = this.layout, A = 1.5, B = 2, sx0 = L.span0 || 130, sx1 = L.span1 || 510, mid = (sx0 + sx1) / 2, bw = Math.min(260, sx1 - sx0 - 16), bx0 = Math.round(mid - bw / 2);
    // energi (venstre, tydeleg fyll mot mørk bakgrunn)
    this.ht('energi', 'ENERGI', 6, 3, A, '#fff'); const ec = r.energy > 50 ? '#9fe870' : r.energy > 25 ? '#ffd45a' : '#ff3b30';
    R(c, '#0b1f3a', 5, 18, 104, 12); R(c, '#2a3b5a', 7, 20, 100, 8); R(c, ec, 7, 20, Math.max(2, Math.round(100 * r.energy / 100)), 8); R(c, 'rgba(255,255,255,.35)', 7, 20, Math.max(2, Math.round(r.energy)), 2); if (r.energy <= 25 && !this.set.reduceFx && ((this.time * 5) | 0) % 2) R(c, '#ff3b30', 5, 18, 104, 1); this.hb('energibar', 5, 18, 109, 30);
    // boost-ikon med nedteljing og lagra boost
    let bx = 6; const by = 35;
    for (const id of activeBoosts(r)) { const b = BOOST_BY[id], rem = id === 'mini' ? r.rampT : r.fx[id], fr = clamp(rem / (id === 'mini' ? 3 : b.dur), 0, 1); R(c, '#0b1f3a', bx - 1, by - 1, 24, 22); R(c, cb ? '#ff8a1f' : b.col, bx, by, 22, 17); text(c, b.sym, bx + 11, by + 4, 1.5, '#fff', 'c', '#0b1f3a'); R(c, '#fff', bx, by + 17, Math.round(22 * fr), 2); bx += 26; }
    if (r.slot) { const b = BOOST_BY[r.slot], bl = ((this.time * 4) | 0) % 2; R(c, '#0b1f3a', bx - 1, by - 1, 46, 22); R(c, bl && !this.set.reduceFx ? '#fff' : b.col, bx, by, 44, 20); text(c, 'BOOST ' + b.sym, bx + 22, by + 5, 1.5, '#0b1f3a', 'c', null); bx += 48; }
    this.hb('boost', 5, by - 1, Math.max(bx, 30), by + 22);
    let ly = 63; if (r.fx.luftpute > 0) { this.ht('kicker', 'NESTE KICKER', 6, 62, A, '#9fe8ff'); ly = 80; }
    // gjeng
    this.ht('gjeng', 'GJENG', 6, ly, A, '#fff'); R(c, '#0b1f3a', 58, ly - 1, 56, 11); R(c, '#2a3b5a', 59, ly, 54, 9); R(c, r.glow >= 100 ? '#ff6bd6' : '#c070ff', 59, ly, Math.round(54 * r.glow / 100), 9); for (const th of GANG_TH.slice(0, 3)) R(c, '#fff', 59 + Math.round(54 * th / 100), ly, 1, 9);
    for (let i = 0; i < 4; i++) { const m = i < r.mates ? MATES.find((q) => q.id === r.mateIds[i]) : null; R(c, '#0b1f3a', 118 + i * 12 - 1, ly - 2, 12, 12); R(c, m ? m.c : '#3a4a66', 118 + i * 12, ly - 1, 10, 10); } this.hb('gjengbar', 58, ly - 2, 168, ly + 10);
    let y = ly + 18; if (r.shades > 0) { this.ht('briller', 'BRILLER ' + r.shades.toFixed(0), 6, y, A, '#ffd45a'); y += 17; } if (r.wax > 0) { this.ht('voks', 'VOKS ' + r.wax.toFixed(0), 6, y, A, '#ffd45a'); y += 17; }
    if (T.chase && r.groomerX != null) { const gap = Math.max(0, r.x - r.groomerX); this.ht('trakk', 'TRAKK ' + Math.round(gap / 10) + ' M', 6, y, A, gap < 150 ? '#ff7a6b' : '#ffffff'); }
    // poeng + multiplikator (midten)
    const sc = fmt(sess.liveScore), w = textW(sc, 3); this.ht('poeng', sc, 320, 2, 3, '#fff', 'c'); const mc = r.mult >= 6 ? '#ff7a6b' : r.mult >= 3 ? '#ffa24a' : '#ffd45a'; this.ht('mult', '×' + r.mult, 320 + w / 2 + 8, 5, B, mc);
    let sub = ''; if (r.chain > 0) sub = 'KJEDE ' + r.chain; if (r.mates) sub += (sub ? '  ' : '') + '+' + r.mates * 50 + '% GJENG'; if (sub) this.ht('kjede', sub, 320, 30, A, r.chain > 0 ? '#9fe8ff' : '#ff6bd6', 'c');
    // tid, fart, rival (høgre)
    const tl = Math.max(0, r.timeLeft), low = tl < 10 && !this.set.reduceFx && ((this.time * 3) | 0) % 2; this.ht('tid', 'TID ' + tl.toFixed(1), 634, 3, B, low ? '#ff7a6b' : '#fff', 'r');
    this.ht('fart', Math.round(r.vx * 0.3) + ' KM/T', 634, 25, A, r.vx > 400 ? '#ffd45a' : '#fff', 'r');
    if (sess.rival) { const d = (r.x - sess.rival.x) / 10; this.ht('rival', sess.rivalDef.short.toUpperCase() + (d >= 0 ? ' -' : ' +') + Math.abs(Math.round(d)) + ' M', 634, 43, A, lite(sess.rivalDef.c), 'r'); }
    if (r.stun > 0) { /* AU! blir vist som merkelapp */ }
    // nederst i fritt felt: framdrift + Rampage-måler (+ kontekst: bomb, luft, balanse)
    const px0 = bx0, pw = bw; R(c, '#0b1f3a', px0 - 1, 351, pw + 2, 7); R(c, '#e8f4ff', px0, 353, pw, 3); for (const cp of T.cps) R(c, '#ffd45a', px0 + pw * cp / T.len - 1, 349, 2, 11);
    const mk = (x, col, h = 8) => R(c, col, px0 + pw * clamp(x / T.len, 0, 1) - 2, 349, 4, h); if (sess.rival) mk(sess.rival.x, sess.rivalDef.c); if (sess.ghostPose) mk(sess.ghostPose.x, '#ffffff'); mk(r.x, '#ff8a1f', 10); this.hb('framdrift', px0 - 1, 349, px0 + pw + 1, 360);
    this.ht('stad', def.name.length > 22 ? def.name.slice(0, 21) + '.' : def.name, mid, 333, A, '#fff', 'c');
    const my = 316; R(c, '#0b1f3a', px0 - 1, my - 1, pw + 2, 12); R(c, '#2a3b5a', px0, my, pw, 10); R(c, r.rampT > 0 ? (r.gangRamp ? '#ff6bd6' : '#ff3b30') : r.meter >= 100 ? (((this.time * 6) | 0) % 2 && !this.set.reduceFx ? '#ffd45a' : '#ff8a1f') : '#ff8a1f', px0, my, Math.round(pw * r.meter / 100), 10);
    this.hb('rampbar', px0 - 1, my - 1, px0 + pw + 1, my + 11);
    this.ht('ramptxt', r.rampT > 0 ? (r.gangRamp ? 'GJENG-RAMPAGE ' : 'RAMPAGE ') + r.rampT.toFixed(1) : r.meter >= 100 ? 'RAMPAGE KLAR' : 'RAMPAGE', mid, my - 17, A, r.meter >= 100 ? '#ffd45a' : '#fff', 'c');
    const cy = 280;
    if (def.bomb) { const f = clamp(r.vx / K.VHARD, 0, 1); R(c, '#0b1f3a', px0 - 1, cy - 1, pw + 2, 12); R(c, '#2a3b5a', px0, cy, pw, 10); R(c, r.vx >= def.bombV ? '#ff3b30' : '#9fb7d6', px0, cy, Math.round(pw * f), 10); R(c, '#ffd45a', px0 + Math.round(pw * def.bombV / K.VHARD), cy - 3, 2, 16); this.ht('bomb', 'BOMB-SONE ' + r.bombT.toFixed(1) + '/10 S', mid, cy - 18, A, r.bombT > 0 ? '#ff7a6b' : '#fff', 'c'); this.hb('bombbar', px0 - 1, cy - 3, px0 + pw + 1, cy + 13); }
    else if (r.air) {
      const ar = airRemain(r), mt = moveTime(r), ok = mt <= ar.t - 0.08; R(c, '#0b1f3a', px0 - 1, cy - 1, pw + 2, 12); R(c, '#2a3b5a', px0, cy, pw, 10); R(c, '#9fe870', px0, cy, Math.round(pw * clamp(ar.t / 2.5, 0, 1)), 10);
      let acc = 0; for (let i = r.mvI; i < r.mv.length; i++) { const m = r.mv[i], w2 = Math.round(pw * (m.dur - m.t) / 2.5); R(c, ok ? '#ffd45a' : '#ff3b30', px0 + Math.round(pw * acc / 2.5), cy + 2, Math.max(1, w2 - 1), 6); acc += m.dur - m.t; }
      this.ht('luft', 'LUFT ' + ar.t.toFixed(1) + ' S', mid, cy - 18, A, '#fff', 'c'); this.hb('luftbar', px0 - 1, cy - 1, px0 + pw + 1, cy + 11);
      if (this.set.guide !== false && r.diff.guide) { this.stats.guide = true; const gp = this.w2s(ar.x, ar.y), lx = gp.x, ly2 = gp.y, bl = ((this.time * 6) | 0) % 2; R(c, bl ? '#ffffff' : '#9fe870', lx - 5, ly2 - 1, 11, 2); R(c, bl ? '#ffffff' : '#9fe870', lx - 1, ly2 - 5, 2, 11); }
    }
    if (r.grind) { const g = r.grind; R(c, '#0b1f3a', px0 - 1, cy - 1, pw + 2, 12); R(c, '#2a4a3a', px0 + Math.round(pw * 0.35), cy, Math.round(pw * 0.3), 10); const bb = clamp(g.b, -1, 1); R(c, Math.abs(bb) > 0.7 ? '#ff3b30' : Math.abs(bb) > 0.3 ? '#ffd45a' : '#9fe870', px0 + Math.round(pw * (0.5 + bb / 2)) - 3, cy - 3, 6, 16); this.ht('balanse', 'BALANSE ' + (g.streak ? '(' + g.streak + ') ' : '') + g.t.toFixed(1) + ' S', mid, cy - 18, A, '#fff', 'c'); this.hb('balbar', px0 - 1, cy - 3, px0 + pw + 1, cy + 13); }
    const mvTxt = (r.air || r.grind) && (r.mv.length || r.grabbed) ? r.mv.map((m) => MOVE_NAMES[m.k]).join(' + ') + (r.grabbed ? (r.mv.length ? ' + ' : '') + 'GRAB' : '') : '';
    if (mvTxt) this.ht('moves', mvTxt, mid, cy - 36, A, '#ffd45a', 'c');
    this.drawHint(r);
  }
  // Første-gongs-hint: kontekstuelle, forsvinn av seg sjølve; aldri over løparen, ein knapp, eller andre HUD-element
  drawHint(r) {
    const h = this.hint; if (!h) return; const c = this.c, sc = 1.5, lines = String(h.str).split('\n'), w = Math.max(...lines.map((l) => textW(l, sc))) + 16, lh = 7 * sc + 4, hh = lines.length * lh + 6, L = this.layout, rr = this.rr, ns = L.padOn ? L.safe.length : 0;
    const cands = [[320 - w / 2, 98], [W - w - 6, 98], [320 - w / 2, 122], [W - w - 6, 150], [176, 98], [320 - w / 2, 150], [W - w - 6, 190]]; let ok = false, X = 0, Y = 0;
    for (const [cx, cy] of cands) { const x0 = clamp(cx, 4, W - w - 4), y0 = cy, x1 = x0 + w, y1 = y0 + hh; let hit = rectHit(x0, y0, x1, y1, { x0: rr.x0 - 4, y0: rr.y0 - 4, x1: rr.x1 + 4, y1: rr.y1 + 4 }); for (let b = 0; b < ns && !hit; b++) if (rectHit(x0, y0, x1, y1, L.safe[b])) hit = true; for (let k = 0; k < this.nhr && !hit; k++) { const q = this.hr[k]; if (q.k !== 'hint' && rectHit(x0, y0, x1, y1, q)) hit = true; } if (this.evRect && this.evRect.on && rectHit(x0, y0, x1, y1, this.evRect)) hit = true; if (!hit) { ok = true; X = x0; Y = y0; break; } }
    h.t += 1 / 60; if (h.t > h.life) { this.hint = null; return; }
    if (!ok) { h.shown = 0; return; }
    h.shown += 1 / 60; const a = clamp(Math.min(1, (h.life - h.t) * 3, h.t * 4), 0, 1); c.globalAlpha = 0.92 * a; R(c, '#0b1f3a', X, Y, w, hh); R(c, '#9fe8ff', X, Y, w, 2); c.globalAlpha = a; lines.forEach((l, i) => text(c, l, X + 8, Y + 6 + i * lh, sc, '#ffffff', 'l', null)); c.globalAlpha = 1;
    const q = this.hr[this.nhr++]; if (q) { q.k = 'hint'; q.x0 = X; q.y0 = Y; q.x1 = X + w; q.y1 = Y + hh; q.h = 99; }
    if (h.shown > 1.2 && !h.counted) { h.counted = true; if (this.onHint) this.onHint(h.id); }
  }
  // Talebobler: eigen rad under poengteljaren, aldri over rival-teksten eller pause. Maks to samtidig.
  drawBubbles(g, dt) {
    const c = this.c, gp = g.gang; this.bub = this.bub.filter((b) => (b.t += dt) < b.life); const sc = 1.5; let slot = 0;
    const put = (name, col, str, t, life) => { const y0 = 58 + slot * 20, w = Math.min(450, 20 + str.length * 6 * sc), x0 = Math.round(clamp(320 - w / 2, 176, 630 - w)), a = clamp(Math.min(1, (life - t) * 3, t * 6 + 0.3), 0, 1); c.globalAlpha = a; R(c, '#f4f8fb', x0, y0, w, 17); R(c, '#0b1f3a', x0 - 1, y0 - 1, w + 2, 1); R(c, col, x0, y0, 12, 17); text(c, name, x0 + 6, y0 + 3, 1.5, col === '#e0e0e8' ? '#1b1b22' : '#fff', 'c', null); text(c, str, x0 + 17, y0 + 4, sc, '#0b3c5d', 'l', null); c.globalAlpha = 1; const q = this.hr[this.nhr++]; if (q) { q.k = 'bubble'; q.x0 = x0 - 1; q.y0 = y0 - 1; q.x1 = x0 + w + 1; q.y1 = y0 + 17; q.h = 99; } slot++; };
    if (gp) for (const b of this.bub) { if (slot >= 2) break; put((b.mate.short || '?')[0], b.mate.c, b.str.length > 44 ? b.str.slice(0, 43) + '.' : b.str, b.t, b.life); }
    if (this.bubble && slot < 2) { const b = this.bubble; b.t += dt; if (b.t > b.life) this.bubble = null; else { const nm = b.str.indexOf(':') > 0 ? b.str.slice(0, b.str.indexOf(':')) : ''; put(nm ? nm[0] : '•', b.col || '#0b3c5d', (nm ? b.str.slice(nm.length + 2) : b.str).slice(0, 44), b.t, b.life); } }
  }
    aurora() { const c = this.c; if (this.q < 1) return; c.globalAlpha = 0.18; for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#6bffb0' : '#9f7bff'; const x0 = 80 + i * 110 + Math.sin(this.time * 0.4 + i) * 20; for (let y = 20; y < 120; y += 6) c.fillRect(x0 + Math.sin(y * 0.1 + this.time + i) * 14, y, 40, 4); } c.globalAlpha = 1; }
    props(def, T, camX, camY, P, prog) {
      const c = this.c, fx = (f) => (f * T.len - camX) * 0.5 + 320, gy = 262 - prog * 62; const put = (f, fn) => { const x = fx(f); if (x > -80 - this.ex && x < W + 80 + this.ex) fn(x, this.topAt ? this.topAt(x) : gy); };
      const id = def.id;
      if (id === 'holen') { put(0.04, (x, y) => { for (let i = 0; i < 7; i++) R(c, ['#c8372d', '#1e6fa8', '#e8e8e8', '#222'][i % 4], x - 40 + i * 13, y - 4, 10, 4); }); put(0.1, (x, y) => S.cabin(c, x, y, 34, 22, '#8e1b2e', '#3a2e5a', false)); for (let i = 1; i < 6; i++) put(0.12 + i * 0.12, (x, y) => S.tower(c, x, y, 50)); }
      else if (id === 'neuman') { put(0.06, (x, y) => { S.cabin(c, x, y, 60, 28, '#8e1b2e', '#3a2e5a', true); text(c, 'DALALÅVEN', x, y - 52, 1, '#fff', 'c'); }); for (let i = 1; i < 7; i++) put(0.08 + i * 0.12, (x, y) => S.tower(c, x, y, 56)); }
      else if (id === 'park') { for (let i = 0; i < 8; i++) put(0.05 + i * 0.12, (x, y) => { R(c, '#7a3fb5', x - 1, y - 34, 3, 34); poly(c, i % 2 ? '#ffd45a' : '#ff6bd6', x + 2, y - 34, x + 22, y - 28, x + 2, y - 22); }); put(0.02, (x, y) => { S.cabin(c, x, y, 50, 24, '#3a2e5a', '#7a3fb5', true); text(c, 'PARKEN', x, y - 48, 1, '#fff', 'c'); }); for (let i = 0; i < 12; i++) put(0.04 + i * 0.08, (x, y) => { skier(c, { x: x + 20, y: y + 2, out: [MATES[i % 8].c, MATES[i % 8].c2, '#fff'], win: (this.time * 2 + i | 0) % 2 === 0, sc: 0.8 }); }); }
      else if (id === 'bomb') { for (let i = 0; i < 14; i++) put(0.04 + i * 0.07, (x, y) => { skier(c, { x: x + 20, y: y + 2, out: [MATES[(i + 3) % 8].c, MATES[(i + 3) % 8].c2, '#fff'], win: (this.time * 3 + i | 0) % 2 === 0, sc: 0.85 }); R(c, '#ff3b30', x + 30, y - 30, 2, 30); R(c, '#fff', x + 32, y - 30, 6, 4); }); }
      else if (id === 'kalvavatni') { put(0.45, (x, y) => { c.fillStyle = '#cfe9f7'; c.fillRect(x - 130, y - 3, 260, 5); c.fillStyle = '#ffffff'; c.fillRect(x - 100, y - 4, 70, 1); }); put(0.2, (x, y) => S.tower(c, x, y, 52)); put(0.75, (x, y) => S.tower(c, x, y, 52)); }
      else if (id === 'hodlekveskogen') { for (let i = 0; i < 6; i++) put(0.1 + i * 0.16, (x, y) => { for (let k = 0; k < 4; k++) S.birch(c, x + k * 11, y + (k % 2) * 3, 40 + k * 5, P); }); }
      else if (id === 'gunvordalen') { put(0.9, (x, y) => { for (let i = 0; i < 6; i++) R(c, ['#c8372d', '#1e6fa8', '#e8e8e8', '#222'][i % 4], x - 36 + i * 13, y - 4, 10, 4); R(c, '#555', x - 60, y, 140, 2); }); for (let i = 0; i < 5; i++) put(0.1 + i * 0.18, (x, y) => { R(c, '#5b6670', x - 30, y - 44, 60, 44); R(c, '#7b8896', x - 30, y - 44, 60, 4); }); }
      else if (id === 'trakk') { for (let i = 0; i < 6; i++) put(0.08 + i * 0.16, (x, y) => S.cabin(c, x, y, 26 + (i % 3) * 6, 18, i % 2 ? '#5b3a2a' : '#8e1b2e', '#2c2540', true)); }
      else if (id === 'pulk') { put(0.12, (x, y) => S.cabin(c, x, y, 40, 24, '#c8372d', '#e8e8e8', true)); put(0.2, (x, y) => S.garage(c, x, y, 34, 26)); }
    }
  trees(off, base, col, dens, hmax, P, birch, gnd) {
    const c = this.c; if (gnd && (this.bgBottom || H + 200) > base) R(c, gnd, -this.ex, base, W + 2 * this.ex, (this.bgBottom || H + 200) - base); if (!birch) { c.fillStyle = col; c.beginPath(); }
    for (let sx = -20 - this.ex; sx < W + 20 + this.ex; sx += dens) { const i = Math.floor((sx + off) / dens), h = hash32(i, 7), hh = 10 + (h % hmax), x = sx - ((off % dens) + dens) % dens + (h >> 8) % 6;
      if (birch) { R(c, '#dfe6ea', x, base - hh, 3, hh); R(c, '#2b2b33', x, base - hh * 0.5, 3, 1); R(c, '#c9d2d8', x - 2, base - hh - 2, 7, 1); R(c, '#c9d2d8', x - 1, base - hh * 0.8, 5, 1); } else { c.moveTo(x, base - hh - 6); c.lineTo(x + 5, base); c.lineTo(x - 5, base); c.closePath(); } }
    if (!birch) c.fill();
  }
  sun(P, x, y, r = 14) { disc(this.c, P.sun, x, y, r); }
  clouds(off, y, col = '#ffffff', n = 4) { const c = this.c; c.globalAlpha = 0.8; for (let i = 0; i < n; i++) { const x = ((i * 190 - off) % (W + 120) + W + 120) % (W + 120) - 60; R(c, col, x, y + (i % 2) * 14, 44, 6); R(c, col, x + 8, y - 4 + (i % 2) * 14, 28, 5); } c.globalAlpha = 1; }
  // ---------- Nedfart og pulk ----------
  drawCameo(r, sess) {
    const T = r.T, f = clamp((r.x / T.len - 0.3) / 0.4, 0, 1), cx = 700 - f * 860, cy = 70 + Math.sin(f * 9) * 16; if (cx < -20 || cx > W + 20) return;
    S.fjoraflyg(this.c, cx, cy, this.time); this.cameo = { x: cx - 14, y: cy - 16, w: 28, h: 32 };
    if (f > 0.1 && f < 0.3 && !sess.cameoSaid) { sess.cameoSaid = true; this.say(LINES.cameo, true); }
  }
  drawSnow(P, wth, camX, vx) {
    const c = this.c, n = Math.floor(this.snow.length * (wth.k || 0.5) * (this.q >= 2 ? 1 : this.q === 1 ? 0.6 : 0.35)); c.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) { const s = this.snow[i]; s.y += s.v * 0.016 * 1; s.x -= (vx * 0.35 + (wth.wind ? 120 : 20)) * 0.016 * s.d; if (s.y > H) { s.y = -2; s.x = (s.x + 53) % W; } if (s.x < 0) s.x += W; c.globalAlpha = 0.9; c.fillRect(Math.round(s.x), Math.round(s.y), s.d > 1 ? 2 : 1, s.d > 1 ? 2 : 1); } c.globalAlpha = 1;
  }
  speedLines(vx, ramp) { const c = this.c, n = ramp ? 14 : 7; c.globalAlpha = ramp ? 0.55 : 0.28; for (let i = 0; i < n; i++) { const y = (i * 53 + this.time * 220) % H, x = (i * 97 - this.time * (500 + i * 50)) % (W + 80); R(c, ramp ? '#ffd45a' : '#ffffff', ((x % (W + 80)) + W + 80) % (W + 80) - 40, y, 30 + i % 3 * 12, 1); } c.globalAlpha = 1; }
  drawClimb(sess) {
    const c = this.c, cl = sess.cur, def = sess.def, P = PAL[def.pal], t = cl.t, lap = def.lapse, p = cl.p;
    this.sky(P); const sunA = 0.9 + p * 0.9 + t * 0.05 * lap * 0.1; this.sun(P, 320 - Math.cos(sunA * 1.2) * 260, 200 - Math.sin(sunA * 1.2) * 170, 15);
    this.clouds(t * 14 * lap, 36, '#ffffff', 5);
    this.ridge(RT[0], p * 90 + 30, 165, 100, P.far, 4); this.ridge(RT[1], p * 220, 205, 80, P.mid, 4); this.ridge(RT[2], p * 420, 245, 55, P.hill, 4);
    // Skråning: stiger mot høgre; scrollar nedover/vestover
    const off = (p * 900 + t * 40 * (cl.p > 0 ? 1 : 0)) % 40; c.fillStyle = P.snow; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 275); c.lineTo(W, 120); c.lineTo(W, H); c.closePath(); c.fill();
    c.strokeStyle = P.shade; c.lineWidth = 1; for (let i = -2; i < 16; i++) { const x0 = i * 40 - off; c.beginPath(); c.moveTo(x0, 285 + (x0 * -0.2428)); c.lineTo(x0 + 14, 285 + ((x0 + 14) * -0.2428)); c.stroke(); }
    // Skiløpar
    const ang = -Math.atan(155 / 640), sxp = 240, syp = 275 - sxp * 0.2422 + 4 - (def.zig ? Math.sin(t * 5) * 6 : 0);
    const stroke = cl.lastSide === 'L' ? -1 : 1, pl = ((t * 6.28 / CLIMB.BEAT) % 6.28), pole = cl.last == null ? 0 : (cl.t - cl.last < 0.25 ? 1 : 0);
    S.skier(c, { x: sxp, y: syp, ang, out: this.outfit, face: this.face, tuck: false, pole: stroke * pl, sc: 1.3 });
    
    // Mål (varde)
    S.cairn(c, 560, 120 + 4 - p * 0); text(c, def.name.toUpperCase(), 560, 78, 1, '#fff', 'c');
    // Fartsstrekar for timelapse
    c.globalAlpha = 0.3; for (let i = 0; i < 10; i++) R(c, '#fff', (i * 71 + t * 700) % (W + 60) - 30, 40 + (i * 29) % 260, 40, 1); c.globalAlpha = 1;
    // HUD
    text(c, 'TIMELAPSE ×' + lap, 320, 8, 2, '#ffd45a', 'c');
    const mins = Math.round(t * lap), hh = String((mins / 60) | 0).padStart(2, '0'), mm = String(mins % 60).padStart(2, '0'); text(c, 'TID PAO TUR ' + hh + ':' + mm, 320, 26, 1, '#fff', 'c');
    R(c, '#0b1f3a', 90, 48, 460, 8); R(c, '#9fe870', 91, 49, Math.round(458 * p), 6); text(c, 'MÅL', 560, 48, 1, '#fff', 'c');
    this.pads(cl, t, sess);
    text(c, 'TAKT', 320, 66, 1, '#ffffff', 'c'); const beatP = (t % CLIMB.BEAT) / CLIMB.BEAT; disc(c, '#ffd45a', 320, 92, 6 + (1 - beatP) * 8); disc(c, '#0b1f3a', 320, 92, 3);
    text(c, 'POENG ' + fmt(sess.liveScore + cl.score), 6, 6, 1, '#fff'); if (cl.streak >= 2) text(c, 'PERFEKT-KJEDE ' + cl.streak, 6, 18, 1, '#ffd45a');
    if (cl.judge) { const j = { perfect: ['PERFEKT!', '#9fe870'], good: ['BRA', '#9fe8ff'], ok: ['OK', '#fff'], poor: ['SEINT', '#ff8a1f'], same: ['VEKSLA!', '#ff6b5a'] }[cl.judge]; if (cl.flash > 0) text(c, j[0], 320, 140, 2, j[1], 'c'); }
    if (cl.last != null && cl.t - cl.last > CLIMB.STALL && cl.p > 0) text(c, 'SLENG TILBAKE! TAPP!', 320, 170, 2, '#ff6b5a', 'c');
    if (cl.t < 1 && cl.taps === 0) text(c, 'TAPP VENSTRE-HØGRE I TAKT', 320, 160, 1, '#fff', 'c');
  }
  pads(cl, t, sess) {
    const c = this.c, glow = cl.flash > 0, sl = cl.lastSide; for (const [sd, x] of [['L', 20], ['R', 340]]) { c.globalAlpha = 0.35 + (glow && sl === sd ? 0.45 : 0); R(c, sd === 'L' ? '#1e6fa8' : '#c8372d', x, 300, 280, 50); c.globalAlpha = 1; text(c, sd === 'L' ? 'VENSTRE' : 'HØGRE', x + 140, 320, 2, '#fff', 'c'); }
  }
  // ---------- Bonusrundar ----------
  drawBonus(sess) {
    const c = this.c, b = sess.cur, def = sess.def, P = PAL[def.pal], t = b.t, ls = 70 + 0;
    this.sky(P); this.ridge(RT[0], t * 30, 150, 80, P.far, 4); this.ridge(RT[1], t * 60, 190, 60, P.mid, 4);
    const laneY = [250, 214, 178].map((y) => y + 20); R(c, P.snow, 0, 170, W, H - 170);
    for (let k = 0; k < 3; k++) { R(c, k === 1 ? '#cfdcec' : '#e4edf7', 0, 172 + k * 40, W, 38); R(c, '#7f9cc4', 0, 172 + k * 40, W, 2); } R(c, '#7f9cc4', 0, 292, W, 2);
    const yl = (k) => 205 + (2 - k) * 0 + (k) * 0; const Y = [262, 222, 182];  // 0 = nær (nedst)
    const xAt = (it) => 120 + (it.t - t) * 190;
    if (b.bk === 'tarn') { // heistårn i takt
      for (const it of b.items) { const x = xAt(it); if (x < -20 || x > W + 20) continue; S.tower(c, x, 262, 70); if (it.res === 'bonk') text(c, 'AU!', x, 150, 1, '#ff6b5a', 'c'); if (it.res === 'perfect') text(c, 'PERFEKT', x, 150, 1, '#9fe870', 'c'); }
      const ah = b.air ? Math.sin(((t - b.airStart) / 0.56) * 3.14159) * 64 : 0; S.skier(c, { x: 120, y: 262 - ah, ang: 0, out: this.outfit, face: this.face, air: b.air, pole: t * 8, sc: 1.2 });
      const bp = (t % 0.82) / 0.82; disc(c, '#ffd45a', 320, 60, 6 + (1 - bp) * 6); text(c, 'TRYKK I TAKT – HOPP OVER TÅRNA', 320, 30, 1, '#fff', 'c');
    } else {
      for (const it of b.items) { const x = xAt(it); if (x < -20 || x > W + 20 || it.got) continue; const y = Y[it.lane]; if (b.bk === 'lunsj') { if (it.k === 'stein') S.rock(c, x, y, 16, 10); else S.lunsj(c, x, y, t); } else { disc(c, '#ffffff', x, y - 10, 12); text(c, it.k, x, y - 14, 2, '#1e6fa8', 'c', null); } }
      const y = lerp(Y[Math.floor(b.lp)], Y[Math.min(2, Math.ceil(b.lp))], b.lp % 1); S.skier(c, { x: 120, y: y + 0, ang: 0, out: this.outfit, face: this.face, pole: t * 9, sc: 1.2 });
      if (b.bk === 'pudder') { text(c, b.letters.join('') || 'FANG BOKSTAVANE', 320, 30, 2, '#ffd45a', 'c'); for (let i = 0; i < 7; i++) text(c, LETTERS[i], 220 + i * 28, 50, 2, b.letters[i] === LETTERS[i] && i < b.letters.length ? '#ffd45a' : 'rgba(255,255,255,.35)', 'l'); } else text(c, 'SAML FJELLMAT – VEL RAD', 320, 30, 1, '#fff', 'c');
    }
    text(c, def.name.toUpperCase(), 320, 8, 2, '#fff', 'c'); text(c, 'POENG ' + fmt(b.score), 6, 330, 1, '#fff'); text(c, 'TID ' + Math.max(0, b.dur - t).toFixed(1), 634, 330, 1, '#fff', 'r');
  }
  // ---------- Heis og buss ----------
  drawRide(sess) {
    const c = this.c, r = sess.cur, def = sess.def, P = PAL[def.pal], p = r.progress, t = r.t;
    this.sky(P); this.sun(P, 480 - p * 40, 70, 14); this.clouds(t * 20, 44); this.ridge(RT[0], t * 18, 160, 100, P.far, 4); this.ridge(RT[1], t * 46, 205, 80, P.mid, 4); this.ridge(RT[2], t * 90, 250, 50, P.hill, 4); this.trees(t * 160, 300, P.dark, 14, 28, P, def.pal === 'skog');
    if (r.kind === 'lift') {
      const x0 = -40 + p * 720, y0 = 330 - p * 170; R(c, P.snow, 0, 300, W, 60);
      c.strokeStyle = '#3a3f47'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 335); c.lineTo(W, 150); c.stroke();
      for (let i = 0; i < 4; i++) { const tx = ((i * 190 - t * 120) % 760 + 760) % 760 - 60; S.tower(c, tx, 335 - tx * 0.289 + 40, 36); }
      S.chair(c, x0, y0 + 40, this.face, this.outfit, t); text(c, 'SKIHEIS – ' + (def.from || '').toUpperCase(), 320, 10, 1, '#fff', 'c');
      this.ride(sess, LINES.lift[r.line % LINES.lift.length].t);
    } else {
      R(c, P.snow, 0, 290, W, 70); R(c, '#4b5360', 0, 300, W, 28); for (let i = 0; i < 12; i++) R(c, '#fff', ((i * 64 - t * 300) % 760 + 760) % 760 - 40, 314, 28, 2);
      S.bus(c, 320, 308 + Math.sin(t * 22) * 0.6, t); text(c, 'SKIBUSS: GUNVORDALEN → RINDABOTN', 320, 10, 1, '#fff', 'c');
      this.ride(sess, LINES.bus[(r.line + ((t / 1.6) | 0)) % LINES.bus.length].t);
    }
    this.drawSnow(P, { k: 0.5 }, 0, 0);
  }
  ride(sess, line) { const c = this.c, r = sess.cur; const w = line.length * 6 + 16; const x = 320 - w / 2; R(c, '#f4f8fb', x, 54, w, 20); poly(c, '#f4f8fb', 300, 74, 312, 74, 304, 82); text(c, line, 320, 60, 1, '#0b3c5d', 'c', null); if (r.canSkip) text(c, 'HALD FOR Å HOPPE OVER', 320, 344, 1, '#ffffff', 'c'); }
  // ---------- HUD ----------
  drawBanner(sess) {
    const c = this.c, d = sess.def, k = clamp(1 - sess.bannerT / 1.5, 0, 1), a = clamp(Math.min(1, sess.bannerT * 3), 0, 1);
    c.globalAlpha = 0.78 * a; R(c, '#0b1f3a', 0, 120, W, 90); c.globalAlpha = a; text(c, d.name, 320, 134, 3, '#ffd45a', 'c'); text(c, d.sub || '', 320, 168, 1, '#fff', 'c');
    const tag = { alpine: 'NEDFART', sled: 'PULK-FINALE', climb: 'MOTBAKKE', bonus: 'BONUSRUNDE' }[d.type] || ''; text(c, tag + (sess.level ? ' – OMGANG ' + (sess.level + 1) : ''), 320, 186, 1, '#9fb7d6', 'c'); c.globalAlpha = 1;
  }
  // ---------- Tittel / attract ----------
  drawTitle(g) {
    const c = this.c, t = this.time, P = PAL.morgon; this.sky(P); this.sun(P, 470, 70 + Math.sin(t * 0.3) * 4, 18); this.clouds(t * 8, 40);
    this.ridge(RT[0], t * 14, 170, 110, P.far, 4); this.ridge(RT[1], t * 32, 215, 80, P.mid, 4); this.ridge(RT[2], t * 60, 255, 50, P.hill, 4); this.trees(t * 90, 290, P.dark, 14, 26, P, false);
    R(c, P.snow, 0, 290, W, 70); for (let i = 0; i < 8; i++) R(c, P.shade, ((i * 90 - t * 160) % 760 + 760) % 760 - 40, 300 + (i % 3) * 12, 36, 1);
    const ang = Math.atan(0.18); S.skier(c, { x: 150 + Math.sin(t) * 6, y: 292, ang: -0.0, out: this.outfit, face: this.face, tuck: true });
      for (let i = 0; i < 4; i++) S.skier(c, { x: 150 - 30 * (i + 1) + Math.sin(t * 1.3 + i) * 6, y: 292 + (i % 2) * 2, out: [MATES[i].c, MATES[i].c2, '#fff'], tuck: true, hat: i > 1 ? 'krone' : 'pannebaand', alpha: 0.95 });
    this.drawSnow(P, { k: 0.6 }, 0, 100);
    if (g.page === 0 || g.page == null) { // logo
      text(c, 'RINDABOTN', 320, 56, 6, '#0b3c5d', 'c', '#ffffff'); text(c, 'RAMPAGE', 320, 104, 8, '#c8372d', 'c', '#ffd45a'); text(c, NAMN.under.toUpperCase(), 320, 168, 2, '#0b3c5d', 'c', '#ffffff');
    }
  }
  attract(g) {
    const c = this.c, page = g.page, t = this.time;
    if (page === 1 && g.demo) return; // demo teiknar seg sjølv via drawDrive
    if (page === 2) { R(c, '#0b1f3a', 70, 24, 500, 270); text(c, 'TOPPLISTE – SOGNDALSRUNDEN', 320, 36, 2, '#ffd45a', 'c'); (g.scores || []).slice(0, 8).forEach((e, i) => { text(c, String(i + 1).padStart(2, '0') + '.  ' + e.n + '   ' + fmt(e.s).padStart(9, ' '), 320, 70 + i * 26, 2, i === 0 ? '#ffd45a' : '#fff', 'c'); }); if (!(g.scores || []).length) text(c, 'INGEN POENG ENNO – BLI FYRST!', 320, 140, 2, '#fff', 'c'); }
    if (((t * 2) | 0) % 2 === 0) text(c, 'TRYKK FOR START', 320, 232, 3, '#ffffff', 'c', '#c8372d');
    text(c, SAFETY, 320, 346, 1, '#0b3c5d', 'c', '#ffffff');
  }
}
// ======================= SKJERMAR (DOM) =======================
// Rindabotn Rampage – skjermbilete som HTML (DOM-lag over lerretet). Ingen eksterne ressursar.
const fmtNb = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const btn = (act, label, cls = '', data = '') => `<button type="button" class="px ${cls}" data-act="${act}" ${data}>${label}</button>`;
export const starsStr = (m) => '★'.repeat(m) + '☆'.repeat(3 - m);
const timeStr = (t) => (t >= 60 ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : t.toFixed(1) + ' s');
const MEDAL = ['', '#c9722b', '#cfd8e3', '#ffd45a'];
const compText = (d) => (d.grind ? 'grind' : d.k ? 'GRAB på rail (' + d.k + ')' : (d.comp.map((k) => MOVE_NAMES[k]).join(' + ') + (d.grab ? (d.comp.length ? ' + ' : '') + 'GRAB' : '')));
export const dom = {
  $: (id) => document.getElementById(id),
  panel(html, cls = '') { const p = this.$('panel'); p.className = 'panel ' + cls; p.innerHTML = html; p.hidden = false; return p; },
  hide() { const p = this.$('panel'); p.hidden = true; p.innerHTML = ''; },
  toast(t, ms = 2200) { const e = this.$('toast'); e.textContent = t; e.hidden = false; clearTimeout(this._t); this._t = setTimeout(() => { e.hidden = true; }, ms); },
};
const ch = (key, val, label, cur) => btn('setval', label, cur === val ? '' : 'sec', `data-key="${key}" data-val="${val}" aria-pressed="${cur === val}"`);
const bar = (v, col = '#9fe870') => `<div class="jbar"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${col}"></i><b>${v}</b></div>`;
export const screens = {
  settings(s, prog, hasSelfie, installable, tab = 'kontroll') {
    const tg = (k, label) => btn('toggle', `<span>${label}</span><b>${s[k] ? 'PÅ' : 'AV'}</b>`, s[k] ? '' : 'sec', `data-key="${k}" aria-pressed="${s[k] ? 'true' : 'false'}"`);
    const mode = s.oneButton ? 'one' : s.ctl;
    const outs = OUTFITS.map((o) => `<button type="button" class="px sw ${prog.outfit === o.id ? 'on' : ''}" data-act="outfit" data-id="${o.id}" ${meets(o.need, prog) ? '' : 'disabled'} style="background:${o.c[0]};box-shadow:0 .25em 0 ${o.c[1]},0 0 0 .18em #0b1f3a" title="${esc(o.n)}" aria-label="${esc(o.n)}"></button>`).join('');
    const gears = GEAR.map((g) => `<button type="button" class="px ${prog.gear === g.id ? '' : 'sec'}" data-act="gear" data-id="${g.id}" ${meets(g.need, prog) ? '' : 'disabled'}>${esc(g.n)}</button>`).join('');
    const sl = (k, label) => `<label class="row slid"><span>${label}</span><input type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-slide="${k}" aria-label="${label}"></label>`;
    const row = (label, inner) => `<div class="row"><span>${label}</span><span>${inner}</span></div>`;
    const tabs = [['kontroll', 'KONTROLL'], ['grafikk', 'GRAFIKK'], ['lyd', 'LYD'], ['tilgjenge', 'TILGJENGE'], ['data', 'DATA']].map((t) => btn('setTab', t[1], t[0] === tab ? '' : 'sec', `data-tab="${t[0]}" aria-pressed="${t[0] === tab}"`)).join('');
    let body = '';
    if (tab === 'kontroll') body = `${row('Kontroll', ch('ctlmode', 'buttons', 'KNAPPAR', mode) + ch('ctlmode', 'classic', 'KLASSISK', mode) + ch('ctlmode', 'one', 'ÉIN-KNAPP', mode))}${row('TUCK-side', ch('tuck', 'right', 'HØGRE', s.tuck) + ch('tuck', 'left', 'VENSTRE', s.tuck))}<div class="togs">${tg('left', 'Venstrehendt (speglar)')}</div>${row('Knappestorleik', ch('bsize', 'S', 'S', s.bsize) + ch('bsize', 'M', 'M', s.bsize) + ch('bsize', 'L', 'L', s.bsize))}${sl('bop', 'Knapp-gjennomsikt')}${row('Vanskegrad', ch('diff', 'turist', 'TURIST', s.diff) + ch('diff', 'lokal', 'LOKAL', s.diff) + ch('diff', 'bumsar', 'BUMSAR', s.diff))}<p class="note">TUCK ligg til høgre (venstre tommel treng pluss-krysset). Triksknappane gir pop frå bakken.</p>`;
    else if (tab === 'grafikk') body = `<div class="togs">${tg('crt', 'CRT-filter')}${tg('ghost', 'Spøkelse')}</div>${row('Radlinjer', ch('lines', 'av', 'AV', s.lines) + ch('lines', 'lett', 'LETT', s.lines) + ch('lines', 'tydeleg', 'TYDELEG', s.lines))}${row('Tekststorleik', ch('tsize', 'S', 'S', s.tsize) + ch('tsize', 'M', 'M', s.tsize) + ch('tsize', 'L', 'L', s.tsize))}${row('Kledning', outs)}${row('Utstyr', gears)}`;
    else if (tab === 'lyd') body = `<div class="togs">${tg('music', 'Musikk')}${tg('sfx', 'Lydeffektar')}${tg('haptics', 'Haptikk')}</div>${row('Prat', ch('chat', 'full', 'FULL', s.chat) + ch('chat', 'lite', 'LITE', s.chat) + ch('chat', 'off', 'AV', s.chat))}${sl('vMus', 'Musikk-volum')}${sl('vSfx', 'Effekt-volum')}${sl('vChat', 'Prat-volum')}`;
    else if (tab === 'tilgjenge') body = `<div class="togs">${tg('reduceFx', 'Mindre blink/risting')}${tg('cb', 'Fargeblind-palett')}${tg('guide', 'Vis lufttid og landingsguide')}${tg('slowmo', 'Slow-motion på Big Jump')}</div>${row('Tekststorleik', ch('tsize', 'S', 'S', s.tsize) + ch('tsize', 'M', 'M', s.tsize) + ch('tsize', 'L', 'L', s.tsize))}`;
    else body = `${row('Spelarbilete (selfie, berre lokalt)', `<label class="px sec filebtn">VEL BILETE<input type="file" id="selfieFile" accept="image/*" hidden></label>${hasSelfie ? btn('clearSelfie', 'FJERN', 'sec') : ''}`)}${row('Framdrift (fil på eininga di)', `${btn('exportData', 'EKSPORT', 'sec')}<label class="px sec filebtn">IMPORT<input type="file" id="importFile" accept="application/json,.json" hidden></label>`)}${installable ? `<div class="row"><span>Installer som app</span>${btn('install', 'INSTALLER')}</div>` : ''}<p class="note">${esc(SAFETY)}</p><p class="note">${NAMN.spel} · ${esc(NAMN.versjon)} · alt er laga i kode, bilete og lyd blir lagra berre på eininga di.</p>${btn('resetData', 'NULLSTILL ALT', 'sec')}`;
    return `<h2>INNSTILLINGAR</h2><div class="tabs">${tabs}</div><div class="setbody">${body}</div><div class="foot">${btn('close', 'TILBAKE')}</div>`;
  },
  badges(prog) {
    const rows = BADGES.map((b) => { const d = prog.badges[b.id]; return `<li class="${d ? 'got' : ''}"><b>${d ? '★' : '☆'} ${esc(b.n)}</b><br><small>${esc(b.d)}</small></li>`; }).join('');
    const tr = TRICKS.map((t) => `<li class="${meets(t.need, prog) ? 'got' : ''}">${meets(t.need, prog) ? esc(t.n) : '???'}</li>`).join('');
    const med = ALL_NODES.filter((id) => STAGES[id].type === 'alpine' || STAGES[id].type === 'sled' || STAGES[id].type === 'climb').map((id) => `<li>${esc(STAGES[id].name)} <b>${prog.grades[id] || '–'}</b> ${starsStr(prog.medals[id] || 0)}</li>`).join('');
    const nm = Object.keys(prog.badges).length;
    return `<h2>MERKE (${nm}/${BADGES.length})</h2><div class="cols3"><ul class="list big">${rows}</ul><div><h3>TRIKS</h3><ul class="list sm">${tr}</ul></div><div><h3>MEDALJAR OG KARAKTER</h3><ul class="list sm">${med}</ul><h3>SOGNDALSMERKE</h3><p>${prog.streak ? prog.streak + ' dagar på rad' : 'Spel dagleg for merke'}</p></div></div><div class="foot">${btn('close', 'TILBAKE')}</div>`;
  },
  // Triksbok, oppdrag, statistikk og ordsamling i éi side med faner
  book(tab, prog) {
    const tabs = [['tricks', 'TRIKSBOK'], ['quests', 'OPPDRAG'], ['stats', 'STATISTIKK'], ['words', 'ORDSAMLING']].map((t) => btn('bookTab', t[1], t[0] === tab ? '' : 'sec', `data-tab="${t[0]}"`)).join('');
    let body = '';
    if (tab === 'tricks') {
      const all = [...TRICKS, ...RAILTRICKS]; const rows = all.map((d) => { const open = meets(d.need, prog), b = prog.book[d.id], m = masteryOf(b); return `<tr class="${open ? '' : 'lock'}"><td>${open ? esc(d.n) : '???'}</td><td>${open ? esc(compText(d)) : 'Opplåsing: ' + (d.need ? esc(d.need.join(' ')) : '')}</td><td class="r">${b ? b.c + '×' : ''}</td><td class="r">${b ? fmtNb(b.b) : ''}</td><td class="mast" style="color:${MEDAL[m] || '#3a4a66'}">${m ? '★'.repeat(m) : '–'}</td></tr>`; }).join('');
      body = `<p class="note">Meistringsnivå: bronse (3×), sølv (10×), gull (25×) landa. Rekord er beste poeng for eitt triks.</p><table class="tbl sm"><tr><th>Triks</th><th>Kombinasjon</th><th class="r">Landa</th><th class="r">Rekord</th><th>Nivå</th></tr>${rows}</table>`;
    } else if (tab === 'quests') {
      const done = Object.keys(prog.quests).length; body = `<p>${done} av ${QUEST_LIST.length} oppdrag fullførte. Kosmetikk: parkdress (3), rail-sko (6), rosa rampage (12), luftski (20).</p><ul class="list sm quests">` + Object.entries(QUESTS).map(([st, a]) => `<li><b>${esc(STAGES[st].name)}</b><br>${a.map((q) => `<span class="${prog.quests[q.id] ? 'ok' : ''}">${prog.quests[q.id] ? '✔' : '○'} ${esc(q.t)}</span>`).join('<br>')}</li>`).join('') + '</ul>';
    } else if (tab === 'stats') {
      const st = prog.stats || {}, rows = [['Triks totalt', prog.tricks], ['Gull-medaljar', prog.gold], ['Omgangar fullført', prog.rounds], ['Høgaste fart', (st.topV || 0) + ' km/t'], ['Lengste grind', (st.longGrind || 0) + ' s'], ['Lengste lufttid', (st.bigAir || 0) + ' s'], ['Største gjeng', prog.maxGang || 0], ['Landa triks', st.landed || 0], ['Bails og rail-fall', st.bails || 0], ['Drops', st.drops || 0], ['Gap-hopp', st.gaps || 0], ['Hip-hopp', st.hips || 0], ['Boost plukka', st.boosts || 0], ['Bomb-soner', st.bombZones || 0], ['Replay lagra', st.replays || 0], ['Merke', Object.keys(prog.badges).length + '/' + BADGES.length]];
      body = '<table class="tbl">' + rows.map((r_) => `<tr><td>${r_[0]}</td><td class="r">${esc(r_[1])}</td></tr>`).join('') + '</table>';
    } else {
      const n = Object.keys(prog.words).length; body = `<p>${n} av ${UTTRYKK.length} uttrykk møtt. Kvart nytt uttrykk du møter blir låst opp.</p><table class="tbl sm"><tr><th>Uttrykk</th><th>Tyding</th><th>Stad</th><th>Sikkerheit</th></tr>` + UTTRYKK.map((u) => prog.words[u.nr] ? `<tr><td>${esc(u.t)}</td><td>${esc(u.tyding)}</td><td>${esc(u.stad)}</td><td>${esc(u.grad)}</td></tr>` : `<tr class="lock"><td>???</td><td></td><td></td><td></td></tr>`).join('') + '</table>';
    }
    return `<h2>BOK</h2><div class="tabs">${tabs}</div>${body}<div class="foot">${btn('close', 'TILBAKE')}</div>`;
  },
  scores(key, tabs, list, label) {
    const tb = tabs.map((t) => btn('scoreTab', esc(t[1]), t[0] === key ? '' : 'sec', `data-key="${t[0]}"`)).join('');
    const rows = list.length ? list.map((e, i) => `<tr><td>${String(i + 1).padStart(2, '0')}</td><td>${esc(e.n)}</td><td class="r">${fmtNb(e.s)}</td><td class="r">${e.t ? timeStr(e.t) : ''}</td><td>${esc(e.d || '')}</td></tr>`).join('') : '<tr><td colspan="5">Ingen poeng enno.</td></tr>';
    return `<h2>TOPPLISTE – ${esc(label)}</h2><div class="tabs">${tb}</div><table class="tbl">${rows}</table><div class="foot">${btn('close', 'TILBAKE')}</div>`;
  },
  map(prog, unlockAll) {
    const lines = MAP.edges.map(([a, b]) => { const A = MAP.nodes.find((n) => n.id === a), B = MAP.nodes.find((n) => n.id === b); return `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" />`; }).join('');
    const nodes = MAP.nodes.map((n) => { const def = STAGES[n.id], open = unlockAll || prog.visited[n.id] || n.id === 'holen' || prog.seen[n.id]; const k = def.type;
      return `<button type="button" class="node ${k} ${open ? '' : 'lock'}" data-act="startNode" data-node="${n.id}" style="left:${n.x}%;top:${n.y}%" ${open ? '' : 'disabled'} aria-label="${esc(n.t)}"><i></i><span>${open ? esc(n.t) : '?'}</span>${prog.medals[n.id] ? '<em>' + starsStr(prog.medals[n.id]) + '</em>' : ''}</button>`; }).join('');
    return `<h2>LØYPEKART – HODLEKVE (STILISERT)</h2><div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div><p class="note">${unlockAll ? 'Vel kva som helst – fri økt.' : 'Fullfør Sogndalsrunden for å opne heile kartet. Strekk du har vore på er open.'}</p><div class="foot">${btn('close', 'TILBAKE')}</div>`;
  },
  judge(j, lines) {
    const rows = lines.map((l) => `<tr><td>${{ amp: 'Amplitude', vans: 'Vanskegrad', utf: 'Utføring', vari: 'Variasjon', flyt: 'Flyt', flow: 'Flyt' }[l.k]}</td><td>${bar(l.v, l.v >= 70 ? '#9fe870' : l.v >= 40 ? '#ffd45a' : '#ff8a7a')}</td><td class="cm">«${esc(l.line.t)}»</td></tr>`).join('');
    return `<h3>DOMMARKORT – SNITT ${j.avg}</h3><table class="tbl judge">${rows}</table>`;
  },
  result(res, extra) {
    const lines = [];
    lines.push(`<tr><td>Poeng</td><td class="r">${fmtNb(res.score)}</td></tr>`);
    if (res.time != null) lines.push(`<tr><td>Tid</td><td class="r">${timeStr(res.time)}</td></tr>`);
    if (res.type === 'alpine' || res.type === 'sled') { lines.push(`<tr><td>Krasj</td><td class="r">${res.crashes}</td></tr><tr><td>Triks</td><td class="r">${res.tricks}</td></tr><tr><td>Nærpasseringar</td><td class="r">${res.near}</td></tr>`); if (res.grinds) lines.push(`<tr><td>Grind (lengste)</td><td class="r">${res.grinds} (${res.longGrind} s)</td></tr>`); if (res.gangMax) lines.push(`<tr><td>Gjeng</td><td class="r">${res.gangMax} kompisar</td></tr>`); if (res.best) lines.push(`<tr><td>Beste triks</td><td class="r">${esc(res.best.n)} (${fmtNb(res.best.pts)})</td></tr>`); if (res.timeBonus) lines.push(`<tr><td>Tidsbonus</td><td class="r">+${fmtNb(res.timeBonus)}</td></tr>`); if (res.rival) lines.push(`<tr><td>Rival: ${esc(res.rival)}</td><td class="r">${res.beatRival ? 'SLO HAN! +' + fmtNb(res.rivalBonus) : 'tapte'}</td></tr><tr><td colspan="2"><i>«${esc(res.rivalLine)}»</i></td></tr>`); }
    if (res.type === 'climb') lines.push(`<tr><td>Perfekte tak</td><td class="r">${res.perfects}/${res.taps}</td></tr>`);
    if (res.type === 'bonus') lines.push(`<tr><td>Treff</td><td class="r">${res.got}</td></tr>${res.letters ? `<tr><td>Bokstavar</td><td class="r">${esc(res.letters)}</td></tr>` : ''}`);
    const cls = res.grade === 'S+' ? 'gold' : res.grade;
    const q = extra && extra.quests && extra.quests.length ? `<p class="badge">OPPDRAG FULLFØRT: ${extra.quests.map((x) => esc(x.t)).join(', ')}</p>` : '';
    return `<h2>${esc(res.name)}</h2><div class="gradebox"><div class="grade g${cls.replace('+', 'p')}">${res.grade}</div><div class="medal m${res.medal}">${starsStr(res.medal)}</div></div>${res.done === 'timeout' ? '<p class="warn">TIDA GJEKK UT</p>' : ''}<table class="tbl">${lines.join('')}</table>${res.judge ? screens.judge(res.judge, extra.jlines) : ''}${(res.gangMax || 0) > 0 ? '<canvas id="gangpic" width="320" height="64"></canvas>' : ''}${extra && extra.rec ? '<p class="newrec">NY REKORD!</p>' : ''}${extra && extra.badges && extra.badges.length ? `<p class="badge">NYTT MERKE: ${extra.badges.map(esc).join(', ')}</p>` : ''}${q}<div class="foot">${res.replay ? btn('replay', 'BESTE TRIKS – REPLAY', 'sec') : ''}${btn('next', 'NESTE ▶')}</div>`;
  },
  replayBar(info) { return `<div class="rbar">REPLAY: ${esc(info)} ${btn('replayEnd', 'LUKK', 'sec')}</div>`; },
  cont(n) { return `<div class="contbox"><h2>FORTSETT?</h2><div class="bignum" id="contNum">10</div><p>Tapp for å fortsetje (${n} av 3 brukt). Kvar fortset trekkjer poeng.</p>${btn('cont', 'FORTSETT!')}</div>`; },
  branch() { return `<h2>VEL LINJE FRÅ BLÅFJELLET</h2><p class="note">Offpiste: pudder bremsar men gjev poeng. Kvar linje har éi trygg og éi risikofylt rad.</p><div class="cols"><div>${btn('branch', 'STILLEDALEN / HØGEHAUG → HODLEKVESKOGEN', '', 'data-i="0"')}<p class="note">Tett bjørkeskog med bjørkestammer å grinde på. Krev presis styring.</p></div><div>${btn('branch', 'GUNNERUN', '', 'data-i="1"')}<p class="note">Stup, bratte sider og trange hol. Trygg line rundt, risiko rett ned.</p></div></div>`; },
  name(ini, qual) { const l = (i) => `<div class="col">${btn('iniUp', '▲', 'sec', `data-i="${i}"`)}<div class="let" id="ini${i}">${esc(ini[i])}</div>${btn('iniDn', '▼', 'sec', `data-i="${i}"`)}</div>`; return `<h2>NY REKORD!</h2><p>${esc(qual)}</p><div class="ini">${l(0)}${l(1)}${l(2)}</div><div class="foot">${btn('iniOk', 'OK')}</div>`; },
  end(fin, o) {
    const g = fin.grade, cls = g === 'S+' ? 'gold' : g;
    return `<h2>${o.title}</h2><div class="gradebox"><div class="grade g${cls.replace('+', 'p')}">${g}</div></div><table class="tbl"><tr><td>Poeng</td><td class="r">${fmtNb(fin.score)}</td></tr><tr><td>Strekk</td><td class="r">${fin.stages}</td></tr><tr><td>Omgang</td><td class="r">${fin.level + 1}</td></tr><tr><td>Fortset brukt</td><td class="r">${fin.continues}</td></tr></table>${o.gang && o.gang.length ? '<canvas id="gangpic" width="320" height="64"></canvas>' : ''}${o.rank ? `<p class="newrec">${esc(o.rank)}</p>` : ''}${o.merke ? `<p class="badge">SOGNDALSMERKE: ${'★'.repeat(o.merke)}</p>` : ''}<div class="foot">${o.nextRound ? btn('nextRound', 'NESTE OMGANG ▶') : ''}${btn('share', 'DEL POENGKORT', 'sec')}${btn('again', 'SPEL IGJEN')}${btn('close', 'MENY', 'sec')}</div>`;
  },
  hotSetup(n, names) { return `<h2>HOT-SEAT (2–4 SPELARAR)</h2><p>Same frø og same strekk for alle. Gje telefonen vidare etter kvar tur.</p><div class="row"><span>Spelarar</span><span>${[2, 3, 4].map((k) => btn('hotN', String(k), k === n ? '' : 'sec', `data-n="${k}"`)).join('')}</span></div><p>${names.slice(0, n).map((x, i) => `<b>S${i + 1}</b> ${esc(x)}`).join(' &nbsp; ')}</p><p class="note">Løype: Holentrekket → Vardafjellet (motbakke) → Trakkemaskina.</p><div class="foot">${btn('hotStart', 'START')}${btn('close', 'TILBAKE', 'sec')}</div>`; },
  hotPass(i, name, n) { return `<h2>SPELAR ${i + 1} AV ${n}</h2><div class="bignum">${esc(name)}</div><p>Ta telefonen! Same løype som dei andre.</p><div class="foot">${btn('hotGo', 'KLAR – KØYR!')}</div>`; },
  hotWin(players) { const s = [...players].sort((a, b) => b.score - a.score); return `<h2>VINNAR: ${esc(s[0].n)}!</h2><table class="tbl"><tr><th></th><th>Namn</th><th class="r">Poeng</th><th class="r">Tid</th></tr>${s.map((p, i) => `<tr><td>${i + 1}.</td><td>${esc(p.n)}</td><td class="r">${fmtNb(p.score)}</td><td class="r">${timeStr(p.time)}</td></tr>`).join('')}</table><div class="foot">${btn('hotAgain', 'NY RUNDE')}${btn('close', 'MENY', 'sec')}</div>`; },
  pause(st) {
    st = st || {}; const tg = (k, l) => btn('toggle', `<span>${l}</span><b>${st[k] ? 'PÅ' : 'AV'}</b>`, st[k] ? '' : 'sec', `data-key="${k}" aria-pressed="${st[k] ? 'true' : 'false'}"`);
    return `<h2>PAUSE</h2><div class="togs">${tg('crt', 'CRT-filter')}${tg('music', 'Musikk')}</div><div class="row"><span>Prat</span><span>${ch('chat', 'full', 'FULL', st.chat)}${ch('chat', 'lite', 'LITE', st.chat)}${ch('chat', 'off', 'AV', st.chat)}</span></div><div class="row"><span>TUCK-side</span><span>${ch('tuck', 'right', 'HØGRE', st.tuck)}${ch('tuck', 'left', 'VENSTRE', st.tuck)}</span></div><div class="row"><span>Radlinjer</span><span>${ch('lines', 'av', 'AV', st.lines)}${ch('lines', 'lett', 'LETT', st.lines)}${ch('lines', 'tydeleg', 'TYDELEG', st.lines)}</span></div><p class="note">${esc(SAFETY)}</p><div class="foot">${btn('resume', 'HALD FRAM')}${btn('quit', 'AVSLUTT ØKTA', 'sec')}</div>`; },
};
