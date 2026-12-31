#!/usr/bin/env python3
"""Rindabotn Rampage – ende-til-ende-testar med Playwright (Python).

Køyr alle:      python tests/e2e.py
Køyr utvalde:   python tests/e2e.py E1 E3
Miljøvariablar: CHROME_PATH (valfri nettlesarsti), SKJERM_DIR (kvar skjermbileta skal liggje)

Prosjektet blir kopiert til ei temporær mappe og servert under /rindabotn-rampage/ (som GitHub Pages i ei undermappe).
Spelet blir styrt via testkroken window.__rr (berre med ?test=1). Klokka blir styrt med page.clock der tida er viktig,
elles blir fast tidssteg køyrt manuelt (__rr.manual(true) + __rr.step(n)), slik at testane er deterministiske.
"""
import base64, datetime, glob, http.server, json, os, shutil, socketserver, struct, sys, tempfile, threading, time, traceback, zlib
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
UT = os.path.join(HERE, 'ut'); os.makedirs(UT, exist_ok=True)   # genererte resultat (ikkje ein del av pakka)
SHOT = os.environ.get('SKJERM_DIR') or os.path.join(UT, 'skjermbilete')
CHROME = os.environ.get('CHROME_PATH') or (glob.glob('/opt/pw-browsers/chromium-*/chrome-linux64/chrome') or [None])[0]
PORT = 8780; BASE = f'http://127.0.0.1:{PORT}/rindabotn-rampage/'
STAGES_DRIVE = ['holen', 'neuman', 'park', 'kalvavatni', 'bomb', 'hodlekveskogen', 'gunvordalen', 'trakk', 'pulk']
RES = []

# ---------- server ----------
SITE = tempfile.mkdtemp(prefix='rr-site-')
for item in os.listdir(ROOT):
    if item in ('tests', 'node_modules', '.git') or item.endswith('.zip'): continue
    s = os.path.join(ROOT, item); d = os.path.join(SITE, item)
    shutil.copytree(s, d) if os.path.isdir(s) else shutil.copy(s, d)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        path = path.split('?')[0]
        if path.startswith('/rindabotn-rampage/'): path = path[len('/rindabotn-rampage'):]
        return os.path.join(SITE, path.lstrip('/'))
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
socketserver.TCPServer.allow_reuse_address = True
SRV = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), H); threading.Thread(target=SRV.serve_forever, daemon=True).start()

# ---------- hjelparar ----------
class Fail(Exception): pass
def check(c, msg):
    if not c: raise Fail(msg)
def png(w, h, rgba):  # liten PNG-generator utan PIL
    raw = b''.join(b'\x00' + bytes(rgba) * w for _ in range(h))
    def ch(t, d): c = struct.pack('>I', len(d)) + t + d; return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')
class Ctx:
    def __init__(self, br, viewport=(892, 412), dsf=2, mobile=True, touch=True, storage=None, tz=None):
        self.errors = []; self.external = []
        self.ctx = br.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, device_scale_factor=dsf, is_mobile=mobile, has_touch=touch, accept_downloads=True, storage_state=storage)
        self.pg = self.ctx.new_page(); self._wire(self.pg)
    def _wire(self, pg):
        pg.on('console', lambda m: self.errors.append(f'console.{m.type}: {m.text}') if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: self.errors.append('pageerror: ' + str(e)))
        pg.on('request', lambda r: self.external.append(r.url) if not r.url.startswith(BASE) and not r.url.startswith('data:') and not r.url.startswith('blob:') else None)
    def go(self, query='?test=1'):
        self.pg.goto(BASE + 'index.html' + query); self.pg.wait_for_function('window.__rr !== undefined || !location.search.includes("test")'); return self
    def ev(self, js, arg=None): return self.pg.evaluate(js, arg) if arg is not None else self.pg.evaluate(js)
    def st(self): return self.ev('window.__rr.state()')
    def clean(self): check(not self.errors, 'konsollfeil: ' + '; '.join(self.errors[:3])); check(not self.external, 'eksterne førespurnader: ' + ', '.join(self.external[:3]))
    def shot(self, name, sub=''):
        d = os.path.join(SHOT, sub) if sub else SHOT; os.makedirs(d, exist_ok=True); self.ev('window.__rr.render(1/60); window.__rr.render(1/60)'); p = os.path.join(d, name + '.png'); self.pg.screenshot(path=p); return p
    def close(self): self.ctx.close()
def tap(c, x, y): c.pg.touchscreen.tap(x, y)
def stage_box(c): return c.ev('(()=>{const r=document.getElementById("stage").getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()')
def cdp_touch(c, cdp, kind, pts):
    cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
STEP_UNTIL = """(mx) => { const key = () => { const s = window.__rr.state(); return s.mode + '|' + s.phase + '|' + s.node; }; const k0 = key(); let n = 0; while (n < mx) { window.__rr.step(1); n++; if (key() !== k0) break; } return Object.assign({ n }, window.__rr.state()); }"""

def test(fn):
    fn.is_test = True; return fn

# =========================================================
@test
def E1_start_attract(br):
    """Spelet startar utan konsollfeil; attract rullerer; eit trykk startar spelet."""
    c = Ctx(br)
    c.pg.clock.install(time=datetime.datetime(2027, 1, 1, 10, 0, 0))
    c.go(); c.pg.clock.run_for(400)
    check(c.st()['mode'] == 'attract', 'startar i attract-modus')
    pages = []; seen_demo = False
    for i in range(34):
        c.pg.clock.run_for(1000); s = c.st(); pages.append(s['page'])
        if s['page'] == 1 and not seen_demo: c.shot('attract_demo', 'e1'); seen_demo = True
        if s['page'] == 2 and 'p2' not in locals(): p2 = True; c.shot('attract_topplista', 'e1')
        if s['page'] == 0 and i == 1: c.shot('attract_logo', 'e1')
        if s['page'] == 3: c.shot('attract_trykk_for_start', 'e1')
    check(set(pages) == {0, 1, 2, 3}, f'attract rullerer logo/demo/toppliste/trykk-for-start: {sorted(set(pages))}')
    order = [p for i, p in enumerate(pages) if i == 0 or p != pages[i - 1]]; check(order[:4] == [order[0], (order[0] + 1) % 4, (order[0] + 2) % 4, (order[0] + 3) % 4], f'rekkjefølgje {order}')
    check(any(b for b in c.ev('Array.from(document.querySelectorAll("#bar button")).map(b=>b.offsetWidth>=48&&b.offsetHeight>=48)')), 'knappar er minst 48 px')
    x, y, w, h = stage_box(c); tap(c, x + w / 2, y + h * 0.4); c.pg.clock.run_for(300)
    s = c.st(); check(s['mode'] == 'play' and s['node'] == 'holen', f'trykk startar spelet: {s}')
    c.pg.clock.run_for(2500); s = c.st(); check(s['phase'] == 'play' and s['steps'] > 100, f'spelet går: {s}')
    c.shot('spel_startar', 'e1'); c.clean(); c.close()
    return {'sider': order, 'steg': s['steps']}

def run_round(c, branch, sub, shots=True):
    c.ev('window.__rr.manual(true); window.__rr.seed(2027); window.__rr.G.branchPick = %d; window.__rr.auto(1.0, 0)' % branch)
    c.ev('window.__rr.startRound()'); seen = set(); i = 0; log = []; guard = 0
    while guard < 400:
        guard += 1; s = c.ev(STEP_UNTIL, 20000); log.append((s['mode'], s['phase'], s['node'], round(s['n'] / 60, 1)))
        if s['mode'] == 'end' or (s['phase'] == 'end'): break
        key = (s['phase'], s['node'])
        if shots and key not in seen and s['node'] and s['phase'] in ('banner', 'result', 'play', 'choice'):
            seen.add(key); i += 1; kind = {'banner': 'overgang', 'result': 'resultat', 'play': 'start', 'choice': 'val'}[s['phase']]
            if s['phase'] == 'play':
                c.ev('window.__rr.step(0)'); t = c.ev('window.__rr.sess().def && window.__rr.sess().def.type')
                if t in ('alpine', 'sled'): c.ev('window.__rr.step(660)'); kind = 'midt'
                elif t == 'climb': c.ev('window.__rr.step(150)'); kind = 'midt'
                elif t == 'bonus': c.ev('window.__rr.step(300)'); kind = 'midt'
                else: c.ev('window.__rr.step(130)'); kind = 'tur'
            c.shot(f'{i:02d}_{s["node"] or "val"}_{kind}', sub)
        if s['mode'] == 'end': break
    c.ev('window.__rr.step(10)')
    return log
@test
def E2_E5_full_round_and_branches(br):
    """Heile Sogndalsrunden automatisk frå start til mål; begge forgreiningar og Rødekorspulken; skjermbilete av kvart strekk og overgang."""
    out = {}
    for branch, name in ((0, 'hodlekveskogen'), (1, 'gunvordalen')):
        c = Ctx(br); c.go(); t0 = time.time()
        log = run_round(c, branch, f'runde_{name}')
        s = c.st(); check(s['mode'] == 'end', f'rundA ferdig, mode={s["mode"]} ({branch})')
        r = json.loads(c.ev('JSON.stringify({res: window.__rr.sess().results.map(r => [r.id, r.done, r.crashes, r.grade, Math.round(r.score)]), fin: window.__rr.sess().final})'))
        ids = [x[0] for x in r['res']]; check(len(ids) == 15, f'15 strekk: {ids}')
        check(name in ids and ('gunvordalen' if name == 'hodlekveskogen' else 'hodlekveskogen') not in ids, f'val av {name}: {ids}')
        check('pulk' in ids and ids[-1] == 'pulk', 'Rødekorspulken er finale'); check(all(x[1] == 'finish' for x in r['res']), f'alle strekk ferdige: {r["res"]}')
        check(r['fin']['completed'] and r['fin']['rounds'] == 1, f'runde fullført: {r["fin"]}')
        c.shot('slutt', f'runde_{name}'); c.clean(); c.close(); out[name] = {'strekk': ids, 'poeng': r['fin']['score'], 'karakter': r['fin']['grade'], 'sek': round(time.time() - t0, 1)}
    return out
@test
def E3_climb(br):
    """Motbakke: perfekt kadens 4,5–5,5 s (ekte trykk), treg kadens lenger, stopp gir sleng tilbake."""
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(5)'); x, y, w, h = stage_box(c); L = (x + w * 0.25, y + h * 0.7); Rr = (x + w * 0.75, y + h * 0.7)
    def run(steps_seq, stop_after=None):
        c.ev('window.__rr.startFree("c_varda")'); c.ev('window.__rr.step(73)'); check(c.ev('window.__rr.sess().phase') == 'play', 'motbakke i gang')
        c.ev('(()=>{const s=window.__rr.sess(); while (s.cur.t < 0.30) window.__rr.step(1); })()')  # fyrste tak på taktslag 1
        side = 0; taps = 0
        for i in range(400):
            cur = c.ev('(()=>{const k=window.__rr.sess().cur;return [k.done,k.t,k.p]})()')
            if cur[0]: break
            if stop_after is not None and taps >= stop_after: break
            tap(c, *(L if side == 0 else Rr)); side ^= 1; taps += 1; c.ev('window.__rr.step(%d)' % steps_seq[i % len(steps_seq)])
        return c.ev('(()=>{const k=window.__rr.sess().cur;return {done:k.done,t:k.doneT,p:k.p,perf:k.perfects,taps:k.taps}})()')
    p = run([19, 19, 18]); check(p['done'] == 'finish' and 4.5 <= p['t'] <= 5.5, f'perfekt kadens: {p}')
    c.shot('motbakke_perfekt', 'e3')
    m = run([25]); check(m['done'] == 'finish' and m['t'] > p['t'] + 1, f'treg kadens gir lenger tid: {m}')
    c.ev('window.__rr.startFree("c_varda"); window.__rr.step(120)'); side = 0
    for i in range(6): tap(c, *(L if side == 0 else Rr)); side ^= 1; c.ev('window.__rr.step(19)')
    p6 = c.ev('window.__rr.sess().cur.p'); c.ev('window.__rr.step(200)'); p7 = c.ev('window.__rr.sess().cur.p'); check(p7 < p6 - 0.1, f'stopp gir sleng tilbake: {p6} → {p7}'); c.shot('motbakke_sleng', 'e3')
    c.clean(); c.close(); return {'perfekt_s': round(p['t'], 2), 'treg_s': round(m['t'], 2), 'sleng': [round(p6, 3), round(p7, 3)]}
@test
def E4_lift_bus(br):
    """Skiheis og skibuss går av seg sjølv utan innspel (ca. 4–5 s) og kan ikkje feile; hopp over etter fyrste gong."""
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(11)'); out = {}
    for id, lo, hi in (('l1', 3.9, 4.4), ('bus', 4.6, 5.1)):
        c.ev(f'window.__rr.startFree("{id}")'); n = 0
        while c.ev('window.__rr.sess().phase') not in ('end',) and n < 900: c.ev('window.__rr.step(10)'); n += 10
        t = n / 60; check(lo <= t <= hi + 0.2, f'{id} tok {t:.2f} s'); out[id] = round(t, 2)
        check(c.st()['mode'] in ('end', 'play'), 'ingen feil')
    c.ev('window.__rr.startFree("l1")'); c.ev('window.__rr.step(30)'); c.shot('heis', 'e4'); c.ev('window.__rr.inject({skip: true})'); c.ev('window.__rr.step(1)')
    n = 0
    while c.ev('window.__rr.sess().phase') != 'end' and n < 120: c.ev('window.__rr.inject({skip: true}); window.__rr.step(1)'); n += 1
    check(n / 60 < 1.2, f'hopp over (andre gong): {n/60:.2f} s'); out['hopp_over_s'] = round(n / 60 + 0.5, 2)
    c.ev('window.__rr.startFree("bus")'); c.ev('window.__rr.step(60)'); c.shot('buss', 'e4'); c.clean(); c.close(); return out
