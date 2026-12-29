"""Bakes the far city: what the districts have built, and a picture of every model that is seen from far away.

    PYTHON -I art/horizon/bake.py [--only survey|pack|pictures] [--keep DIR]

Run it again whenever a district has changed (new models, new roads, other places). It needs nothing but this copy of the site and
takes a few minutes: it opens the game in a window of its own (window.swift, compiled on the first run), and
  1. survey    builds every stretch of every road once and writes down what stands where (survey.js),
  2. pack      sorts that into art/horizon.bin.gz: the ground that is taken, and what is big enough to be seen from afar (pack.mjs),
  3. pictures  photographs each of those models from all sides, by day and lit (pictures.js), into art/horizon-{a,b,c}.webp and .json.
All files art/city-*.bin.gz are looked at, so new ones need no mention here. Raw results go to --keep DIR (default: a temporary folder);
with it, one step can be repeated alone. PYTHON needs Pillow; node is found on the PATH, in NODE, or inside Playwright.
Afterwards raise V in js/horizon/data.js, so that nobody keeps the old files, and run test/horizon.test.mjs.
"""
import argparse, glob, http.server, json, os, shutil, subprocess, sys, tempfile, threading

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(os.path.dirname(HERE)); SITE = os.path.dirname(os.path.dirname(GAME)); ART = GAME + '/art/'
args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument('--only', choices=['survey', 'pack', 'pictures']); args.add_argument('--keep'); args.add_argument('--quality', default='blackwell'); args = args.parse_args()
RAW = os.path.abspath(args.keep or tempfile.mkdtemp(prefix='horizon-')); os.makedirs(RAW, exist_ok=True)
FILES = sorted(os.path.basename(f)[5:-7] for f in glob.glob(ART + 'city-*.bin.gz'))


class Site(http.server.SimpleHTTPRequestHandler):
    """The site as it is, with one more script in the game's page, and a place to post results to."""
    def translate_path(self, path): return os.path.join(SITE, path.split('?')[0].split('#')[0].lstrip('/'))
    def do_GET(self):
        page, _, query = self.path.partition('?')
        if not page.endswith('/games/close-call/') or 'bake=' not in query: return super().do_GET()
        save = json.dumps({'settings': {'quality': args.quality, 'vol': 0}}); step = query.split('bake=')[1].split('&')[0]
        head = '<script>{const g=Storage.prototype.getItem;Storage.prototype.getItem=function(k){return k==="closecall.v1"?%s:g.call(this,k)};}</script>' % json.dumps(save)
        tail = '<script type="module">const w=()=>window.__cc?.mode==="menu"?import("./art/horizon/%s.js").then(m=>m.run(%s)).then(()=>console.warn("BAKED")).catch(e=>console.warn("FAILED "+(e.stack||e))):setTimeout(w,100);w();</script>' % (step, json.dumps(FILES))
        html = open(GAME + '/index.html').read().replace('<head>', '<head>' + head, 1).replace('</body>', tail + '</body>', 1).encode()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(html))); self.end_headers(); self.wfile.write(html)
    def do_POST(self):
        name = os.path.basename(self.path); left = int(self.headers['Content-Length'])
        with open(os.path.join(RAW, name), 'wb') as f:
            while left > 0: part = self.rfile.read(min(left, 1 << 20)); f.write(part); left -= len(part)
        self.send_response(204); self.end_headers()
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass


def window():
    tool = os.path.join(tempfile.gettempdir(), 'close-call-window-%d' % int(os.path.getmtime(HERE + '/window.swift')))
    if not os.path.exists(tool): subprocess.run(['swiftc', '-O', '-o', tool, HERE + '/window.swift'], check=True)
    return tool


def node():
    for n in (os.environ.get('NODE'), shutil.which('node'), *glob.glob(sys.prefix + '/lib/python3*/site-packages/playwright/driver/node'), *glob.glob(os.path.dirname(os.path.dirname(os.path.abspath(sys.executable))) + '/lib/python3*/site-packages/playwright/driver/node')):
        if n and os.path.exists(n): return n
    sys.exit('No node found: set NODE to its path.')


def page(step):
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Site); threading.Thread(target=server.serve_forever, daemon=True).start()
    out = subprocess.run([window(), 'http://127.0.0.1:%d/games/close-call/?bake=%s' % (server.server_port, step), '900'], capture_output=True, text=True).stdout; server.shutdown()
    print(out.strip()[-3000:]); 
    if 'BAKED' not in out: sys.exit(step + ' did not finish')


def sheet():
    from PIL import Image
    M = json.load(open(RAW + '/pictures.json')); size = {}
    for p, q in (('a', 84), ('b', 82), ('c', 88)): # colours, lights, and a mask: what is there, glass, what takes the paint
        Image.frombytes('RGB', (M['w'], M['h']), open(RAW + '/pictures-%s.rgb' % p, 'rb').read()).save(ART + 'horizon-%s.webp' % p, quality=q, method=6); size[p] = os.path.getsize(ART + 'horizon-%s.webp' % p)
    models = [[m['name'], [round(v, 2) for v in m['lo']], [round(v, 2) for v in m['hi']], round(m['top'], 2), m['rects']] for m in M['models']]
    json.dump({'w': M['w'], 'h': M['h'], 'models': models}, open(ART + 'horizon.json', 'w'), separators=(',', ':')); print('sheet', M['w'], 'x', M['h'], len(models), 'models', size)


print('files:', ', '.join(FILES), '  raw results in', RAW)
if args.only in (None, 'survey'): page('survey')
if args.only in (None, 'pack'): subprocess.run([node(), HERE + '/pack.mjs', RAW], check=True)
if args.only in (None, 'pictures'): shutil.copy(RAW + '/kinds.json', HERE + '/kinds.json'); page('pictures'); os.remove(HERE + '/kinds.json'); sheet()
if not args.keep: shutil.rmtree(RAW)
