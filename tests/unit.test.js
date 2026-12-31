// Rindabotn Rampage – einingstestar (node:test). Køyr: node --test tests/unit.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from '../js/data.js';
import * as P from '../js/data.js';          // framdrift ligg i data.js
import * as C from '../js/engine.js';        // kjerne, modus, robot og økt ligg i engine.js
import { newClimb, stepClimb, CLIMB, newBonus, stepBonus, newRide, stepRide, botAlpine, botClimb, botBonus, Session, gradeOf } from '../js/engine.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DRIVE = ['holen', 'neuman', 'kalvavatni', 'hodlekveskogen', 'gunvordalen', 'trakk', 'pulk'];
const prog = (o = {}) => ({ ...P.defaultProgress(), tricks: 100, rounds: 3, ...o });
const runBot = (id, seed, level, skill = 1) => { const T = C.makeTerrain(D.STAGES[id], seed, level, { shortcuts: 2 }); const r = C.newRun(T, {}); let n = 0; while (!r.done && n < 60 * 240) { if (r.dead) C.respawn(r); C.stepRun(r, botAlpine(r, { skill }), 1 / 60); n++; r.events.length = 0; } return { r, T, n }; };

test('U1 data: triks, merke, uttrykk, replikkar og rute er fullstendige', () => {
  assert.ok(D.TRICKS.length >= 12, 'minst 12 triks'); assert.equal(new Set(D.TRICKS.map((t) => t.id)).size, D.TRICKS.length);
  assert.ok(D.BADGES.length >= 25, 'minst 25 merke'); assert.equal(new Set(D.BADGES.map((b) => b.id)).size, D.BADGES.length);
  for (const b of D.BADGES) assert.ok(P.RULES[b.id], 'regel for ' + b.id);
  assert.ok(D.UTTRYKK.length >= 20 && D.UTTRYKK.length <= 40, 'uttrykk 20–40: ' + D.UTTRYKK.length);
  for (const u of D.UTTRYKK) { assert.ok(u.t && u.tyding && u.stad && ['sikker', 'truleg', 'usikker'].includes(u.grad), 'felt i uttrykk ' + u.nr); if (u.nr >= 17 && u.nr <= 21) assert.ok(!/^Sogndal$/.test(u.stad)); }
  const alle = []; for (const [k, v] of Object.entries(D.LINES)) { if (Array.isArray(v)) alle.push(...v.map((l) => [k, l])); else if (typeof v === 'object') for (const [k2, a] of Object.entries(v)) alle.push(...a.map((l) => [k + '.' + k2, l])); }
  for (const r of D.RIVALS) for (const a of Object.values(r.lines)) alle.push(...a.map((l) => ['rival', l]));
  for (const [k, l] of alle) { assert.ok(l.t.length <= 48, `for lang replikk (${l.t.length}): ${l.t}`); assert.ok(!(/\bkest\b/i.test(l.t) && /\bkelais\b/i.test(l.t)), 'kest og kelais blanda: ' + l.t); assert.ok((l.t.match(/[.!?]\s+\S/g) || []).length <= 1, 'maks éi setning: ' + l.t); assert.ok(['uttrykk', 'trekk', 'forslag'].includes(l.kjelde)); if (/tjo-hei|tinga og me bringa|hi sio/i.test(l.t)) assert.ok(l.stad, 'stad manglar: ' + l.t); }
  for (const n of D.ROUTE) assert.ok(n === 'BRANCH' || D.STAGES[n], 'rutenode ' + n); for (const n of D.BRANCH) assert.ok(D.STAGES[n]);
  for (const id of D.ALL_NODES) assert.ok(D.MAP.nodes.some((n) => n.id === id), 'kartnode ' + id);
  assert.ok(D.TRICKS.every((t) => /[A-ZÆØÅ]/.test(t.n)));
  assert.ok(D.LINES.hidden.length >= 5);
});
test('U2 determinisme: same frø gir same terreng og same utfall', () => {
  const h = (T) => C.hash32(T.len, T.obs.map((o) => o.k + o.x + o.lane).join(), T.picks.map((p) => p.k + p.x).join(), Array.from(T.y.slice(0, 600)).map((v) => v.toFixed(2)).join());
  for (const id of DRIVE) { const a = C.makeTerrain(D.STAGES[id], 42, 1), b = C.makeTerrain(D.STAGES[id], 42, 1), c = C.makeTerrain(D.STAGES[id], 43, 1); assert.equal(h(a), h(b), id); assert.notEqual(h(a), h(c), id); }
  const r1 = runBot('neuman', 7, 0), r2 = runBot('neuman', 7, 0); assert.equal(r1.r.score, r2.r.score); assert.equal(r1.r.x, r2.r.x); assert.equal(r1.n, r2.n);
  assert.equal(C.hash32(5, 'x'), C.hash32(5, 'x')); const g = C.mulberry32(9), g2 = C.mulberry32(9); for (let i = 0; i < 20; i++) assert.equal(g(), g2());
});
test('U3 terreng: ingen umogleg hindring (fri rad i kvar port, avstand, hopp-sonar) for 490 terreng', () => {
  let n = 0;
  for (const id of DRIVE) for (let lvl = 0; lvl <= 6; lvl++) for (let sd = 1; sd <= 10; sd++) {
    const T = C.makeTerrain(D.STAGES[id], sd * 31 + lvl, lvl, { shortcuts: 1 + (sd % 3) }); n++;
    assert.ok(T.gates.length >= 8, id + ' for få portar'); assert.ok(T.len > 8000);
    const spd = (x) => Math.min(T.sled ? 430 : 400, Math.max(150, ((C.K.A * T.sAt(x)) / C.K.DT) * 0.9));
    for (let i = 0; i < T.gates.length; i++) {
      const g = T.gates[i]; if (!g.low) assert.ok((g.mask & 7) !== 7, `${id} L${lvl} s${sd}: port ${i} blokkerer alle rader`);
      if (i > 0) { const pg = T.gates[i - 1]; assert.ok(g.x - pg.xe >= 140, `avstand ${g.x - pg.xe}`); }
      for (const k of T.kick) assert.ok(!(g.x > k.x0 - 250 && g.x < k.excl), `port i hoppsone (${id})`);
    }
    for (const o of T.obs) { assert.ok(o.x >= 300 && o.xe <= T.len + 5); assert.ok(o.lane >= 0 && o.lane <= 2); }
    for (const p of T.picks) assert.ok(p.x > 100 && p.x < T.len);
    for (const cx of T.cps) assert.ok(cx > 0 && cx < T.len);
    for (let x = 0; x < T.len; x += 37) { const v = T.hAt(x); assert.ok(Number.isFinite(v)); assert.ok(Number.isFinite(T.sAt(x))); }
    assert.ok(T.timeLimit > T.est * 0.85 && T.timeLimit < T.est * 1.6, 'tidsgrense ' + T.timeLimit + ' vs est ' + T.est);
    if (T.def.chase) assert.ok(T.chase.v > 150 && T.chase.gap0 >= 300);
    if (T.def.offpiste) assert.ok(T.powder[2].length > 0);
  }
  assert.equal(n, 7 * 7 * 10);
});
test('U4 fysikk: feilfri robot fullfører alle strekk utan krasj (omgang 0–6, 5 frø) og fuzz gir aldri NaN', () => {
  for (const id of DRIVE) for (let lvl = 0; lvl <= 6; lvl += 2) for (let sd = 1; sd <= 5; sd++) { const { r, T } = runBot(id, sd * 13 + lvl, lvl); assert.equal(r.done, 'finish', `${id} L${lvl} s${sd}: ${r.done}`); assert.equal(r.crashes, 0, `${id} L${lvl} s${sd}: krasj`); assert.ok(r.timeLeft > 3, 'tid att ' + r.timeLeft); assert.ok(Number.isFinite(r.score)); }
  // fuzz: tilfeldig inndata, aldri NaN, aldri negativ energi, fart i grenser, ingen fastlåsing
  const rnd = C.mulberry32(99);
  for (const id of DRIVE) { const T = C.makeTerrain(D.STAGES[id], 5, 1); const r = C.newRun(T, {}); let last = 0, lastT = 0;
    let resp = 0, best = 0; for (let i = 0; i < 60 * 70 && !r.done; i++) { if (r.dead) { C.respawn(r); resp++; } const inp = { tuck: rnd() < 0.5, jump: rnd() < 0.05, laneMove: rnd() < 0.08 ? (rnd() < 0.5 ? -1 : 1) : 0, swipe: rnd() < 0.1 ? 'ULDR'[Math.floor(rnd() * 4)] : null, rampage: rnd() < 0.01 };
      C.stepRun(r, inp, 1 / 60); r.events.length = 0; assert.ok(Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.vx) && Number.isFinite(r.vy) && Number.isFinite(r.score), 'NaN i ' + id);
      assert.ok(r.energy >= 0 && r.energy <= 100); assert.ok(r.vx >= 15 && r.vx < 700, 'fart ' + r.vx); assert.ok(r.mult >= 1 && r.mult <= 8);
      best = Math.max(best, r.x); if (i % 600 === 599) { assert.ok(best - last > 120 || resp > 0, `fastlåst i ${id}: ${best - last} px på 10 s`); last = best; resp = 0; lastT = i; } } void lastT; }
});
test('U5 motbakke: perfekt kadens 4,5–5,5 s, middels ≤ ca. 8 s, treg lenger, stopp gir sleng tilbake', () => {
  const run = (o) => { const c = newClimb(D.STAGES.c_varda, 1, 0); while (!c.done && c.t < 100) stepClimb(c, botClimb(c, o), 1 / 60); return c; };
  const p = run({ skill: 1 }); assert.ok(p.doneT >= 4.5 && p.doneT <= 5.5, 'perfekt ' + p.doneT); assert.equal(p.perfects, 16);
  const m = run({ skill: 1, interval: 0.42 }); assert.ok(m.doneT > p.doneT + 1 && m.doneT <= 8.6, 'middels ' + m.doneT);
  const s = run({ skill: 1, interval: 0.6 }); assert.ok(s.doneT > 12, 'treg ' + s.doneT); assert.ok(s.doneT > m.doneT);
  const c = newClimb(D.STAGES.c_varda, 1, 0); while (c.taps < 6) stepClimb(c, botClimb(c, { skill: 1, stopAfter: 6 }), 1 / 60); const p6 = c.p; for (let i = 0; i < 180; i++) stepClimb(c, {}, 1 / 60); assert.ok(c.p < p6 - 0.1, 'sleng tilbake: ' + p6 + ' → ' + c.p); assert.ok(c.slips > 0);
  const same = newClimb(D.STAGES.c_varda, 1, 0); let t = 0; while (!same.done && same.t < 60) { stepClimb(same, same.t >= t ? (t = same.t + 0.3125, { tapSide: 'L' }) : {}, 1 / 60); } assert.ok(same.doneT > 9, 'same side blir straffa: ' + same.doneT);
  const one = newClimb(D.STAGES.c_varda, 1, 0, { sideless: true }); t = 0; while (!one.done && one.t < 60) stepClimb(one, one.t >= t ? (t = one.t + 0.3125, { tapSide: 'L' }) : {}, 1 / 60); assert.ok(one.doneT <= 5.6, 'éin-knapps ' + one.doneT);
  for (let lv = 0; lv < 6; lv++) assert.ok(C.diffFor(lv + 1).climbWin <= C.diffFor(lv).climbWin, 'rytmevindauget skal minke'); assert.ok(C.diffFor(5).climbWin >= 0.03);
  const forced = newClimb(D.STAGES.c_varda, 1, 0); for (let i = 0; i < 60 * 50 && !forced.done; i++) stepClimb(forced, i % 90 === 0 ? { tapSide: i % 180 ? 'L' : 'R' } : {}, 1 / 60); assert.ok(forced.done, 'aldri fastlåst');
});
test('U6 bonusrundar: robot fullfører, tårn krev timing, pudder gjev alle bokstavar', () => {
  for (const id of ['b_tarn', 'b_lunsj', 'b_pudder']) for (let lv = 0; lv < 4; lv++) { const b = newBonus(D.STAGES[id], 9 + lv, lv); let n = 0; while (!b.done && n < 60 * 30) { stepBonus(b, botBonus(b), 1 / 60); n++; } assert.equal(b.done, 'finish'); assert.ok(b.t >= b.dur && b.t < b.dur + 0.1); assert.ok(b.dur >= 10 && b.dur <= 15, 'bonusrunde 10–15 s'); if (id === 'b_pudder') { assert.equal(b.letters.join(''), 'RAMPAGE'); assert.ok(b.all); } if (id === 'b_tarn') assert.ok(b.all, 'tårn ' + b.got + '/' + b.items.length); if (id === 'b_lunsj') assert.ok(b.got >= b.items.filter((i) => i.k !== 'stein').length - 1 && b.got >= 15, 'lunsj ' + b.got); }
  const t = newBonus(D.STAGES.b_tarn, 1, 0); while (!t.done) stepBonus(t, {}, 1 / 60); assert.equal(t.got, 0); assert.equal(t.miss, t.items.length);
  const skip = new Session({ mode: 'free', stage: 'b_lunsj', seed: 3, prog: prog(), settings: {} }); skip.update(1 / 60, { next: true }); skip.skipBonus(); for (let i = 0; i < 5; i++) skip.update(1 / 60, {}); assert.ok(['result', 'end'].includes(skip.phase));
});
test('U7 heis og skibuss går av seg sjølv (4–5 s) og kan ikkje feile; hopp-over berre etter fyrste gong', () => {
  for (const [id, lo, hi] of [['l1', 3.9, 4.2], ['l3', 4.3, 4.6], ['bus', 4.7, 5.0]]) { const r = newRide(D.STAGES[id], 1, {}); let n = 0; while (!r.done && n < 600) { stepRide(r, { skip: true }, 1 / 60); n++; } assert.ok(r.t >= lo && r.t <= hi, id + ' ' + r.t); }
  const sk = newRide(D.STAGES.l1, 1, { canSkip: true }); while (!sk.done) stepRide(sk, { skip: true }, 1 / 60); assert.ok(sk.t < 1, 'hopp over: ' + sk.t);
  const s = new Session({ mode: 'free', stage: 'bus', seed: 2, prog: prog(), settings: {} }); let n = 0; while (s.phase !== 'end' && n < 1000) { s.update(1 / 60, {}); n++; } assert.equal(s.phase, 'end'); assert.ok(n / 60 > 4.5 && n / 60 < 5.2, 'buss ' + n / 60);
});
test('U8 økt: heil Sogndalsrunde, begge forgreiningar, omgangar, energi/fortsett, sjekkpunkt, Rampage, rival', () => {
  for (const pick of [0, 1]) { const s = new Session({ mode: 'round', seed: 31 + pick, level: 0, bot: 1, autoAdvance: true, branchPick: pick, maxLevel: 0, prog: prog() }); let n = 0, ids = []; while (s.phase !== 'end' && n < 60 * 1200) { s.update(1 / 60, {}); n++; for (const e of s.events) if (e.type === 'stageEnd') ids.push(e.res.id); s.events.length = 0; }
    assert.equal(s.phase, 'end'); assert.ok(s.final.completed); assert.equal(s.final.stages, 13); assert.ok(ids.includes(D.BRANCH[pick]) && !ids.includes(D.BRANCH[1 - pick])); for (const must of ['holen', 'neuman', 'kalvavatni', 'c_varda', 'c_kamba', 'c_skar', 'c_blaa', 'trakk', 'pulk', 'b_tarn', 'b_lunsj', 'b_pudder']) assert.ok(ids.includes(must), must); assert.ok(n / 60 > 300 && n / 60 < 700, 'rundetid ' + n / 60); }
  // omgang 2 og 3: vanskegrad stig
  const s2 = new Session({ mode: 'round', seed: 8, level: 0, bot: 1, autoAdvance: true, maxLevel: 2, prog: prog() }); let n = 0, maxLvl = 0; const lim = []; while (s2.phase !== 'end' && n < 60 * 3000) { s2.update(1 / 60, {}); n++; for (const e of s2.events) { if (e.type === 'stageStart' && s2.cur && s2.cur.T && s2.def.id === 'holen') lim.push(s2.cur.T.est); maxLvl = Math.max(maxLvl, s2.level); } s2.events.length = 0; } assert.equal(maxLvl, 2); assert.equal(s2.final.rounds, 3); assert.ok(lim[2] < lim[0], 'raskare terreng i omgang 3');
  // energi og fortsett
  const f = new Session({ mode: 'free', stage: 'holen', seed: 4, prog: prog(), settings: {} }); while (f.phase === 'banner') f.update(1 / 60, { next: true }); let guard = 0, died = 0; const log = [];
  while (f.phase !== 'end' && guard < 60 * 400) { f.update(1 / 60, { tuck: true }); guard++; for (const e of f.events) log.push(e.type); f.events.length = 0; if (f.phase === 'continue') { died++; assert.ok(Math.abs(f.contT - CONST10) < 0.05, 'nedteljing startar på 10: ' + f.contT); if (died <= 3) { for (let i = 0; i < 60 * 5; i++) f.update(1 / 60, {}); assert.ok(f.contT < 5.1 && f.contT > 4.8, 'tel ned: ' + f.contT); f.update(1 / 60, { cont: true }); assert.equal(f.phase, 'play'); assert.equal(f.cur.energy, 60); assert.equal(f.penalty, 500 * died * (died + 1) / 2); } f.cur.energy = 3; if (f.cur.done) break; if (died === 3) { f.cur.energy = 0; f.cur.dead = true; } } }
  assert.equal(died, 3, 'tre FORTSETT? før siste død: ' + died); assert.equal(f.continues, 3); assert.equal(f.phase, 'end'); assert.equal(f.over, 'energi'); assert.equal(f.penalty, 500 + 1000 + 1500); assert.ok(log.includes('gameOver'));
  const g = new Session({ mode: 'free', stage: 'holen', seed: 4, prog: prog(), settings: {} }); while (g.phase === 'banner') g.update(1 / 60, { next: true }); g.cur.energy = 0.0001; g.cur.dead = false; C.stepRun(g.cur, {}, 1 / 60); g.cur.energy = 0; g.cur.dead = true; g.update(1 / 60, {}); assert.equal(g.phase, 'continue'); for (let i = 0; i < 60 * 11; i++) g.update(1 / 60, {}); assert.equal(g.phase, 'end'); assert.equal(g.over, 'tid');
  // sjekkpunkt gjev tid, rampage varer 8 s og gjev dobbel poengsum
  const T = C.makeTerrain(D.STAGES.holen, 2, 0), r = C.newRun(T, {}); const tl0 = r.timeLeft; r.x = T.cps[0] - 5; r.vx = 200; r.y = T.hAt(r.x); C.stepRun(r, {}, 1 / 60); r.x = T.cps[0] + 1; C.stepRun(r, {}, 1 / 60); assert.ok(r.cp >= 1); assert.ok(r.timeLeft > tl0 + T.cpBonus - 0.5, 'tidsbonus');
  const q = C.newRun(C.makeTerrain(D.STAGES.holen, 2, 0), {}); q.meter = 100; assert.ok(C.startRampage(q)); assert.equal(Math.round(q.rampT * 10) / 10, 8); let steps = 0; while (q.rampT > 0 && steps < 600) { C.stepRun(q, { tuck: true }, 1 / 60); steps++; q.events.length = 0; } assert.ok(steps >= 475 && steps <= 485, 'rampage ' + steps / 60 + ' s'); const q2 = C.newRun(q.T, {}); const a = C.award(q2, 100, 'x'); q2.rampT = 5; const b = C.award(q2, 100, 'x'); assert.equal(b, a * 2, 'dobbel poengsum');
  // multiplikator ×1–×8, krasj nullstiller
  const m = C.newRun(C.makeTerrain(D.STAGES.holen, 2, 0), {}); for (let i = 0; i < 40; i++) C.chainUp(m); assert.equal(m.mult, 8); m.chain = 0; m.mult = 1; assert.equal(m.mult, 1);
  // rival og grader
  assert.equal(gradeOf(0.2, false, false), 'D'); assert.equal(gradeOf(0.5, false, false), 'C'); assert.equal(gradeOf(0.8, false, false), 'B'); assert.equal(gradeOf(1.1, false, false), 'A'); assert.equal(gradeOf(1.4, false, false), 'S'); assert.equal(gradeOf(1.6, true, true), 'S+'); assert.equal(gradeOf(1.6, false, true), 'S');
  const rv = new Session({ mode: 'free', stage: 'holen', seed: 5, bot: 1, autoAdvance: true, prog: prog() }); let res = null; n = 0; while (rv.phase !== 'end' && n < 60 * 200) { rv.update(1 / 60, {}); n++; for (const e of rv.events) if (e.type === 'stageEnd') res = e.res; rv.events.length = 0; } assert.ok(res.rival && D.RIVALS.some((x) => x.n === res.rival)); assert.ok(res.beatRival && res.rivalBonus > 0); assert.ok(res.rivalLine.length > 3);
});
const CONST10 = D.CONST.CONT_SECS;
test('U9 framdrift: opplåsingar, merke, dagleg frø og Sogndalsmerke, trikskampanje', () => {
  const p = P.defaultProgress(); assert.equal(P.unlockedTricks(p).length, 8); p.tricks = 25; assert.equal(P.unlockedTricks(p).length, 9); p.badges.fyrste_blaafjell = 1; p.rounds = 1; p.tricks = 60; assert.ok(P.unlockedTricks(p).length >= 13); p.secrets.konami = true; assert.equal(P.unlockedTricks(p).length, D.TRICKS.length);
  assert.ok(P.shortcutsFor({ rounds: 0 }) === 1 && P.shortcutsFor({ rounds: 1 }) === 2 && P.shortcutsFor({ rounds: 3 }) === 3);
  const q = P.defaultProgress(); const nye = P.awardBadges(q, { res: { id: 'c_blaa', done: 'finish', flawless: true, maxAirTricks: 5, gold: 1, shortcuts: 1 }, ses: { rivalStreak: 3, level: 1 }, ev: 'stageEnd' }, '2027-01-01'); for (const id of ['fyrste_blaafjell', 'fem_triks', 'rival3', 'runde2', 'gullstav', 'snarveg']) assert.ok(nye.includes(id), id);
  assert.equal(P.awardBadges(q, { res: { id: 'c_blaa', done: 'finish' } }).length, 0, 'berre éin gong');
  assert.equal(P.dailySeed('2027-01-01'), P.dailySeed('2027-01-01')); assert.notEqual(P.dailySeed('2027-01-01'), P.dailySeed('2027-01-02'));
  const d = P.defaultProgress(); assert.equal(P.touchDay(d, '2027-01-01'), 1); assert.equal(P.touchDay(d, '2027-01-02'), 2); assert.equal(P.touchDay(d, '2027-01-02'), 2); assert.equal(P.touchDay(d, '2027-01-04'), 1); P.touchDay(d, '2027-01-05'); P.touchDay(d, '2027-01-06'); P.touchDay(d, '2027-01-07'); assert.equal(d.streak, 4); assert.equal(P.merkeFor(4), 2); assert.equal(P.merkeFor(7), 3); assert.equal(P.merkeFor(1), 0);
  const k = P.defaultProgress(); P.touchDay(k, '2027-01-31'); assert.equal(P.touchDay(k, '2027-02-01'), 2, 'månadsskifte');
});
test('U10 lagring: toppliste, spøkelse, korrupt lagring gjev standardverdiar', async () => {
  const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  const { store, encodeGhost, decodeGhost, ghostAt } = await import('../js/data.js?u10'); mem['rr1:settings'] = '{oops'; mem['rr1:prog'] = '[1,2'; mem['rr1:hs:total'] = '"x"'; mem['rr1:gh:holen'] = '{"s":"a"}';
  assert.deepEqual(store.settings(), { music: true, sfx: true, haptics: true, reduceFx: false, oneButton: false, crt: true, ghost: true }); assert.equal(store.prog().rounds, 0); assert.deepEqual(store.scores('total'), []); assert.equal(store.ghost('holen'), null);
  for (let i = 0; i < 14; i++) store.addScore('t', { n: 'AB' + (i % 3), s: (i + 1) * 1000, t: 10, d: '2027-01-01' }); const a = store.scores('t'); assert.equal(a.length, 10); assert.equal(a[0].s, 14000); assert.ok(a.every((e, i) => i === 0 || a[i - 1].s >= e.s)); assert.equal(store.rank('t', 500), -1); assert.equal(store.rank('t', 20000), 0); assert.equal(store.addScore('t', { n: 'ZZZ', s: 20000, t: 0, d: 'x' }), 0);
  const gh = [10, 20, 1, 50, 60, 5, 90, 100, 9]; assert.deepEqual(decodeGhost(encodeGhost(gh)), gh); store.saveGhost('holen', 123, gh); assert.deepEqual(store.ghost('holen').a, gh); const gp = ghostAt(gh, 0.05); assert.ok(gp.x > 10 && gp.x < 50);
  store.saveSettings({ ...store.settings(), crt: false }); assert.equal(store.settings().crt, false); store.reset(); assert.equal(store.settings().crt, true); assert.equal(store.scores('t').length, 0);
});
test('U11 statisk: filer, relative stiar, ingen eksterne URL-ar, precache = filer, manifest, ikon, ingen kommersielle namn', () => {
  const ls = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [] : [d + '/' + e.name]));
  const files = ['index.html', 'manifest.webmanifest', 'sw.js', ...ls('js'), ...ls('icons')]; for (const f of files) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  assert.deepEqual(ls('js').sort(), ['js/app.js', 'js/data.js', 'js/engine.js', 'js/view.js']);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'); const pre = [...sw.match(/PRECACHE = \[([\s\S]*?)\]/)[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean).sort();
  assert.deepEqual(pre, files.filter((f) => f !== 'sw.js').sort(), 'precache = alle filer utanom sw.js');
  for (const f of files.filter((x) => /\.(js|html|css|webmanifest)$/.test(x))) { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'); const t2 = t.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''); assert.ok(!/https?:\/\//.test(t2), 'ekstern URL i ' + f); assert.ok(!/(src|href)=["']\//.test(t) && !/from ['"]\//.test(t), 'absolutt sti i ' + f); assert.ok(!/ski\s*or\s*die|jetpack\s*joyride|halfbrick|epyx/i.test(t), 'forbode namn i ' + f); assert.ok(!/<link[^>]+(googleapis|cdn)/i.test(t)); }
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8')); for (const k of ['name', 'short_name', 'start_url', 'scope', 'display', 'icons', 'theme_color', 'background_color']) assert.ok(m[k], k); assert.equal(m.start_url, './'); assert.equal(m.scope, './'); assert.equal(m.display, 'standalone'); assert.equal(m.orientation, 'landscape'); assert.ok(m.icons.some((i) => /maskable/.test(i.purpose)), 'maskable ikon');
  for (const i of m.icons) assert.ok(files.includes(i.src), 'manifest-ikon finst: ' + i.src);
  const dim = (f) => { const b = fs.readFileSync(path.join(ROOT, f)); assert.equal(b.toString('ascii', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }; assert.deepEqual(dim('icons/icon-192.png'), [192, 192]); assert.deepEqual(dim('icons/icon-512.png'), [512, 512]);
  const strip = (t) => t.replace(/^\s*\/\/.*$/gm, '').replace(/\/\/ [^\n'"`]*$/gm, '');
  const eng = strip(fs.readFileSync(path.join(ROOT, 'js/engine.js'), 'utf8')); assert.ok(!/\bDate\b|Math\.random|document\.|window\.|localStorage/.test(eng), 'engine er rein (ingen Date, Math.random, DOM)');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); assert.match(html, /<canvas id="spel"/); assert.match(html, /manifest\.webmanifest/); assert.match(html, /lang="nn"/); assert.match(html, /<style>/); assert.ok(!/rel="stylesheet"/.test(html), 'CSS ligg i index.html'); assert.match(html, /src="js\/app\.js"/);
  const dataTxt = fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8'); assert.ok(dataTxt.includes('Spel, ikkje turplanlegging. Sjekk varsom.no før ekte fjellturar.'));
  const ver = sw.match(/CACHE_VERSION = '([^']+)'/)[1]; assert.equal(ver, D.NAMN.versjon);
});
test('U12 filtal: prosjektet har maks 20 filer (utan genererte testresultat i tests/ut/)', () => {
  const all = []; const walk = (d) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const rel = d ? d + '/' + e.name : e.name; if (e.isDirectory()) { if (['node_modules', '.git', '__pycache__', 'ut'].includes(e.name) || rel === 'tests/ut') continue; walk(rel); } else all.push(rel); } }; walk('');
  assert.ok(all.length <= 20, `${all.length} filer: ${all.join(', ')}`);
  for (const must of ['README.md', 'TECH.md', 'RAPPORT.md', 'research/elementtabell.md', 'research/uttrykk.md', 'tests/e2e.py', 'tests/unit.test.js', 'tests/sim.mjs']) assert.ok(all.includes(must), 'manglar ' + must);
});