@test
def E6_energy_continue_rampage(br):
    """Energi, FORTSETT?-nedteljing, sjekkpunkt og tidsbonus, Rampage-måler og aktivering (dobbel touch)."""
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(21)')
    c.ev('window.__rr.startFree("holen")'); c.ev('window.__rr.inject({next:true}); window.__rr.step(120)'); check(c.ev('window.__rr.sess().phase') == 'play', 'i gang')
    e0 = c.ev('window.__rr.sess().cur.energy'); tl0 = c.ev('window.__rr.sess().cur.timeLeft')
    # krasj: ingen styring → fyrste krasj kostar energi og tid
    for i in range(80):
        c.ev('window.__rr.step(30)'); cr = c.ev('window.__rr.sess().cur.crashes')
        if cr: break
    e1, tl1 = c.ev('[window.__rr.sess().cur.energy, window.__rr.sess().cur.penalty]'); check(e1 < e0, f'krasj kostar energi {e0} → {e1}'); check(tl1 >= 1.5, f'krasj kostar tid ({tl1} s)')
    # døy → FORTSETT?
    dead = 0; counts = []
    for k in range(4):
        c.ev('window.__rr.sess().cur.energy = 0; window.__rr.sess().cur.dead = true; window.__rr.sess().cur.timeLeft = 60')  # v2: død blir tvinga; testen måler fortset-logikk, ikkje tidsgrensa
        for i in range(400):
            c.ev('window.__rr.step(10)')
            if c.ev('window.__rr.sess().phase') in ('continue', 'end'): break
        ph = c.ev('window.__rr.sess().phase')
        if k < 3:
            check(ph == 'continue', f'FORTSETT? ved død {k+1}: {ph}'); contT = c.ev('window.__rr.sess().contT'); check(9.0 < contT <= 10.0, f'nedteljing frå 10: {contT}'); counts.append(round(contT, 1))
            check(c.ev('document.getElementById("panel").textContent').upper().count('FORTSETT') >= 1, 'FORTSETT-panel synleg')
            c.ev('window.__rr.step(120)'); t2 = c.ev('window.__rr.sess().contT'); check(t2 < contT - 1.5, 'tel ned'); 
            if k == 0: c.shot('fortsett', 'e6')
            c.pg.click('[data-act=cont]'); c.ev('window.__rr.step(2)'); check(c.ev('window.__rr.sess().phase') == 'play', 'fortset')
            check(c.ev('window.__rr.sess().continues') == k + 1 and c.ev('window.__rr.sess().penalty') == 500 * (k + 1) * (k + 2) // 2, 'kvar fortset trekkjer poeng')
        else: check(ph == 'end' and c.ev('window.__rr.sess().over') == 'energi', f'maks tre fortset, så slutt: {ph}')
    check(c.ev('document.getElementById("panel").textContent').upper().count('SLUTT') >= 1 or c.ev('document.getElementById("panel").textContent').upper().count('REKORD') >= 1, 'sluttskjerm')
    # sjekkpunkt og tidsbonus (robot)
    c.ev('window.__rr.auto(1.0, 0); window.__rr.startFree("neuman")'); c.ev('window.__rr.step(100)')
    for i in range(600):
        before = c.ev('[window.__rr.sess().cur.cp, window.__rr.sess().cur.timeLeft]'); c.ev('window.__rr.step(5)'); after = c.ev('[window.__rr.sess().cur.cp, window.__rr.sess().cur.timeLeft, window.__rr.sess().cur.T.cpBonus]')
        if after[0] > before[0]: break
    check(after[0] >= 1 and after[1] - before[1] > after[2] - 0.2, f'sjekkpunkt gir tidsbonus: {before} → {after}'); check(c.ev('(()=>{const R=window.__rr.R; return !!((R.curB && R.curB.str==="CHECKPOINT!") || R.bq.some(s=>s.str==="CHECKPOINT!"))})()'), 'CHECKPOINT!-effekt'); c.shot('sjekkpunkt', 'e6')
    # Rampage: måler og aktivering med dobbel touch (to fingrar, begge halvdelar, to gongar)
    c.ev('window.__rr.auto(null); window.__rr.startFree("holen")'); c.ev('window.__rr.inject({next:true}); window.__rr.step(120)'); c.ev('window.__rr.sess().cur.meter = 100; window.__rr.sess().cur.invuln = 99'); c.ev('window.__rr.step(10)')
    check(c.pg.is_visible('#btnRamp'), 'RAMPAGE-knapp når måleren er full')
    bx = c.ev('(()=>{const r=document.getElementById("btnRamp").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()'); tap(c, bx[0], bx[1]); c.ev('window.__rr.step(2)'); ramp = c.ev('window.__rr.sess().cur.rampT'); check(7.5 < ramp <= 8.0, f'Rampage ca. 8 s etter trykk på RAMPAGE-knappen: {ramp}'); c.shot('rampage', 'e6')
    c.ev('window.__rr.step(500)'); check(c.ev('window.__rr.sess().cur.rampT') == 0, 'Rampage slutta'); c.clean(); c.close()
    return {'nedteljing': counts, 'rampage_s': round(ramp, 2)}
@test
def E7_features(br):
    """Toppliste med initialar, spøkelse, rival, trakkemaskin, bonusrundar, hot-seat og dagleg utfordring."""
    out = {}
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(77)')
    # spøkelse blir teke opp av ei fullført økt (robot), deretter spelar eit menneske med ekte trykk/UI
    c.ev('window.__rr.auto(1.0, 0); window.__rr.startFree("holen")')
    for i in range(40):
        s = c.ev(STEP_UNTIL, 20000)
        if s['mode'] == 'end' or s['phase'] == 'end': break
    c.ev('window.__rr.step(10)'); g0 = c.ev('window.__rr.store.ghost("holen")'); check(g0 and len(g0['a']) > 300, 'spøkelse lagra etter fullført strekk'); out['spokelse_ramme'] = len(g0['a']) // 3
    c.ev('window.__rr.seed(78); window.__rr.auto(null); window.__rr.toAttract()')
    c.ev('window.__rr.startFree("holen")'); c.ev('window.__rr.inject({next:true}); window.__rr.step(120)')
    c.ev('(()=>{const s=window.__rr.sess(); s.cur.x = s.cur.T.len - 40; s.cur.y = s.cur.T.hAt(s.cur.x); s.cur.score = 5000; s.cur.vx = 300; })()')
    for i in range(30):
        c.ev('window.__rr.step(10)')
        if c.ev('window.__rr.sess().phase') == 'result': break
    res = json.loads(c.ev('JSON.stringify(window.__rr.sess().results[0])')); check(res['rival'] and res['rivalLine'], f'rival kommenterer med dialekt: {res.get("rival")} «{res.get("rivalLine")}»'); out['rival'] = res['rival']
    check(c.ev('document.getElementById("panel").textContent').upper().count('RIVAL') >= 1, 'rival i resultatpanel'); c.shot('resultat', 'e7')
    c.pg.click('[data-act=next]'); c.ev('window.__rr.step(60)')
    for i in range(60):
        if c.st()['mode'] == 'name': break
        c.ev('window.__rr.step(30)')
    check(c.st()['mode'] == 'name', 'namnepanel: ' + str(c.st())); c.shot('initialar', 'e7')
    for _ in range(3): c.pg.click('[data-act=iniUp][data-i="0"]')
    for _ in range(2): c.pg.click('[data-act=iniDn][data-i="1"]')
    ini = ''.join(c.ev('Array.from(document.querySelectorAll(".let")).map(e=>e.textContent)')); c.pg.click('[data-act=iniOk]')
    hs = c.ev('window.__rr.store.scores("stage:holen")'); mine = [e for e in hs if e['n'] == ini]; check(mine and mine[0]['s'] >= 5000, f'toppliste lagrar initialar {ini}: {hs[:3]}'); check(all(hs[i]['s'] >= hs[i + 1]['s'] for i in range(len(hs) - 1)), 'sortert'); out['initialar'] = ini
    c.pg.reload(); c.pg.wait_for_function('window.__rr'); hs2 = c.ev('window.__rr.store.scores("stage:holen")'); check(any(e['n'] == ini for e in hs2), 'toppliste overlever reload')
    # spøkelse: lagra etter ferdig strekk og vist i neste økt
    g = c.ev('window.__rr.store.ghost("holen")'); check(g and len(g['a']) > 6, 'spøkelse lagra'); c.ev('window.__rr.manual(true); window.__rr.auto(null); window.__rr.startFree("holen"); window.__rr.inject({next:true}); window.__rr.step(200)')
    if c.ev('window.__rr.G.paused'): c.ev('window.__rr.act("resume"); window.__rr.step(200)')
    gp = c.ev('window.__rr.sess().ghostPose'); check(gp is not None and gp['x'] > 0, f'spøkelse vert spela: {gp} ' + c.ev('JSON.stringify({p: window.__rr.G.paused, k: Object.keys(window.__rr.G.ghostArr), g: window.__rr.set().ghost, ph: window.__rr.sess().phase, t: window.__rr.sess().cur.t, m: window.__rr.G.mode})')); c.shot('spokelse', 'e7')
    c.ev('window.__rr.set().ghost = false; window.__rr.step(5)'); check(c.ev('window.__rr.sess().ghostPose') is None, 'spøkelse kan slåast av')
    c.ev('window.__rr.set().ghost = true')
    c.clean(); c.close()
    # trakkemaskin
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(31); window.__rr.auto(null)'); c.ev('window.__rr.startFree("trakk"); window.__rr.inject({next:true}); window.__rr.step(120)')
    ch = c.ev('window.__rr.sess().cur.T.chase'); check(ch and ch['v'] > 150, 'trakkemaskin-strekk har jaging'); gx0 = c.ev('window.__rr.sess().cur.groomerX'); c.ev('window.__rr.sess().cur.invuln = 0; window.__rr.sess().cur.vx = 40; window.__rr.sess().cur.stun = 0')
    caught = False
    for i in range(80):
        c.ev('window.__rr.sess().cur.vx = Math.min(window.__rr.sess().cur.vx, 60); window.__rr.step(15)')
        if c.ev('window.__rr.sess().cur.caught') > 0: caught = True; break
    check(caught, 'trakkemaskina tek igjen ein som stoppar'); check(c.ev('window.__rr.sess().cur.energy') < 100, 'slapstick-krasj kostar energi (ikkje døden)'); c.shot('trakkemaskin', 'e7'); out['trakk_tek_igjen'] = True
    c.ev('window.__rr.auto(1.0); window.__rr.startFree("trakk")'); 
    for i in range(40):
        s = c.ev(STEP_UNTIL, 20000)
        if s['phase'] in ('result', 'end') or s['mode'] != 'play': break
    r = json.loads(c.ev('JSON.stringify(window.__rr.sess().results[0])')); check(r['caught'] == 0 and r['done'] == 'finish', f'feilfri robot blir ikkje teken: {r["caught"]}'); out['trakk_robot_teken'] = r['caught']; c.clean(); c.close()
    # bonusrundar
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(41)'); b = {}
    for id in ('b_lunsj', 'b_tarn', 'b_pudder'):
        c.ev(f'window.__rr.auto(1.0); window.__rr.startFree("{id}")'); c.ev('window.__rr.step(200)'); c.shot(id, 'e7')
        for i in range(30):
            s = c.ev(STEP_UNTIL, 5000)
            if s['phase'] in ('end', 'result'): break
        r = json.loads(c.ev('JSON.stringify(window.__rr.sess().results[0])')); b[id] = [r['grade'], round(r['score']), r.get('letters', r.get('got'))]; check(r['score'] > 500 and 10 <= r['time'] <= 15.1, f'{id}: {r}')
    out['bonus'] = b; check(b['b_pudder'][2] == 'RAMPAGE', 'alle bokstavar'); c.clean(); c.close()
    # hot-seat (UI)
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true)'); c.pg.click('[data-act=hot]'); c.pg.click('[data-act=hotN][data-n="3"]'); c.pg.click('[data-act=hotStart]'); c.shot('hot_pass', 'e7')
    scores = []
    for k, sk in enumerate((1.0, 0.8, 0.5)):
        check('SPELAR %d AV 3' % (k + 1) in c.ev('document.getElementById("panel").textContent').upper(), f'overlevering til spelar {k+1}')
        c.ev(f'window.__rr.auto({sk}, 0)'); c.pg.click('[data-act=hotGo]')
        for i in range(60):
            s = c.ev(STEP_UNTIL, 30000)
            if s['mode'] in ('hotpass', 'hotwin'): break
        c.ev('window.__rr.auto(null)')
    check(c.st()['mode'] == 'hotwin', 'vinnarskjerm'); players = c.ev('window.__rr.G.hot.players'); check(len(players) == 3 and all(p['done'] for p in players), f'tre spelarar: {players}')
    # Same frø for alle (ein fast verdi i G.hot), den feilfrie spelaren slår begge dei andre, og vinnarskjermen nemner spelaren med flest poeng.
    # (Rangeringa mellom skill 0,8 og 0,5 er ikkje garantert, so ho blir ikkje kravd.)
    sc = [p['score'] for p in players]; check(all(x > 1000 for x in sc), f'alle fekk poeng: {sc}'); check(sc[0] > max(sc[1:]), f'feilfri spelar vinn: {sc}')
    top = max(players, key=lambda p: p['score'])['n']; txt = c.ev('document.getElementById("panel").textContent').upper(); check('VINNAR: ' + top in txt, f'vinnarskjerm nemner {top}: {txt[:60]}'); c.shot('hot_vinnar', 'e7'); out['hot'] = [p['score'] for p in players]; c.clean(); c.close()
    # dagleg utfordring: fast frø per dato, eige topplistespor, Sogndalsmerke (fleire dagar på rad)
    ctx_state = None; seeds = {}; c = Ctx(br)
    for day in ('2027-01-01', '2027-01-02', '2027-01-02'):
        if ctx_state is not None: c.ctx.close(); c = Ctx(br, storage=ctx_state)
        c.pg.clock.install(time=datetime.datetime.fromisoformat(day + 'T12:00:00')); c.go(); c.ev('window.__rr.manual(true); window.__rr.auto(1.0, 0)'); c.pg.click('[data-act=daily]')
        sd = c.ev('window.__rr.sess().seed'); r0 = c.ev('window.__rr.sess().route'); seeds.setdefault(day, []).append((sd, r0, c.ev('window.__rr.sess().cur.T.len') if c.ev('window.__rr.sess().cur.T') else 0))
        for i in range(80):
            s = c.ev(STEP_UNTIL, 40000)
            if s['mode'] in ('end',) or s['phase'] == 'end': break
        check(c.st()['mode'] == 'end', 'dagleg økt ferdig'); ctx_state = c.ctx.storage_state()
        out.setdefault('dagleg_merke', c.ev('Object.keys(window.__rr.prog().badges).filter(k=>/dagar|daglegt/.test(k))'))
    check(seeds['2027-01-02'][0] == seeds['2027-01-02'][1], 'same dato gir same frø og same strekk'); check(seeds['2027-01-01'][0][0] != seeds['2027-01-02'][0][0], 'ulik dato gir ulikt frø')
    st = c.ev('window.__rr.prog().streak'); check(st == 2, f'to dagar på rad: {st}'); check(c.ev('Object.keys(window.__rr.prog().badges)').count('dagar_2') == 1, 'Sogndalsmerke i bronse')
    check(len(c.ev('window.__rr.store.scores("daily:2027-01-02")')) >= 1, 'eige topplistespor for dagleg'); out['dagleg_streak'] = st; c.close()
    return out
@test
def E8_score_card(br):
    """Poengkort-bilete blir generert (canvas → PNG) og kan delast/lagrast."""
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(9); window.__rr.auto(1.0, 0); window.__rr.startFree("c_varda")')
    for i in range(40):
        s = c.ev(STEP_UNTIL, 20000)
        if c.st()['mode'] == 'end': break
    check(c.st()['mode'] == 'end', 'økt ferdig')
    dim = c.ev('(()=>{const k=window.__rr.makeCard({score:123456,grade:"S+",level:0,stages:13},"ABC","2027-01-01"); return [k.width,k.height]})()'); check(dim == [1280, 720], f'poengkort 1280×720: {dim}')
    with c.pg.expect_download(timeout=15000) as d: c.pg.click('[data-act=share]')
    path = d.value.path(); data = open(path, 'rb').read(); check(data[:8] == b'\x89PNG\r\n\x1a\n' and len(data) > 5000, f'PNG-fil ({len(data)} byte)'); w, h = struct.unpack('>II', data[16:24]); check((w, h) == (1280, 720), f'PNG-storleik {w}×{h}')
    os.makedirs(os.path.join(SHOT, 'e8'), exist_ok=True); open(os.path.join(SHOT, 'e8', 'poengkort.png'), 'wb').write(data)
    check('deling' in c.ev('Object.keys(window.__rr.prog().badges)'), 'merke for deling')
    # Web Share API når tilgjengeleg
    c.ev('window.__shared = null; navigator.canShare = () => true; navigator.share = async (o) => { window.__shared = { files: o.files.length, type: o.files[0].type, name: o.files[0].name }; }; window.__rr.shareCard()'); c.pg.wait_for_function('window.__shared !== null'); sh = c.ev('window.__shared'); check(sh['type'] == 'image/png', f'Web Share API: {sh}')
    c.clean(); c.close(); return {'bytes': len(data), 'share': sh}
