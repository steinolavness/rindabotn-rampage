// Rindabotn Rampage v2 – simulering og mutasjonstesting.
//   node tests/sim.mjs [--n=300] [--tag=namn]          → ≥ 300 automatiske økter (heile Sogndalsrunden) med robotar, pluss verste-tilfelle-bane for kvar hopptype
//   node tests/sim.mjs --mutasjon                        → øydelegg bevisst ≥ 10 reglar og sjekk at minst éin test feilar kvar gong
// Resultat blir skrive til tests/ut/ (ikkje ein del av ZIP-fila).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return [m[1], m[2] ?? true]; }));
fs.mkdirSync(path.join(ROOT, 'tests/ut'), { recursive: true });
const tag = args.tag ? '-' + args.tag : '';
if (args.mutasjon) { await mutation(); process.exit(0); }
const D = await import('../js/data.js'); const C = await import('../js/engine.js');
const N = +(args.n || 300); const prog = () => ({ ...D.defaultProgress(), tricks: 300, rounds: 5, maxGang: 4, badges: { runde1: 1, kombo8: 1, fyrste_blaafjell: 1 } });
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const t0 = Date.now(); let totalSteps = 0;
const rows = []; const lvStat = {}; const bad = [];
const SK = [[1, Math.ceil(N * 0.5)], [0.6, Math.ceil(N * 0.33)], [0.2, N - Math.ceil(N * 0.5) - Math.ceil(N * 0.33)]];
let idx = 0;
for (const [skill, cnt] of SK) for (let k = 0; k < cnt; k++, idx++) {
  const level = 1 + (idx % 10), branch = idx % 2, seed = 1000 + idx * 7;
  const s = new C.Session({ mode: 'round', seed, level, maxLevel: level, bot: skill, branchPick: branch, autoAdvance: true, prog: prog(), diff: ['turist', 'lokal', 'bumsar'][idx % 3] });
  let n = 0, ids = [], crash = 0, tmo = 0, minLeft = 99, spd = [], tricks = 0, grinds = 0, falls = 0, boosts = 0, mates = 0, stuck = false, err = null;
  try {
    let lastStage = s.node, stageSteps = 0;
    while (s.phase !== 'end' && n < 60 * 2400) {
      s.update(1 / 60, {}); n++; if (s.node !== lastStage || s.phase === 'play') { stageSteps = s.node === lastStage ? stageSteps + 1 : 0; lastStage = s.node; } if (stageSteps > 60 * 300) { stuck = true; break; }
      for (const e of s.events) if (e.type === 'stageEnd') { const r = e.res; ids.push(r.id); if (r.type === 'alpine' || r.type === 'sled') { crash += r.crashes; if (r.done === 'timeout') tmo++; spd.push(r.ghost && r.ghost.length ? r.ghost[r.ghost.length - 3] / Math.max(1, r.time) : 0); if (skill === 1 && r.done === 'finish') minLeft = Math.min(minLeft, r.left); tricks += r.tricks; grinds += r.grinds || 0; boosts += r.boosts || 0; mates = Math.max(mates, r.gangMax || 0); } if (r.done === 'timeout') tmo += (r.type === 'alpine' || r.type === 'sled') ? 0 : 1; }
      s.events.length = 0;
    }
  } catch (e) { err = String(e && e.message || e); }
  totalSteps += n;
  const fin = s.final || {}; const done = s.phase === 'end' && fin.completed;
  const st = (lvStat[level] ||= { n: 0, done: 0, crash: 0, tmo: 0, spd: [], time: [], skill: {} }); st.n++; if (done) st.done++; st.crash += crash; st.tmo += tmo; if (skill === 1) st.minLeft = Math.min(st.minLeft ?? 99, minLeft); st.spd.push(...spd.filter((x) => x > 0)); st.time.push(n / 60);
  const row = { skill, level, branch, seed, done: !!done, stages: ids.length, crash, tmo, n, stuck, err, tricks, grinds, boosts, mates };
  rows.push(row); if (err || stuck || (skill === 1 && (!done || crash > 0 || tmo > 0))) bad.push(row);
}
// ---- Terreng-invariantar over alle strekk, omgang 0–9 ----
let terr = 0, impossible = 0; const dens = {};
for (const id of D.ALL_NODES) { const def = D.STAGES[id]; if (def.type !== 'alpine' && def.type !== 'sled') continue; for (let lvl = 0; lvl <= 9; lvl++) for (let sd = 1; sd <= 8; sd++) { const T = C.makeTerrain(def, sd * 53 + lvl, lvl, { shortcuts: 1 + (sd % 3) }); terr++; for (const g of T.gates) if (!g.low && (g.mask & T.full) === T.full) impossible++; for (const x of T.y) if (!Number.isFinite(x)) impossible++; (dens[id] ||= {})[lvl] = (dens[id][lvl] || 0) + T.est / 8; } }
// ---- Verste-tilfelle-bane for kvar hopptype ved ny maksfart (turbo, fartsfelt, Rampage; luftpute) ----
const worst = {}; for (const id of D.ALL_NODES) { const def = D.STAGES[id]; if (def.type !== 'alpine' && def.type !== 'sled') continue; for (let lvl = 0; lvl <= 9; lvl += 3) for (let sd = 1; sd <= 5; sd++) { const T = C.makeTerrain(def, sd * 41 + lvl, lvl, { shortcuts: 1 }); for (const lip of T.lips) { const w = (worst[lip.kick.type] ||= { n: 0, maxLand: 0, maxAir: 0, minAir: 99, minMargin: 1e9, ok: true });
  for (let v = Math.max(150, lip.vmin); v <= C.K.VHARD; v += 20) for (const [pop, pil] of [[0, 0], [1, 0], [0, 1]]) { const r = C.simJump(T, lip, v, { pop, pillow: pil }); w.n++; w.maxLand = Math.max(w.maxLand, r.x - lip.x); w.maxAir = Math.max(w.maxAir, r.t); w.minAir = Math.min(w.minAir, r.t); if (r.x > lip.kick.landMax + 1e-6 || r.t >= 7) w.ok = false; }
  w.minMargin = Math.min(w.minMargin, lip.kick.margin); } } }
