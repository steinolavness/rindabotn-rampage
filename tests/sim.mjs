// Rindabotn Rampage – fysikk- og balanse-simulering utan nettlesar. Køyrer mange automatiske økter og kontrollerer:
// ingen NaN, ingen fastlåsing, alle strekk kan fullførast, og vanskegraden stig utan å bli umogleg.
import { STAGES, ROUTE, BRANCH } from '../js/data.js';
import * as C from '../js/engine.js';
import { Session, newClimb, stepClimb, CLIMB, botClimb } from '../js/engine.js';
import { writeFileSync, mkdirSync } from 'node:fs';
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const N = +(arg.n || 200), LEVELS = (arg.levels || '0,1,2,3,4').split(',').map(Number), SKILL = arg.skill == null ? 1 : +arg.skill;
const out = { sessions: 0, stages: 0, fails: [], crashes: 0, timeouts: 0, nan: 0, stuck: 0, continues: 0, gameOvers: 0, byLevel: {}, minTimeLeft: 1e9, simSec: 0, branchCounts: { hodlekveskogen: 0, gunvordalen: 0 }, climbMax: 0 };
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const level = LEVELS[i % LEVELS.length], seed = (i * 2654435761 + 12345) >>> 0 || 1;
  const s = new Session({ mode: 'round', seed, level, bot: SKILL, autoAdvance: true, maxLevel: level, branchPick: i & 1, prog: { tricks: 100, rounds: 3, near: 0, gold: 3, badges: { fyrste_blaafjell: 1, runde1: 1, pulk_heil: 1, pudder_rampage: 1, perfekt_kadens: 1 }, secrets: { konami: true }, flags: {}, visited: {}, seen: {}, streak: 0, medals: {}, grades: {}, outfit: 'raud', gear: 'vanleg' } });
  let n = 0; const lv = out.byLevel[level] || (out.byLevel[level] = { runs: 0, stages: 0, finished: 0, crashes: 0, timeouts: 0, ratio: 0, ratioN: 0, minTL: 1e9, est: 0, estN: 0, gates: 0, gps: 0, spd: 0, tlr: 0 });
  lv.runs++; out.sessions++;
  try {
    while (s.phase !== 'end' && n < 60 * 60 * 40) {
      s.update(1 / 60, {}); n++;
      for (const e of s.events) { if (e.type === 'stageStart' && s.cur && s.cur.T && s.def.type !== 'climb') { const T = s.cur.T; lv.est += T.est; lv.estN++; lv.gates += T.gates.length; lv.gps += T.gates.length / T.est; lv.spd += T.len / T.est; lv.tlr += T.timeLimit / T.est; }
        if (e.type === 'stageEnd') { const r = e.res; lv.stages++; out.stages++; if (r.type === 'alpine' || r.type === 'sled') { lv.crashes += r.crashes; out.crashes += r.crashes; if (r.done === 'finish') lv.finished++; else { lv.timeouts++; out.timeouts++; out.fails.push({ seed, level, id: r.id, why: 'timeout' }); } lv.ratio += r.ratio; lv.ratioN++; const T = null; } else lv.finished++; if (BRANCH.includes(r.id)) out.branchCounts[r.id]++; }
        if (e.type === 'continueUsed') out.continues++; if (e.type === 'gameOver') { out.gameOvers++; out.fails.push({ seed, level, why: 'gameOver ' + s.over }); } }
      s.events.length = 0;
      if (s.cur && s.cur.T) { const r = s.cur; if (!Number.isFinite(r.x) || !Number.isFinite(r.y) || !Number.isFinite(r.vx) || !Number.isFinite(r.score)) { out.nan++; break; } out.minTimeLeft = Math.min(out.minTimeLeft, r.timeLeft); }
    }
  } catch (err) { out.nan++; out.fails.push({ seed, level, why: String(err) }); }
  if (s.phase !== 'end') { out.stuck++; out.fails.push({ seed, level, why: 'fastlaas ' + s.phase + ' ' + s.node }); }
  out.simSec += n / 60; out.stages += 0;
  if (s.final && s.final.stages < 13) out.fails.push({ seed, level, why: 'stages ' + s.final.stages });
}
// Klatring: rytmekrav
const cl = { perfect: null, slow: null, stop: null };
{ const c = newClimb(STAGES.c_varda, 1, 0); while (!c.done && c.t < 60) { stepClimb(c, botClimb(c, { skill: 1 }), 1 / 60); } cl.perfect = +c.doneT.toFixed(2); }
{ const c = newClimb(STAGES.c_varda, 1, 0); while (!c.done && c.t < 90) { stepClimb(c, botClimb(c, { skill: 1, interval: 0.42 }), 1 / 60); } cl.medium = +c.doneT.toFixed(2); }
{ const c = newClimb(STAGES.c_varda, 1, 0); while (!c.done && c.t < 120) { stepClimb(c, botClimb(c, { skill: 1, interval: 0.6 }), 1 / 60); } cl.slow = +c.doneT.toFixed(2); }
{ const c = newClimb(STAGES.c_varda, 1, 0); while (c.taps < 6) stepClimb(c, botClimb(c, { skill: 1, stopAfter: 6 }), 1 / 60); const p6 = c.p; for (let i = 0; i < 180; i++) stepClimb(c, {}, 1 / 60); cl.stop = { pEtterSeksTak: +p6.toFixed(3), pTreSekLenger: +c.p.toFixed(3), slepp: c.p < p6 }; }
out.climb = cl;
for (const lv of Object.values(out.byLevel)) { lv.avgEst = +(lv.est / Math.max(1, lv.estN)).toFixed(1); lv.gatesPerSec = +(lv.gps / Math.max(1, lv.estN)).toFixed(3); lv.avgSpeed = +(lv.spd / Math.max(1, lv.estN)).toFixed(1); lv.timeLimitRatio = +(lv.tlr / Math.max(1, lv.estN)).toFixed(3); lv.avgRatio = +(lv.ratio / Math.max(1, lv.ratioN)).toFixed(2); for (const k of ['est', 'estN', 'gates', 'gps', 'spd', 'tlr', 'ratio', 'ratioN', 'minTL']) delete lv[k]; }
// Vanskegrad: eigenskapar per omgang
out.diff = LEVELS.map((L) => { const D = C.diffFor(L); return { level: L, slope: +D.slope.toFixed(3), gap: +D.gap.toFixed(3), time: +D.time.toFixed(3), climbWin: +D.climbWin.toFixed(3), rival: +D.rival.toFixed(2), chase: +D.chase.toFixed(2), dens: +D.dens.toFixed(2) }; });
out.wallMs = Date.now() - t0; out.skill = SKILL; out.n = N;
console.log(JSON.stringify(out, null, 1));
const ok = out.nan === 0 && out.stuck === 0 && out.timeouts === 0 && out.gameOvers === 0 && out.fails.length === 0;
mkdirSync(new URL('./ut/', import.meta.url), { recursive: true }); writeFileSync(new URL('./ut/sim-resultat' + (arg.tag ? '-' + arg.tag : '') + '.json', import.meta.url), JSON.stringify(out, null, 1));
process.exit(ok ? 0 : 1);