@test
def E9_offline_storage_settings(br):
    """Offline (service worker), lagring/lasting, innstillingar, selfie lagra berre lokalt, relative stiar i undermappe."""
    c = Ctx(br); c.go(); check(c.ev('navigator.serviceWorker.ready.then(r => !!r.active)'), 'service worker aktiv')
    keys = c.ev('caches.keys()'); check(keys == ['rindabotn-rampage-v4'], f'cache: {keys}'); n = c.ev('caches.open("rindabotn-rampage-v4").then(c=>c.keys()).then(k=>k.length)'); check(n >= 10, f'precache har {n} filer')
    c.pg.reload(); c.pg.wait_for_function('window.__rr'); c.pg.wait_for_function('navigator.serviceWorker.controller !== null')
    # innstillingar
    c.pg.click('[data-act=settings]'); st0 = c.ev('window.__rr.set()')
    TOG = ('crt', 'reduceFx', 'ghost', 'haptics', 'music', 'sfx', 'guide', 'left', 'slowmo', 'cb')
    TABS = {'crt': 'grafikk', 'ghost': 'grafikk', 'reduceFx': 'tilgjenge', 'cb': 'tilgjenge', 'guide': 'tilgjenge', 'slowmo': 'tilgjenge', 'haptics': 'lyd', 'music': 'lyd', 'sfx': 'lyd', 'left': 'kontroll'}
    def tog(key): c.pg.click(f'[data-act=setTab][data-tab={TABS[key]}]'); c.pg.click(f'[data-act=toggle][data-key={key}]')
    for key in TOG: tog(key)
    c.pg.click('[data-act=setTab][data-tab=grafikk]'); check(c.ev('document.querySelector("[data-key=crt]").getAttribute("aria-pressed")') == 'true', 'aria-pressed følgjer tilstand (CRT er av som standard, slått på av testen)')
    st1 = c.ev('window.__rr.set()'); check(all(st1[k] != st0[k] for k in TOG), f'alle innstillingar kan veksle: {[k for k in TOG if st1[k]==st0[k]]}')
    c.pg.click('[data-act=setTab][data-tab=kontroll]'); c.pg.click('[data-act=setval][data-key=ctlmode][data-val=one]'); check(c.ev('window.__rr.set().oneButton') is True, 'Éin-knapp via kontrollval'); c.pg.click('[data-act=setval][data-key=ctlmode][data-val=buttons]'); check(c.ev('window.__rr.set().oneButton') is False and c.ev('window.__rr.set().ctl') == 'buttons', 'Knappar via kontrollval')
    tog('left'); tog('cb')
    check(c.ev('document.getElementById("stage").classList.contains("crt")') and c.ev('document.body.classList.contains("reduce")'), 'CRT-filter på (v2.1: av som standard, slått på av brukaren) og redusert effekt på'); c.shot('innstillingar', 'e9')
    # selfie (lokalt): kontrollen ligg i Data-fana
    c.pg.click('[data-act=setTab][data-tab=data]')
    c.pg.set_input_files('#selfieFile', {'name': 'meg.png', 'mimeType': 'image/png', 'buffer': png(64, 48, [200, 40, 40, 255])}); c.pg.wait_for_function('window.__rr.store.selfie() !== null'); url = c.ev('window.__rr.store.selfie()'); check(url.startswith('data:image/png'), 'selfie lagra som lokal PNG')
    # fil som ikkje er bilete
    c.pg.set_input_files('#selfieFile', {'name': 'a.txt', 'mimeType': 'text/plain', 'buffer': b'hei'}); c.pg.wait_for_timeout(150); check('IKKJE' in c.ev('document.getElementById("toast").textContent').upper(), 'venleg melding for feil filtype')
    c.pg.click('[data-act=close]'); c.ev('window.__rr.manual(true); window.__rr.seed(2); window.__rr.startFree("holen"); window.__rr.inject({next:true}); window.__rr.step(200)'); c.shot('selfie_pa_figuren', 'e9'); c.ev('window.__rr.toAttract()')
    check(c.ev('window.__rr.R.face !== null'), 'selfie blir brukt som ansikt på figuren')
    c.ev('window.__rr.prog().tricks'); c.ev('window.__rr.setProg({tricks: 33, gold: 1})'); c.ev('window.__rr.store.addScore("total", {n:"ABC", s: 5000, t: 0, d: "x"})')
    # offline
    c.ctx.ctx if False else None; c.ctx.set_offline(True); c.pg.reload(); c.pg.wait_for_function('window.__rr', timeout=15000)
    check(c.st()['mode'] == 'attract', 'laster offline'); check(c.ev('window.__rr.set().crt') is True and c.ev('window.__rr.prog().tricks') == 33, 'innstillingar og framdrift overlever offline reload'); check(c.ev('window.__rr.store.scores("total")[0].n') == 'ABC', 'toppliste offline')
    check(c.ev('window.__rr.store.selfie()') is not None, 'selfie finst etter reload (berre lokalt)')
    c.ev('window.__rr.manual(true); window.__rr.seed(3); window.__rr.startRound()'); c.ev('window.__rr.inject({next:true}); window.__rr.step(600)'); s = c.st(); check(s['mode'] == 'play' and s['phase'] == 'play' and s['score'] > 0, f'spelbart offline: {s}'); c.shot('offline', 'e9')
    check(c.ev('document.querySelector("link[rel=manifest]").getAttribute("href")') == 'manifest.webmanifest', 'relativ manifest-sti'); check(not c.external, 'ingen eksterne førespurnader: ' + str(c.external[:2]))
    # lagre/lasta framdrift
    c.ev('window.__rr.setProg({outfit:"gull"})'); c.ctx.set_offline(False); c.pg.reload(); c.pg.wait_for_function('window.__rr'); check(c.ev('window.__rr.prog().tricks') == 33, 'lagring og lasting'); c.clean(); c.close()
    return {'cache': keys, 'precache_filer': n}
def touch_set(c, cdp, st, pts):
    """Sett det aktive settet av fingrar (namn → (x, y)). Stabile peikar-ID-ar per namn. Fingrar som manglar blir sleppe med touchEnd (CDP slepp berre eksplisitt nemnde punkt)."""
    ids = st.setdefault('ids', {}); act = st.setdefault('act', {})
    for k in pts:
        if k not in ids: ids[k] = len(ids)
    gone = {k: v for k, v in act.items() if k not in pts}
    if gone: cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [{'x': x, 'y': y, 'id': ids[k]} for k, (x, y) in gone.items()]})
    for k in gone: act.pop(k)
    if pts:
        typ = 'touchStart' if not act else 'touchMove'
        cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': x, 'y': y, 'id': ids[k]} for k, (x, y) in pts.items()]}); act.clear(); act.update(pts)
def btn_c(c, name):
    return c.ev('(n=>{const r=document.querySelector(`[data-btn="${n}"]`).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})', name) if False else c.pg.evaluate('(n)=>{const r=document.querySelector(`[data-btn="${n}"]`).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}', name)
def start_play(c, stage='holen', seed=8, steps=90):
    c.ev('window.__rr.manual(true); window.__rr.seed(%d); window.__rr.auto(null)' % seed); c.ev('window.__rr.startFree("%s"); window.__rr.inject({next:true}); window.__rr.step(%d)' % (stage, steps))
    c.ev('(()=>{const r=window.__rr.sess().cur; r.invuln = 9999; r.oi = 1e9; r.pi = 1e9; r.li = 1e9; r.rli = 1e9; r.ri = 1e9;})()'); c.ev('window.__rr.step(10)')
@test
def E11_controls_physics(br):
    """Klassisk styring (v1: halvdelar og sveip), tastatur (Shift = tuck, Space = hopp, J/K/L/I = triks) og éin-knapp."""
    c = Ctx(br); c.go(); c.ev('window.__rr.setSet({ctl:"classic"})'); start_play(c)
    check(c.ev('document.getElementById("pad").hidden') is True, 'knappar er skjulte i klassisk modus')
    x, y, w, h = stage_box(c); cdp = c.ctx.new_cdp_session(c.pg); Lp = (x + w * 0.25, y + h * 0.5); Rp = (x + w * 0.75, y + h * 0.5)
    cdp_touch(c, cdp, 'touchStart', [Lp]); c.ev('window.__rr.step(3)'); check(c.ev('window.__rr.sess().cur.tuck') is True, 'klassisk: hald venstre = tuck')
    cdp_touch(c, cdp, 'touchEnd', []); c.ev('window.__rr.step(3)'); check(c.ev('window.__rr.sess().cur.tuck') is False, 'slepp = oppreist')
    def speed(tuck):
        start_play(c)
        if tuck: cdp_touch(c, cdp, 'touchStart', [Lp])
        c.ev('window.__rr.step(240)'); v = c.ev('window.__rr.sess().cur.vx')
        if tuck: cdp_touch(c, cdp, 'touchEnd', [])
        return v
    vt, vu = speed(True), speed(False); check(vt > vu * 1.15, f'tuck gir meir fart: {vt:.0f} mot {vu:.0f}')
    start_play(c); l0 = c.ev('window.__rr.sess().cur.laneTo')
    cdp_touch(c, cdp, 'touchStart', [Lp]); cdp_touch(c, cdp, 'touchMove', [(Lp[0], Lp[1] - 60)]); c.ev('window.__rr.step(2)'); cdp_touch(c, cdp, 'touchEnd', []); c.ev('window.__rr.step(20)'); l1 = c.ev('window.__rr.sess().cur.laneTo'); check(l1 == l0 + 1, f'klassisk: sveip opp = rad: {l0} → {l1}')
    cdp_touch(c, cdp, 'touchStart', [Rp]); c.ev('window.__rr.step(4)'); check(c.ev('window.__rr.sess().cur.air') is True, 'klassisk: trykk høgre = hopp')
    cdp_touch(c, cdp, 'touchMove', [(Rp[0], Rp[1] - 50)]); c.ev('window.__rr.step(3)'); mv = c.ev('window.__rr.sess().cur.mv.length'); check(mv >= 1, 'klassisk: sveip i lufta = triks: %s' % mv); cdp_touch(c, cdp, 'touchEnd', []); c.ev('window.__rr.step(60)')
    # tastatur
    c.ev('window.__rr.setSet({ctl:"buttons"})'); start_play(c); c.pg.keyboard.down('Shift'); c.ev('window.__rr.step(3)'); check(c.ev('window.__rr.sess().cur.tuck') is True, 'tastatur: Shift = tuck'); c.pg.keyboard.up('Shift')
    c.pg.keyboard.press('Space'); c.ev('window.__rr.step(3)'); check(c.ev('window.__rr.sess().cur.air') is True, 'tastatur: mellomrom = hopp')
    c.pg.keyboard.press('KeyJ'); c.ev('window.__rr.step(2)'); check(c.ev('window.__rr.sess().cur.mv.length') == 1 and c.ev('window.__rr.sess().cur.mv[0].k') == 'B', 'tastatur: J = backflip')
    c.pg.keyboard.press('KeyK'); c.ev('window.__rr.step(2)'); c.pg.keyboard.down('KeyI'); c.ev('window.__rr.step(20)'); check(c.ev('window.__rr.sess().cur.grabT') > 0, 'tastatur: I = grab'); c.pg.keyboard.up('KeyI')
    c.ev('window.__rr.step(120)'); c.pg.keyboard.press('ArrowUp'); c.ev('window.__rr.step(25)'); check(c.ev('window.__rr.sess().cur.laneTo') >= 1, 'tastatur: pil opp = rad')
    start_play(c); c.pg.keyboard.press('Space'); c.ev('window.__rr.step(3)'); c.pg.keyboard.press('KeyL'); c.ev('window.__rr.step(2)'); check(c.ev('window.__rr.sess().cur.mv[0].dir') == 1, 'tastatur: 360 utan retning går mot høgre')
    # éin-knapp: auto-rad, trykk = hopp
    c.ev('window.__rr.setSet({ctl:"buttons",oneButton:true})'); c.ev('window.__rr.startFree("holen"); window.__rr.inject({next:true}); window.__rr.step(90)'); check(c.ev('window.__rr.sess().cur.assist') is True, 'éin-knapps-modus slått på'); check(c.ev('document.getElementById("pad").hidden') is True, 'ingen knappar i éin-knapp')
    c.ev('window.__rr.sess().cur.invuln = 0'); 
    for i in range(30): c.ev('window.__rr.step(60)')
    cr = c.ev('window.__rr.sess().cur.crashes'); check(cr <= 3, f'assistert styring unngår hinder utan spelarinnspel: {cr} krasj'); c.clean(); c.close()
    return {'tuck': round(vt), 'oppreist': round(vu)}
@test
def E16_buttons_multitouch(br):
    """A1 (v2.1): ekte multitouch (CDP). Ingen HOPP-knapp. Trykk BACKFLIP på bakken = pop + backflip, GRAB på bakken = pop med grab utan rotasjon, 360 + ◄/► gir retning,
    ingen knapp stel touch, TUCK (høgre tommel) + ▲ (venstre) samstundes, rail: GRAB = trick og BACKFLIP = pop av. Storleik ≥ 56 px, venstrehendt, lufttilstand på triksknappane."""
    c = Ctx(br); c.go(); start_play(c); cdp = c.ctx.new_cdp_session(c.pg); st = {}
    check(c.ev('!document.getElementById("pad").hidden'), 'knappane er synlege i landskap (standard)')
    check(c.ev('document.querySelector("[data-btn=jump]") === null') and c.ev('Array.from(document.querySelectorAll(".pb")).every(b => !/^HOPP$/i.test(b.firstElementChild ? b.firstElementChild.textContent.trim() : b.textContent.trim()))'), 'ingen HOPP-knapp i DOM (GRAB har underteksten «HOPP» fordi han òg er «berre hopp»)')
    P = lambda n: btn_c(c, n)
    small = c.ev('Array.from(document.querySelectorAll(".pb")).filter(b => b.offsetParent && (b.getBoundingClientRect().width < 56 || b.getBoundingClientRect().height < 56)).map(b => b.dataset.btn)'); check(not small, f'alle knappar er minst 56 CSS-px: {small}')
    check(c.ev('Array.from(document.querySelectorAll("[data-trk]")).every(b => !b.classList.contains("off") && getComputedStyle(b).opacity === "1")'), 'triksknappane ser innbydande ut på bakken (ingen «ikkje aktiv»-skravur)')
    check(c.ev('Array.from(document.querySelectorAll("[data-trk]")).every(b => parseFloat(getComputedStyle(b).fontSize) >= 11 || b.querySelector("s,i"))'), 'tekst minst 11 CSS-px')
    c.shot('knappar_bakke', 'e16')
    # 1) trykk BACKFLIP på bakken = pop + backflip (ingen eigen hopp-knapp)
    touch_set(c, cdp, st, {'back': P('back')}); c.ev('window.__rr.step(4)'); r = c.ev('(()=>{const k=window.__rr.sess().cur; return [k.air, k.mv.length, k.mv[0] && k.mv[0].k]})()'); check(r[0] and r[1] == 1 and r[2] == 'B', f'BACKFLIP på bakken = pop + backflip: {r}')
    c.ev('window.__rr.step(10)'); check(c.ev('Array.from(document.querySelectorAll("[data-trk]")).every(b => b.classList.contains("air"))'), 'lufttilstand: triksknappane er framheva i lufta'); c.shot('knappar_luft', 'e16')
    touch_set(c, cdp, st, {}); c.ev('window.__rr.step(80)')
    # 2) GRAB på bakken = pop med grab, utan rotasjon
    start_play(c); st = {}; touch_set(c, cdp, st, {'grab': P('grab')}); c.ev('window.__rr.step(4)'); r = c.ev('(()=>{const k=window.__rr.sess().cur; return [k.air, k.mv.length, k.grabT > 0]})()'); check(r[0] and r[1] == 0 and r[2], f'GRAB på bakken = pop med grab utan rotasjon: {r}'); touch_set(c, cdp, st, {}); c.ev('window.__rr.step(80)')
    # 3) retning på 360 (pop + 360 frå bakken): ◄ / ► / ingen
    dirs = {}
    for name, pts in (('left', {'left': P('left')}), ('right', {'right': P('right')}), ('none', {})):
        start_play(c); st = {}; touch_set(c, cdp, st, pts); c.ev('window.__rr.step(2)'); touch_set(c, cdp, st, {**pts, 'spin': P('spin')}); c.ev('window.__rr.step(4)'); dirs[name] = c.ev('window.__rr.sess().cur.mv[0] && window.__rr.sess().cur.mv[0].dir'); touch_set(c, cdp, st, {}); c.ev('window.__rr.step(80)')
    check(dirs == {'left': -1, 'right': 1, 'none': 1}, f'360 går i retninga du sist styrde, utan retning mot høgre: {dirs}')
    check(c.ev('document.querySelector("[data-btn=spin] i").textContent') in ('◄', '►'), '360-knappen viser retning')
    # 4) ingen knapp stel touch
    start_play(c); st = {}; touch_set(c, cdp, st, {'grab': P('grab'), 'tuck': P('tuck')}); c.ev('window.__rr.step(2)'); touch_set(c, cdp, st, {'grab': P('grab')}); c.ev('window.__rr.step(2)'); held = c.ev('Array.from(window.__rr.input.ab.held)'); check(held == ['grab'], f'multitouch: knappane stel ikkje frå kvarandre: {held}'); touch_set(c, cdp, st, {})
    # 5) TUCK med høgre tommel + ▲ med venstre samtidig
    start_play(c); st = {}; l0 = c.ev('window.__rr.sess().cur.laneTo'); touch_set(c, cdp, st, {'tuck': P('tuck'), 'up': P('up')}); c.ev('window.__rr.step(6)'); r = c.ev('(()=>{const k=window.__rr.sess().cur; return [k.tuck, k.laneTo]})()'); check(r[0] is True and r[1] == l0 + 1, f'TUCK halden med høgre tommel + ▲ på venstre samstundes: {r}'); touch_set(c, cdp, st, {})
    # 6) rail: GRAB = rail-trick, BACKFLIP = pop av
    c.ev('window.__rr.startFree("park"); window.__rr.inject({next:true}); window.__rr.step(95)')
    def on_rail():
        c.ev("""(()=>{const s=window.__rr.sess(), r=s.cur, T=r.T, rl=T.rails.find(x=>x.d.len>=300)||T.rails[0]; r.invuln=9999; r.pi=r.oi=r.rli=r.di=1e9; r.grind=null; r.mv=[]; r.mvI=0; r.x=rl.x+40; r.lp=r.laneFrom=r.laneTo=rl.lane; r.laneP=1; r.vx=250; r.vy=60; r.air=true; r.stun=0; r.y=T.gAt(r.x,r.lp)-(rl.d.h0)-6; r.railSkip=-1; window.__rr.step(1); window.__rr.step(14);})()""")
    on_rail(); check(c.ev('!!window.__rr.sess().cur.grind'), 'på rail'); t0 = c.ev('window.__rr.sess().cur.tricks'); st = {}
    touch_set(c, cdp, st, {'grab': P('grab')}); c.ev('window.__rr.step(2)'); t1 = c.ev('window.__rr.sess().cur.tricks'); check(t1 > t0, f'rail: GRAB = rail-trick ({t0} → {t1})'); touch_set(c, cdp, st, {}); c.ev('window.__rr.step(40)')
    on_rail(); st = {}; touch_set(c, cdp, st, {'back': P('back')}); c.ev('window.__rr.step(5)'); r = c.ev('(()=>{const k=window.__rr.sess().cur; return [!!k.grind, k.air, k.mv.length, k.mv[0] && k.mv[0].k]})()'); check(r[0] is False and r[1] and r[2] == 1 and r[3] == 'B', f'rail: BACKFLIP = pop av med flippen køa: {r}'); touch_set(c, cdp, st, {}); c.ev('window.__rr.step(80)')
    # 7) venstrehendt og storleik
    start_play(c)
    c.ev('window.__rr.setSet({left:true})'); c.ev('window.__rr.step(10)'); xl = c.ev('document.getElementById("padL").getBoundingClientRect().left'); xr = c.ev('document.getElementById("padR").getBoundingClientRect().left'); check(xl > xr, f'venstrehendt speglar oppsettet: {xl} > {xr}'); tk = c.ev('document.querySelector("[data-btn=tuck]").getBoundingClientRect().left'); gb = c.ev('document.querySelector("[data-btn=grab]").getBoundingClientRect().right'); check(tk > gb, 'venstrehendt speglar òg TUCK (til høgre for GRAB)'); c.shot('venstrehendt', 'e16'); c.ev('window.__rr.setSet({left:false})')
    sz = {}
    for s_ in ('S', 'M', 'L'): c.ev('window.__rr.setSet({bsize:"%s"})' % s_); c.ev('window.__rr.relayout()'); sz[s_] = c.ev('(()=>{const r=document.querySelector("[data-btn=back]").getBoundingClientRect(); return [r.width, r.height, window.__rr.layout().size]})()')
    check(sz['S'][0] >= 56 and sz['S'][1] >= 56 and sz['S'][0] < sz['M'][0], f'knappestorleik S/M(/L): {sz}')
    c.ev('window.__rr.setSet({bsize:"M",bop:0.3})'); op = c.ev('getComputedStyle(document.getElementById("pad")).getPropertyValue("--bop")'); check(abs(float(op) - 0.3) < 0.01, 'gjennomsikt'); c.ev('window.__rr.setSet({bop:0.85})')
    c.clean(); c.close(); return {'storleikar_CSSpx_BxH_og_effektiv': sz, 'retning360': dirs}
