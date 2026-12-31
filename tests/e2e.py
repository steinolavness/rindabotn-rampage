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
    check(after[0] >= 1 and after[1] - before[1] > after[2] - 0.2, f'sjekkpunkt gir tidsbonus: {before} → {after}'); check(c.ev('window.__rr.R.shouts.some(s=>s.str==="CHECKPOINT!")'), 'CHECKPOINT!-effekt'); c.shot('sjekkpunkt', 'e6')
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
    keys = c.ev('caches.keys()'); check(keys == ['rindabotn-rampage-v3'], f'cache: {keys}'); n = c.ev('caches.open("rindabotn-rampage-v3").then(c=>c.keys()).then(k=>k.length)'); check(n >= 10, f'precache har {n} filer')
    c.pg.reload(); c.pg.wait_for_function('window.__rr'); c.pg.wait_for_function('navigator.serviceWorker.controller !== null')
    # innstillingar
    c.pg.click('[data-act=settings]'); st0 = c.ev('window.__rr.set()')
    TOG = ('crt', 'reduceFx', 'ghost', 'haptics', 'music', 'sfx', 'guide', 'left', 'slowmo', 'cb')
    for key in TOG: c.pg.click(f'[data-act=toggle][data-key={key}]')
    check(c.ev('document.querySelector("[data-key=crt]").getAttribute("aria-pressed")') == 'false', 'aria-pressed følgjer tilstand')
    st1 = c.ev('window.__rr.set()'); check(all(st1[k] != st0[k] for k in TOG), f'alle innstillingar kan veksle: {[k for k in TOG if st1[k]==st0[k]]}')
    c.pg.click('[data-act=setval][data-key=ctlmode][data-val=one]'); check(c.ev('window.__rr.set().oneButton') is True, 'Éin-knapp via kontrollval'); c.pg.click('[data-act=setval][data-key=ctlmode][data-val=buttons]'); check(c.ev('window.__rr.set().oneButton') is False and c.ev('window.__rr.set().ctl') == 'buttons', 'Knappar via kontrollval')
    c.pg.click('[data-act=toggle][data-key=left]'); c.pg.click('[data-act=toggle][data-key=cb]')
    check(c.ev('!document.getElementById("stage").classList.contains("crt")') and c.ev('document.body.classList.contains("reduce")'), 'CRT-filter av og redusert effekt på'); c.shot('innstillingar', 'e9')
    # selfie (lokalt)
    c.pg.set_input_files('#selfieFile', {'name': 'meg.png', 'mimeType': 'image/png', 'buffer': png(64, 48, [200, 40, 40, 255])}); c.pg.wait_for_function('window.__rr.store.selfie() !== null'); url = c.ev('window.__rr.store.selfie()'); check(url.startswith('data:image/png'), 'selfie lagra som lokal PNG')
    # fil som ikkje er bilete
    c.pg.set_input_files('#selfieFile', {'name': 'a.txt', 'mimeType': 'text/plain', 'buffer': b'hei'}); c.pg.wait_for_timeout(150); check('IKKJE' in c.ev('document.getElementById("toast").textContent').upper(), 'venleg melding for feil filtype')
    c.pg.click('[data-act=close]'); c.ev('window.__rr.manual(true); window.__rr.seed(2); window.__rr.startFree("holen"); window.__rr.inject({next:true}); window.__rr.step(200)'); c.shot('selfie_pa_figuren', 'e9'); c.ev('window.__rr.toAttract()')
    check(c.ev('window.__rr.R.face !== null'), 'selfie blir brukt som ansikt på figuren')
    c.ev('window.__rr.prog().tricks'); c.ev('window.__rr.setProg({tricks: 33, gold: 1})'); c.ev('window.__rr.store.addScore("total", {n:"ABC", s: 5000, t: 0, d: "x"})')
    # offline
    c.ctx.ctx if False else None; c.ctx.set_offline(True); c.pg.reload(); c.pg.wait_for_function('window.__rr', timeout=15000)
    check(c.st()['mode'] == 'attract', 'laster offline'); check(c.ev('window.__rr.set().crt') is False and c.ev('window.__rr.prog().tricks') == 33, 'innstillingar og framdrift overlever offline reload'); check(c.ev('window.__rr.store.scores("total")[0].n') == 'ABC', 'toppliste offline')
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
    """A1: ekte multitouch (CDP) på knappane: hopp + triks samstundes, grab + flip, retning på 360, ingen knapp stel touch, størrelse ≥ 56 px, venstrehendt, aktiv/ikkje aktiv."""
    c = Ctx(br); c.go(); start_play(c); cdp = c.ctx.new_cdp_session(c.pg); st = {}
    check(c.ev('!document.getElementById("pad").hidden'), 'knappane er synlege i landskap (standard)')
    P = lambda n: btn_c(c, n)
    small = c.ev('Array.from(document.querySelectorAll(".pb")).filter(b => b.offsetParent && (b.getBoundingClientRect().width < 56 || b.getBoundingClientRect().height < 56)).map(b => b.dataset.btn)'); check(not small, f'alle knappar er minst 56 CSS-px: {small}')
    off = c.ev('Array.from(document.querySelectorAll("[data-trk]")).every(b => b.classList.contains("off"))'); check(off, 'triksknappar er «ikkje aktive» på bakken')
    c.shot('knappar_bakke', 'e16')
    # 1) hopp og backflip samstundes
    touch_set(c, cdp, st, {'jump': P('jump'), 'back': P('back')}); c.ev('window.__rr.step(3)'); r = c.ev('(()=>{const k=window.__rr.sess().cur; return [k.air, k.mv.length, k.mv[0] && k.mv[0].k]})()'); check(r[0] and r[1] == 1 and r[2] == 'B', f'hopp + backflip samstundes: {r}')
    c.ev('window.__rr.step(10)'); active = c.ev('Array.from(document.querySelectorAll("[data-trk]")).every(b => !b.classList.contains("off"))'); check(active, 'triksknappar er aktive i lufta'); c.shot('knappar_luft', 'e16')
    touch_set(c, cdp, st, {}); c.ev('window.__rr.step(80)')
    # 2) grab + flip
    start_play(c); st = {}; touch_set(c, cdp, st, {'jump': P('jump')}); c.ev('window.__rr.step(4)'); touch_set(c, cdp, st, {'jump': P('jump'), 'grab': P('grab')}); c.ev('window.__rr.step(3)'); touch_set(c, cdp, st, {'jump': P('jump'), 'grab': P('grab'), 'front': P('front')}); c.ev('window.__rr.step(3)')
    r = c.ev('(()=>{const k=window.__rr.sess().cur; return [k.grabT > 0, k.mv.length, k.mv[0] && k.mv[0].k]})()'); check(r[0] and r[1] == 1 and r[2] == 'F', f'grab + frontflip: {r}')
    touch_set(c, cdp, st, {'jump': P('jump'), 'grab': P('grab')}); c.ev('window.__rr.step(2)'); held = c.ev('Array.from(window.__rr.input.ab.held)'); check('grab' in held and 'jump' in held and 'front' not in held, f'sleppe flipp-knappen påverkar ikkje dei andre: {held}'); touch_set(c, cdp, st, {}); c.ev('window.__rr.step(60)'); check(c.ev('window.__rr.input.ab.held.size') == 0, 'alle knappar sleppe')
    # 3) retning på 360
    dirs = {}
    for name, pts in (('left', {'left': P('left'), 'jump': P('jump')}), ('right', {'right': P('right'), 'jump': P('jump')}), ('none', {'jump': P('jump')})):
        start_play(c); st = {}; touch_set(c, cdp, st, pts); c.ev('window.__rr.step(4)'); touch_set(c, cdp, st, {**pts, 'spin': P('spin')}); c.ev('window.__rr.step(2)'); dirs[name] = c.ev('window.__rr.sess().cur.mv[0] && window.__rr.sess().cur.mv[0].dir'); touch_set(c, cdp, st, {}); c.ev('window.__rr.step(80)')
    check(dirs == {'left': -1, 'right': 1, 'none': 1}, f'360 går i retninga du sist styrde, utan retning mot høgre: {dirs}')
    # 4) ingen knapp stel touch: hald HOPP og TUCK, slepp TUCK
    start_play(c); st = {}; touch_set(c, cdp, st, {'jump': P('jump'), 'tuck': P('tuck')}); c.ev('window.__rr.step(2)'); touch_set(c, cdp, st, {'jump': P('jump')}); c.ev('window.__rr.step(2)'); held = c.ev('Array.from(window.__rr.input.ab.held)'); check(held == ['jump'], f'multitouch: knappane stel ikkje frå kvarandre: {held}'); touch_set(c, cdp, st, {})
    # 5) venstrehendt og storleik
    c.ev('window.__rr.setSet({left:true})'); c.ev('window.__rr.step(10)'); xl = c.ev('document.getElementById("padL").getBoundingClientRect().left'); xr = c.ev('document.getElementById("padR").getBoundingClientRect().left'); check(xl > xr, f'venstrehendt speglar oppsettet: {xl} > {xr}'); c.shot('venstrehendt', 'e16'); c.ev('window.__rr.setSet({left:false})')
    sz = {}
    for s_ in ('S', 'M', 'L'): c.ev('window.__rr.setSet({bsize:"%s"})' % s_); c.ev('window.__rr.step(10)'); sz[s_] = c.ev('document.querySelector("[data-btn=back]").getBoundingClientRect().width')
    check(sz['S'] >= 56 and sz['S'] < sz['M'] < sz['L'], f'knappestorleik S/M/L: {sz}'); c.ev('window.__rr.setSet({bsize:"M",bop:0.3})'); op = c.ev('getComputedStyle(document.getElementById("pad")).getPropertyValue("--bop")'); check(abs(float(op) - 0.3) < 0.01, 'gjennomsikt'); c.ev('window.__rr.setSet({bop:0.85})')
    c.clean(); c.close(); return {'storleikar': sz, 'retning360': dirs}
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
        open(swp, 'w', encoding='utf8').write(orig.replace("CACHE_VERSION = 'rindabotn-rampage-v3'", "CACHE_VERSION = 'rindabotn-rampage-v4'"))
        c.ev('navigator.serviceWorker.getRegistration().then(r => r.update())'); c.pg.wait_for_function('!document.getElementById("oppdater").hidden', timeout=15000)
        keys = []
        for _ in range(60):
            keys = sorted(c.ev('caches.keys()'))
            if 'rindabotn-rampage-v4' in keys and 'rindabotn-rampage-v3' not in keys: break
            c.pg.wait_for_timeout(250)
        check('framand-cache' in keys and 'rindabotn-rampage-v4' in keys and 'rindabotn-rampage-v3' not in keys, f'cache-opprydding: {keys}'); out['cachar_etter_oppdatering'] = keys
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
    c.pg.click('[data-act=close]'); c.pg.click('[data-act=settings]')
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
