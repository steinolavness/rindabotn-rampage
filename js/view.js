// Rindabotn Rampage v2 – view.js: pikselfont, figurar, teikning (Canvas 2D) og skjermar. Les berre tilstand. Lyd ligg i audio.js.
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
  '=': '00000 11111 00000 11111 00000 00000 00000', '#': '01010 11111 01010 01010 11111 01010 00000', '*': '00000 10101 01110 11111 01110 10101 00000',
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
// Teiknar tekst (store bokstavar). align: 'l' | 'c' | 'r'. sh = skuggefarge (valfri)
export function text(c, str, x, y, sc = 1, col = '#fff', align = 'l', sh = '#0b1f3a') {
  let s = String(str).toUpperCase(); let out = ''; for (const ch of s) out += G[ch] ? ch : (FMAP[ch] || (G[FMAP[ch]] ? FMAP[ch] : '?'));
  const w = out.length * 6 * sc - sc; if (align === 'c') x -= w / 2; else if (align === 'r') x -= w;
  x = Math.round(x); y = Math.round(y);
  for (let pass = sh ? 0 : 1; pass < 2; pass++) { let px = x; for (const ch of out) { const g = glyph(ch, pass ? col : sh); c.drawImage(g, px + (pass ? 0 : Math.max(1, Math.round(sc / 3))), y + (pass ? 0 : Math.max(1, Math.round(sc / 3))), 5 * sc, 7 * sc); px += 6 * sc; } }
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
export function pulkSprite(c, o) { // pulk med figur
  c.save(); c.translate(Math.round(o.x), Math.round(o.y)); c.rotate(o.ang || 0); if (o.spin) { c.translate(0, -8); c.rotate(o.spin); c.translate(0, 8); }
  const [c0, c1, c2] = o.out; R(c, '#6a3a1e', -12, -4, 25, 4); R(c, '#8d5a2a', -14, -7, 4, 5); R(c, c1, -6, -11, 10, 5); R(c, c0, -4, -17, 8, 8);
  if (o.face) c.drawImage(o.face, -4, -26, 9, 9); else { disc(c, SKIN, 0, -21, 4); R(c, c2, -4, -26, 8, 3); }
  R(c, '#ffd45a', 12, -5, 3, 1); c.restore();
}
const S = { skier, dizzy, birch, spruce, rock, drift, tower, cliff, snowman, garage, lunsj, briller, voks, termos, gullstav, snarveg, port, checkpoint, finish, groomer, cabin, cairn, fjoraflyg, bus, chair, skierSit, pulkSprite };

// ---- v2-figurar: rotasjon, 10 animasjonsstillingar (tuck, oppreist, pop, flip, spin, grab, rail, landing, bail, seier), hattar og utstyr ----
// o: {x,y,ang,tuck,air,rot,spinA,grab,rail,land,bail,win,pop,out,face,alpha,t,pole,sc,hat}
export function skier(c, o) {
  const [c0, c1, c2] = o.out || ['#c8372d', '#8e1b2e', '#ffd45a'];
  c.save(); c.translate(Math.round(o.x), Math.round(o.y)); if (o.sc) c.scale(o.sc, o.sc); c.rotate(o.ang || 0); if (o.alpha != null) c.globalAlpha = o.alpha;
  // ski
  if (o.rail) { R(c, '#1b1b22', -11, -2, 22, 2); R(c, '#1b1b22', 10, -4, 2, 2); } else { R(c, '#1b1b22', -9, -1, 18, 2); R(c, '#1b1b22', 8, -3, 2, 2); }
  const hy = o.rail ? -3 : -9; c.translate(0, hy);
  if (o.rot) c.rotate(o.rot);                                  // flip-vinkel (flip)
  if (o.spinA) { const sw = Math.max(0.22, Math.abs(Math.cos(o.spinA * 0.5))); c.scale(sw, 1); }   // 360/540/720: smal ved sideprofil
  if (o.crash) c.rotate(o.crash);                              // bail: tumling
  if (o.land) c.scale(1.08, 0.86);                             // landing: knebøy
  c.translate(0, -hy);
  const head = (x, y, a) => { if (o.face) c.drawImage(o.face, x - 4, y - 4, 9, 9); else { disc(c, SKIN, x, y, 4); R(c, c2, x - 4, y - 5, 8, 3); } if (o.hat === 'pannebaand') R(c, '#ffffff', x - 4, y - 3, 8, 1); else if (o.hat === 'krone') { R(c, '#ffd45a', x - 3, y - 8, 6, 2); R(c, '#ffd45a', x - 3, y - 10, 1, 2); R(c, '#ffd45a', x, y - 10, 1, 2); R(c, '#ffd45a', x + 2, y - 10, 1, 2); } else if (o.hat === 'lue') R(c, c0, x - 3, y - 8, 6, 3); void a; };
  if (o.rail) {   // rail-grind: lav, armar ute
    R(c, c1, -4, -9, 4, 6); R(c, c0, -5, -15, 10, 7); R(c, c2, -5, -10, 10, 1); R(c, c0, -11, -12, 6, 2); R(c, c0, 5, -13, 6, 2); head(1, -19);
  } else if (o.tuck) {
    R(c, c1, -3, -6, 3, 5); R(c, c0, -5, -11, 10, 6); R(c, c2, -5, -7, 10, 1); R(c, c0, 4, -10, 6, 2); R(c, '#222', 9, -11, 2, 3); head(6, -14);
  } else if (o.grab && o.air) {   // grab: handa ned til skia
    R(c, c1, -4, -8, 3, 5); R(c, c1, 1, -8, 3, 4); R(c, c0, -4, -14, 8, 7); R(c, c0, -1, -8, 3, 6); R(c, c0, -2, -3, 5, 2); head(0, -19);
  } else if (o.bail) {
    R(c, c1, -4, -8, 3, 6); R(c, c1, 1, -9, 3, 5); R(c, c0, -4, -16, 8, 8); R(c, c0, -9, -19, 5, 2); R(c, c0, 4, -14, 5, 2); head(0, -21);
  } else if (o.win) {   // seier: armar opp
    R(c, c1, -3, -8, 3, 7); R(c, c1, 1, -8, 3, 7); R(c, c0, -3, -16, 8, 8); R(c, c0, -6, -24, 2, 9); R(c, c0, 5, -24, 2, 9); head(0, -21);
  } else if (o.pop) {   // pop: strekt ut, armane opp
    R(c, c1, -4, -9, 3, 6); R(c, c1, 1, -8, 3, 5); R(c, c0, -4, -17, 8, 8); R(c, c0, -8, -22, 3, 6); R(c, c0, 5, -22, 3, 6); head(0, -22);
  } else if (o.air) {
    R(c, c1, -4, -8, 3, 5); R(c, c1, 1, -9, 3, 4); R(c, c0, -4, -16, 8, 8); R(c, c0, -8, -19, 4, 2); R(c, c0, 4, -19, 4, 2); head(0, -21);
  } else {
    R(c, c1, -3, -8, 3, 7); R(c, c1, 1, -8, 3, 7); R(c, c0, -3, -16, 8, 8); R(c, c2, -3, -10, 8, 1);
    const sw = o.pole ? Math.sin(o.pole) * 3 : 0; R(c, '#222', 4 + sw, -14, 1, 12); R(c, '#222', -5 - sw, -14, 1, 12); head(0, -21);
  }
  if (o.shield) { c.globalAlpha = 0.45; disc(c, '#9fd0ff', 0, -12, 17); c.globalAlpha = 1; }
  c.restore();
}
export function drawRail(c, x0, x1, hAt, camX, camY, loff, rl, d, hot, cb) {
  const type = rl.type, col = { rett: '#b8c2ce', ned: '#ff8a1f', kinka: '#ffd45a', boks: '#c8372d', gjerde: '#8d5a2a', bjork: '#f2f5f7' }[type], dark = '#1b1b22';
  const step = 6; let px = null, py = null;
  for (let wx = Math.max(rl.x, x0); wx <= Math.min(rl.xe, x1); wx += step) {
    const sx = Math.round(wx - camX), g = hAt(wx) - camY + loff, h = railH(rl, wx), y = Math.round(g - h);
    if ((((wx - rl.x) / 40) | 0) !== ((((wx - step) - rl.x) / 40) | 0) || px === null) R(c, '#5b6670', sx, y, 2, Math.round(h));   // støtte
    if (type === 'boks') { R(c, col, sx, y, step, Math.round(h)); R(c, '#fff', sx, y, step, 2); }
    else if (type === 'bjork') { R(c, col, sx, y - 3, step, 5); if (((wx / 18) | 0) % 2) R(c, '#2b2b33', sx, y - 1, 2, 1); }
    else if (type === 'gjerde') { R(c, col, sx, y - 2, step, 3); if ((((wx - rl.x) / 30) | 0) !== ((((wx - step) - rl.x) / 30) | 0)) R(c, col, sx, y - 2, 3, Math.round(h) + 2); }
    else { R(c, col, sx, y - 1, step, 3); R(c, dark, sx, y + 2, step, 1); }
    px = sx; py = y;
  }
  void py; if (hot) { const sx = Math.round(rl.x - camX); R(c, cb ? '#00bfff' : '#9fe870', sx - 2, Math.round(hAt(rl.x) - camY + loff - railH(rl, rl.x) - 10), 2, 8); }
}
export function boostIcon(c, id, x, y, t, col, sym) { const b = Math.sin(t * 4 + x * 0.1) * 1.5; disc(c, col, x, y - 8 + b, 8); disc(c, '#fff', x, y - 8 + b, 6); text(c, sym, x, y - 12 + b, 1, col, 'c', null); R(c, '#fff', x - 7, y - 17 + b, 2, 2); }
export function padArrows(c, x, y, t, col) { for (let i = 0; i < 3; i++) { const o = ((t * 6 + i) % 3) * 6; R(c, col, x - 14 + o, y - 3, 3, 1); R(c, col, x - 12 + o, y - 2, 3, 1); R(c, col, x - 10 + o, y - 1, 3, 1); R(c, col, x - 12 + o, y, 3, 1); R(c, col, x - 14 + o, y + 1, 3, 1); } }
export function chevrons(c, x, y, n, ok, cb) { const col = ok ? (cb ? '#00bfff' : '#9fe870') : (cb ? '#ff8a1f' : '#ff6b5a'); for (let i = 0; i < n; i++) { const xx = x + i * 7; R(c, col, xx, y - 4, 2, 2); R(c, col, xx + 2, y - 2, 2, 2); R(c, col, xx + 4, y, 2, 2); R(c, col, xx + 2, y + 2, 2, 2); R(c, col, xx, y + 4, 2, 2); } }
export function cliffFace(c, x, yTop, h, loff) { R(c, '#5b6670', x, yTop, 4, h); R(c, '#7b8896', x - 1, yTop, 2, h); R(c, '#f4f8fb', x - 3, yTop - 1, 8, 2); for (let k = 8; k < h; k += 12) R(c, '#3a4450', x + 1, yTop + k, 3, 1); void loff; }
export function groomerSmall(c, x, y, t) { R(c, '#2b2f36', x - 10, y - 3, 20, 4); R(c, '#c8372d', x - 8, y - 11, 14, 8); R(c, '#bcd0e6', x - 4, y - 14, 8, 4); R(c, ((t * 8) | 0) % 2 ? '#ffd45a' : '#ff8a1f', x - 2, y - 16, 3, 2); }

// ======================= TEIKNING =======================
// Rindabotn Rampage – teikning (Canvas 2D, 640×360, pikselkunst). Les berre tilstand; endrar han aldri.
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const ridgeTab = (seed, n = 512) => { const r = mulberry32(seed), p = [r() * 6, r() * 6, r() * 6, r() * 6], t = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / n) * 6.2832; t[i] = 0.5 + 0.28 * Math.sin(x * 2 + p[0]) + 0.16 * Math.sin(x * 5 + p[1]) + 0.1 * Math.sin(x * 11 + p[2]) + 0.06 * Math.sin(x * 23 + p[3]); } return t; };
const RT = [ridgeTab(11), ridgeTab(23), ridgeTab(37), ridgeTab(53)];
let NL = 3; const laneOff = (k) => ((NL - 1) / 2 - k) * (22 / (NL - 1));
export class Renderer {
    constructor(cv) {
      this.cv = cv; this.c = cv.getContext('2d'); this.c.imageSmoothingEnabled = false; this.shake = 0; this.flashA = 0; this.flashC = '#fff'; this.fx = []; this.shouts = []; this.bubble = null;
      this.parts = []; this.snow = []; for (let i = 0; i < 90; i++) this.snow.push({ x: (i * 97) % W, y: (i * 53) % H, v: 30 + (i % 7) * 9, d: 0.5 + (i % 5) * 0.3 }); this.camX = 0; this.camY = 0; this.face = null; this.outfit = OUTFITS[0].c;
      this.time = 0; this.set = { reduceFx: false, ghost: true, cb: false, guide: true }; this.cmtI = 0; this.rivalLast = -99; this.lastBubbleT = -9; this.cameo = null; this.rampPulse = 0; this.fade = 0; this.bannerT = 0; this.maxPickX = 0; this.lastSess = null;
      this.q = 2; this.ftEma = 16; this.slowT = 0; this.qDowns = 0; this.zoom = 1; this.ex = 0; this.tracks = []; this.trail = []; this.bub = []; this.gangObj = null; this.lastTrackX = -99; this.mono = 0; this.pickFlash = null;
    }
    cap() { return [90, 240, 400][this.q]; }
    // Adaptiv kvalitet: held ramme-tida over 20 ms over tid (2 s), blir partiklar og bakgrunnslag skrudd ned automatisk
    adapt(dt) { this.ftEma = this.ftEma * 0.96 + dt * 1000 * 0.04; if (this.ftEma > 20 && this.q > 0) { this.slowT += dt; if (this.slowT > 2) { this.q--; this.slowT = 0; this.qDowns++; this.ftEma = 16; } } else this.slowT = Math.max(0, this.slowT - dt); }
    setFace(img) { if (!img) { this.face = null; return; } const k = document.createElement('canvas'); k.width = k.height = 9; const x = k.getContext('2d'); x.imageSmoothingEnabled = false; x.beginPath(); x.arc(4.5, 4.5, 4.5, 0, 6.2832); x.clip(); x.drawImage(img, 0, 0, 9, 9); this.face = k; }
    setOutfit(c) { this.outfit = c; }
    burst(x, y, n, col, sp = 60, up = 0) { for (let i = 0; i < n && this.parts.length < this.cap(); i++) { const a = (i * 2.399 + this.time * 3) % 6.2832, s = sp * (0.4 + ((i * 37) % 10) / 10); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, l: 0.5 + ((i * 13) % 5) / 10, m: 0.8, c: col, s: 1 + (i % 2) }); } }
    txt(str, x, y, col = '#fff', sc = 1, life = 0.9) { this.fx.push({ str, x, y, t: 0, life, col, sc }); if (this.fx.length > 24) this.fx.shift(); }
    shout(str, col = '#ffd45a', sc = 3, life = 1.1, key = '') { key = key || str; this.shouts = this.shouts.filter((x) => x.key !== key); this.shouts.push({ str, t: 0, life, col, sc, key }); if (this.shouts.length > 2) this.shouts.shift(); }
    reset() { this.fade = 1; this.fx = []; this.shouts = []; this.bubble = null; this.parts = []; this.camY = 0; this.shake = 0; this.flashA = 0; this.cameo = null; this.rivalT = 0; this.tracks = []; this.trail = []; this.bub = []; this.zoom = 1; this.lastTrackX = -99; }
    rivalSay(rv, arr) { if (!arr || !arr.length || this.time - this.rivalLast < 6) return; this.rivalLast = this.time; const l = arr[this.cmtI++ % arr.length]; this.bubble = { str: rv.short.toUpperCase() + ': ' + l.t, t: 0, life: 2.6, col: rv.c }; }
    say(arr, pri = false) { if (!arr || !arr.length) return; if (this.gangObj && this.gangObj.f.length) return; if (!pri && this.time - this.lastBubbleT < 2.2) return; this.lastBubbleT = this.time; const l = arr[this.cmtI++ % arr.length]; this.bubble = { str: l.t, t: 0, life: 2.2 }; }
    addBubble(b) { this.bub.push({ ...b, t: 0 }); if (this.bub.length > 2) this.bub.shift(); }
    onEvents(evs, sess) {
      const r = sess.cur; if (!r || !r.T) return; const reduce = this.set.reduceFx;
      const px = this.sx(r.x), py = this.sy(r) + laneOff(r.lp);
      for (const e of evs) {
        switch (e.type) {
          case 'trick': this.shout(e.n.toUpperCase(), '#ffd45a', 2, 0.9, 'tr'); this.txt('+' + fmt(e.pts), px, py - 34, '#ffd45a', 1); this.burst(px, py - 12, 10, '#ffd45a', 70); this.say(LINES.trick); break;
          case 'crash': this.burst(px, py - 6, 18, '#f4f8fb', 90, 40); this.txt('AU!', px, py - 30, '#ff6b5a', 2, 0.8); if (!reduce) this.shake = Math.max(this.shake, e.soft ? 2 : 6); this.say(e.kind === 'bjork' && sess.def.id === 'hodlekveskogen' && (this.cmtI++ % 2) ? LINES.hidden : LINES.crash, true); break;
          case 'pick': this.burst(px, py - 8, 8, '#fff', 50); if (!BOOST_BY[e.k]) this.say(e.k === 'snarveg' ? LINES.hidden : (LINES.pick[e.k] || null), e.k === 'gullstav' || e.k === 'snarveg'); if (e.k === 'gullstav') this.shout('GULLSTAV!', '#ffd45a', 3, 1.4); break;
          case 'boostOn': case 'boostStored': { const b = BOOST_BY[e.id]; this.shout((e.type === 'boostStored' ? 'LAGRA: ' : '') + b.n.toUpperCase(), b.col, 2, 1.1, 'bst'); this.pickFlash = { c: b.col, t: 0.35 }; this.burst(px, py - 12, 14, b.col, 80); break; }
          case 'checkpoint': this.shout('CHECKPOINT!', '#fff', 3, 1.2); this.txt('+' + e.bonus.toFixed(0) + ' S', px, py - 36, '#9fe870', 1, 1.2); this.say(LINES.checkpoint, true); break;
          case 'combo': this.txt('×' + e.mult, px + 12, py - 40, '#ff8a1f', 2, 1); this.say(LINES.combo); if (!reduce) { this.flashA = 0.28; this.flashC = e.mult >= 5 ? '#ff8a1f' : '#ffd45a'; } break;
          case 'rampageStart': this.shout(e.mini ? 'MINI-RAMPAGE!' : 'RAMPAGE!', '#ff3b30', 4, 1.4); this.say(LINES.rampage, true); break;
          case 'gangRampage': this.shout('GJENG-RAMPAGE!', '#ff6bd6', 3, 1.8, 'gr'); break;
          case 'meterFull': this.shout('RAMPAGE KLAR!', '#ffd45a', 2, 1.2); break;
          case 'powder': this.burst(px - 4, py - 4, 4, '#ffffff', 40, 20); if (this.parts.length % 5 === 0) this.say(LINES.powder); break;
          case 'land': if (e.q === 'perfect') { this.txt('PERFEKT!', px, py - 30, '#9fe870', 1); this.say(LINES.land); } else if (e.q === 'hard') this.txt('HARD!', px, py - 30, '#ff8a1f', 1, 0.7); this.burst(px, py, 8, '#f4f8fb', 50, 20); break;
          case 'kick': this.burst(px, py, 8, '#f4f8fb', 60, 20); if (e.big) this.shout('BIG JUMP!', '#9fe8ff', 3, 1.2, 'big'); break;
          case 'near': this.txt('NÆRE!', px, py - 32, '#9fe8ff', 1, 0.7); this.say(LINES.near); break;
          case 'smash': this.burst(this.sx(e.x), py - 8, 14, '#ffd45a', 90); break;
          case 'shake': if (!reduce) this.shake = Math.max(this.shake, e.a); break;
          case 'flash': if (!reduce) { this.flashA = 0.5; this.flashC = e.c; } break;
          case 'finish': this.shout('I MÅL!', '#fff', 4, 1.4); this.say(LINES.finish, true); break;
          case 'timeout': this.shout('TIDA ER UTE', '#ff6b5a', 3, 1.4); this.say(LINES.timeout, true); break;
          case 'continueUsed': this.shout('FORTSETT!', '#ffd45a', 3, 1); break;
          case 'drift': this.burst(px, py - 4, 10, '#f4f8fb', 70, 20); break;
          case 'railOn': this.shout('GRIND!', '#9fe870', 3, 0.9, 'rl'); this.burst(px, py, 6, '#ffd45a', 60, 10); break;
          case 'railFull': this.shout('HEIL RAIL!', '#ffd45a', 3, 1.1, 'rl'); break;
          case 'railFall': this.txt('FALL!', px, py - 30, '#ff6b5a', 2, 0.8); this.burst(px, py - 6, 10, '#f4f8fb', 70, 30); break;
          case 'bail': this.txt('BAIL!', px, py - 30, '#ff8a1f', 2, 0.9); break;
          case 'mate': this.shout('NY KOMPIS!', '#ff6bd6', 3, 1.3, 'mt'); break;
          case 'bigAir': this.shout('BIG AIR!', '#9fe8ff', 3, 1.2, 'ba'); break;
          case 'dropLand': this.txt(e.q === 'hard' ? 'HARD DROP' : 'DROP!', px, py - 30, e.q === 'hard' ? '#ff8a1f' : '#9fe870', 1, 0.9); this.burst(px, py, 12, '#fff', 80, 30); break;
          case 'gapClear': this.txt('GAP!', px, py - 36, '#ffd45a', 2, 0.9); break;
          case 'casing': this.txt(e.gap ? 'KANT!' : 'FOR LÅG FART', px, py - 30, '#ff8a1f', 1, 0.9); break;
          case 'bombZone': this.shout('BOMB-SONE!', '#ff3b30', 4, 1.4, 'bz'); break;
          case 'shield': this.shout('DUNJAKKA REDDA DEG!', '#9fd0ff', 2, 1.2, 'sh'); this.burst(px, py - 10, 16, '#9fd0ff', 80); break;
          case 'pump': this.txt('PUMP!', px, py - 28, '#ffd45a', 1, 0.6); break;
          case 'balance': this.txt('+BALANSE ' + e.streak, px, py - 34, '#9fe870', 1, 0.8); break;
          case 'wallBounce': this.txt('FOR LÅG FART', px, py - 30, '#ff8a1f', 1, 0.8); break;
          default: break;
        }
      }
    }
    sx(wx) { return wx - this.camX; } sy(r) { return r.y - this.camY; }
    // ---------- Hovudteikning ----------
    draw(g, dt) {
      const c = this.c, sess = g.sess; this.time += dt; this.lastSess = sess; this.gangObj = g.gang || null; this.adapt(dt); this.mono++;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      if (this.shake > 0.1) { c.translate(Math.round((Math.sin(this.time * 91) ) * this.shake * 2), Math.round((Math.cos(this.time * 77)) * this.shake * 2)); this.shake *= 0.86; } else this.shake = 0;
      if (g.title || !sess || !sess.cur) this.drawTitle(g); else {
        const t = sess.def.type;
        if (t === 'alpine' || t === 'sled') this.drawDrive(sess, g); else if (t === 'climb') this.drawClimb(sess); else if (t === 'bonus') this.drawBonus(sess); else this.drawRide(sess);
        this.drawFx(dt); this.drawBubbles(g, dt);
        if (sess.phase === 'banner') this.drawBanner(sess);
        if (this.fade > 0.01) { c.globalAlpha = this.fade; R(c, '#0b1f3a', 0, 0, W, H); c.globalAlpha = 1; this.fade -= dt * 2.2; }
      }
      if (this.flashA > 0.01) { c.globalAlpha = this.flashA; R(c, this.flashC, 0, 0, W, H); c.globalAlpha = 1; this.flashA *= 0.84; }
      c.restore();
    }
    sky(P, k = 0) { const c = this.c, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, H); if (this.q >= 1) { if (!this.dpat) { const k = document.createElement('canvas'); k.width = 4; k.height = 4; const x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2); x.fillRect(2, 2, 2, 2); this.dpat = c.createPattern(k, 'repeat'); } c.globalAlpha = 0.1; c.fillStyle = this.dpat; c.fillRect(0, 90, W, 130); c.globalAlpha = 1; } }   // ditra gradient (førehandsrendra mønster)
    // ---------- Nedfart og pulk ----------
    drawDrive(sess, g) {
      const c = this.c, r = sess.cur, T = r.T, def = sess.def, P = PAL[def.pal] || PAL.dag, sled = T.sled, cb = this.set.cb; NL = T.nl;
      const lead = 170 + clamp((r.vx - 150) * 0.22, -20, 60) + (this.set.reduceFx ? 0 : clamp((r.vx - 300) * 0.08, 0, 12));
      this.camX = r.x - lead; const ty = Math.min(T.hAt(r.x + 90), r.y + 70) - 236; this.camY = this.camY ? lerp(this.camY, ty, r.air ? 0.07 : 0.12) : ty; if (Math.abs(this.camY - ty) > 400) this.camY = ty;
      { const py0 = r.y + laneOff(r.lp) - this.camY; if (py0 > 215) this.camY += py0 - 215; else if (py0 < 70) this.camY -= 70 - py0; }   // spelaren held seg i trygg sone (ikkje bak knappane)
      const bigAir = r.air && ((r.lastLip && r.lastLip.big) || r.dropping), zt = bigAir ? (this.set.reduceFx ? 0.9 : 0.78) : 1; this.zoom = lerp(this.zoom, zt, bigAir ? 0.05 : 0.08); if (Math.abs(this.zoom - 1) < 0.004) this.zoom = 1;
      const camX = this.camX, camY = this.camY, prog = clamp(r.x / T.len, 0, 1), z = this.zoom, ex = z < 1 ? Math.ceil(W * (1 / z - 1) / 2) + 12 : 0, X0 = -ex, X1 = W + ex; this.ex = ex;
      this.sky(P);
      c.save(); if (z < 1) { const cx = clamp(this.sx(r.x), 100, 540), cy = clamp(r.y - camY - 30, 80, 300); c.translate(cx, cy); c.scale(z, z); c.translate(-cx, -cy); }
      if (def.pal === 'maane') { for (let i = 0; i < 46; i++) R(c, ((i * 53 + this.time * 3) | 0) % 5 ? '#fff' : '#9fb7d6', (i * 97) % W, (i * 41) % 170, 1, 1); this.sun(P, 520, 56, 12); disc(c, P.sky[0], 526, 52, 10); this.aurora(); } else this.sun(P, 500 - prog * 60, 70 + prog * 30, def.pal === 'kvitt' ? 22 : 14);
      this.clouds(this.time * 4 + camX * 0.02, 40, def.pal === 'skumring' ? '#ffd2a8' : '#ffffff', def.pal === 'kvitt' ? 7 : 4);
      if (this.q >= 1) this.ridge(RT[3], camX * 0.03 + 40, 120 - prog * 12, 80, P.far, 6);
      this.ridge(RT[0], camX * 0.05, 150 - prog * 20, 90, P.far, 4); this.ridge(RT[1], camX * 0.1 + 80, 190 - prog * 40, 70, P.mid, 4);
      this.props(def, T, camX, camY, P, prog);
      this.ridge(RT[2], camX * 0.2 + 200, 230 - prog * 70, 50, P.hill, 4);
      if (this.q >= 1) { if (def.pal === 'skog') this.trees(camX * 0.25, 240 - prog * 70, P.dark, 20, 22, P, true, null); }
      if (def.pal === 'skog') this.trees(camX * 0.3, 250 - prog * 70, P.tree, 14, 26, P, true, P.hill); else this.trees(camX * 0.3, 250 - prog * 70, P.dark, 16, 24, P, false, P.hill);
      if (def.offpiste || def.pal === 'dag') this.trees(camX * 0.5, 285 - prog * 60, P.tree, 22, 34, P, def.pal === 'skog', P.mid);
      // Bakke
      const sn = P.snow, sh = P.shade; c.fillStyle = sn; c.beginPath(); c.moveTo(X0, H + 200);
      for (let sx = X0; sx <= X1 + 2; sx += 2) c.lineTo(sx, Math.round(T.hAt(camX + sx) - camY) - 22);
      c.lineTo(X1 + 2, H + 200); c.closePath(); c.fill();
      c.strokeStyle = sh; c.lineWidth = 1; for (const dy of [-21.5, -7.5, 4.5, 20.5]) { c.beginPath(); for (let sx = X0; sx <= X1 + 2; sx += 4) { const y = Math.round(T.hAt(camX + sx) - camY) + dy; if (sx === X0) c.moveTo(sx, y); else c.lineTo(sx, y); } c.stroke(); }
      for (let lane = 1; lane < T.nl; lane++) for (const zz of T.powder[lane]) { if (zz[1] < camX - 20 + X0 || zz[0] > camX + X1 + 20) continue; const a = Math.max(X0, Math.floor(zz[0] - camX)), b = Math.min(X1, Math.ceil(zz[1] - camX)), t0 = laneOff(lane) - 9, t1 = laneOff(lane) + 3;
        c.fillStyle = '#ffffff'; c.beginPath(); for (let sx = a; sx <= b; sx += 4) { const y = Math.round(T.hAt(camX + sx) - camY); if (sx === a) c.moveTo(sx, y + t0); else c.lineTo(sx, y + t0); } for (let sx = b; sx >= a; sx -= 4) c.lineTo(sx, Math.round(T.hAt(camX + sx) - camY) + t1); c.closePath(); c.fill();
        c.fillStyle = '#bcd0e6'; for (let sx = a - (a % 12); sx <= b; sx += 12) { const y = Math.round(T.hAt(camX + sx) - camY); c.fillRect(sx, y + t0 + 3 + ((sx * 7) % 7), 1, 1); } }
      // Spor i snøen
      c.fillStyle = cb ? '#7fa6d6' : '#b3c7e0'; for (const tk of this.tracks) { const sx = tk.x - camX; if (sx < X0 - 4 || sx > X1 + 4) continue; const y = Math.round(tk.y - camY + laneOff(tk.l)); c.fillRect(Math.round(sx), y - 1, 2, 1); c.fillRect(Math.round(sx), y + 1, 2, 1); }
      // Sjekkpunkt og mål
      for (let i = 0; i < T.cps.length; i++) { const x = this.sx(T.cps[i]); if (x > -80 && x < W + 80) S.checkpoint(c, x, T.hAt(T.cps[i]) - camY - 14, 54, r.cp > i); }
      { const x = this.sx(T.len); if (x > -90 && x < W + 90) { S.finish(c, x, T.hAt(T.len) - camY - 14, 54); text(c, 'MÅL', x + 36, T.hAt(T.len) - camY - 76, 1, '#111', 'c', null); } }
      this.drawFeatures(T, r, camX, camY, ex, cb);
      // Objekt per rad (fjern → nær)
      this.cameo = null;
      const first = this.firstObs(T, camX - 80), gp = this.gangObj;
      for (let lane = T.nl - 1; lane >= 0; lane--) {
        for (const rl of T.rails) { if (rl.lane !== lane || rl.xe < camX + X0 - 20 || rl.x > camX + X1 + 20) continue; const near_ = rl.za != null && rl.x - r.x > 0 && rl.x - r.x < 700; drawRail(c, camX + X0, camX + X1, T.hAt, camX, camY, laneOff(lane), rl, 0, near_ && !r.grind, cb); }
        for (let i = first; i < T.obs.length; i++) { const o = T.obs[i]; if (o.x > camX + X1 + 40) break; if (o.lane !== lane) continue; const ox = o.mover ? o.x + o.osc + o.osc * Math.sin(o.ph + r.t * 1.7) : o.x; this.obstacle(o, ox, T, camX, camY, r); }
        for (let i = 0; i < T.picks.length; i++) { const p = T.picks[i]; if (p.x < camX + X0 - 40) continue; if (p.x > camX + X1 + 40) break; if (p.lane !== lane || r.got[i]) continue; this.pickup(p, T, camX, camY, r); }
        if (sess.rival && sess.rival.x > camX - 30 && sess.rival.x < camX + W + 30 && Math.round(sess.rival.lp) === lane) this.entity(sess.rival, T, sess, true);
        if (g && g.ghostPose && Math.round(g.ghostPose.lane) === lane) this.drawGhost(g.ghostPose, T);
        if (gp) for (let i = gp.f.length - 1; i >= 0; i--) { const pz = gp.pose(i); if (pz && Math.round(clamp(pz.lp, 0, T.nl - 1)) === lane) this.follower(pz, T); }
        if (Math.round(r.lp) === lane) this.entity(r, T, sess, false);
      }
      if (T.chase && r.groomerX != null) { const gx = this.sx(r.groomerX); if (gx > -60 && gx < W + 60) { S.groomer(c, gx, T.hAt(r.groomerX) - camY + 8, this.time); if (r.x - r.groomerX < 160) { c.globalAlpha = 0.25 + 0.2 * Math.sin(this.time * 14); R(c, '#ffd45a', 0, 0, 6, H); c.globalAlpha = 1; } } }
      if (def.cameo && prog > 0.3 && prog < 0.7) this.drawCameo(r, sess);
      // Partiklar (snøspray), snø, fart
      this.sprayAndTracks(r, T, g);
      this.drawSnow(P, T.weather, camX, r.vx); if (r.vx > 260 || r.rampT > 0) this.speedLines(r.vx, r.rampT > 0);
      c.restore();
      if (r.rampT > 0) { c.globalAlpha = 0.12 + 0.06 * Math.sin(this.time * 18); R(c, r.gangRamp ? '#ff6bd6' : '#ff3b30', 0, 0, W, H); c.globalAlpha = 1; this.rampPulse = 1; }
      if (T.weather.w === 'tåke') { const gg = c.createLinearGradient(0, 110, 0, 290); gg.addColorStop(0, 'rgba(235,242,250,0)'); gg.addColorStop(0.5, 'rgba(235,242,250,' + (0.3 + 0.08 * Math.sin(this.time * 0.5)) + ')'); gg.addColorStop(1, 'rgba(235,242,250,0)'); c.fillStyle = gg; c.fillRect(0, 110, W, 180); }
      if (T.weather.w === 'kvitt') { const ph = (this.time % 11) / 11, wo = ph > 0.86 ? Math.sin((ph - 0.86) / 0.14 * 3.1416) * (this.set.reduceFx ? 0.15 : 0.5) : 0; c.globalAlpha = 0.16 + 0.08 * Math.sin(this.time * 0.7) + wo; R(c, '#ffffff', 0, 0, W, H); c.globalAlpha = 1; }
      if (this.pickFlash && this.pickFlash.t > 0 && !this.set.reduceFx) { c.globalAlpha = this.pickFlash.t * 0.5; R(c, this.pickFlash.c, 0, 0, W, H); c.globalAlpha = 1; this.pickFlash.t -= 0.03; }
      if (sess.rival && sess.phase === 'play') { const d = (r.x - sess.rival.x) / 10; if (r.t > 3 && Math.abs(d) > 18) this.rivalSay(sess.rivalDef, d > 0 ? sess.rivalDef.lines.behind : sess.rivalDef.lines.ahead); else if (r.t > 0.6 && r.t < 1.5 && this.rivalLast < this.time - 50) this.rivalSay(sess.rivalDef, sess.rivalDef.lines.start); }
      this.hud(sess, r, T, def);
    }
    aurora() { const c = this.c; if (this.q < 1) return; c.globalAlpha = 0.18; for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#6bffb0' : '#9f7bff'; const x0 = 80 + i * 110 + Math.sin(this.time * 0.4 + i) * 20; for (let y = 20; y < 120; y += 6) c.fillRect(x0 + Math.sin(y * 0.1 + this.time + i) * 14, y, 40, 4); } c.globalAlpha = 1; }
    // Rail-/hopp-/drop-/vegg-element på bakken: gap, vegg, hylle og stup, hip-ramper, fartspilar
    drawFeatures(T, r, camX, camY, ex, cb) {
      const c = this.c, X0 = -ex, X1 = W + ex;
      for (const j of T.jumps) { if (j.b < camX + X0 - 20 || j.a > camX + X1 + 20) continue; const a = this.sx(j.a), b = this.sx(j.b); for (let sx = Math.max(X0, Math.floor(a)); sx < Math.min(X1, b); sx += 4) { const y = Math.round(T.hAt(camX + sx) - camY); R(c, '#141c2a', sx, y - 24, 4, 50); } R(c, '#ffd45a', Math.round(a), Math.round(T.hAt(j.a) - camY) - 24, 3, 50); R(c, '#ffd45a', Math.round(b) - 3, Math.round(T.hAt(j.b) - camY) - 24, 3, 50); text(c, 'GAP', (a + b) / 2, T.hAt((j.a + j.b) / 2) - camY - 34, 1, '#ffd45a', 'c'); }
      for (const w of T.walls) { if (w.xe < camX + X0 - 20 || w.x > camX + X1 + 20) continue; for (let sx = Math.max(X0, Math.floor(w.x - camX)); sx < Math.min(X1, w.xe - camX); sx += 4) { const y = Math.round(T.hAt(camX + sx) - camY + laneOff(w.lane)); R(c, '#bcd8f0', sx, y - 12, 4, 14); R(c, '#fff', sx, y - 12, 4, 2); } text(c, 'VEGG', (w.x + w.xe) / 2 - camX, T.hAt((w.x + w.xe) / 2) - camY + laneOff(w.lane) - 26, 1, '#fff', 'c'); }
      for (const d of T.drops) { if (d.xd < camX + X0 - 20 || d.xa > camX + X1 + 20) continue; for (let l = 0; l < T.nl; l++) if ((d.mask >> l) & 1) { for (let sx = Math.max(X0, Math.floor(d.xa - camX)); sx < Math.min(X1, d.xd - camX); sx += 4) { const wx = camX + sx, y = Math.round(T.hAt(wx) - T.dropOff(wx, l) - camY + laneOff(l)); R(c, '#ffffff', sx, y - 2, 4, 2); } const sxd = Math.round(d.xd - camX), yt = Math.round(T.hAt(d.xd) - T.dropOff(d.xd - 1, l) - camY + laneOff(l)); cliffFace(c, sxd, yt, Math.round(d.H), 0); } }
      for (const lp of T.lips) {
        if (lp.x < camX + X0 - 40 || lp.x > camX + X1 + 160) continue; const sx = Math.round(lp.x - camX), ok = r.vx >= lp.vmin, n = lp.vmin < 170 ? 1 : lp.vmin < 230 ? 2 : 3;
        if (lp.lane == null) { chevrons(c, sx - 92, Math.round(T.hAt(lp.x - 80) - camY) - 2, n, ok, cb); if (lp.big) text(c, 'BIG JUMP', sx - 30, T.hAt(lp.x) - camY - 60, 1, '#9fe8ff', 'c'); }
        else if (lp.type === 'hip') { const y = Math.round(T.hAt(lp.x) - camY + laneOff(lp.lane)); poly(c, '#cfe3f5', sx - 22, y, sx, y - 10, sx + 4, y); R(c, '#fff', sx - 4, y - 10, 6, 2); chevrons(c, sx - 60, y - 3, 1, ok, cb); text(c, lp.to > lp.lane ? 'HIP ▲' : 'HIP ▼', sx - 14, y - 22, 1, '#cfe3f5', 'c'); }
        else if (lp.type === 'wall') { const y = Math.round(T.hAt(lp.x) - camY + laneOff(lp.lane)); poly(c, '#cfe3f5', sx - 14, y, sx, y - 12, sx + 4, y); }
        if (lp.type === 'trakk' || (lp.kick && lp.kick.type === 'trakk')) groomerSmall(c, sx + 40, Math.round(T.hAt(lp.x + 40) - camY) - 18, this.time);
      }
    }
    follower(pz, T) {
      const m = MATES.find((x) => x.id === pz.id) || MATES[0], c = this.c, sx = Math.round(pz.x - this.camX), lp = clamp(pz.lp, 0, T.nl - 1), y = Math.round(pz.y - this.camY + laneOff(lp)); if (sx < -40 || sx > W + 40) return;
      const hat = pz.i >= 3 ? 'krone' : pz.i >= 1 ? 'pannebaand' : 'lue';
      skier(c, { x: sx, y, ang: pz.air ? 0 : Math.atan(T.sAt(pz.x)), out: [m.c, m.c2, '#fff'], air: pz.air, tuck: !pz.air && pz.i % 2 === 0, rot: pz.air ? pz.rot : 0, bail: pz.stun, crash: pz.tumble > 0 ? this.time * 12 : 0, hat, alpha: 0.95, pole: this.time * 8 + pz.i });
    }
    drawGangPic(cv, ids, outfit) {   // gjengbilete (canvas) til resultat-/sluttskjermen
      const k = cv.getContext('2d'); k.imageSmoothingEnabled = false; k.clearRect(0, 0, cv.width, cv.height); k.fillStyle = '#dfeaf6'; k.fillRect(0, 0, cv.width, cv.height); k.fillStyle = '#f4f8fb'; k.fillRect(0, cv.height - 22, cv.width, 22); k.fillStyle = '#9fb7d6'; k.fillRect(0, cv.height - 22, cv.width, 1);
      const all = [{ out: outfit || this.outfit, name: 'DU', hat: 'lue' }, ...ids.map((id, i) => { const m = MATES.find((x) => x.id === id); return { out: [m.c, m.c2, '#fff'], name: m.short, hat: i >= 2 ? 'krone' : 'pannebaand' }; })];
      const sp = Math.min(70, (cv.width - 30) / Math.max(1, all.length)); all.forEach((a, i) => { const x = 28 + i * sp, y = cv.height - 14; skier(k, { x, y, out: a.out, win: true, hat: a.hat, face: i === 0 ? this.face : null, sc: 1.4 }); k.save(); k.font = '9px monospace'; k.fillStyle = '#0b1f3a'; k.textAlign = 'center'; k.fillText(a.name, x, cv.height - 3); k.restore(); });
    }
    sprayAndTracks(r, T, g) {
      if (r.air || r.grind || r.stun > 0 || T.sled && false) return; const sx = this.sx(r.x), y = r.y - this.camY + laneOff(r.lp);
      if (r.x - this.lastTrackX > 7) { this.lastTrackX = r.x; this.tracks.push({ x: r.x, y: r.y, l: r.lp }); if (this.tracks.length > (this.q >= 1 ? 520 : 160)) this.tracks.shift(); }
      if (r.vx > 170 && this.mono % (this.q >= 2 ? 2 : 4) === 0) { const pow = r.pow; this.burst(sx - 6, y - 2, pow ? 3 : 1, pow ? '#ffffff' : '#dbe8f6', 30 + r.vx * 0.15, 12 + (pow ? 20 : 0)); }
    }
    firstObs(T, x) { let a = 0, b = T.obs.length; while (a < b) { const m = (a + b) >> 1; if (T.obs[m].x < x) a = m + 1; else b = m; } return Math.max(0, a - 6); }
    obstacle(o, ox, T, camX, camY, r) {
      const c = this.c, x = Math.round(ox - camX + o.w / 2), y = Math.round(T.hAt(ox + o.w / 2) - camY + laneOff(o.lane)); if (x < -60 - this.ex || x > W + 60 + this.ex) return; const P = PAL[T.def.pal] || PAL.dag;
      switch (o.k) {
        case 'bjork': case 'smabjork': S.birch(c, x, y, o.h, P); break;
        case 'gran': S.spruce(c, x, y, o.h, P); break;
        case 'stein': S.rock(c, x, y, 18, 12); break; case 'bigstein': S.rock(c, x, y, 26, 30); break;
        case 'fonn': S.drift(c, x, y, 40, 9); break;
        case 'skiar': S.skier(c, { x, y, ang: Math.atan(T.sAt(ox)), out: ['#1e6fa8', '#0b3c5d', '#ff8a1f'], tuck: false, pole: r.t * 6 + o.ph }); break;
        case 'tarn': S.tower(c, x, y, o.h); break; case 'stup': S.cliff(c, x, y, o.w, r.t); break;
        case 'snomann': S.snowman(c, x, y); break; case 'garasje': S.garage(c, x, y, 44, 40); break;
        default: break;
      }
    }
    pickup(p, T, camX, camY, r) {
      const c = this.c; let wx = p.x; if (r && r.fx.magnet > 0 && p.k !== 'snarveg' && p.k !== 'port') { const d = Math.abs(p.x - r.x); if (d < 100) wx = lerp(p.x, r.x, 1 - d / 100); }
      const x = Math.round(wx - camX), y = Math.round(T.gAt(p.x, p.lane) - camY + laneOff(p.lane) - p.dy), t = this.time, cb = this.set.cb;
      switch (p.k) { case 'lunsj': S.lunsj(c, x, y, t); break; case 'briller': S.briller(c, x, y, t); break; case 'voks': S.voks(c, x, y, t); break; case 'termos': S.termos(c, x, y, t); break; case 'gullstav': S.gullstav(c, x, y, t); break; case 'snarveg': S.snarveg(c, x, y); text(c, 'SNARVEG', x, y - 40, 1, '#ff8a1f', 'c'); break; case 'port': S.port(c, x, y); break;
        case 'fartsfelt': padArrows(c, x, y, t, cb ? '#00bfff' : '#ff3b30'); break;
        default: { const b = BOOST_BY[p.k]; if (b) boostIcon(c, b.id, x, y, t, cb ? '#ff8a1f' : b.col, b.sym); } }
    }
    poseOf(r) {
      const o = { tuck: false, air: false };
      if (r.grind) { o.rail = true; return o; }
      if (r.stun > 0) { o.bail = true; o.crash = this.time * 14; return o; }
      if (r.done === 'finish') { o.win = true; return o; }
      if (r.air) { o.air = true; if (r.t - r.airStart < 0.12) o.pop = true; if (r.grabbed || r.grabT > 0) o.grab = true; if (r.mvI < r.mv.length || r.mv.length) { o.rot = r.rotF; o.spinA = r.spinA; } o.rot = (o.rot || 0) + r.lnA * 0.35; return o; }
      if (r.t - r.lastLandT < 0.14) { o.land = true; return o; }
      o.tuck = r.tuck; return o;
    }
    entity(r, T, sess, rival) {
      const c = this.c, x = Math.round(r.x - this.camX), lane = r.lp, y = Math.round(r.y - this.camY + laneOff(lane));
      if (!rival && r.invuln > 0 && r.stun <= 0 && ((this.time * 14) | 0) % 2 && r.fx.dunjakke <= 0) return;
      const slopeAng = Math.atan(T.sAt(r.x)); const out = rival ? [sess.rivalDef.c, '#222', '#fff'] : this.outfit;
      if (rival) { c.globalAlpha = 0.9; text(c, sess.rivalDef.short, x, y - 38, 1, sess.rivalDef.c === '#1b1b22' ? '#8aa4cc' : sess.rivalDef.c, 'c'); }
      const po = this.poseOf(r);
      if (!rival && r.grind) { const rl = r.grind.rl; po.ang = Math.atan(T.sAt(r.x)); void rl; }
      if (T.sled) { let spin = 0; if (r.air && r.mv.length) spin = r.rotF; if (r.stun > 0 && !rival) { S.skier(c, { x, y, ang: slopeAng, out, face: this.face, crash: this.time * 14, air: true }); S.dizzy(c, x, y, this.time); } else S.pulkSprite(c, { x, y, ang: r.air ? Math.atan2(r.vy, r.vx) * 0.4 : slopeAng, out, face: rival ? null : this.face, spin }); }
      else {
        if (r.stun > 0 && !rival) { skier(c, { x, y, ang: slopeAng, out, face: this.face, ...po }); S.dizzy(c, x, y, this.time); }
        else skier(c, { x, y, ang: r.air ? Math.atan2(r.vy, r.vx) * 0.35 : (r.grind ? slopeAng : slopeAng), pole: r.t * 9, out, face: rival ? null : this.face, shield: !rival && r.fx.dunjakke > 0, ...po });
      }
      if (!rival && r.rampT > 0) { c.globalAlpha = 0.5; disc(c, r.gangRamp ? '#ff6bd6' : '#ff3b30', x, y - 10, 14 + 2 * Math.sin(this.time * 20)); c.globalAlpha = 1; }
      if (!rival && r.shades > 0) R(c, '#111', x - 3, y - (r.tuck ? 15 : 22), 7, 2);
      if (!rival && r.wax > 0 && ((this.time * 10) | 0) % 2) R(c, '#ffd45a', x - 14, y - 3, 4, 1);
      if (!rival && r.grind && this.q >= 1 && this.mono % 2 === 0) this.burst(x + 8, y, 1, '#ffd45a', 40, 30);
      if (!rival && r.air && (r.mv.length || r.spinA) && this.q >= 1) { const mc = this.gangObj && this.gangObj.f.length ? (MATES.find((m_) => m_.id === this.gangObj.f[this.mono % this.gangObj.f.length].id) || {}).c : '#ffd45a'; this.trail.push({ x: r.x, y: r.y - 14, l: r.lp, c: mc || '#ffd45a', t: 0.5 }); if (this.trail.length > 60) this.trail.shift(); }
      if (!rival) { for (const tr of this.trail) { tr.t -= 0.016; } this.trail = this.trail.filter((q) => q.t > 0); } for (const tr of this.trail) { c.globalAlpha = tr.t; c.fillStyle = tr.c; c.fillRect(Math.round(tr.x - this.camX), Math.round(tr.y - this.camY + laneOff(tr.l)), 3, 3); } c.globalAlpha = 1;
      c.globalAlpha = 1;
    }
    drawGhost(gp, T) { const c = this.c; c.globalAlpha = 0.4; S.skier(c, { x: gp.x - this.camX, y: gp.y - this.camY + laneOff(gp.lane), ang: Math.atan(T.sAt(gp.x)), out: ['#ffffff', '#bcd0e6', '#ffffff'], tuck: !!gp.tuck, air: !!gp.air }); c.globalAlpha = 1; }
    drawBubbles(g, dt) {
      const c = this.c, gp = g.gang; this.bub = this.bub.filter((b) => (b.t += dt) < b.life); if (!gp) return;
      let k = 0; for (const b of this.bub) {
        const i = gp.f.findIndex((f) => f.id === b.mate.id), pz = i >= 0 ? gp.pose(i) : null; if (!pz) continue; const T = this.lastSess && this.lastSess.cur && this.lastSess.cur.T; if (!T) continue;
        const str = b.str, sc = 1, w = str.length * 6 * sc + 10, y0 = 40 + (k++ % 2) * 22, x = clamp(Math.round(pz.x - this.camX - w / 2), 4, W - w - 4);
        c.globalAlpha = clamp(Math.min(1, (b.life - b.t) * 3, b.t * 6 + 0.3), 0, 1); R(c, '#f4f8fb', x, y0, w, 17); R(c, b.mate.c, x, y0, w, 2); R(c, b.mate.c, x, y0 + 15, w, 2);
        text(c, b.mate.short.toUpperCase(), x + 3, y0 + 3, 1, b.mate.c === '#e0e0e8' ? '#1b1b22' : b.mate.c, 'l', null); text(c, str, x + 3, y0 + 9, 1, '#0b3c5d', 'l', null);   // navn, farge og plassering viser kven som snakkar
        R(c, '#f4f8fb', clamp(Math.round(pz.x - this.camX), x + 4, x + w - 8), y0 + 17, 4, 3); c.globalAlpha = 1;
      }
    }
    props(def, T, camX, camY, P, prog) {
      const c = this.c, fx = (f) => (f * T.len - camX) * 0.5 + 320, gy = 262 - prog * 62; const put = (f, fn) => { const x = fx(f); if (x > -80 - this.ex && x < W + 80 + this.ex) fn(x, gy); };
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
    hud(sess, r, T, def) {
      const c = this.c, cb = this.set.cb, ST = this.set.tsize === 'L' ? 1 : 1;
      // Energi
      text(c, 'ENERGI', 6, 4, 1, '#fff'); R(c, '#0b1f3a', 5, 14, 92, 8); const ec = r.energy > 50 ? '#9fe870' : r.energy > 25 ? '#ffd45a' : '#ff3b30'; R(c, ec, 6, 15, Math.round(90 * r.energy / 100), 6); if (r.energy <= 25 && ((this.time * 5) | 0) % 2) R(c, '#ff3b30', 5, 14, 92, 1);
      // Boost-ikon med nedteljing (A7) og lagra boost
      let bx = 6; const by = 26;
      for (const id of activeBoosts(r)) { const b = BOOST_BY[id], rem = id === 'mini' ? r.rampT : r.fx[id], fr = clamp(rem / (id === 'mini' ? 3 : b.dur), 0, 1); R(c, '#0b1f3a', bx - 1, by - 1, 22, 22); R(c, cb ? '#ff8a1f' : b.col, bx, by, 20, 17); text(c, b.sym, bx + 10, by + 4, 1, '#fff', 'c', '#0b1f3a'); R(c, '#fff', bx, by + 17, Math.round(20 * fr), 2); bx += 23; }
      if (r.slot) { const b = BOOST_BY[r.slot], bl = ((this.time * 4) | 0) % 2; R(c, '#0b1f3a', bx - 1, by - 1, 40, 22); R(c, bl ? '#fff' : b.col, bx, by, 38, 20); text(c, 'BOOST ' + b.sym, bx + 19, by + 6, 1, '#0b1f3a', 'c', null); }
      // Gjengglød og kompisar (A8)
      const gy = 52; text(c, 'GJENG', 6, gy, 1, '#fff'); R(c, '#0b1f3a', 41, gy - 1, 52, 9); R(c, r.glow >= 100 ? '#ff6bd6' : '#c070ff', 42, gy, Math.round(50 * r.glow / 100), 7); for (const th of GANG_TH.slice(0, 3)) R(c, '#fff', 42 + Math.round(50 * th / 100), gy, 1, 7);
      for (let i = 0; i < 4; i++) { const m = i < r.mates ? MATES.find((q) => q.id === r.mateIds[i]) : null; R(c, '#0b1f3a', 98 + i * 11 - 1, gy - 2, 11, 11); R(c, m ? m.c : '#3a4a66', 98 + i * 11, gy - 1, 9, 9); }
      // Poeng + multiplikator
      text(c, fmt(sess.liveScore), 320, 4, 2, '#fff', 'c'); const mc = r.mult >= 6 ? '#ff3b30' : r.mult >= 3 ? '#ff8a1f' : '#ffd45a'; text(c, '×' + r.mult, 320 + textW(fmt(sess.liveScore), 2) / 2 + 12, 5, 2, mc); if (r.mates) text(c, '+' + r.mates * 50 + '% GJENG', 320 + textW(fmt(sess.liveScore), 2) / 2 + 12, 22, 1, '#ff6bd6'); if (r.chain > 0) text(c, 'KJEDE ' + r.chain, 320, 22, 1, '#9fe8ff', 'c');
      // Tid
      const tl = Math.max(0, r.timeLeft), low = tl < 10 && ((this.time * 3) | 0) % 2; text(c, 'TID ' + tl.toFixed(1), 634, 4, 2, low ? '#ff3b30' : '#fff', 'r');
      text(c, def.name.toUpperCase(), 634, 22, 1, '#bcd0e6', 'r'); text(c, Math.round(r.vx * 0.3) + ' KM/T', 634, 32, 1, r.vx > 400 ? '#ffd45a' : '#fff', 'r');
      // Framdrift (midtre trygge sone: sidene er dekte av knappane)
      const px0 = 135, pw = 250; R(c, '#0b1f3a', px0 - 1, 346, pw + 2, 6); R(c, '#e8f4ff', px0, 348, pw, 2); for (const cp of T.cps) R(c, '#ffd45a', px0 + pw * cp / T.len - 1, 344, 2, 10);
      const mk = (x, col, h = 8) => R(c, col, px0 + pw * clamp(x / T.len, 0, 1) - 2, 344, 4, h); if (sess.rival) mk(sess.rival.x, sess.rivalDef.c); if (sess.ghostPose) mk(sess.ghostPose.x, '#ffffff'); mk(r.x, '#ff8a1f', 10); text(c, 'MÅL', px0 + pw + 4, 344, 1, '#fff');
      // Rampage-måler
      const mx = 135, mw = 250; R(c, '#0b1f3a', mx - 1, 330, mw + 2, 10); R(c, r.rampT > 0 ? (r.gangRamp ? '#ff6bd6' : '#ff3b30') : r.meter >= 100 ? (((this.time * 6) | 0) % 2 ? '#ffd45a' : '#ff8a1f') : '#ff8a1f', mx, 331, Math.round(mw * r.meter / 100), 8);
      text(c, r.rampT > 0 ? (r.gangRamp ? 'GJENG-RAMPAGE ' : 'RAMPAGE ') + r.rampT.toFixed(1) : r.meter >= 100 ? 'RAMPAGE KLAR!' : 'RAMPAGE', 260, 321, 1, r.meter >= 100 ? '#ffd45a' : '#fff', 'c');
      let y = 66; if (r.shades > 0) { text(c, 'BRILLER ' + r.shades.toFixed(0), 6, y, 1, '#ffd45a'); y += 10; } if (r.wax > 0) { text(c, 'VOKS ' + r.wax.toFixed(0), 6, y, 1, '#ffd45a'); y += 10; }
      if (T.chase && r.groomerX != null) { const gap = Math.max(0, r.x - r.groomerX); text(c, 'TRAKKEMASKINA ' + Math.round(gap / 10) + ' M', 6, y, 1, gap < 150 ? '#ff3b30' : '#ffffff'); }
      if (sess.rival) { const d = (r.x - sess.rival.x) / 10; text(c, sess.rivalDef.n.toUpperCase() + (d >= 0 ? ' -' : ' +') + Math.abs(Math.round(d)) + ' M', 634, 44, 1, sess.rivalDef.c === '#1b1b22' ? '#bcd0e6' : sess.rivalDef.c, 'r'); }
      if (r.stun > 0) text(c, 'AU!', 320, 120, 2, '#ff6b5a', 'c');
      // Bomb Hill: fartsmålar og bomb-sone
      if (def.bomb) { const bx0 = 140, bw = 240, f = clamp(r.vx / K.VHARD, 0, 1); R(c, '#0b1f3a', bx0 - 1, 300, bw + 2, 12); R(c, r.vx >= def.bombV ? '#ff3b30' : '#9fb7d6', bx0, 301, Math.round(bw * f), 10); R(c, '#ffd45a', bx0 + Math.round(bw * def.bombV / K.VHARD), 298, 2, 16); text(c, 'BOMB-SONE ' + r.bombT.toFixed(1) + ' / 10 S', 260, 289, 1, r.bombT > 0 ? '#ff3b30' : '#fff', 'c'); }
      // Luftmålar, landingsguide, triks-rekkje
      if (r.air) {
        const ar = airRemain(r), mt = moveTime(r), ok = mt <= ar.t - 0.08, bx2 = 230, bw2 = 180; R(c, '#0b1f3a', bx2 - 1, 62, bw2 + 2, 10); R(c, '#9fe870', bx2, 63, Math.round(bw2 * clamp(ar.t / 2.5, 0, 1)), 8);
        let acc = 0; for (let i = r.mvI; i < r.mv.length; i++) { const m = r.mv[i], w = Math.round(bw2 * (m.dur - m.t) / 2.5); R(c, ok ? '#ffd45a' : '#ff3b30', bx2 + Math.round(bw2 * acc / 2.5), 64, Math.max(1, w - 1), 6); acc += m.dur - m.t; }
        text(c, 'LUFT ' + ar.t.toFixed(1) + ' S', 320, 74, 1, '#fff', 'c');
        if (this.set.guide !== false && r.diff.guide) { const lx = Math.round(ar.x - this.camX), ly = Math.round(ar.y - this.camY + laneOff(r.lp)); const bl = ((this.time * 6) | 0) % 2; R(c, bl ? '#ffffff' : '#9fe870', lx - 4, ly - 1, 9, 2); R(c, bl ? '#ffffff' : '#9fe870', lx - 1, ly - 4, 2, 9); }
      }
      if ((r.air || r.grind) && (r.mv.length || r.grabbed)) text(c, (r.mv.map((m) => MOVE_NAMES[m.k]).join(' + ') + (r.grabbed ? (r.mv.length ? ' + ' : '') + 'GRAB' : '')), 320, 86, 1, '#ffd45a', 'c');
      if (r.grind) { const g = r.grind, bx3 = 150, bw3 = 220; R(c, '#0b1f3a', bx3 - 1, 300, bw3 + 2, 12); R(c, '#2a4a3a', bx3 + Math.round(bw3 * 0.35), 301, Math.round(bw3 * 0.3), 10); const bb = clamp(g.b, -1, 1); R(c, Math.abs(bb) > 0.7 ? '#ff3b30' : Math.abs(bb) > 0.3 ? '#ffd45a' : '#9fe870', bx3 + Math.round(bw3 * (0.5 + bb / 2)) - 3, 298, 6, 16); text(c, 'BALANSE ' + (g.streak ? '(' + g.streak + ')' : '') + '  ' + g.t.toFixed(1) + ' S', 260, 287, 1, '#fff', 'c'); }
      void ST;
    }
    drawFx(dt) {
      const c = this.c;
      for (const p of this.parts) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; }
      this.parts = this.parts.filter((p) => p.l > 0); for (const p of this.parts) { c.globalAlpha = clamp(p.l / p.m, 0, 1); c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } c.globalAlpha = 1;
      for (const f of this.fx) { f.t += dt; f.y -= 18 * dt; } this.fx = this.fx.filter((f) => f.t < f.life); for (const f of this.fx) { c.globalAlpha = clamp(1.6 - f.t / f.life * 1.6, 0, 1); text(c, f.str, f.x, f.y, f.sc, f.col, 'c'); } c.globalAlpha = 1;
      for (const s of this.shouts) s.t += dt; this.shouts = this.shouts.filter((s) => s.t < s.life);
      this.shouts.forEach((s, i) => { const k = s.t / s.life, sc = k < 0.12 ? s.sc + 1 : s.sc; c.globalAlpha = clamp(2 - k * 2, 0, 1); text(c, s.str, 320, 112 + i * 26 - (k * 12), sc, s.col, 'c'); }); c.globalAlpha = 1;
      if (this.bubble) { const b = this.bubble; b.t += dt; if (b.t > b.life) this.bubble = null; else { const sc = b.str.length <= 34 ? 2 : 1, w = b.str.length * 6 * sc + 14, x = 320 - w / 2, y = 38; R(c, '#f4f8fb', x, y, w, 7 * sc + 10); R(c, b.col || '#0b3c5d', x, y + 7 * sc + 9, w, 2); text(c, b.str, 320, y + 5, sc, '#0b3c5d', 'c', null); } }
    }

  ridge(tab, off, base, amp, col, step = 4) { const c = this.c, n = tab.length; c.fillStyle = col; c.beginPath(); c.moveTo(-this.ex, H + 200); for (let sx = -this.ex; sx <= W + this.ex; sx += step) { const i = Math.floor((sx + off) / step) % n, y = Math.round(base - tab[(i + n) % n] * amp); c.lineTo(sx, y); c.lineTo(sx + step, y); } c.lineTo(W + this.ex + step, H + 200); c.closePath(); c.fill(); }
  trees(off, base, col, dens, hmax, P, birch, gnd) {
    const c = this.c; if (gnd) R(c, gnd, -this.ex, base, W + 2 * this.ex, H - base + 200); if (!birch) { c.fillStyle = col; c.beginPath(); }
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
    const c = this.c, n = Math.floor(this.snow.length * (wth.k || 0.5)); c.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) { const s = this.snow[i]; s.y += s.v * 0.016 * 1; s.x -= (vx * 0.35 + (wth.wind ? 120 : 20)) * 0.016 * s.d; if (s.y > H) { s.y = -2; s.x = (s.x + 53) % W; } if (s.x < 0) s.x += W; c.globalAlpha = 0.9; c.fillRect(Math.round(s.x), Math.round(s.y), s.d > 1 ? 2 : 1, s.d > 1 ? 2 : 1); } c.globalAlpha = 1;
  }
  speedLines(vx, ramp) { const c = this.c, n = ramp ? 14 : 7; c.globalAlpha = ramp ? 0.55 : 0.28; for (let i = 0; i < n; i++) { const y = (i * 53 + this.time * 220) % H, x = (i * 97 - this.time * (500 + i * 50)) % (W + 80); R(c, ramp ? '#ffd45a' : '#ffffff', ((x % (W + 80)) + W + 80) % (W + 80) - 40, y, 30 + i % 3 * 12, 1); } c.globalAlpha = 1; }
  // ---------- Motbakke ----------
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
    S.skier(c, { x: sxp, y: syp, ang, out: this.outfit, face: this.face, tuck: false, pole: stroke * pl, sc: 1.8 });
    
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
      const ah = b.air ? Math.sin(((t - b.airStart) / 0.56) * 3.14159) * 64 : 0; S.skier(c, { x: 120, y: 262 - ah, ang: 0, out: this.outfit, face: this.face, air: b.air, pole: t * 8, sc: 1.6 });
      const bp = (t % 0.82) / 0.82; disc(c, '#ffd45a', 320, 60, 6 + (1 - bp) * 6); text(c, 'TRYKK I TAKT – HOPP OVER TÅRNA', 320, 30, 1, '#fff', 'c');
    } else {
      for (const it of b.items) { const x = xAt(it); if (x < -20 || x > W + 20 || it.got) continue; const y = Y[it.lane]; if (b.bk === 'lunsj') { if (it.k === 'stein') S.rock(c, x, y, 16, 10); else S.lunsj(c, x, y, t); } else { disc(c, '#ffffff', x, y - 10, 12); text(c, it.k, x, y - 14, 2, '#1e6fa8', 'c', null); } }
      const y = lerp(Y[Math.floor(b.lp)], Y[Math.min(2, Math.ceil(b.lp))], b.lp % 1); S.skier(c, { x: 120, y: y + 0, ang: 0, out: this.outfit, face: this.face, pole: t * 9, sc: 1.6 });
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
  settings(s, prog, hasSelfie, installable) {
    const tg = (k, label) => btn('toggle', `<span>${label}</span><b>${s[k] ? 'PÅ' : 'AV'}</b>`, s[k] ? '' : 'sec', `data-key="${k}" aria-pressed="${s[k] ? 'true' : 'false'}"`);
    const mode = s.oneButton ? 'one' : s.ctl;
    const outs = OUTFITS.map((o) => `<button type="button" class="px sw ${prog.outfit === o.id ? 'on' : ''}" data-act="outfit" data-id="${o.id}" ${meets(o.need, prog) ? '' : 'disabled'} style="background:${o.c[0]};box-shadow:0 .25em 0 ${o.c[1]},0 0 0 .18em #0b1f3a" title="${esc(o.n)}" aria-label="${esc(o.n)}"></button>`).join('');
    const gears = GEAR.map((g) => `<button type="button" class="px ${prog.gear === g.id ? '' : 'sec'}" data-act="gear" data-id="${g.id}" ${meets(g.need, prog) ? '' : 'disabled'}>${esc(g.n)}</button>`).join('');
    const sl = (k, label) => `<label class="row slid"><span>${label}</span><input type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-slide="${k}" aria-label="${label}"></label>`;
    return `<h2>INNSTILLINGAR</h2><div class="cols"><div class="togs">${tg('music', 'Musikk')}${tg('sfx', 'Lydeffektar')}${tg('haptics', 'Haptikk')}${tg('reduceFx', 'Mindre blink/risting')}${tg('crt', 'CRT-filter')}${tg('ghost', 'Spøkelse')}${tg('guide', 'Vis lufttid og landingsguide')}${tg('left', 'Venstrehendt (speglar)')}${tg('slowmo', 'Slow-motion på Big Jump')}${tg('cb', 'Fargeblind-palett')}</div>
    <div><div class="row"><span>Kontroll</span><span>${ch('ctlmode', 'buttons', 'KNAPPAR', mode)}${ch('ctlmode', 'classic', 'KLASSISK', mode)}${ch('ctlmode', 'one', 'ÉIN-KNAPP', mode)}</span></div>
    <div class="row"><span>Knappestorleik</span><span>${ch('bsize', 'S', 'S', s.bsize)}${ch('bsize', 'M', 'M', s.bsize)}${ch('bsize', 'L', 'L', s.bsize)}</span></div>
    ${sl('bop', 'Knapp-gjennomsikt')}
    <div class="row"><span>Vanskegrad</span><span>${ch('diff', 'turist', 'TURIST', s.diff)}${ch('diff', 'lokal', 'LOKAL', s.diff)}${ch('diff', 'bumsar', 'BUMSAR', s.diff)}</span></div>
    <div class="row"><span>Prat</span><span>${ch('chat', 'full', 'FULL', s.chat)}${ch('chat', 'lite', 'LITE', s.chat)}${ch('chat', 'off', 'AV', s.chat)}</span></div>
    <div class="row"><span>Tekststorleik</span><span>${ch('tsize', 'S', 'S', s.tsize)}${ch('tsize', 'M', 'M', s.tsize)}${ch('tsize', 'L', 'L', s.tsize)}</span></div>
    ${sl('vMus', 'Musikk-volum')}${sl('vSfx', 'Effekt-volum')}${sl('vChat', 'Prat-volum')}
    <div class="row"><span>Kledning</span><span>${outs}</span></div><div class="row"><span>Utstyr</span><span>${gears}</span></div>
    <div class="row"><span>Spelarbilete (selfie, berre lokalt)</span><span><label class="px sec filebtn">VEL BILETE<input type="file" id="selfieFile" accept="image/*" hidden></label>${hasSelfie ? btn('clearSelfie', 'FJERN', 'sec') : ''}</span></div>
    <div class="row"><span>Framdrift (fil på eininga di)</span><span>${btn('exportData', 'EKSPORT', 'sec')}<label class="px sec filebtn">IMPORT<input type="file" id="importFile" accept="application/json,.json" hidden></label></span></div>
    ${installable ? `<div class="row"><span>Installer som app</span>${btn('install', 'INSTALLER')}</div>` : ''}
    <p class="note">${esc(SAFETY)}</p><p class="note">${NAMN.spel} · ${esc(NAMN.versjon)} · alt er laga i kode, bilete og lyd blir lagra berre på eininga di.</p>${btn('resetData', 'NULLSTILL ALT', 'sec')}</div></div><div class="foot">${btn('close', 'TILBAKE')}</div>`;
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
  pause() { return `<h2>PAUSE</h2><p class="note">${esc(SAFETY)}</p><div class="foot">${btn('resume', 'HALD FRAM')}${btn('quit', 'AVSLUTT ØKTA', 'sec')}</div>`; },
};