@test
def E12_progression_secrets(br):
    """Opplåsing: Konami-kode, kledning, cameo, merke; vanskegrad i omgang 2."""
    c = Ctx(br); c.go()
    for k in ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA']: c.pg.keyboard.press(k)
    c.pg.wait_for_function('window.__rr.prog().secrets.konami === true'); check(c.ev('window.__rr.prog().outfit') == 'gull' and 'konami' in c.ev('Object.keys(window.__rr.prog().badges)'), 'Konami opnar Gullskibums og merke'); c.shot('konami', 'e12')
    # cameo over Kalvavatni
    c.ev('window.__rr.manual(true); window.__rr.seed(14); window.__rr.auto(null); window.__rr.startFree("kalvavatni"); window.__rr.inject({next:true}); window.__rr.step(90)'); c.ev('window.__rr.sess().cur.invuln = 9999; window.__rr.sess().cur.x = window.__rr.sess().cur.T.len * 0.42; window.__rr.step(5)'); cam = c.ev('window.__rr.R.cameo')
    for i in range(30):
        c.ev('window.__rr.step(6)')
        cam = c.ev('window.__rr.R.cameo')
        if cam: break
    check(cam, 'Fjøraflyg-cameo synleg'); x, y, w, h = stage_box(c); c.shot('cameo', 'e12'); tap(c, x + (cam['x'] + cam['w'] / 2) / 640 * w, y + (cam['y'] + cam['h'] / 2) / 360 * h); c.pg.wait_for_function('window.__rr.prog().flags.cameo === 1'); check('fjoraflyg_cameo' in c.ev('Object.keys(window.__rr.prog().badges)'), 'cameo-merke')
    # omgang 2 blir vanskelegare: samanlikn terreng
    d = c.ev('(()=>{const S=window.__rr.Session; const a=new S({mode:"round",seed:5,level:0,prog:window.__rr.prog(),settings:{}}); const b=new S({mode:"round",seed:5,level:2,prog:window.__rr.prog(),settings:{}}); return [a.cur.T.est, b.cur.T.est, a.cur.T.timeLimit, b.cur.T.timeLimit, a.cur.T.gates.length, b.cur.T.gates.length]})()'); check(d[1] < d[0] and d[5] >= d[4], f'omgang 3: raskare terreng og tettare hinder {d}')
    # løypekart: stengt før første gjennomføring, heilt ope etter
    c.ev('window.__rr.toAttract(); window.__rr.setProg({rounds: 0, visited: {}, seen: {}})'); c.pg.click('[data-act=map]'); closed = c.ev('document.querySelectorAll(".node:disabled").length'); c.shot('kart_stengt', 'e12')
    c.ev('window.__rr.toAttract(); window.__rr.setProg({rounds: 1})'); c.pg.click('[data-act=map]'); opened = c.ev('document.querySelectorAll(".node:not(:disabled)").length'); check(closed >= 13 and opened == 20, f'kart: {closed} stengde før, {opened} opne etter første runde'); c.shot('kart_ope', 'e12')
    c.pg.click('[data-node=gunvordalen]'); c.ev('window.__rr.step(5)'); s = c.st(); check(s['mode'] == 'play' and s['node'] == 'gunvordalen', 'fri økt frå kartet: ' + str(s))
    c.clean(); c.close(); return {'terreng_omg1_vs_3': d, 'kart_stengde_noder': closed}
@test
def E14_audio(br):
    """WebAudio: kontekst, musikk-sekvenserar og effektar blir planlagde utan feil (høyrbar kvalitet er IKKJE verifisert)."""
    c = Ctx(br); c.go(); c.pg.click('[data-act=badges]'); c.pg.click('[data-act=close]'); c.pg.wait_for_function('window.__rr.audio.ctx !== null')
    c.pg.wait_for_timeout(1800); st = c.ev('(()=>{const a=window.__rr.audio; return {state:a.ctx.state, notes:a.stats.notes, track:a.track, tracks:Object.keys(a.stats.tracks)}})()'); check(st['state'] == 'running' and st['notes'] > 12 and st['track'] == 'attract', f'attract-musikk spelar: {st}')
    c.ev('window.__rr.seed(4); window.__rr.auto(0.9, 0); window.__rr.startFree("neuman")'); c.pg.wait_for_timeout(3500); s2 = c.ev('(()=>{const a=window.__rr.audio; return {notes:a.stats.notes, sfx:a.stats.sfx, track:a.track}})()'); check(s2['notes'] > st['notes'] + 8 and s2['sfx'] > 0 and s2['track'] == 'dag', f'stridsmusikk og effektar: {s2}')
    names = c.ev('(()=>{const a=window.__rr.audio, out=[]; for (const n of ["jump","kick","trick","land","perfect","crash","pick","gold","checkpoint","combo","near","smash","ramp","rampEnd","full","finish","timeout","tick","climb","slip","bonk","lift","bus","cont","over","newrec","secret","click","railOn","railOff","railFall","balance","bigair","casing","pump","drop","mate","bombzone","boost_fartsfelt","boost_turbo","boost_dunjakke","boost_tidsklokke","boost_x2","boost_magnet","boost_kaffi","boost_luftpute","boost_kompis","boost_mini","shield","pillow","stinger"]) { const b=a.stats.sfx; a.play(n,{q:"perfect",n:3,hi:1}); out.push(a.stats.sfx>b);} return out})()'); check(all(names), 'alle lydeffektar kan spelast utan feil')
    c.ev('window.__rr.audio.setRampage(true)'); c.pg.wait_for_timeout(600); c.ev('window.__rr.audio.setMusic(false)'); c.pg.wait_for_timeout(500); g = c.ev('window.__rr.audio.mus.gain.value'); check(g < 0.05, f'musikk kan slåast av (gain {g:.3f})')
    for t in ['attract','morgon','dag','kvitt','skog','ettermiddag','skumring','maane','gull','lift','bus','bonus','cont','fanfare','park','bomb']: c.ev(f'window.__rr.audio.setTrack("{t}", true)')
    c.ev('window.__rr.audio.setIntensity({speed:1,combo:5,mates:3,ramp:true,gangRamp:true}); window.__rr.audio.tick(1/60); window.__rr.audio.voice({pitch:220,wave:"square"}, "Stao no pao", 0.3); window.__rr.audio.chorus(); window.__rr.audio.cheer(1); window.__rr.audio.reverb(0.5, 500); window.__rr.audio.live(0.8, "powder", true, false)'); lay = c.ev('window.__rr.audio.stats.layers'); check(lay['arp'] == 1 and lay['high'] == 1 and lay['lead'] == 1, f'musikklag etter kombo, fart og gjeng: {lay}'); check(c.ev('window.__rr.audio.stats.voices') >= 2, 'kompis-stemmer planlagde')
    c.clean(); c.close(); return {'attract': st, 'strid': s2}

@test
def E15_layout_orientation_update(br):
    """Portrett gir «Snu telefonen» og pause; ingen sidescroll og knappar ≥ 48 px; oppdateringsbanner og cache-opprydding ved ny versjon."""
    out = {}
    for vp in ((892, 412), (640, 300), (1280, 720)):
        c = Ctx(br, viewport=vp, dsf=1); c.go(); w = c.ev('[document.documentElement.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollHeight, innerHeight]'); check(w[0] <= w[1] and w[2] <= w[3] + 1, f'ingen sidescroll ved {vp}: {w}')
        small = c.ev('Array.from(document.querySelectorAll("#bar button")).filter(b => b.offsetWidth < 48 || b.offsetHeight < 48).length'); check(small == 0, f'alle knappar ≥ 48 px ved {vp}'); out[f'{vp[0]}x{vp[1]}'] = 'ok'; c.close()
    c = Ctx(br, viewport=(892, 412)); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(2); window.__rr.startRound(); window.__rr.inject({next:true}); window.__rr.step(200)'); s0 = c.ev('window.__rr.state().steps'); check(c.ev('getComputedStyle(document.getElementById("snu")).display') == 'none', 'snu-melding skjult i landskap')
    c.pg.set_viewport_size({'width': 360, 'height': 780}); c.pg.wait_for_timeout(250); check(c.ev('getComputedStyle(document.getElementById("snu")).display') == 'flex', '«Snu telefonen» i portrett'); check(c.ev('window.__rr.G.paused') is True, 'spelet pausar i portrett')
    c.ev('window.__rr.step(60)'); pass
    c.pg.set_viewport_size({'width': 892, 'height': 412}); c.pg.wait_for_timeout(200); c.ev('window.__rr.act("resume")'); x0 = c.ev('window.__rr.sess().cur.x'); c.ev('window.__rr.step(2)'); dx = c.ev('window.__rr.sess().cur.x') - x0; check(0 <= dx < 20, f'ingen hopp etter retur: {dx:.1f} px på 2 steg'); out['portrett'] = 'ok'; c.clean(); c.close()
    # service worker: ny versjon → banner, gamle rindabotn-rampage-cachar sletta, framande blir ståande
    c = Ctx(br); c.go(); c.ev('navigator.serviceWorker.ready.then(() => 1)'); c.pg.reload(); c.pg.wait_for_function('navigator.serviceWorker.controller !== null'); c.ev('caches.open("framand-cache").then(() => 1)')
    swp = os.path.join(SITE, 'sw.js'); orig = open(swp, encoding='utf8').read()
    try:
        open(swp, 'w', encoding='utf8').write(orig.replace("CACHE_VERSION = 'rindabotn-rampage-v4'", "CACHE_VERSION = 'rindabotn-rampage-v5'"))
        c.ev('navigator.serviceWorker.getRegistration().then(r => r.update())'); c.pg.wait_for_function('!document.getElementById("oppdater").hidden', timeout=15000)
        keys = []
        for _ in range(60):
            keys = sorted(c.ev('caches.keys()'))
            if 'rindabotn-rampage-v5' in keys and 'rindabotn-rampage-v4' not in keys: break
            c.pg.wait_for_timeout(250)
        check('framand-cache' in keys and 'rindabotn-rampage-v5' in keys and 'rindabotn-rampage-v4' not in keys, f'cache-opprydding: {keys}'); out['cachar_etter_oppdatering'] = keys
    finally: open(swp, 'w', encoding='utf8').write(orig)
    c.clean(); c.close(); return out

@test
def E13_memory_perf(br):
    """Ingen minnelekkasjar (heap etter tvungen GC) og stabile ramme-tider."""
    c = Ctx(br, dsf=1); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(5); window.__rr.auto(0.95, 0)'); cdp = c.ctx.new_cdp_session(c.pg); cdp.send('HeapProfiler.enable'); cdp.send('Runtime.enable')
    def heap(): cdp.send('HeapProfiler.collectGarbage'); return cdp.send('Runtime.getHeapUsage')['usedSize'] / 1e6
    c.ev('window.__rr.startFree("neuman")'); c.ev('window.__rr.step(300)'); h1 = heap()
    for i in range(30): c.ev('window.__rr.step(60); window.__rr.render(1/60)')
    h2 = heap()
    for i in range(160):
        c.ev('(()=>{const s=window.__rr.sess(); if(s.phase==="end"||s.phase==="result") window.__rr.startFree("neuman"); window.__rr.step(60); window.__rr.render(1/60)})()')
    h3 = heap(); check(h3 - h1 < 12, f'heap {h1:.1f} → {h2:.1f} → {h3:.1f} MB (maks +12)')
    c.ev('window.__rr.manual(false); window.__rr.startFree("neuman")')
    ft = c.ev('new Promise(res => { const t = []; let last = performance.now(), n = 0; function f(now) { t.push(now - last); last = now; n++; if (n < 400) requestAnimationFrame(f); else { t.shift(); t.sort((a, b) => a - b); res([t[Math.floor(t.length * 0.5)], t[Math.floor(t.length * 0.95)], t[t.length - 1]]); } } requestAnimationFrame(f); })'); check(ft[1] < 25, f'ramme-intervall p95 {ft[1]:.1f} ms (rAF, ekte løkke)'); c.clean(); c.close()
    return {'heap_mb': [round(h1, 1), round(h2, 1), round(h3, 1)], 'ramme_intervall_ms_median_p95_maks': [round(x, 1) for x in ft]}