// ---- Stress: robot med alle fartsboost samtidig (turbo, fartsfelt, Rampage, vokssmørjing, luftpute) ----
let stress = 0, stressBad = []; for (const id of ['holen', 'neuman', 'park', 'kalvavatni', 'bomb', 'hodlekveskogen', 'gunvordalen', 'trakk']) for (const lvl of [0, 5, 9]) for (let sd = 1; sd <= 3; sd++) {
  const T = C.makeTerrain(D.STAGES[id], sd * 19 + lvl, lvl, { shortcuts: 1 }); const r = C.newRun(T, { perks: { speed: 0.04 } }); let n = 0; stress++;
  while (!r.done && n < 60 * 200) { r.fx.turbo = 9; r.fx.fartsfelt = 9; r.rampT = 9; r.rampMini = true; r.wax = 9; r.fx.luftpute = 9; C.stepRun(r, C.botAlpine(r, { skill: 1, rampage: false }), 1 / 60); n++; r.events.length = 0; if (r.dead) break; }
  if (r.done !== 'finish' || r.crashes > 0) stressBad.push({ id, lvl, sd, done: r.done, crashes: r.crashes, topV: Math.round(r.topV) });
}
const out = { n: rows.length, sek: Math.round((Date.now() - t0) / 100) / 10, steg: totalSteps, stegPerSek: Math.round(totalSteps / ((Date.now() - t0) / 1000)), full: rows.filter((r) => r.done).length, skill1: rows.filter((r) => r.skill === 1).length, bad: bad.length, terreng: terr, umogleg: impossible, stress, stressBad, bySkill: Object.fromEntries([1, 0.6, 0.2].map((s) => [s, { n: rows.filter((r) => r.skill === s).length, done: rows.filter((r) => r.skill === s && r.done).length, crash: rows.filter((r) => r.skill === s).reduce((a, r) => a + r.crash, 0), tmo: rows.filter((r) => r.skill === s).reduce((a, r) => a + r.tmo, 0), stuck: rows.filter((r) => r.skill === s && r.stuck).length, err: rows.filter((r) => r.skill === s && r.err).length }])), byLevel: Object.fromEntries(Object.entries(lvStat).map(([l, s]) => [l, { n: s.n, done: s.done, crash: s.crash, tmo: s.tmo, snittFartPxS: Math.round(mean(s.spd)), rundeSek: Math.round(mean(s.time)), minsteTidAttFeilfriS: s.minLeft }])), vanskegrad: Object.fromEntries(Object.entries(dens).map(([id, o]) => [id, Object.values(o).map((v) => Math.round(v * 10) / 10)])), worst: Object.fromEntries(Object.entries(worst).map(([k, w]) => [k, { n: w.n, maksLandingPx: Math.round(w.maxLand), luftS: [+w.minAir.toFixed(2), +w.maxAir.toFixed(2)], minMarginPx: Math.round(w.minMargin), ok: w.ok }])) };
fs.writeFileSync(path.join(ROOT, 'tests/ut/sim-resultat' + tag + '.json'), JSON.stringify({ ...out, bad }, null, 1));
console.log(JSON.stringify(out, null, 1));
// ---- Krav ----
const fails = []; if (out.n < N) fails.push('for få økter'); if (bad.length) fails.push(bad.length + ' økter feila: ' + JSON.stringify(bad.slice(0, 3))); if (impossible) fails.push('umogleg terreng: ' + impossible); if (stressBad.length) fails.push('stress feila: ' + JSON.stringify(stressBad.slice(0, 3))); for (const [k, w] of Object.entries(worst)) if (!w.ok) fails.push('verste-tilfelle-bane utanfor sone: ' + k);
for (const [id, a] of Object.entries(vanskegrad(dens))) if (!a) fails.push('vanskegrad stig ikkje monotont: ' + id);
function vanskegrad(d) { return Object.fromEntries(Object.entries(d).map(([id, o]) => { const v = Object.values(o); return [id, v.every((x, i) => i === 0 || x <= v[i - 1] + 0.4) && v[v.length - 1] < v[0]]; })); }
if (fails.length) { console.log('FEIL:', fails.join(' | ')); process.exit(1); } console.log('SIM OK: ' + out.n + ' økter, ' + terr + ' terreng, ' + stress + ' stress-køyringar');

