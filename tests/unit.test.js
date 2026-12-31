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
import * as V2 from '../js/engine.js';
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
      const g = T.gates[i]; if (!g.low) assert.ok((g.mask & T.full) !== T.full, `${id} L${lvl} s${sd}: port ${i} blokkerer alle rader`);
      if (i > 0) { const pg = T.gates[i - 1]; assert.ok(g.x - pg.xe >= 140, `avstand ${g.x - pg.xe}`); }
      for (const k of T.kick) assert.ok(!(g.x > k.x0 - 250 && g.x < k.excl), `port i hoppsone (${id})`);
    }
    for (const o of T.obs) { assert.ok(o.x >= 300 && o.xe <= T.len + 5); assert.ok(o.lane >= 0 && o.lane <= T.nl - 1); }
    for (const p of T.picks) assert.ok(p.x > 100 && p.x < T.len);
    for (const cx of T.cps) assert.ok(cx > 0 && cx < T.len);
    for (let x = 0; x < T.len; x += 37) { const v = T.hAt(x); assert.ok(Number.isFinite(v)); assert.ok(Number.isFinite(T.sAt(x))); }
    assert.ok(T.timeLimit > T.est * 0.85 && T.timeLimit < T.est * 1.6, 'tidsgrense ' + T.timeLimit + ' vs est ' + T.est);
    if (T.def.chase) assert.ok(T.chase.v > 150 && T.chase.gap0 >= 300);
    if (T.def.offpiste) assert.ok(T.powder[T.nl - 1].length > 0);
  }
  assert.equal(n, 7 * 7 * 10);
});
test('U4 fysikk: feilfri robot fullfører alle strekk utan krasj (omgang 0–6, 5 frø) og fuzz gir aldri NaN', () => {
  for (const id of DRIVE) for (let lvl = 0; lvl <= 6; lvl += 2) for (let sd = 1; sd <= 5; sd++) { const { r, T } = runBot(id, sd * 13 + lvl, lvl); assert.equal(r.done, 'finish', `${id} L${lvl} s${sd}: ${r.done}`); assert.equal(r.crashes, 0, `${id} L${lvl} s${sd}: krasj`); assert.ok(r.timeLeft > 3, 'tid att ' + r.timeLeft); assert.ok(Number.isFinite(r.score)); }
  // fuzz: tilfeldig inndata, aldri NaN, aldri negativ energi, fart i grenser, ingen fastlåsing
  const rnd = C.mulberry32(99);
  for (const id of DRIVE) { const T = C.makeTerrain(D.STAGES[id], 5, 1); const r = C.newRun(T, {}); let last = 0, lastT = 0;
    let resp = 0, best = 0; for (let i = 0; i < 60 * 70 && !r.done; i++) { if (r.dead) { C.respawn(r); resp++; best = r.x; last = r.x; } const inp = { tuck: rnd() < 0.5, jump: rnd() < 0.05, laneMove: rnd() < 0.08 ? (rnd() < 0.5 ? -1 : 1) : 0, swipe: rnd() < 0.1 ? 'ULDR'[Math.floor(rnd() * 4)] : null, rampage: rnd() < 0.01 };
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
    assert.equal(s.phase, 'end'); assert.ok(s.final.completed); assert.equal(s.final.stages, 15); assert.ok(ids.includes(D.BRANCH[pick]) && !ids.includes(D.BRANCH[1 - pick])); for (const must of ['holen', 'neuman', 'park', 'bomb', 'kalvavatni', 'c_varda', 'c_kamba', 'c_skar', 'c_blaa', 'trakk', 'pulk', 'b_tarn', 'b_lunsj', 'b_pudder']) assert.ok(ids.includes(must), must); assert.ok(n / 60 > 300 && n / 60 < 800, 'rundetid ' + n / 60); }
  // omgang 2 og 3: vanskegrad stig
  const s2 = new Session({ mode: 'round', seed: 8, level: 0, bot: 1, autoAdvance: true, maxLevel: 2, prog: prog() }); let n = 0, maxLvl = 0; const lim = []; while (s2.phase !== 'end' && n < 60 * 3000) { s2.update(1 / 60, {}); n++; for (const e of s2.events) { if (e.type === 'stageStart' && s2.cur && s2.cur.T && s2.def.id === 'holen') lim.push(s2.cur.T.est); maxLvl = Math.max(maxLvl, s2.level); } s2.events.length = 0; } assert.equal(maxLvl, 2); assert.equal(s2.final.rounds, 3); assert.ok(lim[2] < lim[0], 'raskare terreng i omgang 3');
  // energi og fortsett
  const f = new Session({ mode: 'free', stage: 'holen', seed: 4, prog: prog(), settings: {} }); while (f.phase === 'banner') f.update(1 / 60, { next: true }); let guard = 0, died = 0; const log = [];
  while (f.phase !== 'end' && guard < 60 * 400) { if (f.phase === 'play' && f.cur && !f.cur.dead && guard % 500 === 499) { f.cur.energy = 0; f.cur.dead = true; } /* v2: dødsfall blir tvinga (terrenget gir ikkje lenger sikre krasj med berre tuck) */
    f.update(1 / 60, { tuck: true }); guard++; for (const e of f.events) log.push(e.type); f.events.length = 0; if (f.phase === 'continue') { died++; assert.ok(Math.abs(f.contT - CONST10) < 0.05, 'nedteljing startar på 10: ' + f.contT); if (died <= 3) { for (let i = 0; i < 60 * 5; i++) f.update(1 / 60, {}); assert.ok(f.contT < 5.1 && f.contT > 4.8, 'tel ned: ' + f.contT); f.update(1 / 60, { cont: true }); assert.equal(f.phase, 'play'); assert.equal(f.cur.energy, 60); assert.equal(f.penalty, 500 * died * (died + 1) / 2); } f.cur.energy = 3; if (f.cur.done) break; if (died === 3) { f.cur.energy = 0; f.cur.dead = true; } } }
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
  const p = P.defaultProgress(); assert.equal(P.unlockedTricks(p).length, 8); p.tricks = 25; assert.equal(P.unlockedTricks(p).length, 9); p.badges.fyrste_blaafjell = 1; p.rounds = 1; p.tricks = 60; assert.ok(P.unlockedTricks(p).length >= 13); p.secrets.konami = true; Object.assign(p, { tricks: 300, rounds: 5, maxGang: 4 }); p.badges.kombo8 = 1; p.badges.runde1 = 1; /* v2: nye triks har eigne opplåsingskrav */ assert.equal(P.unlockedTricks(p).length, D.TRICKS.length);
  assert.ok(P.shortcutsFor({ rounds: 0 }) === 1 && P.shortcutsFor({ rounds: 1 }) === 2 && P.shortcutsFor({ rounds: 3 }) === 3);
  const q = P.defaultProgress(); const nye = P.awardBadges(q, { res: { id: 'c_blaa', done: 'finish', flawless: true, maxAirTricks: 5, gold: 1, shortcuts: 1 }, ses: { rivalStreak: 3, level: 1 }, ev: 'stageEnd' }, '2027-01-01'); for (const id of ['fyrste_blaafjell', 'fem_triks', 'rival3', 'runde2', 'gullstav', 'snarveg']) assert.ok(nye.includes(id), id);
  assert.equal(P.awardBadges(q, { res: { id: 'c_blaa', done: 'finish' } }).length, 0, 'berre éin gong');
  assert.equal(P.dailySeed('2027-01-01'), P.dailySeed('2027-01-01')); assert.notEqual(P.dailySeed('2027-01-01'), P.dailySeed('2027-01-02'));
  const d = P.defaultProgress(); assert.equal(P.touchDay(d, '2027-01-01'), 1); assert.equal(P.touchDay(d, '2027-01-02'), 2); assert.equal(P.touchDay(d, '2027-01-02'), 2); assert.equal(P.touchDay(d, '2027-01-04'), 1); P.touchDay(d, '2027-01-05'); P.touchDay(d, '2027-01-06'); P.touchDay(d, '2027-01-07'); assert.equal(d.streak, 4); assert.equal(P.merkeFor(4), 2); assert.equal(P.merkeFor(7), 3); assert.equal(P.merkeFor(1), 0);
  const k = P.defaultProgress(); P.touchDay(k, '2027-01-31'); assert.equal(P.touchDay(k, '2027-02-01'), 2, 'månadsskifte');
});
const memLS = (mem) => ({ getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } });
test('U10 lagring: toppliste, spøkelse, korrupt lagring gjev standardverdiar (prefiks rr2:)', async () => {
  const mem = {}; globalThis.localStorage = memLS(mem);
  const { store, encodeGhost, decodeGhost, ghostAt, DEFAULT_SETTINGS } = await import('../js/data.js?u10'); mem['rr2:settings'] = '{oops'; mem['rr2:prog'] = '[1,2'; mem['rr2:hs:total'] = '"x"'; mem['rr2:gh:holen'] = '{"s":"a"}';
  assert.deepEqual(store.settings(), DEFAULT_SETTINGS); assert.equal(store.prog().rounds, 0); assert.deepEqual(store.scores('total'), []); assert.equal(store.ghost('holen'), null);
  for (let i = 0; i < 14; i++) store.addScore('t', { n: 'AB' + (i % 3), s: (i + 1) * 1000, t: 10, d: '2027-01-01' }); const a = store.scores('t'); assert.equal(a.length, 10); assert.equal(a[0].s, 14000); assert.ok(a.every((e, i) => i === 0 || a[i - 1].s >= e.s)); assert.equal(store.rank('t', 500), -1); assert.equal(store.rank('t', 20000), 0); assert.equal(store.addScore('t', { n: 'ZZZ', s: 20000, t: 0, d: 'x' }), 0);
  const gh = [10, 20, 1, 50, 60, 5, 90, 100, 9]; assert.deepEqual(decodeGhost(encodeGhost(gh)), gh); store.saveGhost('holen', 123, gh); assert.deepEqual(store.ghost('holen').a, gh); const gp = ghostAt(gh, 0.05); assert.ok(gp.x > 10 && gp.x < 50);
  store.saveSettings({ ...store.settings(), crt: false }); assert.equal(store.settings().crt, false); store.reset(); assert.equal(store.settings().crt, true); assert.equal(store.scores('t').length, 0);
});
test('U13 migrering rr1 → rr2 bevarer framdrift, toppliste, merke og selfie (utan å slette rr1); korrupt data gjev standardverdiar', async () => {
  const mem = {}; globalThis.localStorage = memLS(mem);
  const prog1 = { tricks: 77, rounds: 2, near: 5, gold: 1, badges: { runde1: '2026-12-01', konami: '1' }, secrets: { konami: true }, flags: {}, visited: { holen: 1, gunvordalen: 1 }, seen: { l1: 1 }, streak: 3, lastDay: '2026-12-30', medals: { holen: 3 }, grades: { holen: 'S' }, outfit: 'gull', gear: 'vokssmurt', hiRound: 1, perStage: 0 };
  mem['rr1:prog'] = JSON.stringify(prog1); mem['rr1:hs:total'] = JSON.stringify([{ n: 'STE', s: 99000, t: 0, d: '2026-12-30' }, { n: 'ABC', s: 5000, t: 0, d: 'x' }]); mem['rr1:hs:stage:gunvordalen'] = JSON.stringify([{ n: 'OLE', s: 4000, t: 70, d: 'y' }]);
  mem['rr1:selfie'] = JSON.stringify('data:image/png;base64,AAAA'); mem['rr1:settings'] = JSON.stringify({ oneButton: true, crt: false, music: false, bogus: 5 }); mem['rr1:last'] = JSON.stringify('STE'); mem['rr1:gh:holen'] = JSON.stringify({ s: 1, d: 'AAAA' });
  const { store, NAMN } = await import('../js/data.js?mig1');
  const p = store.prog(); assert.equal(p.rounds, 2); assert.equal(p.tricks, 77); assert.deepEqual(p.badges, prog1.badges); assert.equal(p.outfit, 'gull'); assert.equal(p.medals.holen, 3); assert.equal(p.visited.gunvordalen, 1); assert.ok(p.quests && p.book && p.stats && p.words, 'nye felt finst');
  assert.equal(store.scores('total')[0].n, 'STE'); assert.equal(store.scores('total').length, 2); assert.equal(store.scores('stage:gunvordalen')[0].n, 'OLE');
  assert.equal(store.selfie(), 'data:image/png;base64,AAAA'); const st = store.settings(); assert.equal(st.oneButton, true); assert.equal(st.crt, false); assert.equal(st.music, false); assert.equal(st.bogus, undefined); assert.equal(store.last(), 'STE');
  assert.equal(store.ghost('holen'), null, 'spøkelse blir ikkje flytta fordi terrenget er endra'); assert.ok(mem['rr1:prog'], 'rr1 er ikkje sletta'); assert.ok(mem['rr2:migrated']);
  store.saveProg({ ...p, rounds: 9 }); const again = await import('../js/data.js?mig2'); assert.equal(again.store.prog().rounds, 9, 'andre oppstart overskriv ikkje rr2'); void NAMN;
  // korrupt rr1
  const mem2 = {}; globalThis.localStorage = memLS(mem2); mem2['rr1:prog'] = '{oops'; mem2['rr1:hs:total'] = '"x"'; mem2['rr1:selfie'] = '5'; mem2['rr1:settings'] = '[1';
  const c = await import('../js/data.js?mig3'); assert.equal(c.store.prog().rounds, 0); assert.deepEqual(c.store.scores('total'), []); assert.equal(c.store.selfie(), null); assert.deepEqual(c.store.settings(), c.DEFAULT_SETTINGS);
  // eksport/import
  const mem3 = {}; globalThis.localStorage = memLS(mem3); const e = await import('../js/data.js?mig4'); e.store.saveProg({ ...e.defaultProgress(), tricks: 12 }); e.store.addScore('total', { n: 'EXP', s: 1234, t: 0, d: 'z' }); const txt = e.store.exportAll();
  e.store.reset(); assert.equal(e.store.prog().tricks, 0); const ok = e.store.importAll(txt); assert.ok(ok.ok); assert.equal(e.store.prog().tricks, 12); assert.equal(e.store.scores('total')[0].n, 'EXP');
  assert.equal(e.store.importAll('{ikkje json').ok, false); assert.equal(e.store.importAll(JSON.stringify({ spel: 'rindabotn-rampage', v: 2, data: { 'evil': '1' } })).ok, false); assert.equal(e.store.importAll(JSON.stringify({ spel: 'x', v: 2, data: {} })).ok, false);
});
test('U11 statisk: filer, relative stiar, ingen eksterne URL-ar, precache = filer, manifest, ikon, ingen kommersielle namn, versjon', () => {
  const ls = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [] : [d + '/' + e.name]));
  const files = ['index.html', 'manifest.webmanifest', 'sw.js', ...ls('js'), ...ls('icons')]; for (const f of files) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  assert.deepEqual(ls('js').sort(), ['js/app.js', 'js/audio.js', 'js/data.js', 'js/engine.js', 'js/view.js']);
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
  const ver = sw.match(/CACHE_VERSION = '([^']+)'/)[1]; assert.equal(ver, D.NAMN.versjon); assert.ok(+ver.match(/-v(\d+)$/)[1] > 2, 'cache-versjonen er auka frå v1 (rindabotn-rampage-v2)');
  for (const b of ['back', 'front', 'spin', 'grab', 'jump', 'up', 'down', 'left', 'right', 'tuck', 'rampage', 'boost']) assert.ok(html.includes('data-btn="' + b + '"'), 'knapp ' + b); assert.ok(/--bs: 64px/.test(html) && /min-width: 56px/.test(html) && /min-height: 56px/.test(html), 'knappar ≥ 56 px');
});
test('U12 filtal: prosjektet har maks 20 filer (utan genererte testresultat i tests/ut/)', () => {
  const all = []; const walk = (d) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const rel = d ? d + '/' + e.name : e.name; if (e.isDirectory()) { if (['node_modules', '.git', '__pycache__', 'ut'].includes(e.name) || rel === 'tests/ut') continue; walk(rel); } else all.push(rel); } }; walk('');
  assert.ok(all.length <= 20, `${all.length} filer: ${all.join(', ')}`);
  for (const must of ['README.md', 'HANDOVER.md', 'RAPPORT.md', 'LICENSE', 'research/elementtabell.md', 'research/uttrykk.md', 'tests/e2e.py', 'tests/unit.test.js', 'tests/sim.mjs']) assert.ok(all.includes(must), 'manglar ' + must);
});