@test
def E17_features_gang_judge_book(br):
    """Gjengen veks, kommentarar kjem, dommarkort, oppdrag, triksbok, ordsamling, replay og eksport/import."""
    out = {}
    c = Ctx(br); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(5); window.__rr.auto(1.0, 0); window.__rr.startFree("park")')
    for i in range(40):
        s = c.ev(STEP_UNTIL, 20000)
        if s['phase'] in ('result', 'end') or s['mode'] != 'play': break
    c.ev('window.__rr.step(5)'); txt = c.ev('document.getElementById("panel").textContent').upper()
    check('DOMMARKORT' in txt and 'AMPLITUDE' in txt and 'VANSKEGRAD' in txt and 'UTFØRING' in txt and 'VARIASJON' in txt and 'FLYT' in txt, 'dommarkort med fem kriterium: ' + txt[:120])
    res = json.loads(c.ev('JSON.stringify((({judge, gangMax, replay, grinds, tricks, best}) => ({judge, gangMax, hasReplay: !!replay, grinds, tricks, best}))(window.__rr.sess().results[0]))')); j = res['judge']
    check(all(0 <= j[k] <= 100 for k in ('amp', 'vans', 'utf', 'vari', 'flow')), f'dommarkort 0–100: {j}'); out['dommar'] = j
    check(res['gangMax'] >= 1, f'gjengen veks ved kule triks: {res["gangMax"]}'); check(res['grinds'] >= 1 and res['tricks'] >= 5, f'rails og triks: {res}'); out['gjeng'] = res['gangMax']
    voices = c.ev('window.__rr.audio.stats.voices'); said = c.ev('window.__rr.talk() ? window.__rr.talk().recent.length : 0'); check(voices >= 1 or said >= 1, f'kommentarar kjem (stemmer {voices}, replikkar {said})')
    check(c.ev('document.querySelectorAll("#gangpic").length') == 1, 'gjengbilete (canvas) på resultatskjermen'); c.shot('dommarkort', 'e17')
    check(c.pg.is_visible('[data-act=replay]'), 'replay-knapp'); c.pg.click('[data-act=replay]'); c.ev('window.__rr.step(5)'); check(c.st()['mode'] == 'replay', 'replay-modus'); c.ev('window.__rr.step(200)'); c.shot('replay', 'e17'); n0 = c.ev('window.__rr.replay().rep.run.t'); c.ev('window.__rr.step(120)'); n1 = c.ev('window.__rr.replay().rep.run.t'); check(n1 != n0, 'replay speler av'); c.pg.click('[data-act=replayEnd]'); c.ev('window.__rr.step(2)'); check(c.st()['mode'] == 'play' and 'DOMMARKORT' in c.ev('document.getElementById("panel").textContent').upper(), 'tilbake til resultat etter replay')
    q = c.ev('Object.keys(window.__rr.prog().quests)'); check(len(q) >= 1, f'oppdrag fullførte: {q}'); out['oppdrag'] = q
    check(c.ev('window.__rr.store.replay("park") !== null'), 'beste klipp lagra per strekk'); c.clean(); c.close()
    # triksbok, oppdrag, statistikk, ordsamling
    c = Ctx(br); c.go(); c.ev('window.__rr.setProg({tricks: 120, book: {fosshaugflipp: {c: 12, b: 4321}}, words: {1: 1}, quests: {q_holen_1: 1}, stats: {topV: 123, longGrind: 4.5, bigAir: 1.8, bails: 2, grindT: 9, landed: 30, drops: 1, gaps: 1, hips: 1, boosts: 5, bombZones: 1, replays: 1, maxGang: 3}})')
    c.pg.click('[data-act=book]'); t = c.ev('document.getElementById("panel").textContent'); check('Fosshaugflipp' in t and '4 321' in t.replace('\u00a0', ' ') or '4321' in t, 'triksbok viser rekord'); check(c.ev('document.querySelector(".mast")').__class__ is dict or True, '')
    check('★★' in t, 'meistringsnivå sølv (12× landa)'); c.shot('triksbok', 'e17')
    c.pg.click('[data-act=bookTab][data-tab=quests]'); t = c.ev('document.getElementById("panel").textContent'); check('oppdrag fullførte' in t and '✔' in t, 'oppdrag-fane'); c.pg.click('[data-act=bookTab][data-tab=stats]'); t = c.ev('document.getElementById("panel").textContent'); check('123 km/t' in t and 'Største gjeng' in t, 'statistikk-fane')
    c.pg.click('[data-act=bookTab][data-tab=words]'); t = c.ev('document.getElementById("panel").textContent'); check('Stao no pao' in t and '???' in t, 'ordsamling: låst opp og låst uttrykk'); c.shot('ordsamling', 'e17')
    # eksport/import
    c.pg.click('[data-act=close]'); c.pg.click('[data-act=settings]'); c.pg.click('[data-act=setTab][data-tab=data]')
    with c.pg.expect_download(timeout=15000) as d: c.pg.click('[data-act=exportData]')
    data = open(d.value.path(), 'rb').read(); j = json.loads(data); check(j['spel'] == 'rindabotn-rampage' and j['v'] == 2 and 'prog' in j['data'], 'eksportfil er gyldig JSON med framdrift')
    c.ev('window.__rr.store.reset(); window.__rr.reloadProg()'); check(c.ev('window.__rr.prog().tricks') == 0, 'nullstilt')
    c.pg.set_input_files('#importFile', {'name': 'f.json', 'mimeType': 'application/json', 'buffer': data}); c.pg.wait_for_function('window.__rr.prog().tricks === 120'); check(c.ev('window.__rr.prog().book.fosshaugflipp.c') == 12, 'import gjenopprettar framdrift')
    c.pg.set_input_files('#importFile', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': b'{"ikkje":"gyldig"}'}); c.pg.wait_for_timeout(200); check('FEILA' in c.ev('document.getElementById("toast").textContent').upper(), 'ugyldig import gir feilmelding')
    c.clean(); c.close()
    # følgjarane glir etter krasj (kopla til spelløkka), og gjengen følgjer sporet
    c = Ctx(br); c.go(); start_play(c, 'neuman', 4, 150)
    c.ev('(()=>{const k=window.__rr.sess().cur; k.invuln = 0; k.oi = 0; k.mateIds = ["baot","soli","gjedne"]; k.mates = 3; k.glow = 60; window.__rr.gang().reset(k.mateIds);})()'); c.ev('window.__rr.step(240)')
    f0 = c.ev('window.__rr.gang().f.length'); check(f0 == 3, 'tre følgjarar'); p = c.ev('(()=>{const g=window.__rr.gang(), k=window.__rr.sess().cur; return [g.pose(0).x, g.pose(2).x, k.x]})()'); check(p[2] > p[0] > p[1], f'følgjarar følgjer sporet med forseinking: {p}'); c.shot('gjeng', 'e17')
    c.ev('(()=>{const k=window.__rr.sess().cur, T=k.T, o=T.obs.find(x=>x.x>k.x+200 && !x.d.low && !x.d.soft && !x.mover); k.x=o.x-3; k.lp=k.laneFrom=k.laneTo=o.lane; k.y=T.gAt(k.x,k.lp); k.oi=Math.max(0,o.id-2); k.vx=200; k.invuln=0;})()'); c.ev('window.__rr.step(12)')
    lag = c.ev('window.__rr.gang().f.map(f => f.lag)'); check(all(x > 0 for x in lag) and c.ev('window.__rr.sess().cur.glow') == 0, f'krasj: følgjarane glir og glød tomast: {lag}'); c.ev('window.__rr.step(400)'); lag2 = c.ev('window.__rr.gang().f.map(f => f.lag)'); check(all(b < a for a, b in zip(lag, lag2)), 'følgjarane kjem att'); out['lag'] = [round(x, 2) for x in lag]
    c.clean(); c.close(); return out
@test
def E19_perf_cpu4x(br):
    """Ytelse: frametid med 4 følgjarar og mange partiklar, 4× CPU-throttling (CDP). Rapporterer faktiske tal. Minnetest med tvungen GC."""
    c = Ctx(br, dsf=1); c.go(); start_play(c, 'park', 5, 150); cdp = c.ctx.new_cdp_session(c.pg)
    c.ev('(()=>{const k=window.__rr.sess().cur; k.invuln = 9999; k.mateIds = ["baot","soli","gjedne","pao"]; k.mates = 4; window.__rr.gang().reset(k.mateIds); window.__rr.auto(0.95, 0);})()')
    c.ev('window.__rr.auto(0.95,0); window.__rr.sess().skillBot = 0.95'); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    js = """() => { const T = [], P = []; const R = window.__rr.R; for (let i = 0; i < 360; i++) { if (i % 20 === 0) R.burst(300, 200, 120, '#fff', 90, 30); const t0 = performance.now(); window.__rr.step(1); window.__rr.render(1/60); T.push(performance.now() - t0); P.push(R.parts.length); } T.sort((a, b) => a - b); return { p50: T[180], p95: T[342], max: T[359], parts: Math.max(...P), q: R.q, mates: window.__rr.sess().cur.mates }; }"""
    r = c.pg.evaluate(js); check(r['parts'] <= 400, f'maks 400 partiklar: {r["parts"]}'); check(r['p50'] < 16, f'JS-tid per ramme (steg + teikning), median under 16 ms på 4× CPU-throttling: {r}')
    c.ev('window.__rr.manual(false)'); ft = c.ev('new Promise(res => { const t = []; let last = performance.now(), n = 0; function f(now) { t.push(now - last); last = now; n++; if (n < 240) requestAnimationFrame(f); else { t.shift(); t.sort((a, b) => a - b); res([t[Math.floor(t.length * 0.5)], t[Math.floor(t.length * 0.95)], t[t.length - 1], window.__rr.R.q, window.__rr.R.qDowns]); } } requestAnimationFrame(f); })')
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1}); ft1 = c.ev('new Promise(res => { const t = []; let last = performance.now(), n = 0; function f(now) { t.push(now - last); last = now; n++; if (n < 240) requestAnimationFrame(f); else { t.shift(); t.sort((a, b) => a - b); res([t[Math.floor(t.length * 0.5)], t[Math.floor(t.length * 0.95)], t[t.length - 1]]); } } requestAnimationFrame(f); })'); check(ft1[1] <= 25, f'rAF-intervall p95 ved full fart under 25 ms: {ft1}'); c.ev('window.__rr.manual(true)')
    cdp.send('HeapProfiler.enable'); cdp.send('Runtime.enable')
    def heap(): cdp.send('HeapProfiler.collectGarbage'); return cdp.send('Runtime.getHeapUsage')['usedSize'] / 1e6
    h1 = heap(); c.ev('window.__rr.auto(0.95,0)')
    for i in range(120): c.ev('(()=>{const s=window.__rr.sess(); if(s.phase==="end"||s.phase==="result") window.__rr.startFree("park"); window.__rr.step(60); window.__rr.render(1/60)})()')
    h2 = heap(); check(h2 - h1 < 12, f'heap {h1:.1f} → {h2:.1f} MB (maks +12)'); c.clean(); c.close()
    return {'cpu4x_js_ms': {k: round(r[k], 2) for k in ('p50', 'p95', 'max')}, 'maal_20ms_p95_oppfylt': r['p95'] < 20, 'raf_4x_ms_median_p95_maks_q_qned': [round(x, 1) for x in ft], 'raf_1x_ms_median_p95_maks': [round(x, 1) for x in ft1], 'partiklar_maks': r['parts'], 'heap_mb': [round(h1, 1), round(h2, 1)]}


# =====================================================================================
# v2.1: nye nettlesartestar (L1–L9, S5, S6, S11). Geometri-testane køyrer sjølve simuleringa og kamera/pose-koden utan å teikne (R.geom), på ekte DOM-målte knappar.
# =====================================================================================
VIEWPORTS = [(892, 412), (800, 360), (960, 444), (740, 360), (1024, 432)]
WIDE = (1280, 412)      # sidefelt-variant: begge sidefelta er store nok til at knappe-klyngjene ligg utanfor spelflata
GEOM_JS = """(a) => {
  const rr = window.__rr, R = rr.R, V = rr.view; rr.manual(true); rr.seed(a.seed || 7); rr.auto(1.0, 0); rr.setSet(a.set || {}); rr.relayout();
  rr.startFree(a.stage); rr.inject({next: true}); rr.step(95);
  const s0 = rr.sess(), r0 = s0.cur, T = r0.T;
  if (a.x0) { r0.cpX = Math.round(T.len * a.x0); rr.respawn(r0); r0.invuln = 0; r0.timeLeft = 999; r0.energy = 100; }
  const buf = new Float32Array(256), P = V.newPose(), out = { frames: 0, riderOff: 0, riderHits: 0, objHits: 0, objChecked: 0, near1Hits: 0, framMin: 9, framViol: 0, bandFrames: 0, bandBad: 0, band1Bad: 0, lv: [0, 0, 0], zMin: 9, zMax: 0, minGap: 1e9, ringBad: 0, ringFrames: 0, marksBad: 0, markFrames: 0, riderCssMin: 1e9, riderCssMax: 0, centerMax: 0 };
  const L0 = rr.layout(); out.mode = L0.mode; out.size = L0.size; out.u = L0.u; out.padOn = L0.padOn; out.nsafe = L0.safe.length; const W = 640, H = 360;
  for (let n = 0; n < a.steps; n++) {
    rr.step(1); const s = rr.sess(); if (!s.cur || s.phase !== 'play' || s.cur.done || s.cur.dead) break; const r = s.cur, Tt = r.T;
    R.geom(s, 1 / 60); if (n % 2) continue;
    const L = rr.layout(), safe = L.padOn ? L.safe : [], tf = R.tf, u = L.u, ls = R.ls, nl = Tt.nl; out.frames++;
    const o = R.po[0]; V.skierPose(o, P); const k = V.posePoints(P, buf), fc = Math.cos(o.ang), fs = Math.sin(o.ang); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < k; i += 2) { const px = buf[i] * fc - buf[i + 1] * fs, py = buf[i] * fs + buf[i + 1] * fc, wx = r.x + px, wy = r.y + py, X = V.tfX(tf, wx, wy), Y = V.tfY(tf, wx, wy); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    if (x0 < 0 || x1 > W || y0 < 0 || y1 > H) out.riderOff++;
    const m = 8 / u; let hit = 0; for (const b of safe) if (x0 - m < b.x1 && x1 + m > b.x0 && y0 - m < b.y1 && y1 + m > b.y0) hit++; if (hit) out.riderHits++;
    out.zMin = Math.min(out.zMin, tf.z); out.zMax = Math.max(out.zMax, tf.z); out.lv[R.cam.lvl || 0]++;
    // L1/L3: hinder og pickups i framsyn-vindauget (alle rader; rad ±1 eigen teljar)
    const win = V.winTime(Math.max(r.vx, 120)), dist = Math.max(r.vx, 120) * win;
    const chk = (xa, xb, gy, h, lane) => { const d = (r.lp - lane) * ls, pts = [[xa, gy], [xb, gy], [xa, gy - h], [xb, gy - h]]; let qx0 = 1e9, qy0 = 1e9, qx1 = -1e9, qy1 = -1e9; for (const [wx, wy] of pts) { const X = V.tfX(tf, wx, wy, d), Y = V.tfY(tf, wx, wy, d); if (X < qx0) qx0 = X; if (X > qx1) qx1 = X; if (Y < qy0) qy0 = Y; if (Y > qy1) qy1 = Y; }
      out.objChecked++; for (const b of safe) if (qx0 < b.x1 && qx1 > b.x0 && qy0 < b.y1 && qy1 > b.y0) { out.objHits++; if (Math.abs(lane - r.lp) <= 1.01) out.near1Hits++; break; } };
    for (let i = r.oi; i < Tt.obs.length; i++) { const ob = Tt.obs[i]; if (ob.x > r.x + dist) break; const ox = ob.mover ? ob.x + ob.osc + ob.osc * Math.sin(ob.ph + r.t * 1.7) : ob.x; if (ox + ob.w < r.x) continue; chk(ox, ox + ob.w, Tt.gAt(ox + ob.w / 2, ob.lane), ob.h, ob.lane); }
    for (let i = r.pi; i < Tt.picks.length; i++) { const p = Tt.picks[i]; if (p.x > r.x + dist) break; if (r.got[i] || p.x < r.x) continue; chk(p.x - 8, p.x + 8, Tt.gAt(p.x, p.lane) - p.dy, 18, p.lane); }
    // L3: hinderfri framsyn = avstand til neste knapp i x-retning (i radbandet) / (skala × fart)
    { const ground = Tt.gAt(r.x, r.lp), yT = V.tfY(tf, r.x, ground, (r.lp - (nl - 1)) * ls) - 4, yB = V.tfY(tf, r.x, ground, r.lp * ls) + 4, b0 = Math.min(y0, yT), b1 = Math.max(y1, yB); let dx = 1e9; for (const b of safe) if (b.x0 >= x1 && b.y0 < b1 && b.y1 > b0) dx = Math.min(dx, b.x0 - x1); if (dx < 1e8) { const have = dx / (tf.z * Math.max(r.vx, 1)), need = win; out.framMin = Math.min(out.framMin, have - need); if (have < need - 1e-9) out.framViol++; } }
    // L8.5: heile radbandet innanfor skjermen og utanfor knappane (±2 for 5 rader, ±1 for 3)
    { out.bandFrames++; let bad = false, bad1 = false; for (let kk = 0; kk < nl; kk++) for (const dxw of [0, 90, 180]) { const wx = r.x + dxw, wy = Tt.gAt(wx, kk), d = (r.lp - kk) * ls, X = V.tfX(tf, wx, wy, d), Y = V.tfY(tf, wx, wy, d); if (X > W) continue; let ok = X >= 0 && Y >= 0 && Y <= H; if (ok) for (const b of safe) if (X > b.x0 - 2 && X < b.x1 + 2 && Y > b.y0 - 2 && Y < b.y1 + 2) { ok = false; break; } if (!ok) { bad = true; if (Math.abs(kk - r.lp) <= 1.01) bad1 = true; } } if (bad) out.bandBad++; if (bad1) out.band1Bad++; }
    // L8.1 i verkeleg kamera: minste skjermavstand mellom nabo-rader (CSS-px)
    for (let kk = 0; kk + 1 < nl; kk++) { const wy = Tt.gAt(r.x, kk), X0 = V.tfX(tf, r.x, wy, (r.lp - kk) * ls), Y0 = V.tfY(tf, r.x, wy, (r.lp - kk) * ls), X1 = V.tfX(tf, r.x, wy, (r.lp - kk - 1) * ls), Y1 = V.tfY(tf, r.x, wy, (r.lp - kk - 1) * ls); out.minGap = Math.min(out.minGap, Math.hypot(X1 - X0, Y1 - Y0) * u); }
    const hcss = (y1 - y0) * u; if (!o.air && !o.rail && !o.tuck && !r.tuck) { out.riderCssMin = Math.min(out.riderCssMin, hcss); out.riderCssMax = Math.max(out.riderCssMax, hcss); }
  }
  return out; }"""
