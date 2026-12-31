// Rindabotn Rampage v2.1 – sim.mjs: simulering (robotøkter), terreng- og stresskontroll, kalibrering av karakter/par (S10) og mutasjonstesting.
// NB: sim.mjs følgde ikkje med v2-materialet; denne fila er skriven på nytt (sjå RAPPORT.md). Køyr:
//   node tests/sim.mjs --n=300            300 heile Sogndalsrunder (skill 1 / 0,6 / 0,2, omgang 1–10, vanskegrad Turist/Lokal/Bumsar) + 720 terreng + stress + verste-tilfelle-hopp
//   node tests/sim.mjs --s10              karakterfordeling per strekk og skill (n ≥ 20) + minste tid att for feilfri robot
//   node tests/sim.mjs --hash             berre hash av økt-resultata (poeng, posisjon, krasj) – brukt til å samanlikne mot v2-fysikken
//   node tests/sim.mjs --mutasjon         30 mutantar (20 frå v2 + 10 nye); kvar må gi minst éin raud test
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as D from '../js/data.js';
import * as C from '../js/engine.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.join(ROOT, 'tests/ut'); fs.mkdirSync(UT, { recursive: true });
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; }, has = (n) => process.argv.includes('--' + n);
const DRIVE = ['holen', 'neuman', 'park', 'kalvavatni', 'bomb', 'hodlekveskogen', 'gunvordalen', 'trakk', 'pulk'];
const prog = () => ({ ...D.defaultProgress(), tricks: 300, rounds: 5, maxGang: 4, secrets: { konami: true }, badges: { kombo8: 1, runde1: 1, fyrste_blaafjell: 1 } });
const DIFFS = ['turist', 'lokal', 'bumsar'];
const fmt = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : '–');
const median = (a) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