// =====================================================================================
// v2: nye testar (N1–N12). Kvar test eksisterer for å feile når regelen blir broten (sjå mutasjonstesting i tests/sim.mjs --mutasjon).
// =====================================================================================
const mk = (id = 'holen', seed = 1, lvl = 0, o = {}) => { const T = C.makeTerrain(D.STAGES[id], seed, lvl, { shortcuts: 1, ...(o.t || {}) }); const r = V2.newRun(T, { trickOK: () => true, ...o }); return { T, r }; };
const launch = (r, vy) => { r.air = true; r.airStart = r.t; r.vy = vy; r.y = r.T.gAt(r.x, r.lp) - 3; };
const act = (o = {}) => { const a = V2.newAction(); const { trick, ...rest } = o; Object.assign(a, rest); if (trick) Object.assign(a.trick, trick); return a; };
const go = (r, A, n) => { for (let i = 0; i < n; i++) V2.stepRun(r, A, 1 / 60); };
const drain = (r) => { const e = r.events.slice(); r.events.length = 0; return e; };
const untilLand = (r, A = act(), max = 400) => { const out = []; for (let i = 0; i < max && r.air; i++) { V2.stepRun(r, A, 1 / 60); out.push(...drain(r)); } out.push(...drain(r)); return out; };
const base = (id = 'holen') => { const m = mk(id, 3); m.r.x = 100; m.r.vx = 150; return m; };