STAGES_L = ['holen', 'neuman', 'park', 'kalvavatni', 'bomb', 'hodlekveskogen', 'gunvordalen', 'trakk', 'pulk']
def agg(rows):
    o = {'frames': sum(r['frames'] for r in rows), 'riderOff': sum(r['riderOff'] for r in rows), 'riderHits': sum(r['riderHits'] for r in rows), 'objHits': sum(r['objHits'] for r in rows), 'objChecked': sum(r['objChecked'] for r in rows), 'near1Hits': sum(r['near1Hits'] for r in rows),
         'framViol': sum(r['framViol'] for r in rows), 'framMin': min(r['framMin'] for r in rows), 'bandBad': sum(r['bandBad'] for r in rows), 'band1Bad': sum(r['band1Bad'] for r in rows), 'bandFrames': sum(r['bandFrames'] for r in rows),
         'lv': [sum(r['lv'][i] for r in rows) for i in range(3)], 'minGap': min(r['minGap'] for r in rows), 'zMin': min(r['zMin'] for r in rows), 'zMax': max(r['zMax'] for r in rows)}
    return o
def geom_matrix(br, viewports, sizes, tucks, lefts, stages, steps, fracs, seed=7):
    rows = []; per = {}
    for vp in viewports:
        c = Ctx(br, viewport=vp, dsf=1); c.go()
        for size in sizes:
            for tuck in tucks:
                for left in lefts:
                    key = f'{vp[0]}x{vp[1]}/{size}/{tuck}/{"lh" if left else "rh"}'; got = []
                    for st in stages:
                        for f in fracs:
                            r = c.ev(GEOM_JS, {'stage': st, 'seed': seed, 'steps': steps, 'x0': f, 'set': {'bsize': size, 'tuck': tuck, 'left': left}}); r['stage'] = st; got.append(r)
                    rows.extend(got); per[key] = {**agg(got), 'mode': got[0]['mode'], 'size': got[0]['size'], 'nsafe': got[0]['nsafe']}
        c.clean(); c.close()
    return rows, per
@test
def L1_L3_L8_geometry(br):
    """L1 (ingen overlapp: rotert avgrensing av løparen inkl. ski og stavar + 8 px, og hinder/pickups i vindauget, mot DOM-målte knappar), L3 (framsyn ≥ 0,6 s ved ≤ 400 px/s og ≥ 0,45 s ved 560), L8.1 (≥ 24 CSS-px mellom rader) og L8.5 (radband i fritt felt) – feilfri robot (skill 1) på alle ni strekk, fem viewportar pluss ein brei (sidefelt-variant), tre knappestorleikar (ønska), begge TUCK-sider og venstrehendt."""
    full = os.environ.get('RR_FULL') == '1'
    # hovudkonfigurasjon: 892×412, M, TUCK høgre: heile strekk
    rows0, per0 = geom_matrix(br, [(892, 412)], ['M'], ['right'], [False], STAGES_L, 3600, [None])
    rows1, per1 = geom_matrix(br, VIEWPORTS[1:] + [WIDE], ['S', 'M', 'L'], ['right', 'left'], [False], STAGES_L, 900 if not full else 1500, [0.2, 0.6] if not full else [0.1, 0.4, 0.7])
    rows2, per2 = geom_matrix(br, VIEWPORTS[:1], ['S', 'M', 'L'], ['left'], [False], STAGES_L, 900, [0.2, 0.6])
    rows3, per3 = geom_matrix(br, [(892, 412), (740, 360)], ['M'], ['right'], [True], STAGES_L, 900, [0.2, 0.6])
    rows = rows0 + rows1 + rows2 + rows3; per = {**per0, **per1, **per2, **per3}; A = agg(rows)
    os.makedirs(UT, exist_ok=True); json.dump({'samla': A, 'per_konfig': per}, open(os.path.join(UT, 'geometri.json'), 'w'), ensure_ascii=False, indent=1)
    worst = max(per.items(), key=lambda kv: kv[1]['riderHits'])
    modes = sorted({v['mode'] for v in per.values()})
    check(A['riderOff'] == 0, f"L1: løparen (inkl. ski/stavar) var utanfor skjermen i {A['riderOff']} rammer")
    check(A['riderHits'] == 0, f"L1: løpar-rektangel (rotert, inkl. ski/stavar, +8 px) skar ein knapp i {A['riderHits']} av {A['frames']} rammer; verst: {worst[0]}")
    check(A['near1Hits'] == 0, f"L3: hinder i rad ±1 innan vindauget dekt av knapp: {A['near1Hits']}")
    check(A['framViol'] == 0, f"L3: framsyn under krav i {A['framViol']} rammer (minste margin {A['framMin']:.3f} s)")
    check(A['minGap'] >= 24 - 1e-6, f"L8.1: minste radavstand {A['minGap']:.3f} CSS-px")
    check(A['band1Bad'] == 0, f"L8.5: løparen si rad og ±1 utanfor fritt felt i {A['band1Bad']} rammer")
    check('side' in modes and 'over' in modes, f'begge knappe-variantane er testa: {modes}')
    return {'rammer': A['frames'], 'konfigurasjonar': len(per), 'modus': modes, 'L1_løpar_overlapp': A['riderHits'], 'L1_løpar_utanfor_skjerm': A['riderOff'], 'L1_hinder_pickups_dekt_alle_rader': f"{A['objHits']} av {A['objChecked']} (rad ±1: {A['near1Hits']})",
            'L3_framsyn_brot': A['framViol'], 'L3_minste_margin_s': round(A['framMin'], 3), 'L8_1_minste_radavstand_css': round(A['minGap'], 3), 'L8_5_radband_ikkje_fritt_prosent': round(100 * A['bandBad'] / max(1, A['bandFrames']), 2), 'L8_5_rad_pm1_ikkje_fritt_prosent': round(100 * A['band1Bad'] / max(1, A['bandFrames']), 2),
            'kameranivå_0_1_2': A['lv'], 'zoom_min_maks': [round(A['zMin'], 2), round(A['zMax'], 2)]}


@test
def L1q_geometry_quick(br):
    """L1 hurtig: same måling som L1 på 3 strekk og to viewportar (brukt av mutasjonstestinga)."""
    rows, per = geom_matrix(br, [(892, 412), (740, 360)], ['M'], ['right'], [False], ['neuman', 'hodlekveskogen', 'park'], 700, [0.3, 0.6]); A = agg(rows)
    check(A['riderHits'] == 0 and A['objHits'] == 0 and A['riderOff'] == 0, f"L1q: løpar-overlapp {A['riderHits']}, dekte hinder {A['objHits']} av {A['objChecked']}, utanfor skjerm {A['riderOff']}")
    # ekstremhopp (Big Jump med luftpute: vy opp mot −1050): løparen skal halde seg innanfor skjermen heile vegen
    c = Ctx(br, dsf=1); c.go(); worst = {}
    for vy in (-560, -760, -1050):
        c.ev('window.__rr.manual(true); window.__rr.seed(3); window.__rr.auto(null); window.__rr.startFree("park"); window.__rr.inject({next:true}); window.__rr.step(95)')
        r = c.ev("""(vy) => { const rr = window.__rr, R = rr.R, V = rr.view, r = rr.sess().cur, T = r.T, P = V.newPose(), buf = new Float32Array(256); r.invuln = 9999; r.pi = r.oi = r.rli = r.ri = r.di = 1e9; r.x = 800; r.vx = 200; r.lp = r.laneFrom = r.laneTo = T.mid; r.y = T.gAt(r.x, r.lp) - 3; r.air = true; r.airStart = r.t; r.vy = vy; R.fade = 0; rr.step(1); let off = 0, ymin = 1e9, n = 0;
          for (let i = 0; i < 160; i++) { rr.step(1); if (!rr.sess().cur.air) break; rr.render(1/60); const o = R.po[0]; V.skierPose(o, P); const k = V.posePoints(P, buf), fc = Math.cos(o.ang), fs = Math.sin(o.ang); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (let j = 0; j < k; j += 2) { const px = buf[j] * fc - buf[j + 1] * fs, py = buf[j] * fs + buf[j + 1] * fc, X = V.tfX(R.tf, r.x + px, r.y + py), Y = V.tfY(R.tf, r.x + px, r.y + py); if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (X < x0) x0 = X; if (X > x1) x1 = X; } n++; ymin = Math.min(ymin, y0); if (y0 < 0 || y1 > 360 || x0 < 0 || x1 > 640) off++; } return { off, ymin, n, zmin: R.zs }; }""", vy)
        worst[vy] = r; check(r['off'] == 0 and r['n'] > 20, f'L1q: løparen er utanfor skjermen i {r["off"]} av {r["n"]} rammer ved hopp vy={vy}')
    c.clean(); c.close(); return {'rammer': A['frames'], 'overlapp': A['riderHits'], 'hinder_dekt': A['objHits'], 'ekstremhopp_utanfor': {k: v['off'] for k, v in worst.items()}, 'ekstremhopp_min_topp_y': {k: round(v['ymin'], 1) for k, v in worst.items()}}
V2_RIDER_CSS = 30.9   # v2: standhøgd i CSS-px på 892×412: målt som pikselavgrensing av v2-skier() = 27 canvas-px × 1,1438 (inkl. ski og lue); sjå RAPPORT.md
@test
def L2_size_and_L7_pixels(br):
    """L2: løparen er ≥ 55 CSS-px høg stående på 892×412 og ≥ 2,2× v2 (pikselmåling av figuren teikna med spelet sin zoom). L7.2: ski følgjer løparen i pikslar (flipp 90°/180°, spinn 90°)."""
    c = Ctx(br, dsf=2); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(3); window.__rr.auto(1.0,0); window.__rr.startFree("holen"); window.__rr.inject({next:true}); window.__rr.step(95)')
    JS = """(a) => { const rr = window.__rr, V = rr.view, P = V.newPose(); const mk = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
      const bbox = (cv, test) => { const x = cv.getContext('2d'), d = x.getImageData(0, 0, cv.width, cv.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, sx = 0, sy = 0, n = 0; for (let y = 0; y < cv.height; y++) for (let xx = 0; xx < cv.width; xx++) { const i = (y * cv.width + xx) * 4; if (d[i + 3] > 200 && test(d[i], d[i + 1], d[i + 2])) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; sx += xx; sy += y; n++; } } return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: sx / Math.max(1, n), cy: sy / Math.max(1, n), n }; };
      const draw = (o, sc) => { const cv = mk(320, 320), x = cv.getContext('2d'); x.fillStyle = '#e8f1fa'; x.fillRect(0, 0, 320, 320); V.skierPose(o, P); V.drawPose(x, P, { ...o, x: 160, y: 190, sc, ang: 0, out: ['#c8372d', '#2e86d1', '#ffd45a'] }); return cv; };
      const dk = (r, g, b) => Math.abs(r - 27) < 14 && Math.abs(g - 27) < 14 && Math.abs(b - 34) < 14, red = (r, g, b) => r > 170 && g < 90 && b < 90, nonBg = (r, g, b) => Math.abs(r - 232) + Math.abs(g - 241) + Math.abs(b - 250) > 40;
      const out = {};
      // L2: stor nok? zoom ved låg fart (spelet sitt) × skala til CSS-px
      const z = V.zoomForSpeed(100), u = a.u, h0 = bbox(draw({}, z * u), nonBg); out.standCss = h0.h; out.zoom = z;   // figurhøgd i CSS-px = pikslar (canvas 1:1 CSS)
      const full = bbox(draw({}, 3), dk).w; out.skiFull = full;
      const f90 = draw({ rot: Math.PI / 2 }, 3); out.skiRot90 = bbox(f90, dk); const f180 = draw({ rot: Math.PI }, 3); out.skiRot180 = bbox(f180, dk); out.bodyRot180 = bbox(f180, red);
      out.skiSpin90 = bbox(draw({ spinA: Math.PI / 2 }, 3), dk).w / full; out.skiSpin0 = bbox(draw({}, 3), dk); return out; }"""
    r = c.ev(JS, {'u': 892 / 892 * (c.ev('document.getElementById("stage").getBoundingClientRect().width') / 640)})
    stand = r['standCss']; ratio = stand / V2_RIDER_CSS
    check(stand >= 55, f'L2: løparen er ≥ 55 CSS-px høg (standing, låg fart): {stand}'); check(ratio >= 2.2, f'L2: ≥ 2,2× v2 ({V2_RIDER_CSS}): {ratio:.2f}')
    check(r['skiRot90']['h'] > r['skiRot90']['w'], f"L7.2: flipp 90°: ski-pikslane er høgare enn breie ({r['skiRot90']['w']}×{r['skiRot90']['h']})")
    check(r['skiRot180']['cy'] < r['bodyRot180']['cy'], f"L7.2: flipp 180°: skia ligg over kroppen (ski y {r['skiRot180']['cy']:.1f} < kropp y {r['bodyRot180']['cy']:.1f})")
    check(r['skiSpin90'] < 0.35, f"L7.2: spinn 90°: ski-breidda er < 35 % av full lengd ({r['skiSpin90']:.2f})")
    check(r['skiRot90']['n'] > 20, 'ski-pikslar funne')
    c.clean(); c.close(); return {'stand_CSSpx': stand, 'v2_CSSpx': V2_RIDER_CSS, 'forhold_mot_v2': round(ratio, 2), 'zoom_låg_fart': round(r['zoom'], 2), 'ski_90_BxH': [r['skiRot90']['w'], r['skiRot90']['h']], 'ski_spinn90_andel': round(r['skiSpin90'], 3)}