// ---------- 1) økter ----------
function session(i, skill, level, diff, branch, seed) {
  const S = new C.Session({ mode: 'round', seed, level, maxLevel: level, bot: skill, autoAdvance: true, branchPick: branch, diff, prog: prog() });
  let n = 0, left = [], speeds = 0, sv = 0, hash = 0; const res = [];
  while (S.phase !== 'end' && n < 60 * 1500) { S.update(1 / 60, {}); n++; for (const e of S.events) if (e.type === 'stageEnd') res.push(e.res); S.events.length = 0; if (S.cur && S.cur.vx != null && S.def && C.isDrive(S.def.type) && S.phase === 'play') { speeds += S.cur.vx; sv++; } }
  for (const r of res) { hash = C.hash32(hash, r.id, Math.round(r.score), Math.round(r.time * 100), r.crashes, r.done); if (C.isDrive(r.type) && skill === 1 && r.done === 'finish' && r.left != null) left.push(r.left); }
  return { i, skill, level, diff, branch, seed, steps: n, completed: !!(S.final && S.final.completed), over: S.over, stages: res.length, crashes: res.filter((r) => C.isDrive(r.type)).reduce((a, r) => a + (r.crashes || 0), 0), timeouts: res.filter((r) => r.done === 'timeout').length, speed: sv ? speeds / sv : 0, minLeft: left.length ? Math.min(...left) : null, secs: n / 60, hash, res: res.map((r) => ({ id: r.id, type: r.type, done: r.done, crashes: r.crashes, score: Math.round(r.score), time: r.time, left: r.left, grade: r.grade, ratio: r.ratio })) };
}
function runSessions(N) {
  const out = []; for (let i = 0; i < N; i++) { const skill = i % 300 < 150 ? 1 : i % 300 < 249 ? 0.6 : 0.2; out.push(session(i, skill, i % 10, DIFFS[i % 3], i % 2, 1000 + i * 7)); } return out;
}
// ---------- 2) terreng, verste-tilfelle-hopp, stress ----------
function terrainChecks() {
  let n = 0, bad = 0; for (const id of DRIVE) for (let lvl = 0; lvl < 10; lvl++) for (let sd = 1; sd <= 8; sd++) {
    const T = C.makeTerrain(D.STAGES[id], sd * 31 + lvl, lvl, { shortcuts: 1 + (sd % 3) }); n++;
    for (let i = 0; i < T.gates.length; i++) { const g = T.gates[i]; if (!g.low && (g.mask & T.full) === T.full) bad++; if (i > 0 && g.x - T.gates[i - 1].xe < 140) bad++; for (const k of T.kick) if (g.x > k.x0 - 250 && g.x < k.excl) bad++; }
    for (let x = 0; x < T.len; x += 41) if (!Number.isFinite(T.hAt(x))) bad++;
  } return { terreng: n, umogelege: bad };
}
function worstJumps() { let n = 0, bad = 0; for (const id of DRIVE) for (const lvl of [0, 3, 6, 9]) for (let sd = 1; sd <= 3; sd++) { const T = C.makeTerrain(D.STAGES[id], sd * 29 + lvl, lvl, { shortcuts: 2 }); for (const lip of T.lips) for (let v = Math.max(150, lip.vmin); v <= C.K.VHARD; v += 20) for (const pop of [0, 1]) for (const pillow of [0, 1]) { const s = C.simJump(T, lip, v, { pop, pillow }); n++; if (!(s.t < 7 && s.x <= lip.kick.landMax + 1e-6 && s.x <= lip.kick.excl - 260 + 1e-6)) bad++; } } return { hopp: n, utanfor_sona: bad }; }
function stress() {
  let runs = 0, fin = 0, crashes = 0, nan = 0; for (const id of DRIVE.filter((x) => x !== 'pulk')) for (const lvl of [0, 3, 6]) for (let sd = 1; sd <= 3; sd++) {
    const T = C.makeTerrain(D.STAGES[id], sd * 17 + lvl, lvl, { shortcuts: 2 }), r = C.newRun(T, { trickOK: () => true }); runs++; let n = 0;
    while (!r.done && n < 60 * 240) { if (r.dead) C.respawn(r); if (n % 120 === 0) { for (const b of ['turbo', 'fartsfelt', 'luftpute']) C.giveBoost(r, b); r.meter = 100; } C.stepRun(r, C.botAlpine(r, { skill: 1 }), 1 / 60); r.events.length = 0; n++; if (!Number.isFinite(r.x)) nan++; }
    if (r.done === 'finish') fin++; crashes += r.crashes;
  } return { kjoringar: runs, fullforte: fin, krasj: crashes, nan };
}
// ---------- 3) kalibrering S10 ----------
function s10(nPer = 24) {
  const out = {}; for (const id of DRIVE) { out[id] = {}; for (const skill of [1, 0.6, 0.2]) {
    const grades = {}, ratios = [], lefts = [], scores = []; for (let k = 0; k < nPer; k++) {
      const S = new C.Session({ mode: 'free', stage: id, seed: 5000 + k * 13, level: 0, bot: skill, autoAdvance: true, diff: 'lokal', prog: prog() }); let n = 0, res = null; while (S.phase !== 'end' && n < 60 * 400) { S.update(1 / 60, {}); n++; for (const e of S.events) if (e.type === 'stageEnd') res = e.res; S.events.length = 0; }
      if (res) { grades[res.grade] = (grades[res.grade] || 0) + 1; ratios.push(res.ratio); scores.push(res.score); if (res.left != null && res.done === 'finish') lefts.push(res.left); } }
    out[id][skill] = { ratios: ratios.map((x) => +x.toFixed(4)), grades, medianRatio: +median(ratios).toFixed(3), minRatio: +Math.min(...ratios).toFixed(3), maxRatio: +Math.max(...ratios).toFixed(3), medianScore: Math.round(median(scores)), minLeft: lefts.length ? +Math.min(...lefts).toFixed(1) : null, par: D.STAGES[id].par };
  } } return out;
}
// ---------- 4) mutasjonstesting ----------
// kind: 'unit' (må gi raud einingstest) eller 'e2e' (må gi raud nettlesartest; e2e = testar som køyrer). file = fil i prosjektet, find/repl = tekst (første treff), add = ekstra fil som blir lagd til.
const MUT = [
  // --- dei 20 frå v2 (tilpassa v2.1-koden) ---
  { id: 'v2-01', n: 'hoppsone: landingssona utan sikkerheitsmargin', file: 'js/engine.js', find: "const ex = Math.max(...q.lips.map((l) => l.landMax)) + 260;", repl: "const ex = Math.max(...q.lips.map((l) => l.landMax)) + 60;" },
  { id: 'v2-02', n: 'rail-balanse: lean styrer ikkje', file: 'js/engine.js', find: "g.b += (railDist(g, g.t, r) + 2.2 * lean) * dt;", repl: "g.b += (railDist(g, g.t, r) + 0.2 * lean) * dt;" },
  { id: 'v2-03', n: 'rail-treffsone: for brei', file: 'js/engine.js', find: "if (Math.abs(r.lp - rl.lane) > 0.5 * zm", repl: "if (Math.abs(r.lp - rl.lane) > 1.5 * zm" },
  { id: 'v2-04', n: 'triks-fullføring: bail-grensa for låg', file: 'js/engine.js', find: "if (f >= 0.85) { half = true; done++; }", repl: "if (f >= 0.2) { half = true; done++; }" },
  { id: 'v2-05', n: 'fallande poeng ved gjentak fjerna', file: 'js/engine.js', find: "const vari = Math.max(0.35, 1 - 0.22 * cnt);", repl: "const vari = 1;" },
  { id: 'v2-06', n: 'gjengterskel: første kompis for tidleg', file: 'js/data.js', find: "export const GANG_TH = [25, 50, 75, 100];", repl: "export const GANG_TH = [1, 50, 75, 100];" },
  { id: 'v2-07', n: 'boost-varigheit: turbo for kort', file: 'js/data.js', find: "{ id: 'turbo', n: 'Turbo-voks', dur: 6,", repl: "{ id: 'turbo', n: 'Turbo-voks', dur: 3," },
  { id: 'v2-08', n: 'dunjakke-skjold tek ikkje krasjen', file: 'js/engine.js', find: "r.fx.dunjakke = 0; r.shieldSaved++;", repl: "r.fx.dunjakke = 0;" },
  { id: 'v2-09', n: 'tidsgrense: for kort', file: 'js/engine.js', find: "T.timeLimit = Math.round((t * (sled ? 1.25 : def.offpiste ? 1.3 : def.park ? 1.3 : 1.16)", repl: "T.timeLimit = Math.round((t * (sled ? 1.25 : def.offpiste ? 1.3 : def.park ? 1.3 : 0.8)" },
  { id: 'v2-10', n: 'reaksjonstid på Bomb Hill: portar for tett', file: 'js/data.js', find: "dens: 1, gapMul: 0.62 }", repl: "dens: 1, gapMul: 0.3 }" },
  { id: 'v2-11', n: 'migrering rr1 → rr2 ser feil prefiks', file: 'js/data.js', find: "const PFX = 'rr2:', OLD = 'rr1:';", repl: "const PFX = 'rr2:', OLD = 'rr0:';" },
  { id: 'v2-12', n: 'replay-kvantisering fjerna', file: 'js/engine.js', find: "A.lean = Math.round(clamp(A.lean, -1, 1) * 3) / 3;", repl: "A.lean = clamp(A.lean, -1, 1);" },
  { id: 'v2-13', n: 'kommentar-rate limit for lågt', file: 'js/engine.js', find: "const minGap = this.mode === 'lite' ? 7 : 2.5,", repl: "const minGap = this.mode === 'lite' ? 0 : 0," },
  { id: 'v2-14', n: 'filtal: 21 filer', file: null, add: 'EXTRA.md', find: null, repl: null },
  { id: 'v2-15', n: 'magnet: rekkjevidde for kort', file: 'js/engine.js', find: "Math.abs(r.lp - p.lane) <= 1.6 && Math.abs(p.x - r.x) <= 100;", repl: "Math.abs(r.lp - p.lane) <= 1.6 && Math.abs(p.x - r.x) <= 5;" },
  { id: 'v2-16', n: 'slow-motion går ikkje i speltid', file: 'js/engine.js', find: "fx.kaffi = dec(fx.kaffi, dt); dt *= 0.5;", repl: "fx.kaffi = dec(fx.kaffi, dt);" },
  { id: 'v2-17', n: 'dommarkort over 100', file: 'js/engine.js', find: "const amp = Math.round(100 * clamp(0.6 * r.maxAir / 1.8 + 0.4 * avgAir / 0.8, 0, 1));", repl: "const amp = Math.round(100 * (0.6 * r.maxAir / 1.8 + 0.4 * avgAir / 0.8));" },
  { id: 'v2-18', n: 'bomb-sone: terskel for høg', file: 'js/engine.js', find: "if (r.bombT >= 10) {", repl: "if (r.bombT >= 30) {" },
  { id: 'v2-19', n: 'knappestorleik under 56 px', file: 'index.html', find: "min-width: 56px; min-height: 56px; border-radius: 14px;", repl: "min-width: 40px; min-height: 40px; border-radius: 14px;" },
  { id: 'v2-20', n: 'cache-versjon ikkje auka', file: 'sw.js', find: "rindabotn-rampage-v4", repl: "rindabotn-rampage-v3" },
  // --- nye i v2.1 ---
  { id: 'v21-01', n: 'fjerna pop-på-bakken frå triksknappar', file: 'js/engine.js', find: "            hopp = true;\n            const airT", repl: "            const airT" },
  { id: 'v21-02', n: 'bytt rekkjefølgje på dei stabla knappane (BACK ↔ FRONT)', file: 'index.html', find: '<button type="button" class="pb tk" data-btn="back" data-trk aria-label="Backflip (pop og backflip)"><span>BACK</span><s>FLIP</s></button>\n    <button type="button" class="pb tk" data-btn="front" data-trk aria-label="Frontflip (pop og frontflip)"><span>FRONT</span><s>FLIP</s></button>', repl: '<button type="button" class="pb tk" data-btn="front" data-trk aria-label="Frontflip (pop og frontflip)"><span>FRONT</span><s>FLIP</s></button>\n    <button type="button" class="pb tk" data-btn="back" data-trk aria-label="Backflip (pop og backflip)"><span>BACK</span><s>FLIP</s></button>' },
  { id: 'v21-03', n: 'fjerna kamera-klemminga (glatta tilstand blir alltid godteken)', file: 'js/view.js', find: "    if (feas(zsm, this.axS, this.ayS, rot, 0)) { zs = zsm; aX = this.axS; aY = this.ayS; found = true; }", repl: "    if (true) { zs = zsm; aX = this.axS; aY = this.ayS; found = true; }", e2e: ['L1q'] },
  { id: 'v21-04', n: 'løparstorleik 1× (ingen zoom-inn)', file: 'js/view.js', find: "export const zoomForSpeed = (v) => lerp(ZMAX, ZMIN_SPEED, clamp((v - 150) / 410, 0, 1));", repl: "export const zoomForSpeed = (v) => 1;" },
  { id: 'v21-05', n: 'TUCK til venstre for pluss-krysset i standard', file: 'index.html', find: "#pad .tuck { position: absolute; width: var(--tw); height: var(--bh); right: calc(var(--mx) + var(--bw) + var(--gap)); bottom: var(--my); }", repl: "#pad .tuck { position: absolute; width: var(--tw); height: var(--bh); left: calc(var(--mxl) + 3 * var(--cs) + 3 * var(--gap)); bottom: var(--my); }", e2e: ['L9'] },
  { id: 'v21-06', n: 'fjerna HUD-sikringa (HUD-stolpane ignorerer fritt felt mellom knappane)', file: 'js/view.js', find: "bw = Math.min(260, sx1 - sx0 - 16)", repl: "bw = 560", e2e: ['L4'] },
  { id: 'v21-07', n: 'fjerna sidefelt-terskelen (alltid «over»)', file: 'js/app.js', find: "mode: safe.length ? 'over' : 'side'", repl: "mode: 'over'", e2e: ['L9'] },
  { id: 'v21-08', n: 'fjerna autopause (blur)', file: 'js/app.js', find: "addEventListener('blur', () => pause()); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });", repl: "", e2e: ['S5'] },
  { id: 'v21-09', n: 'skia blir teikna før rotasjonen (v2-feilen)', file: 'js/view.js', find: "function ski_(cx, cy, len, ang, side, lift) { const hl = len / 2 * _ax, c = Math.cos(ang), s = Math.sin(ang), y0 = cy - lift, X = tx_(cx, y0), Y = ty_(cx, y0), ddx = _m * c * hl, ddy = s * hl, ex = ddx * _cr - ddy * _sr, ey = ddx * _sr + ddy * _cr;", repl: "function ski_(cx, cy, len, ang, side, lift) { const hl = len / 2 * _ax, c = Math.cos(ang), s = Math.sin(ang), y0 = cy - lift, X = cx, Y = y0, ddx = _m * c * hl, ddy = s * hl, ex = ddx, ey = ddy;" },
  { id: 'v21-10', n: 'radavstand tilbake til 22 px totalt (5,5 px for 5 rader)', file: 'js/view.js', find: "export const LANE_CSS = 25;", repl: "export const LANE_CSS = 5.5;" },
];
function copyProject(dst) { fs.cpSync(ROOT, dst, { recursive: true, filter: (s) => { const b = path.basename(s); return !['ut', '.git', 'node_modules', '__pycache__'].includes(b) && !s.endsWith('.zip'); } }); }
function mutation(only) {
  const rows = []; const list = MUT.filter((m) => !only || only.includes(m.id));
  for (const m of list) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-mut-')); copyProject(tmp); let applied = true;
    if (m.add) fs.writeFileSync(path.join(tmp, m.add), 'ekstra fil');
    const apply = (file, find, repl) => { const p = path.join(tmp, file), t = fs.readFileSync(p, 'utf8'); if (!t.includes(find)) { applied = false; return; } fs.writeFileSync(p, t.replace(find, repl)); };
    if (m.file) apply(m.file, m.find, m.repl); for (const x of m.extra || []) apply(x.file, x.find, x.repl);
    let killed = null, how = '';
    if (!applied) { rows.push({ id: m.id, n: m.n, status: 'IKKJE UTFØRT (mønsteret fanst ikkje)' }); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    const t0 = Date.now(); const r = spawnSync('node', ['--test', 'tests/unit.test.js'], { cwd: tmp, encoding: 'utf8', timeout: 240000 });
    if (r.status !== 0) { killed = true; const fail = (r.stdout.match(/✖ ([^\n(]{3,70})/g) || []).slice(0, 3).map((x) => x.replace('✖ ', '').trim()).filter((x, i, a) => a.indexOf(x) === i); how = 'einingstest: ' + fail.join(' | '); }
    else if (m.e2e && !has('berre-unit')) { // nettlesartest
      const py = spawnSync('python', ['tests/e2e.py', ...m.e2e], { cwd: tmp, encoding: 'utf8', timeout: 900000, env: { ...process.env } }); if (py.status !== 0) { killed = true; how = 'e2e: ' + ((py.stdout.match(/FEIL\s+(\S+)/g) || []).join(', ') || 'feil'); } else { killed = false; how = 'overlevde einingstestar og e2e ' + m.e2e.join(','); } }
    else { killed = false; how = 'overlevde alle einingstestar'; }
    rows.push({ id: m.id, n: m.n, status: killed ? 'DREPEN' : 'OVERLEVDE', how, sek: Math.round((Date.now() - t0) / 1000) }); console.log((killed ? 'DREPEN   ' : 'OVERLEVDE ') + m.id + ' ' + m.n + ' – ' + how);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const dead = rows.filter((x) => x.status === 'DREPEN').length; console.log(`\nMUTASJON: ${dead}/${rows.length} drepne`); fs.writeFileSync(path.join(UT, 'mutasjon.json'), JSON.stringify(rows, null, 1)); return rows;
}
// ---------- køyring ----------
if (has('mutasjon')) { const only = arg('berre', null); const rows = mutation(only ? only.split(',') : null); process.exit(rows.every((r) => r.status === 'DREPEN') ? 0 : 1); }
else if (has('s10')) { const t0 = Date.now(); const o = s10(+arg('n', 24)); fs.writeFileSync(path.join(UT, 's10.json'), JSON.stringify(o, null, 1));
  for (const id of DRIVE) { const row = [1, 0.6, 0.2].map((k) => { const g = o[id][k]; return `skill ${k}: ${Object.entries(g.grades).sort().map(([a, b]) => a + b).join(' ')} (median ${g.medianRatio}${k === 1 ? ', min tid att ' + g.minLeft + ' s' : ''})`; }); console.log(id.padEnd(15) + 'par ' + String(D.STAGES[id].par).padEnd(7) + ' | ' + row.join(' | ')); } console.log('S10 ferdig på ' + Math.round((Date.now() - t0) / 1000) + ' s'); }
else if (has('hash')) { const N = +arg('n', 60); const rows = runSessions(N); console.log('HASH', C.hash32(...rows.map((r) => r.hash)), 'økter', N, 'steg', rows.reduce((a, r) => a + r.steps, 0)); fs.writeFileSync(path.join(UT, 'sim-hash.json'), JSON.stringify(rows.map((r) => ({ i: r.i, hash: r.hash, steps: r.steps, crashes: r.crashes, completed: r.completed })))); }
else {
  const N = +arg('n', 300), t0 = Date.now(); const rows = runSessions(N); const bySkill = {}; for (const r of rows) { const b = bySkill[r.skill] || (bySkill[r.skill] = { okter: 0, fullforte: 0, krasj: 0, tidsavbrot: 0 }); b.okter++; b.fullforte += r.completed ? 1 : 0; b.krasj += r.crashes; b.tidsavbrot += r.timeouts; }
  const lvl = {}; for (let l = 0; l < 10; l++) { const rs = rows.filter((r) => r.level === l); const p = rs.filter((r) => r.skill === 1); lvl[l + 1] = { snittfart: Math.round(rs.reduce((a, r) => a + r.speed, 0) / rs.length), minTidAtt: +Math.min(...p.map((r) => r.minLeft).filter((x) => x != null)).toFixed(1), rundetid: Math.round(p.reduce((a, r) => a + r.secs, 0) / p.length) }; }
  const T = terrainChecks(), W = worstJumps(), S = stress(); const steps = rows.reduce((a, r) => a + r.steps, 0); const hash = C.hash32(...rows.map((r) => r.hash));
  const nan = rows.filter((r) => r.steps >= 60 * 1500).length;
  const out = { okter: N, steg: steps, fullforte: rows.filter((r) => r.completed).length, perSkill: bySkill, perOmgang: lvl, terreng: T, verste_tilfelle_hopp: W, stress: S, fastlasingar_over_tak: nan, hash, sek: Math.round((Date.now() - t0) / 1000) };
  fs.writeFileSync(path.join(UT, 'sim-resultat.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
  // Kjende v2-funn: feilfri robot krasjar ein gong i denne frø-serien (økt 88, Hodlekveskogen, omgang 9, frø 1616). Samme krasj finst i uendra v2-kode (verifisert med --hash-samanlikning og eigen kjøyring), så han er ikkje ein regresjon. Fysikk og robot skal ikkje endrast i v2.1.
  const KNOWN_V2 = new Set([88]); const crashers = rows.filter((r) => r.skill === 1 && r.crashes > 0); out.feilfri_krasjøkter = crashers.map((r) => ({ økt: r.i, omgang: r.level + 1, frø: r.seed, vanskegrad: r.diff, strekk: r.res.filter((x) => x.crashes).map((x) => x.id), kjend_i_v2: KNOWN_V2.has(r.i) })); fs.writeFileSync(path.join(UT, 'sim-resultat.json'), JSON.stringify(out, null, 1));
  const newCrash = crashers.filter((r) => !KNOWN_V2.has(r.i)).length; console.log('FEILFRI ROBOT KRASJ: ' + JSON.stringify(out.feilfri_krasjøkter));
  const perfect = bySkill[1]; const ok = perfect.fullforte === perfect.okter && newCrash === 0 && T.umogelege === 0 && W.utanfor_sona === 0 && S.nan === 0 && nan === 0; console.log(ok ? `SIM OK: ${out.fullforte}/${N} fullførte; feilfri robot ${perfect.fullforte}/${perfect.okter} fullførte, ${perfect.krasj} krasj (alle i økter som òg krasjar i uendra v2)` : 'SIM FEILA'); process.exit(ok ? 0 : 1);
}