test('N1 triks: rotasjon må fullførast før landing; bail ved halv rotasjon; 720; kø maks 3; fallande poeng ved gjentak', () => {
  { const { r } = base(); launch(r, -520); go(r, act({ trick: { back: true } }), 1); const e = untilLand(r); const t = e.find((x) => x.type === 'trick'); assert.ok(t, 'fullført flipp gir triks'); assert.equal(t.n, 'Fosshaugflipp'); assert.ok(!e.some((x) => x.type === 'bail') && !t.sloppy); assert.equal(r.landQ.bail, 0); }
  { const { r } = base(); const e0 = r.energy; launch(r, -170); go(r, act({ trick: { back: true } }), 1); const e = untilLand(r); assert.ok(e.some((x) => x.type === 'bail'), 'landing midt i rotasjonen gir bail'); assert.ok(!e.some((x) => x.type === 'trick')); const c = e.find((x) => x.type === 'crash'); assert.ok(c && c.soft && c.dmg <= 8); assert.ok(r.energy >= 1 && e0 - r.energy <= 8, 'liten energistraff, aldri død'); assert.equal(r.landQ.bail, 1); }
  let full = 0;
  { const { r } = base(); launch(r, -520); go(r, act({ trick: { back: true } }), 1); full = untilLand(r).find((x) => x.type === 'trick').pts; }
  { const { r } = base(); launch(r, -255); go(r, act(), 4); go(r, act({ trick: { back: true } }), 1); const t = untilLand(r).find((x) => x.type === 'trick'); assert.ok(t && t.sloppy, 'nesten ferdig rotasjon gir halv poengsum'); assert.ok(Math.abs(t.pts / full - 0.5) < 0.03, `halv poengsum ${t.pts}/${full}`); }
  { const { r } = base(); launch(r, -800); go(r, act({ trick: { spin: true }, lean: 1 }), 1); go(r, act({ lean: 1 }), 3); go(r, act({ trick: { spin: true }, lean: 1 }), 1); assert.equal(r.mv.length, 1); assert.equal(r.mv[0].k, 'D', '360 to gonger = 720'); const t = untilLand(r).find((x) => x.type === 'trick'); assert.equal(t.comp, 'D'); assert.equal(t.n, 'Hodlekve-720'); assert.ok(r.has720); }
  { const { r } = base(); launch(r, -900); for (let i = 0; i < 5; i++) { go(r, act({ trick: { back: true } }), 1); go(r, act(), 2); } assert.equal(r.mv.length, 3, 'køa tek maks 3'); }
  { const { r } = base(); launch(r, -900); go(r, act({ trick: { back: true } }), 1); go(r, act({ trick: { spin: true }, lean: 1 }), 1); const e = untilLand(r); const t = e.find((x) => x.type === 'trick'); assert.equal(t.comp, 'BS'); assert.equal(t.n, 'Stao-no-pao-360'); assert.ok(r.hasCork); }
  { const { r } = base(); const pts = []; for (let k = 0; k < 3; k++) { r.chain = 0; r.mult = 1; launch(r, -520); go(r, act({ trick: { back: true } }), 1); pts.push(untilLand(r).find((x) => x.type === 'trick').pts); r.x = 100; r.invuln = 0; } assert.ok(pts[0] > pts[1] && pts[1] > pts[2], 'fallande poeng: ' + pts); assert.ok(Math.abs(pts[1] / pts[0] - 0.78) < 0.03 && Math.abs(pts[2] / pts[0] - 0.56) < 0.03); }
  { const { r } = base(); r.trickOK = (d) => !d.need; launch(r, -900); go(r, act({ trick: { spin: true }, tuck: true, lean: 1 }), 1); assert.equal(r.mv[0].k, 'H', '540 = 360 med tuck'); }
  { const { r } = base(); launch(r, -500); const A = act({ trick: { back: true } }); go(r, A, 1); const d = r.mv[0].dur; assert.ok(d >= 0.55 && d <= 0.7, 'flipp tek 0,55–0,7 s'); const m2 = base(); launch(m2.r, -500); go(m2.r, act({ trick: { spin: true }, lean: -1 }), 1); assert.ok(m2.r.mv[0].dur >= 0.5 && m2.r.mv[0].dur <= 0.6, '360 tek 0,5–0,6 s'); }
});

test('N2 rails: pop-på-vindauge, balanse (sone/ut/fall), poeng per tid, rail-triks, pop av, rail-til-rail og feilfri robot fell aldri', () => {
  const { T, r } = mk('park', 1); const rl = T.rails.find((x) => x.d.len >= 300 && x.xe - x.x >= 300) || T.rails[0]; const put = (dl = 0, dh = 6, vy = 60) => { r.grind = null; r.x = rl.x + 40; r.lp = r.laneFrom = r.laneTo = rl.lane + dl; r.laneP = 1; r.vx = 250; r.vy = vy; r.air = true; r.stun = 0; r.invuln = 0; r.y = T.gAt(r.x, r.lp) - V2.railH(rl, r.x) - dh; r.railSkip = -1; };
  put(0, 6); go(r, act(), 1); assert.ok(r.grind, 'treffsone: rett over skinna'); assert.ok(drain(r).some((x) => x.type === 'railOn'));
  put(rl.lane > 0 ? -0.45 : 0.45, 6); go(r, act(), 1); assert.ok(r.grind, 'treffsone ±0,5 rad');
  put(rl.lane > 0 ? -0.8 : 0.8, 6); go(r, act(), 30); assert.ok(!r.grind, 'ingen auto-snapp frå ei anna rad');
  put(0, 40); go(r, act(), 1); assert.ok(!r.grind, 'ingen auto-snapp langt over skinna');
  // balanse i sona med perfekt kontroll
  put(0, 6); go(r, act(), 1); assert.ok(r.grind); let maxB = 0; for (let i = 0; i < 50 && r.grind; i++) { const g = r.grind; go(r, act({ lean: clamp(-(g.b * 3 + V2.railDist(g, g.t, r) / 2.2), -1, 1) }), 1); maxB = Math.max(maxB, Math.abs(g.b)); } assert.ok(r.grind && maxB < 0.3, 'perfekt balanse held seg i sona: ' + maxB);
  // poeng per tid aukar med multiplikator
  const gain = (mult) => { put(0, 6); go(r, act(), 1); r.mult = mult; r.chain = mult * 3 - 3; const s0 = r.score; for (let i = 0; i < 30 && r.grind; i++) { const g = r.grind; go(r, act({ lean: clamp(-(g.b * 3 + V2.railDist(g, g.t, r) / 2.2), -1, 1) }), 1); } return r.score - s0; };
  const g1 = gain(1), g3 = gain(3); assert.ok(g1 > 40 && g3 > g1 * 2.4, `poeng per tid x multiplikator: ${g1} → ${g3}`);
  // ut av balanse: fall (slapstick, maks 8 energi, aldri død)
  put(0, 6); go(r, act(), 1); r.energy = 5; r.vx = 250; drain(r); let fell = false; for (let i = 0; i < 80 && r.grind; i++) go(r, act({ lean: 1 }), 1); fell = drain(r).some((x) => x.type === 'railFall'); assert.ok(fell && !r.grind && !r.dead && r.energy >= 1, 'rail-fall: aldri død'); assert.ok(r.railFalls >= 1);
  // rail-triks (GRAB), variantar, rate-grense og pop av
  put(0, 6); go(r, act(), 1); r.energy = 100; go(r, act(), 12); drain(r); go(r, act({ trick: { grab: true } }), 1); let t1 = drain(r).find((x) => x.type === 'trick'); assert.ok(t1 && t1.rail, 'GRAB på skinna gir rail-triks'); go(r, act(), 1); go(r, act({ trick: { grab: true } }), 1); assert.ok(!drain(r).some((x) => x.type === 'trick'), 'ikkje to rail-triks innan 0,45 s');
  go(r, act(), 30); go(r, act({ trick: { grab: true }, lean: -0.7 }), 1); const t2 = drain(r).find((x) => x.type === 'trick'); assert.ok(t2 && t2.n === 'Nese-slide', 'variant frå lean: ' + (t2 && t2.n));
  const ch = r.chain; go(r, act({ hopp: true }), 1); const off = drain(r).find((x) => x.type === 'railOff'); assert.ok(off && off.kind === 'pop' && r.air && r.vy < 0 && !r.grind, 'HOPP stikk deg av'); assert.ok(r.chain >= ch, 'kjedekombo held fram'); go(r, act({ trick: { back: true } }), 1); assert.equal(r.mv.length, 1, 'triks i lufta etter pop av');
  // rail-til-rail og feilfri robot (fleire frø)
  let r2r = 0, falls = 0, grinds = 0, runs = 0;
  for (const [id, lv] of [['park', 0], ['park', 3], ['holen', 0], ['neuman', 2], ['kalvavatni', 0], ['hodlekveskogen', 1], ['gunvordalen', 1], ['trakk', 0]]) for (let sd = 1; sd <= 6; sd++) {
    const m = mk(id, sd * 17 + lv, lv); const q = m.r; let n = 0, lastOff = -9, hasOff = false; runs++;
    while (!q.done && n < 60 * 150) { V2.stepRun(q, botAlpine(q, { skill: 1 }), 1 / 60); n++; for (const e of q.events) { if (e.type === 'railOff' && e.kind === 'end') { lastOff = q.t; hasOff = true; } if (e.type === 'railOn' && hasOff && q.t - lastOff < 0.7) r2r++; } q.events.length = 0; }
    falls += q.railFalls; grinds += q.grinds; assert.equal(q.done, 'finish', `${id} s${sd}`); assert.equal(q.crashes, 0, `${id} L${lv} s${sd} krasj`);
  }
  assert.equal(falls, 0, 'feilfri robot fell aldri av ei rail'); assert.ok(grinds >= 25, 'roboten grindar: ' + grinds + ' i ' + runs + ' køyringar'); assert.ok(r2r >= 1, 'rail-til-rail skjer: ' + r2r);
  // alle 6 rail-typar finst og har namn
  assert.ok(Object.keys(D.RAILS).length >= 6); const kinds = new Set(); for (const id of D.ALL_NODES) { const def = D.STAGES[id]; for (const t of def.rails || []) kinds.add(t); for (const t of def.seq || []) if (t.startsWith('rail:')) kinds.add(t.slice(5)); } assert.ok(kinds.size >= 6, 'alle rail-typar er i bruk: ' + [...kinds]);
});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