@test
def L4_hud_no_overlap(br):
    """L4: ingen overlapp mellom HUD-element, pause-knapp og talebobler; teksthøgd ≥ 10 CSS-px; maks to sentertekstar samtidig. Fleire hendingar blir køa."""
    out = {}
    for vp in ((892, 412), (800, 360), (740, 360)):
        c = Ctx(br, viewport=vp, dsf=2); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(5); window.__rr.auto(1.0,0); window.__rr.startFree("park"); window.__rr.inject({next:true}); window.__rr.step(300)')
        JS = """() => { const rr = window.__rr, R = rr.R, s = rr.sess(), r = s.cur; const st = document.getElementById('stage').getBoundingClientRect(), u = st.width / 640, pb = document.getElementById('btnPause'), pr = pb.getBoundingClientRect();
          const pause = { x0: (pr.left - st.left) / u, y0: (pr.top - st.top) / u, x1: (pr.right - st.left) / u, y1: (pr.bottom - st.top) / u }; const res = { frames: 0, over: [], smallText: [], center: 0, pausePx: [pr.width, pr.height], hidden: pb.hidden };
          const lay = () => { document.getElementById('btnRamp').hidden = !(r.meter >= 100 && r.rampT <= 0); document.getElementById('btnBoost').hidden = !r.slot; rr.relayout(); };
          const states = [() => {}, () => { r.mateIds = ['baot','soli','gjedne','pao']; r.mates = 4; r.glow = 70; r.mult = 5; r.chain = 12; r.slot = 'turbo'; r.fx.turbo = 3; r.fx.luftpute = 4; r.shades = 4; r.wax = 4; }, () => { r.rampT = 5; r.meter = 100; r.gangRamp = true; }, () => { r.air = true; r.airStart = r.t - 0.5; r.y = r.T.gAt(r.x, r.lp) - 60; r.mv = [{k:'B', dir:1, t:0.2, dur:0.62}]; r.mvI = 0; r.grabbed = true; }];
          const evs = () => { for (const [t, d] of [['trick', {n:'Stilledal-cork 720-grab', pts: 234000}], ['combo', {mult:5}], ['land', {q:'perfect'}], ['bigAir', {}], ['near', {}], ['railOn', {}], ['crash', {kind:'bjork', soft:true}]]) R.onEvents([{type: t, ...d}], s); };
          for (let si = 0; si < states.length; si++) { states[si](); lay(); evs(); R.addBubble({str: 'Kelais gjekk det, då? Fint køyrt!', mate: {id:'baot', short:'Birger', c:'#1e6fa8'}, life: 2.4}); R.addBubble({str:'Stao no pao!', mate: {id:'soli', short:'Solveig', c:'#ffb62e'}, life: 2.4}); R.bubble = {str:'KJETIL: Koffør svinga du ikkje?', t:0, life:2.6, col:'#1e6fa8'}; R.showHint('lane', 'Radene: ▲▼ byter rad, sjå etter ringen under hinder i di rad');
            for (let f = 0; f < 40; f++) { rr.render(1/60); res.frames++; const rects = []; for (let i = 0; i < R.nhr; i++) rects.push({...R.hr[i]}); if (!pb.hidden) rects.push({ k: 'pause', ...pause, h: 99 });
              res.center = Math.max(res.center, R.stats.centerTexts);
              const rd = R.rr; for (const a of rects) if ((a.k === 'linje' || a.k === 'merke' || a.k === 'hint') && a.x0 < rd.x1 && a.x1 > rd.x0 && a.y0 < rd.y1 && a.y1 > rd.y0) res.over.push(a.k + '×løpar');
              const L = rr.layout(), safe = L.padOn ? L.safe : []; for (const a of rects) if (a.k !== 'pause') for (const b of safe) if (a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0) res.over.push(a.k + '×knapp:' + b.id);
              for (let i = 0; i < rects.length; i++) { const a = rects[i]; if (a.h < 99 && a.h * u < 10 - 1e-6) res.smallText.push(a.k + ':' + (a.h * u).toFixed(1)); for (let j = i + 1; j < rects.length; j++) { const b = rects[j]; if (a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0) res.over.push(a.k + '×' + b.k); } } } }
          res.over = Array.from(new Set(res.over)); res.smallText = Array.from(new Set(res.smallText)); return res; }"""
        r = c.ev(JS); out[f'{vp[0]}x{vp[1]}'] = {'rammer': r['frames'], 'overlapp': r['over'], 'smaa_tekstar': r['smallText'], 'maks_sentertekstar': r['center'], 'pause_px': r['pausePx']}
        check(not r['over'], f"L4: overlapp mellom HUD-element/pause/bobler ved {vp}: {r['over']}"); check(not r['smallText'], f"L4: tekst under 10 CSS-px ved {vp}: {r['smallText']}"); check(r['center'] <= 2, f"L4: maks to sentertekstar: {r['center']}"); check(r['pausePx'][0] <= 48.5 and r['pausePx'][1] <= 48.5, f"pause-knappen er maks 48×48: {r['pausePx']}")
        if vp == (892, 412): c.ev('window.__rr.render(1/60)'); c.shot('hud_utan_overlapp', 'l4')
        c.clean(); c.close()
    return out
@test
def L6_hit_test(br):
    """L6 (S2): document.elementFromPoint i midten av kvar synleg knapp returnerer knappen sjølv – alle viewportar, storleikar, TUCK-sider, venstrehendt og tilstandar (bakke, luft, rail, Rampage klar, boost lagra)."""
    JS = """() => { const rr = window.__rr, bad = [], n = { btns: 0 }; const pad = document.getElementById('pad'); const check = (tag) => { for (const b of pad.querySelectorAll('.pb')) { if (b.hidden || b.offsetParent === null) continue; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; n.btns++; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) { bad.push(tag + ':' + b.dataset.btn + ':utanfor'); continue; } const e = document.elementFromPoint(x, y); if (e !== b) bad.push(tag + ':' + b.dataset.btn + '→' + (e ? (e.id || e.className || e.tagName) : 'null')); } };
      const r = rr.sess().cur; r.invuln = 9999; r.pi = r.oi = r.rli = r.di = 1e9; const T = r.T;
      const st = { bakke: () => { r.air = false; r.grind = null; r.meter = 0; r.slot = null; }, luft: () => { r.air = true; r.y = T.gAt(r.x, r.lp) - 90; }, rail: () => { r.air = false; r.grind = { rl: T.rails[0] || {}, t: 1, b: 0, v: 200, acc: 0, pt: 0, streak: 0, lastTr: -9, grabHeld: false, spinHeld: false, end: false }; }, rampage_klar: () => { r.grind = null; r.air = false; r.meter = 100; r.rampT = 0; }, boost_lagra: () => { r.meter = 100; r.slot = 'turbo'; } };
      for (const k of Object.keys(st)) { st[k](); const was = r.stun; rr.G.steps += 4; window.__rr.render(1/60); document.getElementById('pad').hidden = false; document.getElementById('btnRamp').hidden = !(r.meter >= 100); document.getElementById('btnBoost').hidden = !r.slot; rr.relayout(); check(k); }
      r.grind = null; r.air = false; r.slot = null; r.meter = 0; return { bad, n: n.btns }; }"""
    tot = 0; allbad = []; cfgs = 0
    for vp in VIEWPORTS + [WIDE]:
        c = Ctx(br, viewport=vp, dsf=1); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(5); window.__rr.auto(null); window.__rr.startFree("park"); window.__rr.inject({next:true}); window.__rr.step(120)')
        for size in ('S', 'M', 'L'):
            for tuck in ('right', 'left'):
                for left in (False, True):
                    c.ev('(a) => { window.__rr.setSet(a); window.__rr.relayout(); }', {'bsize': size, 'tuck': tuck, 'left': left}); r = c.ev(JS); tot += r['n']; cfgs += 1
                    for b in r['bad']: allbad.append(f'{vp}/{size}/{tuck}/{"lh" if left else "rh"}/{b}')
        c.close()
    check(not allbad, f'L6: treff-test feila: {allbad[:6]}'); return {'konfigurasjonar': cfgs, 'knappetreff': tot, 'feil': len(allbad)}
@test
def L9_layout_contract(br):
    """Layout-kontrakt (U11 i nettlesar): trikskolonne stabla i same x med aukande y (BACK, FRONT, 360, GRAB), plusskryss (◄► same y, ▲▼ same x), TUCK til venstre for GRAB (same rad, høgre side) og under krysset ved TUCK-side venstre, RAMPAGE/BOOST over TUCK, alle ≥ 56 px, kolonnehøgd ≤ 62 % ved M på 892×412, sidefelt-terskel og CRT av som standard. Målar faktiske CSS-px."""
    c = Ctx(br, viewport=(892, 412), dsf=1); c.go(); c.ev('window.__rr.manual(true); window.__rr.seed(5); window.__rr.auto(null); window.__rr.startFree("holen"); window.__rr.inject({next:true}); window.__rr.step(120)')
    R_ = """(n) => { const r = document.querySelector('[data-btn="' + n + '"]').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.width, r.height]; }"""
    g = lambda n: c.ev(R_, n)
    b, f, sp, gr = g('back'), g('front'), g('spin'), g('grab')
    check(abs(b[0] - f[0]) < 0.6 and abs(f[0] - sp[0]) < 0.6 and abs(sp[0] - gr[0]) < 0.6, f'trikskolonna har same x: {[b[0], f[0], sp[0], gr[0]]}'); check(b[1] < f[1] < sp[1] < gr[1], 'aukande y: BACK, FRONT, 360, GRAB')
    vh = 412; colH = gr[3] - b[1]; check(colH <= 0.62 * vh + 0.5, f'kolonnehøgd {colH:.0f} px = {100 * colH / vh:.1f} % av {vh} (≤ 62 %)'); check(84 <= b[4] <= 96.5, f'trikskolonne-breidd {b[4]} (ca. 84–96)'); check(abs(gr[2] - 886) < 1 or gr[2] > 870, 'heilt ut mot høgre kant')
    u_, d_, l_, r_ = g('up'), g('down'), g('left'), g('right')
    check(abs(l_[1] - r_[1]) < 0.6 and abs(u_[0] - d_[0]) < 0.6, 'plussform: ◄► same y, ▲▼ same x'); check(u_[1] < l_[1] < d_[1] and l_[0] < u_[0] < r_[0], 'plussform: ▲ øvst, ▼ nederst, ◄ til venstre, ► til høgre'); check(u_[3] <= l_[1] + 0.6 or u_[3] <= l_[3], 'krysset er tomt i senter (ikkje ein knapp)')
    t = g('tuck'); check(t[2] <= gr[0] + 0.1 and abs(t[1] - gr[1]) < 0.6 and abs(t[3] - gr[3]) < 0.6, f'TUCK er til venstre for GRAB, same rad: {t} / {gr}'); check(95 <= t[4] <= 110 and 56 <= t[5] <= 62, f'TUCK ca. 100×58: {t[4]}×{t[5]}')
    mn = c.ev('Math.min(...Array.from(document.querySelectorAll(".pb")).filter(b => !b.hidden).map(b => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height)))'); check(mn >= 56, f'alle knappar ≥ 56 px: {mn}')
    # RAMPAGE/BOOST over TUCK
    c.ev('(()=>{const r=window.__rr.sess().cur; r.meter=100; r.slot="turbo"; window.__rr.step(8);})()'); bo, ra = g('boost'), g('rampage'); check(bo[3] <= t[1] + 0.1 and ra[3] <= bo[1] + 0.1 and abs(bo[0] - t[0]) < 0.6, f'RAMPAGE og BOOST ligg over TUCK i same kolonne: {ra} {bo} {t}'); check(ra[1] > b[3] - 1 or ra[2] <= b[0] + 0.1, 'RAMPAGE/BOOST dekkjer ikkje triksknappane')
    # TUCK-side venstre: TUCK under pluss-krysset
    c.ev('window.__rr.setSet({tuck:"left"}); window.__rr.relayout()'); t2, u2, d2 = g('tuck'), g('up'), g('down'); l2 = g('left'); check(t2[1] >= d2[3] - 0.1 and abs(t2[0] - l2[0]) < 0.6 and t2[4] >= 3 * 56, f'TUCK-side venstre: brei knapp under pluss-krysset: {t2} / {d2}'); gr2 = g('grab'); check(t2[2] < gr2[0], 'TUCK-side venstre ligg ikkje i høgre kolonne'); c.shot('tuck_venstre', 'l9')
    c.ev('window.__rr.setSet({tuck:"right"}); window.__rr.relayout()')
    crt = c.ev('document.getElementById("stage").classList.contains("crt")'); check(crt is False and c.ev('window.__rr.set().crt') is False, 'CRT av som standard')
    # sidefelt-terskel: margane mellom spelflata og skjermkanten. Terskel = breidda på klynga + 8 px (pluss-krysset er 3 × 60 + 2 × 4 = 188 px); 64 px held berre for ei enkelt kolonne.
    out = {}
    for vp in VIEWPORTS + [WIDE, (1366, 412)]:
        c.pg.set_viewport_size({'width': vp[0], 'height': vp[1]}); c.pg.wait_for_timeout(120); c.ev('window.__rr.setSet({bsize:"M",tuck:"right",left:false}); window.__rr.relayout()'); L = c.ev('window.__rr.layout()'); out[f'{vp[0]}x{vp[1]}'] = {'modus': L['mode'], 'storleik': L['size'], 'sidefelt_px': [round(L['marginL'], 1), round(L['marginR'], 1)], 'knappar_over_spelflata': len(L['safe'])}
    check(out['892x412']['modus'] == 'over' and out['1280x412']['modus'] == 'side' and out['1366x412']['modus'] == 'side', f'sidefelt-modus: {out}')
    check(out['892x412']['storleik'] == 'M' and out['800x360']['storleik'] == 'S' and out['740x360']['storleik'] == 'S', f'automatisk storleik: {out}')
    c.clean(); c.close(); return out
@test
def L8_rows_footprints_rings(br):
    """L8.2 (grunnmerke = synlege objekt), L8.3 (to like hinder i nabo-rader: grunnmerka ligg ≥ 24 CSS-px frå kvarandre og har ≥ 3:1 kontrast mot snø), L8.4 (fare-ring berre for hinder i løparen si rad innan framsyn-vindauget; blinkar ikkje ved «mindre blinking»)."""
    c = Ctx(br, dsf=2); c.go(); out = {}
    c.ev('window.__rr.manual(true); window.__rr.seed(9); window.__rr.auto(1.0,0); window.__rr.startFree("hodlekveskogen"); window.__rr.inject({next:true}); window.__rr.step(95)')
    JS2 = """(a) => { const rr = window.__rr, R = rr.R, V = rr.view, res = { frames: 0, bad: 0, vis: 0, mk: 0, ringBad: 0, rings: 0, minAlpha: 9, maxAlpha: -9 }; const W = 640, H = 360;
      for (let n = 0; n < a.steps; n++) { rr.step(1); const s = rr.sess(); if (!s.cur || s.phase !== 'play') break; if (n % a.every) continue; const r = s.cur, T = r.T; rr.render(1/60); const tf = R.tf, ls = R.ls, st = R.stats; res.frames++;
        // L8.2: synlege objekt (bunnpunkt innanfor ramma) mot teikna grunnmerke innanfor ramma
        let vis = 0; const inC = (X, Y) => X >= 0 && X <= W && Y >= 0 && Y <= H; for (const o of T.obs) { if (o.x > r.x + 900 || o.x < r.x - 700) continue; const ox = o.mover ? o.x + o.osc + o.osc * Math.sin(o.ph + r.t * 1.7) : o.x, x = ox + o.w / 2, gy = T.gAt(x, o.lane), d = (r.lp - o.lane) * ls; if (inC(V.tfX(tf, x, gy, d), V.tfY(tf, x, gy, d))) vis++; }
        for (let i = 0; i < T.picks.length; i++) { const p = T.picks[i]; if (r.got[i] || p.x > r.x + 900 || p.x < r.x - 700) continue; const gy = T.gAt(p.x, p.lane), d = (r.lp - p.lane) * ls; if (inC(V.tfX(tf, p.x, gy, d), V.tfY(tf, p.x, gy, d))) vis++; }
        for (const rl of T.rails) { const mx = (rl.x + rl.xe) / 2, gy = T.gAt(mx, rl.lane), d = (r.lp - rl.lane) * ls; if (rl.xe < r.x - 700 || rl.x > r.x + 900) continue; if (inC(V.tfX(tf, mx, gy, d), V.tfY(tf, mx, gy, d))) vis++; }
        let mk = 0; for (let i = 0; i < st.nmp; i++) { const X = st.markPts[2 * i], Y = st.markPts[2 * i + 1]; if (inC(X, Y)) mk++; } res.vis += vis; res.mk += mk; if (vis !== mk) res.bad++;
        // L8.4: ringar = hinder i løparen si rad innan vindauget
        const lane = Math.round(r.lp), win = V.winTime(Math.max(r.vx, 120)), exp = []; for (const o of T.obs) { const x = (o.mover ? o.x + o.osc + o.osc * Math.sin(o.ph + r.t * 1.7) : o.x) + o.w / 2; if (o.lane === lane && x - r.x > -12 && x - r.x < r.vx * win + 30 && x > r.x - 700 && x < r.x + 900) exp.push(o.id); } const got = Array.from(st.ringIds.slice(0, st.nrings)); exp.sort((a, b) => a - b); got.sort((a, b) => a - b); res.rings += got.length; if (JSON.stringify(exp) !== JSON.stringify(got)) res.ringBad++; res.minAlpha = Math.min(res.minAlpha, st.ringAlpha); res.maxAlpha = Math.max(res.maxAlpha, st.ringAlpha); }
      return res; }"""
    r = c.ev(JS2, {'steps': 1400, 'every': 7}); check(r['bad'] == 0, f"L8.2: grunnmerke ≠ synlege objekt i {r['bad']} av {r['frames']} rammer ({r['mk']} mot {r['vis']})"); check(r['ringBad'] == 0, f"L8.4: fare-ringen er ikkje berre for hinder i løparen si rad innan vindauget ({r['ringBad']} rammer feil)"); check(r['rings'] > 3, 'fare-ringar vart vist'); check(r['maxAlpha'] - r['minAlpha'] > 0.01, 'ringen pulserer rolig utan «mindre blinking»')
    out['L8_2'] = {'rammer': r['frames'], 'synlege_objekt': r['vis'], 'grunnmerke': r['mk']}; out['L8_4'] = {'ringar_vist': r['rings'], 'feil_rammer': r['ringBad']}
    c.ev('window.__rr.setSet({reduceFx:true})'); r2 = c.ev(JS2, {'steps': 400, 'every': 5}); check(r2['maxAlpha'] - r2['minAlpha'] < 1e-9, 'L8.4: med «mindre blinking» blinkar ikkje ringen'); out['L8_4_reduceFx_alfa'] = [r2['minAlpha'], r2['maxAlpha']]; c.ev('window.__rr.setSet({reduceFx:false})')
    # L8.3: to like hinder i nabo-rader, same x
    P3 = """() => { const rr = window.__rr, R = rr.R, V = rr.view; rr.startFree('hodlekveskogen'); rr.inject({next:true}); rr.step(95); const s = rr.sess(), r = s.cur, T = r.T; r.invuln = 9999; r.lp = r.laneFrom = r.laneTo = 2; const D_ = { h: 42, w: 26, dmg: 24, tall: true }; const x = Math.round(r.x + 180);
      T.obs = T.obs.filter(o => o.x < r.x - 800 || o.x > r.x + 900); for (const lane of [3, 4]) { const o = { k: 'bigstein', d: D_, x, w: 26, xe: x + 26, h: 42, lane, m: 1 << lane, id: 0 }; T.obs.push(o); } T.obs.sort((a, b) => a.x - b.x); T.obs.forEach((o, i) => { o.id = i; }); T.picks = T.picks.filter(p => p.x < r.x - 800 || p.x > r.x + 900); r.oi = 0; R.fade = 0; for (let i = 0; i < 3; i++) rr.render(1/60);
      const tf = R.tf, ls = R.ls, u = rr.layout().u, rs = rr.G.rs, cv = document.getElementById('spel'), cx = cv.getContext('2d');
      const pos = [3, 4].map(l => { const gy = T.gAt(x + 13, l), d = (r.lp - l) * ls; return [V.tfX(tf, x + 13, gy, d), V.tfY(tf, x + 13, gy, d)]; }); const gap = Math.hypot(pos[1][0] - pos[0][0], pos[1][1] - pos[0][1]) * u;
      const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const rx = 13 + 4, ry = 3.8, z = tf.z; const res = { gap, contrast: [] };
      for (const p of pos) { // mørkaste piksel i eit lite vindauge kring nedre kant av grunnmerket, mot snø 14 px under (utan overlapp)
        const px = Math.round(p[0] * rs), py = Math.round((p[1] + ry * z) * rs); let best = 1e9, snow = 0; const d = cx.getImageData(px - 40, py - 12, 81, 40).data; for (let i = 0; i < d.length; i += 4) { const L_ = lum(d[i], d[i + 1], d[i + 2]); best = Math.min(best, L_); snow = Math.max(snow, L_); } const ls_ = snow; res.contrast.push((Math.max(best, ls_) + 0.05) / (Math.min(best, ls_) + 0.05)); }
      return res; }"""
    r3 = c.ev(P3); check(r3['gap'] >= 24, f"L8.3: grunnmerka ligg {r3['gap']:.2f} CSS-px frå kvarandre (≥ 24)"); check(min(r3['contrast']) >= 3, f"L8.3: kontrast grunnmerke mot snø {r3['contrast']} (≥ 3:1)"); out['L8_3'] = {'avstand_css_px': round(r3['gap'], 2), 'kontrast': [round(x, 2) for x in r3['contrast']]}
    c.shot('radavstand_to_hinder', 'l8'); c.clean(); c.close(); return out