async function mutation() {
  const MUT = [
    ['hoppsone: landingsmargin fjerna', 'js/engine.js', "const ex = Math.max(...q.lips.map((l) => l.landMax)) + 260;", "const ex = Math.max(...q.lips.map((l) => l.landMax)) - 400;"],
    ['rail-balanse: fall når |b| > 1', 'js/engine.js', "if (Math.abs(g.b) > 1) { railFall(r); return; }", "if (Math.abs(g.b) > 99) { railFall(r); return; }"],
    ['rail-treffsone (±10 px)', 'js/engine.js', "tol = 10 * zm, hpPrev", "tol = 0.2 * zm, hpPrev"],
    ['triks må fullførast før landing (bail)', 'js/engine.js', "if (f >= 0.85) { half = true; done++; } else if (f > 0.12) bail = true;", "if (f >= 0.0) { half = true; done++; }"],
    ['fallande poeng ved gjentak', 'js/engine.js', "const vari = Math.max(0.35, 1 - 0.22 * cnt);", "const vari = 1;"],
    ['gjengterskel (25/50/75/100)', 'js/engine.js', "r.glow < GANG_TH[r.mates]) return;", "r.glow < 0) return;"],
    ['boost-varigheit (turbo 6 s)', 'js/data.js', "{ id: 'turbo', n: 'Turbo-voks', dur: 6,", "{ id: 'turbo', n: 'Turbo-voks', dur: 60,"],
    ['dunjakke absorberer ein krasj', 'js/engine.js', "if (r.fx.dunjakke > 0 && r.kind !== 'rival') {", "if (false && r.fx.dunjakke > 0 && r.kind !== 'rival') {"],
    ['tidsgrensa (est × 1,16 + 3)', 'js/engine.js', "def.park ? 1.3 : 1.16)", "def.park ? 1.3 : 3.5)"],
    ['reaksjonstid mellom radskifte (Bomb Hill)', 'js/data.js', "gapMul: 0.62 }", "gapMul: 0.12 }"],
    ['migrering rr1 → rr2', 'js/data.js', "const old = allKeys().filter((k) => k.startsWith(OLD));", "const old = allKeys().filter((k) => k.startsWith('zzz:'));"],
    ['replay-kvantisering av lean', 'js/engine.js', "A.lean = Math.round(clamp(A.lean, -1, 1) * 3) / 3;", ""],
    ['kommentar-rate-limit (2,5 s)', 'js/engine.js', "const minGap = this.mode === 'lite' ? 7 : 2.5,", "const minGap = this.mode === 'lite' ? 7 : 0,"],
    ['filtal (maks 20) – ekstra fil', 'FILE', 'extra1.txt', 'x'],
    ['magnet trekkjer samleobjekt', 'js/engine.js', "Math.abs(r.lp - p.lane) <= 1.6 && Math.abs(p.x - r.x) <= 100;", "Math.abs(r.lp - p.lane) <= 1.6 && Math.abs(p.x - r.x) <= 100 && false;"],
    ['slow-motion går i speltid', 'js/engine.js', "dt *= 0.5; }   // slow-motion", "dt *= 1.0; }   // slow-motion"],
    ['dommarkort 0–100', 'js/engine.js', "const amp = Math.round(100 * clamp(0.6 * r.maxAir / 1.8 + 0.4 * avgAir / 0.8, 0, 1));", "const amp = Math.round(300 * clamp(0.6 * r.maxAir / 1.8 + 0.4 * avgAir / 0.8, 0, 1));"],
    ['bomb-sone (10 s)', 'js/engine.js', "if (r.bombT >= 10) {", "if (r.bombT >= 999) {"],
    ['knapp-storleik ≥ 56 px', 'index.html', "min-width: 56px; min-height: 56px; width: var(--bs)", "min-width: 20px; min-height: 20px; width: var(--bs)"],
    ['cache-versjon lik NAMN.versjon', 'sw.js', "CACHE_VERSION = 'rindabotn-rampage-v3'", "CACHE_VERSION = 'rindabotn-rampage-v2'"],
  ];
  const res = []; const only = args.only ? String(args.only).split(',').map(Number) : null;
  for (let i = 0; i < MUT.length; i++) {
    if (only && !only.includes(i)) continue;
    const [navn, file, a, b] = MUT[i]; const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-mut-'));
    for (const it of ['index.html', 'manifest.webmanifest', 'sw.js', 'package.json', 'LICENSE', 'README.md', 'HANDOVER.md', 'RAPPORT.md']) fs.copyFileSync(path.join(ROOT, it), path.join(dir, it));
    for (const d of ['js', 'icons', 'research', 'tests']) { fs.mkdirSync(path.join(dir, d), { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, d))) { const p = path.join(ROOT, d, f); if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(dir, d, f)); } }
    let applied = true;
    if (file === 'FILE') fs.writeFileSync(path.join(dir, a), b); else { const p = path.join(dir, file); const t = fs.readFileSync(p, 'utf8'); if (!t.includes(a)) { applied = false; } else fs.writeFileSync(p, t.replace(a, b)); }
    if (!applied) { res.push({ i, navn, status: 'IKKJE UTFØRT (mønster finst ikkje)' }); fs.rmSync(dir, { recursive: true, force: true }); continue; }
    const r = spawnSync('node', ['--test', 'tests/unit.test.js'], { cwd: dir, encoding: 'utf8', timeout: 240000 });
    const failing = [...(r.stdout + r.stderr).matchAll(/^✖ ([UN]\d+) /gm)].map((m) => m[1]); const uniq = [...new Set(failing)];
    res.push({ i, navn, drepen: r.status !== 0 && uniq.length > 0, feila: uniq }); fs.rmSync(dir, { recursive: true, force: true });
    console.log(`${r.status !== 0 && uniq.length ? 'DREPEN   ' : 'OVERLEVDE '} #${i} ${navn} → ${uniq.join(', ') || '(ingen testar feila)'}`);
  }
  fs.writeFileSync(path.join(ROOT, 'tests/ut/mutasjon.json'), JSON.stringify(res, null, 1));
  const surv = res.filter((x) => !x.drepen); console.log(`\nMUTASJON: ${res.length - surv.length}/${res.length} drepne, ${surv.length} overlevde${surv.length ? ': ' + surv.map((s) => s.navn).join('; ') : ''}`);
  process.exit(surv.length ? 1 : 0);
}