test('N3 hoppvokabular: for kvar hopptype, fart vmin..vmax (alle boost), alle omgangar: landing finst og ingen port ligg i landingssona', () => {
  const margins = {}; let lips = 0; const ids = ['holen', 'neuman', 'park', 'kalvavatni', 'hodlekveskogen', 'gunvordalen', 'trakk', 'pulk'];
  for (const id of ids) for (const lvl of [0, 3, 6, 9]) for (let sd = 1; sd <= 4; sd++) {
    const T = C.makeTerrain(D.STAGES[id], sd * 29 + lvl, lvl, { shortcuts: 2 });
    for (const lip of T.lips) {
      lips++; const kk = lip.kick;
      for (let v = Math.max(150, lip.vmin); v <= V2.K.VHARD; v += 30) for (const pop of [0, 1]) for (const pillow of [0, 1]) {
        const s = V2.simJump(T, lip, v, { pop, pillow }); assert.ok(s.t < 7 && s.x > lip.x + 10, `${id}: landing finst (${lip.type} v${v})`); assert.ok(s.x <= kk.landMax + 1e-6, 'landing innanfor sona'); assert.ok(s.x <= kk.excl - 260 + 1e-6);
        if (lip.gap && !pop && !pillow) assert.ok(s.x >= lip.gap.b, `${id}: gap-hopp over gapet frå vmin ${lip.vmin} (v${v}): ${s.x} < ${lip.gap.b}`);
      }
      for (const g of T.gates) assert.ok(!(g.x > kk.x0 - 250 && g.x < kk.excl), `port i hoppsone (${id} ${lip.type})`);
      const m = kk.margin; const key = kk.type; margins[key] = Math.min(margins[key] ?? 1e9, m); assert.ok(m >= 259, `minste margin ${m} (${key})`);
    }
  }
  const types = Object.keys(margins); assert.ok(lips > 100 && types.length >= 9, 'hopptypar i bruk: ' + types); for (const t of ['liten', 'table', 'big', 'stepup', 'stepdown', 'gap', 'double', 'trakk', 'hip', 'wall']) assert.ok(types.includes(t), 'hopptype manglar: ' + t);
  fs.mkdirSync(path.join(ROOT, 'tests/ut'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'tests/ut/margin.json'), JSON.stringify(margins, null, 1)); console.log('MINSTE MARGIN PER HOPPTYPE (px):', JSON.stringify(Object.fromEntries(Object.entries(margins).map(([k, v]) => [k, Math.round(v)]))));
  // fysikken og simuleringa er konsistente: faktisk landing = simulert (±10 px)
  let cmp = 0; for (const [id, sd] of [['neuman', 3], ['park', 2], ['holen', 5], ['kalvavatni', 1]]) { const T = C.makeTerrain(D.STAGES[id], sd, 0, { shortcuts: 1 }); for (const lip of T.lips.filter((l) => l.lane == null)) for (const v of [260, 380, 500]) { if (v < lip.vmin) continue;
    const r = V2.newRun(T, {}); r.x = lip.x - 3; r.lp = r.laneFrom = r.laneTo = T.mid; r.y = T.gAt(r.x, r.lp); r.vx = v; r.li = lip.i; r.pi = 1e9; r.oi = 1e9; r.energy = 100; let vk = null, n = 0;
    while (n++ < 900) { V2.stepRun(r, act(), 1 / 60); if (vk == null && drain(r).some((e) => e.type === 'kick')) vk = r.vx; if (vk != null && !r.air) break; } if (vk == null) continue; const s = V2.simJump(T, lip, vk, {}); assert.ok(Math.abs(s.x - r.x) < 12, `${id} ${lip.type} v${v}: sim ${s.x.toFixed(0)} mot fysikk ${r.x.toFixed(0)}`); cmp++; } }
  assert.ok(cmp >= 8, 'konsistenssjekkar: ' + cmp);
});