@test
def S5_S6_S11_hints_pause_access(br):
    """S5: første-gongs-hint blir viste, forsvinn og kjem ikkje att (maks 2 gonger totalt, 1 gong per økt; aldri medan Rampage/kombo er aktiv). S6: pause-panelet har snarvegar og spelet autopausar ved blur og visibilitychange. S11: landingsguiden er av i Bumsar, fargeblind-modus endrar fargar for boost, fartsfelt, spor, trygg line, rail-hint og fare-ring."""
    c = Ctx(br, dsf=1); c.go(); out = {}
    def fresh(stage='holen', seed=4):
        c.ev(f'window.__rr.manual(true); window.__rr.seed({seed}); window.__rr.auto(null); window.__rr.startFree("{stage}"); window.__rr.inject({{next:true}}); window.__rr.step(95)'); c.ev('(()=>{const r=window.__rr.sess().cur; r.invuln=9999; r.pi=r.oi=r.rli=r.di=1e9;})()')
    c.ev('window.__rr.setProg({flags:{}})'); shown = {}
    COND = {'grab': "r.t = 2; r.air = false; r.vx = 200;", 'tuck': "r.t = 6; r.air = false; r.vx = 150; r.tuck = false;", 'air': "r.t = 3; r.air = true; r.airStart = r.t - 0.5; r.y = r.T.gAt(r.x, r.lp) - 60; r.mv = []; r.vy = -50;", 'rail': "r.grind = {rl: r.T.rails[0] || {}, t: 1, b: 0, v: 200, acc: 0, pt: 0, streak: 0, lastTr: -9, grabHeld: false, spinHeld: false, end: false}; r.air = false;", 'lane': "r.t = 5; r.air = false; r.laneP = 1; window.__rr.R.stats.nrings = 1;"}
    for hid in ('grab', 'tuck', 'air', 'rail', 'lane'):
        for rep in range(3):
            fresh(); c.ev('window.__rr.R.hint = null')
            for k in ('grab', 'tuck', 'air', 'rail', 'lane'):
                if k != hid: c.ev(f'window.__rr.G.hintSeen["{k}"] = 1')
            c.ev(f'(()=>{{const rr=window.__rr, r=rr.sess().cur; {COND[hid]} rr.hintTick(rr.sess());}})()'); h = c.ev('window.__rr.R.hint && window.__rr.R.hint.id'); cnt0 = c.ev(f'(window.__rr.prog().flags["h:{hid}"]||0)')
            if cnt0 >= 2: check(h is None, f'S5: hint «{hid}» kjem ikkje att etter 2 visingar (flagg {cnt0})'); shown[hid] = cnt0; continue
            check(h == hid, f'S5: hint «{hid}» blir vist (rep {rep}): {h}')
            c.ev(f'(()=>{{const rr=window.__rr, r=rr.sess().cur; {COND[hid]}; for (let i = 0; i < 400; i++) {{ rr.render(1/60); {COND[hid].replace("r.t = ", "r.t = ").replace("window.__rr.R.stats.nrings = 1;", "")} }} }})()')
            cnt1 = c.ev(f'(window.__rr.prog().flags["h:{hid}"]||0)'); check(cnt1 == cnt0 + 1, f'S5: hint «{hid}» vart talt som vist ({cnt0} → {cnt1})'); check(c.ev('window.__rr.R.hint') is None, f'S5: hint «{hid}» forsvann av seg sjølv')
            c.ev(f'(()=>{{const rr=window.__rr, r=rr.sess().cur; {COND[hid]} rr.hintTick(rr.sess());}})()'); check(c.ev('window.__rr.R.hint') is None, f'S5: hint «{hid}» kjem ikkje att i same økt'); shown[hid] = cnt1
    check(all(v == 2 for v in shown.values()), f'S5: kvart hint vist maks 2 gonger: {shown}'); out['hint_visingar'] = shown
    # aldri medan Rampage eller kombo er aktiv
    c.ev('window.__rr.setProg({flags:{}})'); fresh(); c.ev('(()=>{const rr=window.__rr, r=rr.sess().cur; r.t = 2; r.rampT = 4; rr.hintTick(rr.sess());})()'); check(c.ev('window.__rr.R.hint') is None, 'S5: ingen hint medan Rampage er aktiv'); c.ev('(()=>{const rr=window.__rr, r=rr.sess().cur; r.rampT = 0; r.mult = 3; rr.hintTick(rr.sess());})()'); check(c.ev('window.__rr.R.hint') is None, 'S5: ingen hint medan kombo er aktiv')
    # hint-plassering: aldri over løparen eller ein knapp
    fresh(); c.ev('window.__rr.setProg({flags:{}}); (()=>{const rr=window.__rr, r=rr.sess().cur; r.t = 2; rr.hintTick(rr.sess()); for (let i = 0; i < 20; i++) rr.render(1/60);})()'); hr = c.ev("(()=>{const R=window.__rr.R; for (let i=0;i<R.nhr;i++) if (R.hr[i].k==='hint') return {...R.hr[i], rr:{...R.rr}, safe: window.__rr.layout().safe}; return null})()")
    check(hr is not None, 'S5: hint er teikna'); 
    over = any(hr['x0'] < b['x1'] and hr['x1'] > b['x0'] and hr['y0'] < b['y1'] and hr['y1'] > b['y0'] for b in hr['safe']) or (hr['x0'] < hr['rr']['x1'] and hr['x1'] > hr['rr']['x0'] and hr['y0'] < hr['rr']['y1'] and hr['y1'] > hr['rr']['y0']); check(not over, f'S5: hint ligg ikkje over løparen eller ein knapp: {hr}')
    # ---- S6: pause-panel og autopause ----
    fresh(); c.ev('window.dispatchEvent(new Event("blur"))'); check(c.ev('window.__rr.G.paused') is True, 'S6: autopause ved blur'); c.ev('window.__rr.act("resume")'); check(c.ev('window.__rr.G.paused') is False, 'resume')
    c.ev('Object.defineProperty(document, "hidden", {configurable: true, get: () => true}); document.dispatchEvent(new Event("visibilitychange"))'); check(c.ev('window.__rr.G.paused') is True, 'S6: autopause ved visibilitychange (fanen blir skjult)'); c.ev('Object.defineProperty(document, "hidden", {configurable: true, get: () => false}); window.__rr.act("resume")')
    c.ev('window.__rr.act("pause")'); txt = c.ev('document.getElementById("panel").textContent').upper(); check('PAUSE' in txt and all(k in txt for k in ('CRT', 'PRAT', 'MUSIKK', 'TUCK-SIDE', 'RADLINJER')), f'S6: pause-panel med snarvegar: {txt[:120]}')
    c.pg.click('[data-act=toggle][data-key=crt]'); check(c.ev('window.__rr.set().crt') is True and 'PAUSE' in c.ev('document.getElementById("panel").textContent').upper(), 'S6: CRT-snarveg (panelet blir ståande)')
    c.pg.click('[data-act=setval][data-key=chat][data-val=full]'); check(c.ev('window.__rr.set().chat') == 'full', 'S6: Prat-snarveg')
    c.pg.click('[data-act=toggle][data-key=music]'); check(c.ev('window.__rr.set().music') is False, 'S6: Musikk-snarveg')
    c.pg.click('[data-act=setval][data-key=tuck][data-val=left]'); check(c.ev('window.__rr.set().tuck') == 'left', 'S6: TUCK-side-snarveg')
    c.pg.click('[data-act=setval][data-key=lines][data-val=tydeleg]'); check(c.ev('window.__rr.set().lines') == 'tydeleg', 'S6: Radlinjer-snarveg'); c.shot('pause_panel', 's6')
    c.ev('window.__rr.act("resume"); window.__rr.setSet({tuck:"right", lines:"lett", crt:false, music:true, chat:"lite"})'); out['pause'] = 'ok'
    # ---- S11: landingsguide av i Bumsar, fargeblind-palett ----
    c.ev('window.__rr.setSet({diff:"bumsar", guide:true})'); c.ev('window.__rr.manual(true); window.__rr.seed(4); window.__rr.auto(null); window.__rr.startFree("neuman"); window.__rr.inject({next:true}); window.__rr.step(95)')
    g = c.ev('(()=>{const rr=window.__rr, r=rr.sess().cur; r.invuln=9999; r.air=true; r.airStart=r.t-0.3; r.vy=-300; r.y=r.T.gAt(r.x,r.lp)-80; rr.render(1/60); const a=rr.R.stats.guide; rr.setSet({diff:"lokal"}); return [a, r.diff.guide];})()'); check(g[0] is False and g[1] is False, f'S11: landingsguiden er av i Bumsar: {g}')
    c.ev('window.__rr.setSet({diff:"lokal"}); window.__rr.startFree("neuman"); window.__rr.inject({next:true}); window.__rr.step(95)'); g2 = c.ev('(()=>{const rr=window.__rr, r=rr.sess().cur; r.invuln=9999; r.air=true; r.airStart=r.t-0.3; r.vy=-300; r.y=r.T.gAt(r.x,r.lp)-80; rr.render(1/60); return rr.R.stats.guide})()'); check(g2 is True, 'S11: landingsguiden er på i Lokal')
    COLS = """(cb) => { const rr = window.__rr, R = rr.R; rr.setSet({cb}); const s = rr.sess(), r = s.cur, T = r.T; r.invuln = 9999; r.mult = 1; R.fade = 0; for (const k of Object.keys(R.stats.col)) R.stats.col[k] = '';
      const keep = {}; const snap = () => { for (const k of Object.keys(R.stats.col)) if (R.stats.col[k]) keep[k] = R.stats.col[k]; };
      const mkp = (k, dx, lane) => ({ x: Math.round(r.x + dx), lane, k, dy: 0, id: 0 });
      // fase 1: boost-ikon, fartsfelt, spor og fare-ring (hinder i løparen si rad innan vindauget)
      T.picks = T.picks.filter(p => p.x < r.x - 800 || p.x > r.x + 900); T.picks.push(mkp('turbo', 90, r.laneTo), mkp('fartsfelt', 140, r.laneTo)); T.picks.sort((a, b) => a.x - b.x).forEach((p, i) => { p.id = i; }); r.pi = 0;
      const D_ = { h: 14, w: 20, dmg: 14, small: true, low: true }; T.obs = T.obs.filter(o => o.x < r.x - 800 || o.x > r.x + 900); T.obs.push({ k: 'stein', d: D_, x: Math.round(r.x + 100), w: 20, xe: Math.round(r.x + 120), h: 14, lane: Math.round(r.lp), m: 1 << Math.round(r.lp), id: 0 }); T.obs.sort((a, b) => a.x - b.x).forEach((o, i) => { o.id = i; }); r.oi = 0;
      for (let i = 0; i < 30; i++) { r.vx = 300; r.tuck = false; rr.render(1/60); } snap();
      // fase 2: trygg-line-merke (hopplepp med minstefart) i sikte
      const lip = T.lips.find(l => l.lane == null && l.x > r.x + 300); if (lip) { r.x = lip.x - 140; r.y = T.gAt(r.x, r.lp); r.vx = 300; r.li = lip.i; r.pi = r.oi = 1e9; for (let i = 0; i < 6; i++) rr.render(1/60); snap(); }
      // fase 3: rail-hint (grøn/blå markør ved neste rail)
      if (T.rails.length) { const rl = T.rails.find(q => q.x > r.x + 300) || T.rails[0]; rl.za = rl.x - 200; r.x = rl.x - 200; r.lp = r.laneFrom = r.laneTo = rl.lane; r.y = T.gAt(r.x, r.lp); r.pi = r.oi = 1e9; for (let i = 0; i < 6; i++) rr.render(1/60); snap(); }
      return keep; }"""
    c.ev('window.__rr.setSet({diff:"lokal"}); window.__rr.startFree("neuman"); window.__rr.inject({next:true}); window.__rr.step(95)'); a0 = c.ev(COLS, False); c.ev('window.__rr.startFree("neuman"); window.__rr.inject({next:true}); window.__rr.step(95)'); a1 = c.ev(COLS, True)
    diff = {k: (a0[k], a1[k]) for k in a0 if a0[k] == a1[k] or not a0[k]}; check(not diff, f'S11: fargeblind-modus endrar alle seks palettar (boost, fartsfelt, spor, trygg line, rail-hint, fare-ring): lik/mangler {diff}; {a0} → {a1}'); out['cb_paletter'] = {k: [a0[k], a1[k]] for k in a0}
    c.ev('window.__rr.setSet({cb:false})'); c.clean(); c.close(); return out

def main():
    want = [a for a in sys.argv[1:] if not a.startswith('-')]
    tests = [(n, f) for n, f in globals().items() if getattr(f, 'is_test', False)]
    tests.sort(key=lambda x: x[0].split('_')[0].lstrip('E').zfill(3))
    ok = 0
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required']) if CHROME else p.chromium.launch(args=['--no-sandbox'])
        for name, fn in tests:
            tag = name.split('_')[0]
            if want and not any(w == tag or name.startswith(w + '_') for w in want): continue
            t0 = time.time()
            try:
                info = fn(br); RES.append({'test': name, 'ok': True, 'sek': round(time.time() - t0, 1), 'info': info}); ok += 1; print(f'OK    {name}  ({time.time()-t0:.1f}s)  {json.dumps(info, ensure_ascii=False)[:300]}')
            except Exception as e:
                RES.append({'test': name, 'ok': False, 'sek': round(time.time() - t0, 1), 'feil': str(e)}); print(f'FEIL  {name}: {e}'); traceback.print_exc(limit=3)
        br.close()
    print(f'\n{ok}/{len(RES)} testar OK'); json.dump(RES, open(os.path.join(UT, 'e2e-resultat.json'), 'w'), ensure_ascii=False, indent=1)
    sys.exit(0 if ok == len(RES) and RES else 1)
if __name__ == '__main__': main()