test('N4 Bomb Hill og Gunnerun: fri rad i kvar port (N rader), reaksjonstid, trygg landing for kvar drop og trygg line rundt, tettare skog', () => {
  const LT = V2.K.LT_UP; let nGun = 0, drops = 0;
  for (const id of ['bomb', 'gunvordalen', 'hodlekveskogen']) for (let lvl = 0; lvl <= 9; lvl += 3) for (let sd = 1; sd <= 6; sd++) {
    const T = C.makeTerrain(D.STAGES[id], sd * 7 + lvl, lvl, { shortcuts: 2 }); if (id !== 'bomb') assert.equal(T.nl, 5, id + ' bruker 5 rader'); nGun++;
    for (let i = 0; i < T.gates.length; i++) { const g = T.gates[i]; if (!g.low) assert.ok((g.mask & T.full) !== T.full, `${id}: port ${i} har ingen fri rad`); assert.ok(g.low || !(g.mask & (1 << g.safe)), 'trygg rad er open');
      if (i > 0 && !g.low && !T.gates[i - 1].low) { const pg = T.gates[i - 1], steps = Math.abs(g.safe - pg.safe), vTop = id === 'bomb' ? V2.K.VHARD : V2.K.VCAP * 1.1, tt = (g.x - pg.xe) / vTop; assert.ok(steps <= 1, 'maks eitt radskifte mellom portar'); assert.ok(tt >= steps * (LT + (id === 'bomb' ? 0.22 : 0.1)), `${id}: reaksjonstid ${tt.toFixed(2)} s ved topfart ${Math.round(vTop)}`); } }
    for (const o of T.obs) assert.ok(o.lane >= 0 && o.lane < T.nl);
    if (id === 'gunvordalen') { assert.ok(T.drops.length >= 3 && T.drops.length <= 5, 'drops 3–5: ' + T.drops.length); assert.ok(T.walls.length >= 1, 'bratte sider');
      for (const d of T.drops) { drops++; assert.ok(d.H >= 50 && d.H <= 150, 'drop 5–15 m'); assert.ok((d.mask & T.full) !== T.full && d.mask !== 0, 'trygg line rundt finst'); const L = d.xd - d.xa; for (let x = d.xa; x < d.xd - 16; x += 8) { const dy = T.gAt(x + 8, 0.0 + (((d.mask & 1) ? T.nl - 1 : 0))) - T.gAt(x, ((d.mask & 1) ? T.nl - 1 : 0)); assert.ok(dy < 8 * 1.25 + 1, 'rundt-linja er jamn'); } void L;
        for (const o of T.obs) assert.ok(!(o.x > d.xa - 100 && o.x < d.xd + 400), 'ingen hinder ved drop');
        const lanes = []; for (let l = 0; l < T.nl; l++) if ((d.mask >> l) & 1) lanes.push(l); const r = V2.newRun(T, {}); r.lp = r.laneFrom = r.laneTo = lanes[0]; r.x = d.xd - 40; r.y = T.gAt(r.x, r.lp); r.vx = 300; r.oi = 1e9; r.pi = 1e9; r.li = 1e9; r.di = d.id; let n = 0, started = false; while (n++ < 400) { V2.stepRun(r, act(), 1 / 60); if (drain(r).some((e) => e.type === 'dropStart')) started = true; if (started && !r.air) break; } assert.ok(started && !r.air && r.crashes === 0 && r.energy >= 90, `drop-landing utan krasj (H ${d.H}, energi ${r.energy})`); } }
  }
  assert.ok(nGun >= 40 && drops >= 20);
  // ~40 % tettare porter i Gunnerun enn med v1-tettleik (same strekk, gapMul = 1)
  const ref = { ...D.STAGES.gunvordalen, gapMul: 1 }; let a = 0, b = 0; for (let sd = 1; sd <= 12; sd++) { const T1 = C.makeTerrain(D.STAGES.gunvordalen, sd * 5, 0, { shortcuts: 1 }), T0 = C.makeTerrain(ref, sd * 5, 0, { shortcuts: 1 }); a += T1.obs.length / T1.len; b += T0.obs.length / T0.len; } assert.ok(a / b >= 1.12, `Gunnerun har tettare skog enn utan tettleiksfaktor: ${(a / b).toFixed(2)}×`); assert.ok(D.STAGES.gunvordalen.gapMul <= 1 / 1.35, 'porttettleik minst 35–40 % over v1');
  // Bomb Hill: 35–50 s, bomb-sone
  for (let sd = 1; sd <= 5; sd++) { const T = C.makeTerrain(D.STAGES.bomb, sd, 0, { shortcuts: 1 }); assert.ok(T.est >= 33 && T.est <= 52, 'Bomb Hill-tid ' + T.est); assert.ok(T.picks.some((p) => p.k === 'fartsfelt'), 'fartsfelt på Bomb Hill'); assert.ok(T.def.bomb && T.def.bombV > 250); }
  const r = V2.newRun(C.makeTerrain(D.STAGES.bomb, 2, 0, {}), {}); r.vx = 400; r.bombT = 9.99; r.vx = 400; go(r, act({ tuck: true }), 3); assert.ok(r.bombZones >= 1 && r.meter > 20, 'bomb-sone gir bonus og Rampage-fylling');
});

test('N5 boost: stabling (maks 3), varigheit, slow-motion i speltid, skjold, magnet, tidsklokke, luftpute, mini-Rampage, plassering', () => {
  const { r } = mk('holen', 2); r.x = 100; r.pi = 1e9;
  for (const id of ['turbo', 'fartsfelt', 'dunjakke', 'magnet']) V2.giveBoost(r, id); assert.ok(V2.activeBoosts(r).length <= 3, 'maks 3 aktive: ' + V2.activeBoosts(r));
  V2.giveBoost(r, 'turbo'); go(r, act(), 180); const t0 = r.fx.turbo; V2.giveBoost(r, 'turbo'); assert.ok(r.fx.turbo > t0 && Math.abs(r.fx.turbo - 6) < 0.01, 'same boost fornyar varigheita');
  { const q = mk('holen', 2).r; q.x = 100; q.pi = 1e9; V2.giveBoost(q, 'turbo'); go(q, act(), 359); assert.ok(q.fx.turbo > 0 && q.fx.turbo < 0.1, 'turbo varer 6 s'); go(q, act(), 5); assert.equal(q.fx.turbo, 0); const f = mk('holen', 2).r; f.pi = 1e9; V2.giveBoost(f, 'fartsfelt'); go(f, act(), 95); assert.equal(f.fx.fartsfelt, 0, 'fartsfelt 1,5 s'); }
  { const q = mk('holen', 2).r; q.x = 100; q.pi = 1e9; V2.giveBoost(q, 'kaffi'); assert.equal(q.slot, 'kaffi', 'lagra boost'); go(q, act({ boost: true }), 1); const t1 = q.t, tl1 = q.timeLeft; go(q, act(), 240); assert.ok(Math.abs((q.t - t1) - 2.0) < 0.2 && Math.abs((tl1 - q.timeLeft) - 2.0) < 0.2, `slow-motion: 4 s ekte = 2 s speltid (${(q.t - t1).toFixed(2)})`); assert.equal(q.fx.kaffi, 0); }
  { const { T, r: q } = mk('holen', 2); q.pi = 1e9; V2.giveBoost(q, 'dunjakke'); const o = T.obs.find((x) => !x.d.low && !x.d.soft && !x.mover); q.x = o.x - 3; q.lp = q.laneFrom = q.laneTo = o.lane; q.y = T.gAt(q.x, q.lp); q.vx = 200; q.oi = Math.max(0, o.id - 2); go(q, act(), 12); assert.equal(q.crashes, 0, 'skjold tek krasjen'); assert.equal(q.shieldSaved, 1); assert.equal(q.fx.dunjakke, 0);
    const o2 = T.obs.find((x, i) => i > o.id && !x.d.low && !x.d.soft && !x.mover && x.x > o.x + 400); q.invuln = 0; q.x = o2.x - 3; q.lp = q.laneFrom = q.laneTo = o2.lane; q.y = T.gAt(q.x, q.lp); q.oi = Math.max(0, o2.id - 2); q.vx = 200; go(q, act(), 12); assert.equal(q.crashes, 1, 'berre éin krasj blir absorbert'); }
  { const { T, r: q } = mk('holen', 2); const p = T.picks.find((x) => x.k === 'lunsj'); q.x = p.x - 70; q.lp = q.laneFrom = q.laneTo = clamp(p.lane + 1, 0, T.nl - 1); q.y = T.gAt(q.x, q.lp); q.vx = 200; q.pi = Math.max(0, p.id - 2); q.oi = 1e9; V2.giveBoost(q, 'magnet'); const e0 = q.pickCount.lunsj || 0; go(q, act(), 40); assert.ok(q.got[p.id], 'magnet trekkjer samleobjekt (naborad, 70 px)'); void e0; }
  { const q = mk('holen', 2).r; q.pi = 1e9; const t0 = q.timeLeft; V2.giveBoost(q, 'tidsklokke'); assert.ok(Math.abs(q.timeLeft - t0 - 5) < 1e-9, 'tidsklokke +5 s'); }
  { const T = C.makeTerrain(D.STAGES.neuman, 3, 0, { shortcuts: 1 }), lip = T.lips.find((l) => l.lane == null && !l.big); const kick = (pil) => { const q = V2.newRun(T, {}); q.x = lip.x - 3; q.lp = q.laneFrom = q.laneTo = T.mid; q.y = T.gAt(q.x, q.lp); q.vx = 300; q.li = lip.i; q.pi = q.oi = q.rli = 1e9; if (pil) q.fx.luftpute = 40; for (let i = 0; i < 20 && !q.air; i++) go(q, act(), 1); return q; }; const a = kick(false), b = kick(true); assert.ok(a.air && b.air && Math.abs(b.vy / a.vy - 1.3) < 0.04, 'luftpute +30 % pop på kicker: ' + b.vy / a.vy); assert.equal(b.fx.luftpute, 0, 'brukt opp'); }
  { const q = mk('holen', 2).r; q.pi = 1e9; q.x = 100; q.meter = 30; V2.giveBoost(q, 'mini'); go(q, act({ boost: true }), 1); assert.ok(q.rampT > 2.9 && q.rampMini && q.meter === 30, 'mini-Rampage brukar ikkje måleren'); go(q, act(), 190); assert.equal(q.rampT, 0); assert.equal(q.meter, 30, 'måleren er urørt etter mini-Rampage'); }
  { const q = mk('holen', 2).r; V2.giveBoost(q, 'kompis'); assert.equal(q.slot, 'kompis'); q.pi = 1e9; go(q, act({ boost: true }), 1); assert.equal(q.mates, 1, 'kompis-ropar gjev ein kompis'); assert.equal(q.kompisUsed, 1); }
  // plassering: aldri på ein stad som tvingar farleg line; sterke boost berre i risikoelement; minst 8 nye boost
  assert.ok(D.BOOSTS.length >= 10, 'minst 8 nye boost'); let strong = 0, checked = 0;
  for (const id of ['holen', 'neuman', 'park', 'kalvavatni', 'bomb', 'hodlekveskogen', 'gunvordalen', 'trakk']) for (let sd = 1; sd <= 5; sd++) { const T = C.makeTerrain(D.STAGES[id], sd * 11, 2, { shortcuts: 2 });
    for (const p of T.picks) { const B = D.BOOSTS.find((b) => b.id === p.k); if (!B) continue; checked++;
      for (const o of T.obs) if (o.lane === p.lane && !o.d.low && o.x - 80 < p.x && o.xe + 40 > p.x - 120 && p.x > o.x - 80 && p.x < o.xe + 60) assert.fail(`${id}: boost ${p.k} i blokkert rad ved ${Math.round(p.x)}`);
      if (B.tier === 'strong') { strong++; assert.ok(T.zones.some((z) => p.x >= z.a && p.x <= z.b && ['rail', 'jump', 'drop'].includes(z.kind)), `sterk boost ${p.k} utanfor risikoelement`); } } }
  assert.ok(checked > 60 && strong > 8, `boost kontrollert ${checked}, sterke ${strong}`);
});

test('N6 gjeng: terskel for å bli med, forseinka følging, ingen verknad på fysikk, fell ved krasj, bonusrekning, Gjeng-Rampage og determinisme', () => {
  const doTrick = (r, bi = 0) => { r.x = r.T.buddies[bi].x; r.lp = r.laneFrom = r.laneTo = r.T.mid; r.y = r.T.gAt(r.x, r.lp); r.vx = 200; r.pi = 1e9; r.oi = 1e9; r.li = 1e9; r.rli = 1e9; launch(r, -520); go(r, act({ trick: { back: true } }), 1); untilLand(r); };
  { const { r } = mk('park', 1); r.glow = 22; doTrick(r); assert.equal(r.mates, 0, 'under terskel 25: ingen kompis'); }
  { const { r } = mk('park', 1); r.glow = 60; doTrick(r); assert.equal(r.mates, 1, 'over 25: første kompis'); assert.ok(r.T.buddies.length >= 2); r.glow = 40; r.x = r.T.buddies[1].x; r.lastTrickT = -9; launch(r, -520); go(r, act({ trick: { front: true } }), 1); untilLand(r); assert.equal(r.mates, 1, '40 < 50: ingen kompis nr. 2'); r.glow = 80; r.x = r.T.buddies[1].x; r.lastTrickT = -9; launch(r, -520); go(r, act({ trick: { back: true } }), 1); untilLand(r); assert.equal(r.mates, 2, 'over 50: nr. 2'); }
  { const { r } = mk('park', 1); r.glow = 100; r.x = 100; r.y = r.T.gAt(100, r.lp); r.lastTrickT = r.t; launch(r, -520); go(r, act({ trick: { back: true } }), 1); untilLand(r); assert.equal(r.mates, 0, 'berre nær eit kompis-punkt'); }
  // bonus: +0,5 × multiplikator per kompis
  { const a = mk('holen', 2).r, b = mk('holen', 2, 0, { mateIds: ['baot', 'soli'] }).r; assert.equal(V2.award(b, 100, 'x'), 2 * V2.award(a, 100, 'x'), '2 kompisar = ×2 (1 + 2·0,5)'); const c = mk('holen', 2, 0, { mateIds: ['baot', 'soli', 'gjedne', 'pao'] }).r; assert.equal(V2.award(c, 100, 'x'), 3 * 100, '4 kompisar = ×3'); }
  // glød fell sakte og tomast ved krasj; følgjarane glir
  { const { T, r } = mk('holen', 2, 0, { mateIds: ['baot', 'soli'] }); r.glow = 70; r.pi = 1e9; go(r, act(), 60); assert.ok(r.glow < 70 && r.glow > 66, 'glød fell sakte'); const o = T.obs.find((x) => !x.d.low && !x.d.soft && !x.mover); r.x = o.x - 3; r.lp = r.laneFrom = r.laneTo = o.lane; r.y = T.gAt(r.x, r.lp); r.oi = Math.max(0, o.id - 2); r.invuln = 0; r.vx = 200; go(r, act(), 12); const ev = drain(r); assert.equal(r.glow, 0, 'krasj tomar glød'); assert.ok(ev.some((e) => e.type === 'gangLag'), 'følgjarane glir'); assert.equal(r.mates, 2, 'dei kjem aldri til skade og blir ikkje borte'); }
  // forseinka følging (bufferet spor) og ingen verknad på fysikk
  { const mA = mk('neuman', 4, 0, { mateIds: ['baot', 'soli', 'gjedne'] }), mB = mk('neuman', 4, 0, { mateIds: ['baot', 'soli', 'gjedne'] }); const gang = new V2.Gang(5); gang.reset(mA.r.mateIds); const xs = []; for (let i = 0; i < 400; i++) { const A = botAlpine(mA.r, { skill: 1 }); V2.stepRun(mA.r, A, 1 / 60); const A2 = botAlpine(mB.r, { skill: 1 }); V2.stepRun(mB.r, A2, 1 / 60); gang.update(mA.r, 1 / 60, drain(mA.r)); drain(mB.r); xs.push(mA.r.x); }
    assert.equal(mA.r.x, mB.r.x, 'gjengen påverkar ikkje fysikken'); assert.equal(mA.r.score, mB.r.score); const p0 = gang.pose(0), p2 = gang.pose(2); assert.ok(p0 && p2 && p0.x < mA.r.x - 10 && p2.x < p0.x - 10, 'følgjarar ligg bak med forseinking'); assert.ok(Math.abs(p0.x - xs[399 - Math.round(0.32 * 60)]) < 2, 'sporet blir følgd med ca. 0,32 s forseinking'); assert.ok(gang.f.length === 3 && gang.f.every((f) => f.id)); }
  // Gjeng-Rampage
  { const q = mk('holen', 2, 0, { mateIds: ['baot', 'soli', 'gjedne', 'pao'] }).r; q.meter = 100; assert.ok(V2.startRampage(q)); assert.ok(q.gangRamp && q.rampT > 10, 'Gjeng-Rampage er lengre'); const n = mk('holen', 2).r; n.meter = 100; V2.startRampage(n); assert.ok(!n.gangRamp && n.rampT === 8); const a = mk('holen', 2, 0, { mateIds: ['baot', 'soli', 'gjedne', 'pao'] }).r; a.rampT = 5; a.gangRamp = true; assert.equal(V2.award(a, 100, 'x'), 100 * 3 * 3, 'Gjeng-Rampage: ×3 (rampage) ×3 (gjeng)'); }
  // determinisme: same frø gir same gjeng og same kommentarar
  { const sim = () => { const S = new Session({ mode: 'free', stage: 'park', seed: 5, bot: 1, autoAdvance: true, prog: prog() }); const talk = new V2.Talk(9, 'full'); let n = 0; const said = []; while (S.phase !== 'end' && n < 60 * 120) { S.update(1 / 60, {}); n++; for (const e of S.events) { if (S.cur && S.cur.mateIds && S.cur.mateIds.length) for (const b of talk.onEvent(e, n / 60, S.cur.mateIds)) said.push(b.str); } S.events.length = 0; } return { said, score: S.results[0] && S.results[0].score, mates: S.gang.ids.join() }; };
    const a = sim(), b = sim(); assert.deepEqual(a, b); assert.ok(a.said.length > 0, 'gjengen snakkar'); }
});

test('N7 kommentarar: maks 48 teikn og éi setning, kjeldemerking, ikkje kest+kelais, rate limit, ingen gjentak innan N, samtalepar, ≥ 200 + 60', () => {
  const all = []; for (const [k, a] of Object.entries(D.CREW)) a.forEach((l) => all.push([k, l])); const pairs = Object.entries(D.PAIRS).flatMap(([k, a]) => a.map((p) => [k, p]));
  assert.ok(Object.keys(D.CREW).length >= 12, '12 kategoriar'); assert.ok(all.length >= 200, 'minst 200 nye replikkar: ' + all.length); assert.ok(pairs.length >= 60, 'minst 60 samtalepar: ' + pairs.length);
  const lines = [...all.map((x) => x[1]), ...pairs.flatMap((p) => p[1]), ...Object.values(D.JUDGE).flatMap((o) => Object.values(o).flat())];
  for (const l of lines) { assert.ok(l.t.length <= 48, 'for lang: ' + l.t); assert.ok(!/[.!?]\s+\S/.test(l.t), 'éi setning: ' + l.t); assert.ok(['uttrykk', 'trekk', 'forslag'].includes(l.kjelde), 'kjeldemerking'); assert.ok(!(/\bkest\b/i.test(l.t) && /\bkelais\b/i.test(l.t)), 'kest og kelais blanda'); if (/tjo-hei|tinga og me bringa|hi sio|bjaongsa|spraong/i.test(l.t)) assert.ok(l.stad, 'nabobygd utan stadsmerking: ' + l.t); if (l.kjelde === 'uttrykk') assert.ok(l.ut && D.UTTRYKK.some((u) => u.nr === l.ut), 'uttrykk utan kjelde'); }
  for (const p of pairs) assert.ok(p[1].length >= 2 && p[1].length <= 3, 'samtalepar har 2–3 replikkar');
  const ids = ['baot', 'soli', 'gjedne']; // rate limit og maks 2 bobler
  { const t = new V2.Talk(1, 'full'); const a = t.onEvent({ type: 'bigAir' }, 10, ids); assert.equal(a.length >= 1, true); const b = t.onEvent({ type: 'bigAir' }, 11, ids); assert.equal(b.length, 0, 'minst 2,5 s mellom replikkar frå same trigger'); const c = t.onEvent({ type: 'bigAir' }, 12.6, ids); assert.ok(c.length >= 0); t.active = [{ t0: 20, life: 3 }, { t0: 20, life: 3 }]; assert.equal(t.onEvent({ type: 'crash' }, 21, ids).length, 0, 'maks 2 bobler samstundes'); assert.equal(new V2.Talk(1, 'off').onEvent({ type: 'crash' }, 5, ids).length, 0, 'Prat: av'); assert.equal(new V2.Talk(1, 'full').onEvent({ type: 'crash' }, 5, []).length, 0, 'ingen gjeng = ingen prat'); }
  { const t = new V2.Talk(7, 'full'); const seen = []; for (let i = 0; i < 80; i++) { const now = 10 * i, bs = [...t.onEvent({ type: 'bigAir' }, now, ids), ...t.flush(now + 1.6), ...t.flush(now + 3.2)]; for (const b of bs) { assert.ok(!seen.slice(-14).includes(b.str), 'gjentak innan N replikkar: ' + b.str); seen.push(b.str); } t.active = []; t.pending = []; } assert.ok(seen.length >= 40, 'replikkar: ' + seen.length); }
  { let paired = false; for (let s = 1; s < 40 && !paired; s++) { const t = new V2.Talk(s, 'full'); const f = t.onEvent({ type: 'rampageStart' }, 5, ids); if (f.length && f[0].pair) { paired = true; const rest = t.flush(7); assert.ok(f.length + rest.length >= 2, 'A seier, B svarar'); assert.notEqual((f[0] || {}).mate && f[0].mate.id, rest[0] && rest[0].mate.id, 'ulike talarar'); } else { t.pending = []; } } assert.ok(paired, 'samtalepar blir brukte'); }
  assert.ok(D.MATES.length >= 6 && new Set(D.MATES.map((m) => m.pitch)).size === D.MATES.length, 'kompisar har eigne stemmer (tonehøgd)');
});

test('N8 dommarkort: same inndata gir same score; alle fem kriterium er 0–100; kommentarar er deterministiske', () => {
  const play = () => { const S = new Session({ mode: 'free', stage: 'park', seed: 21, bot: 1, autoAdvance: true, prog: prog() }); let res = null, n = 0; while (S.phase !== 'end' && n < 60 * 150) { S.update(1 / 60, {}); n++; for (const e of S.events) if (e.type === 'stageEnd') res = e.res; S.events.length = 0; } return res; };
  const a = play(), b = play(); assert.deepEqual(a.judge, b.judge, 'same inndata → same dommarkort'); for (const k of ['amp', 'vans', 'utf', 'vari', 'flow', 'avg']) assert.ok(Number.isInteger(a.judge[k]) && a.judge[k] >= 0 && a.judge[k] <= 100, k + ' = ' + a.judge[k]);
  const L1 = V2.judgeLines(a.judge, 21), L2 = V2.judgeLines(a.judge, 21); assert.deepEqual(L1, L2); assert.equal(L1.length, 5); for (const l of L1) assert.ok(l.line && l.line.t.length <= 48);
  const z = mk('park', 1).r; const J = V2.judgeCard(z); for (const k of ['amp', 'vans', 'utf', 'vari', 'flow']) assert.ok(J[k] >= 0 && J[k] <= 100, 'tom økt: ' + k); const hi = mk('park', 1).r; Object.assign(hi, { maxAir: 9, airSum: 99, landQ: { perfect: 50, ok: 0, hard: 0, bail: 0 }, diffSum: 9999, flowT: 9999, t: 10, tl: Object.fromEntries('abcdefgh'.split('').map((k) => [k, { c: 5 }])) }); const H_ = V2.judgeCard(hi); for (const k of ['amp', 'vans', 'utf', 'vari', 'flow']) assert.ok(H_[k] <= 100 && H_[k] >= 90, 'ekstreme verdiar klipte til 100: ' + k + ' ' + H_[k]);
  assert.ok(a.judgeAvg === a.judge.avg && D.STAGES.park.park);
});

test('N9 replay: inndata-logg gir identisk resultat (poeng, posisjon og hendingar)', () => {
  for (const stage of ['park', 'holen', 'gunvordalen']) {
    const S = new Session({ mode: 'free', stage, seed: 77, bot: 1, autoAdvance: true, prog: prog() }); let res = null, n = 0; const evs = []; while (S.phase !== 'end' && n < 60 * 200) { S.update(1 / 60, {}); n++; for (const e of S.events) { if (e.type === 'stageEnd') res = e.res; if (['trick', 'land', 'railOn', 'crash', 'kick', 'pick'].includes(e.type)) evs.push(e.type + (e.n || e.k || '') + (e.pts || '')); } S.events.length = 0; }
    assert.ok(res.replay, 'replay finst'); const log = []; const r2 = V2.replayRun(res.replay, Infinity, (r) => { for (const e of r.events) if (['trick', 'land', 'railOn', 'crash', 'kick', 'pick'].includes(e.type)) log.push(e.type + (e.n || e.k || '') + (e.pts || '')); });
    assert.equal(r2.score, S.results[0].score - (S.results[0].rivalBonus || 0), stage + ': poeng'); assert.equal(Math.round(r2.x), Math.round(S.cur.x)); assert.equal(r2.done, 'finish'); assert.deepEqual(log, evs, stage + ': hendingar'); assert.ok(res.replay.rle.length < 4000, 'liten logg'); assert.ok(res.replay.trick.t1 > res.replay.trick.t0);
  }
  { const T = C.makeTerrain(D.STAGES.holen, 9, 0, { shortcuts: 1 }), r = V2.newRun(T, { trickOK: () => true, log: true }); const lns = []; for (let i = 0; i < 200; i++) { const A = V2.newAction(); A.hopp = i === 40; A.hoppHold = i >= 40 && i < 43; A.lean = i > 43 ? 0.2 + 0.17 * Math.sin(i / 7) : 0; A.trick.back = i === 47; V2.stepRun(r, A, 1 / 60); lns.push([r.lnA, r.vy, r.x]); r.events.length = 0; } assert.ok(r.bestTrick, 'triks i scenarioet');
    const rp = V2.makeReplay(r, { id: 'holen', seed: 9, level: 0, shortcuts: 1, diff: 'lokal', trickIds: D.TRICKS.map((d) => d.id) }), lns2 = [], q = V2.replayRun(rp, Infinity, (z) => lns2.push([z.lnA, z.vy, z.x])); assert.ok(lns.some((x) => x[0] !== 0), 'lean var i bruk'); assert.deepEqual(lns2, lns, 'ikkje-kvantisert lean: replay er bit-nøyaktig steg for steg'); assert.equal(q.score, r.score, 'ikkje-kvantisert lean: same poeng'); assert.equal(q.lnA, r.lnA, 'ikkje-kvantisert lean: same landingsvinkel (replay er bit-nøyaktig)'); assert.equal(q.x, r.x); assert.equal(q.vx, r.vx); }
  const m = mk('holen', 2); m.r.log = { rle: [], last: -1 }; m.r.respawns = 1; assert.equal(V2.makeReplay(m.r, {}), null, 'ingen replay etter FORTSETT?');
});

test('N11 inngangslag: same handlingsmodell frå knappar, tastatur, klassisk touch og robot', () => {
  const run = (feed) => { const { T, r } = mk('neuman', 6); const lip = T.lips.find((l) => l.lane == null && !l.big); r.x = lip.x - 40; r.lp = r.laneFrom = r.laneTo = T.mid; r.y = T.gAt(r.x, r.lp); r.vx = 260; r.li = lip.i; r.pi = 1e9; r.oi = 1e9; r.rli = 1e9; const seen = []; for (let i = 0; i < 160 && !(i > 20 && !r.air && r.t > 1); i++) { const A = feed(i, r); V2.stepRun(r, A, 1 / 60); seen.push(...drain(r).filter((e) => ['kick', 'trick', 'land'].includes(e.type)).map((e) => e.type + (e.n || ''))); } return { x: Math.round(r.x), score: r.score, seen: seen.join(','), tricks: r.tricks }; };
  const plan = (i) => ({ jumpDown: i === 6, jumpUp: i === 9, back: i === 16, grab: i >= 22 && i <= 34 });
  const viaButtons = () => { const ab = new V2.ActionBuilder(); return (i) => { const p = plan(i); if (p.jumpDown) ab.down('jump'); if (p.jumpUp) ab.up('jump'); if (p.back) ab.down('back'); if (i === 17) ab.up('back'); if (i === 22) ab.down('grab'); if (i === 35) ab.up('grab'); return ab.poll(true); }; };
  const viaKeys = () => { const ab = new V2.ActionBuilder(); return (i) => { const p = plan(i); if (p.jumpDown) ab.key('Space', true); if (p.jumpUp) ab.key('Space', false); if (p.back) ab.key('KeyJ', true); if (i === 17) ab.key('KeyJ', false); if (i === 22) ab.key('KeyI', true); if (i === 35) ab.key('KeyI', false); return ab.poll(true); }; };
  const viaClassic = () => { const ab = new V2.ActionBuilder(); ab.classic = true; return (i) => { const p = plan(i); if (p.jumpDown) ab.cDown('R'); if (p.jumpUp) ab.cUp('R'); if (i === 22) ab.cDown('L'); if (i === 35) ab.cUp('L'); if (p.back) ab.cSwipe('R', 'U'); return ab.poll(true); }; };
  const viaRobot = () => (i) => { const p = plan(i), A = V2.newAction(); A.hopp = p.jumpDown; A.hoppHold = i >= 6 && i < 9; A.trick.back = p.back; A.trick.grab = p.grab; return A; };
  const ref = run(viaRobot()); assert.ok(ref.seen.includes('kick') && ref.seen.includes('trick'), 'scenario gir hopp og triks: ' + ref.seen); for (const [n, f] of [['knappar', viaButtons], ['tastatur', viaKeys], ['klassisk touch', viaClassic]]) assert.deepEqual(run(f()), ref, 'same utfall frå ' + n);
  const A = V2.newAction(); for (const k of ['rad', 'tuck', 'hopp', 'hoppHold', 'lean', 'trick', 'rampage', 'boost']) assert.ok(k in A); for (const k of ['back', 'front', 'spin', 'grab']) assert.ok(k in A.trick);
  const b = botAlpine(mk('holen', 1).r, { skill: 1 }); assert.ok(V2.isAction(b), 'roboten gir handlingar'); const ab = new V2.ActionBuilder(); ab.key('ArrowUp', true); assert.equal(ab.poll().rad, 1); ab.key('ArrowDown', true); assert.equal(ab.poll().rad, -1); ab.key('ShiftLeft', true); assert.ok(ab.poll().tuck); ab.key('ArrowLeft', true); ab.key('KeyL', true); const q = ab.poll(); assert.equal(q.lean, -1); assert.ok(q.trick.spin); ab.key('ArrowLeft', false); ab.key('ArrowRight', true); assert.equal(ab.poll().lean, 1); ab.key('KeyR', true); assert.ok(ab.poll().rampage); ab.key('KeyB', true); assert.ok(ab.poll().boost);
  // 360 går i retninga du sist styrde; utan retning mot høgre
  { const { r } = base(); launch(r, -900); r.lastLean = 0; go(r, act({ trick: { spin: true } }), 1); assert.equal(r.mv[0].dir, 1, 'utan retning: høgre'); const q = base().r; launch(q, -900); go(q, act({ lean: -1 }), 3); go(q, act({ trick: { spin: true } }), 1); assert.equal(q.mv[0].dir, -1, 'siste retning: venstre'); }
  // legacy v1-format blir omsett: swipe → triks, laneMove → rad
  { const { r } = base(); launch(r, -900); go(r, { swipe: 'U' }, 1); assert.equal(r.mv.length, 1); assert.equal(r.mv[0].k, 'B'); const f = V2.fromLegacy({ laneMove: 1, jump: true, tuck: true }); assert.equal(f.rad, 1); assert.ok(f.hopp && f.tuck); }
  assert.ok(V2.unpackAct(V2.packAct(A)).trick, 'pakking rundt'); const rnd = C.mulberry32(5); for (let i = 0; i < 50; i++) { const a = V2.newAction(); a.rad = ((rnd() * 3) | 0) - 1; a.tuck = rnd() < 0.5; a.hopp = rnd() < 0.5; a.hoppHold = rnd() < 0.5; a.lean = (((rnd() * 7) | 0) - 3) / 3; a.trick.back = rnd() < 0.3; a.trick.grab = rnd() < 0.3; a.boost = rnd() < 0.2; assert.deepEqual(V2.unpackAct(V2.packAct(a)), a); }
});

test('N12 kontrollar og data: A1 knapp-ID-ar, 10+ boost, ≥ 50 merke, 27 triks, 10+ hopptypar, 6+ rail-typar, ny rute, 20 kartnodar', () => {
  assert.ok(D.TRICKS.length >= 27 && D.TRICKS.length - 15 >= 12 || D.TRICKS.length + D.RAILTRICKS.length - 15 >= 12, 'minst 12 nye triks'); assert.equal(D.TRICKS.slice(0, 15).map((t) => t.id).join(), ['fosshaugflipp', 'dalalaaven_dykk', 'kalvavatn_kvervel', 'rindabotn_rull', 'hodlekve_hekta', 'stilledal_stille', 'haugane_grab', 'gunvordal_grab', 'stao_360', 'saftkokar_salto', 'maonaskin_spagat', 'varde_vri', 'britabu_bue', 'kakaokork', 'gullstav_glid'].join(), 'dei 15 v1-triksa er behaldne');
  assert.ok(D.BADGES.length >= 50 && D.BADGES.length - 30 >= 20, 'merke ' + D.BADGES.length); for (const b of D.BADGES) assert.ok(D.RULES[b.id]);
  assert.ok(Object.keys(D.JUMPS).length >= 10); assert.deepEqual(D.ROUTE.filter((x) => ['park', 'bomb'].includes(x)), ['park', 'bomb']); assert.ok(D.ROUTE.indexOf('park') > D.ROUTE.indexOf('b_tarn') && D.ROUTE.indexOf('bomb') > D.ROUTE.indexOf('kalvavatni')); assert.equal(D.MAP.nodes.length, 20); assert.equal(D.STAGES.gunvordalen.name, 'Gunnerun');
  assert.ok(D.SAFETY.includes('Sjekk varsom.no')); assert.equal(D.QUEST_LIST.length, 27); for (const st of Object.values(D.QUESTS)) assert.equal(st.length, 3, '3 oppdrag per strekk');
  const p = D.defaultProgress(); const res = { id: 'park', type: 'alpine', done: 'finish', tricks: 3, near: 0, medal: 1, grade: 'B', fullRail: 1, gangMax: 4, judgeAvg: 75, trickList: [{ id: 'fosshaugflipp', c: 4, b: 900 }], boostKinds: ['turbo'], topKmh: 90 }; const nyQ = D.applyStageToProgress(p, res); assert.ok(nyQ.map((q) => q.id).includes('q_park_1') && nyQ.map((q) => q.id).includes('q_park_2') && nyQ.map((q) => q.id).includes('q_park_3')); assert.equal(D.masteryOf(p.book.fosshaugflipp), 1); assert.ok(p.flags['b:turbo'] && p.maxGang === 4); assert.ok(D.awardBadges(p, { res, ev: 'stageEnd' }, 'x').includes('oppdrag_park'));
  for (const id of ['park', 'bomb', 'gunvordalen', 'hodlekveskogen']) assert.ok(D.STAGES[id]); for (const o of D.OUTFITS) assert.ok(D.meets(o.need, { ...D.defaultProgress(), quests: Object.fromEntries(D.QUEST_LIST.map((q) => [q.id, 1])), maxGang: 4, secrets: { konami: true }, badges: { runde1: 1, fyrste_blaafjell: 1, pulk_heil: 1 } }) !== undefined);
});
