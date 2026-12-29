"""Builds the R8 in Blender and packs it for the game. This rebuilds whatever has changed since the last time:

    python3 art/r8.py                 # everything: art/r8.bin.gz (light and driving versions) and art/r8-best.bin.gz
    python3 art/r8.py --budget 50     # start nothing new after 50 seconds; run it again to carry on
    python3 art/r8.py --levels 1 --only wheels,wf,wr      # some versions, some pieces
    python3 art/r8.py --counts        # what is in it, part by part

Three versions are made: 0 light (slow computers, other players), 1 for driving, 2 for the garage and the two top settings.
Work is cut into jobs, several at a time, each its own Blender. What they make is kept (R8_CACHE, else the system's folder for
temporary files) and made again only when something it came from has changed:
  make   the parts from r8_body.py, r8_front.py ... as loose triangles. A piece that is missing or broken is left out and
         reported; the rest is still built. Of the outside only the left half is kept: the game mirrors it.
  bake   for one piece: leave out what nobody can see, bake soft shadows, weld and pack it into few bytes
  file   put the packed pieces together (js/unpack.js reads them)
"""
import sys, os, json, gzip, hashlib, subprocess, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('R8_CACHE') or os.path.join(tempfile.gettempdir(), 'close-call-r8')
BLENDER = os.environ.get('BLENDER', '/Applications/Blender.app/Contents/MacOS/Blender')
STAND = os.environ.get('R8_STAND')  # a folder with stand-ins for pieces that do not exist yet
THIN = float(os.environ.get('THIN', .38))  # how much of the body's surface the lightest version keeps
MAKE, BAKE, FILE = 'm10', 'b20', 'f4'  # change one to have that kind of job done again
OUTSIDE = ['body', 'front', 'rear', 'engine']
PIECES = OUTSIDE + ['wheels', 'dash', 'trim']
MAKES = ['out', 'wheels', 'dash', 'trim', 'pass']
BAKES = OUTSIDE + ['pass', 'wf', 'wr', 'dash', 'trim', 'sw']
NEEDS = {**{k: ['out', 'pass'] for k in OUTSIDE + ['pass']}, 'wf': ['wheels'], 'wr': ['wheels'], 'dash': ['dash', 'trim'], 'trim': ['dash', 'trim'], 'sw': ['dash']}
LEVELS = {0: 'light', 1: 'driving', 2: 'best'}
sha = lambda b: hashlib.sha1(b).hexdigest()[:16]
path = lambda *a: os.path.join(CACHE, *a)


def load_json(p):
    try:
        with open(p) as f: return json.load(f)
    except (OSError, ValueError): return None


def source_of(name):
    """The file a module of ours comes from, or None."""
    for d in [HERE] + ([STAND] if STAND else []):
        p = os.path.join(d, name + '.py')
        if os.path.exists(p): return p


def hash_of(p):
    try:
        with open(p, 'rb') as f: return sha(f.read())
    except OSError: return None


# ================================================================================================ the plan (plain Python)

def fresh_make(what, lv):
    m = load_json(path('make-%s-%d.json' % (what, lv)))
    if not m or m['v'] != MAKE or not os.path.exists(path('make-%s-%d.npz' % (what, lv))): return None
    if any(source_of(k) != v[0] or hash_of(v[0]) != v[1] for k, v in m['from'].items()): return None
    if any(source_of(k) for k in m['missing']): return None
    return m


def fresh_bake(what, lv, made):
    m = load_json(path('bake-%s-%d.json' % (what, lv)))
    want = [BAKE] + [made[k]['hash'] for k in NEEDS[what]]
    return m if m and m['key'] == want and os.path.exists(path('bake-%s-%d.bin' % (what, lv))) else None


def drive():
    import argparse
    ap = argparse.ArgumentParser(); ap.add_argument('--levels', default='0,1,2'); ap.add_argument('--only', default=''); ap.add_argument('--jobs', type=int, default=4)
    ap.add_argument('--budget', type=float, default=1e9); ap.add_argument('--counts', action='store_true'); ap.add_argument('--out', default=HERE); ap.add_argument('--fresh', action='store_true')
    a = ap.parse_args(); t0 = time.time(); os.makedirs(CACHE, exist_ok=True); levels = [int(k) for k in a.levels.split(',')]; only = set(a.only.split(',')) - {''}
    if a.counts: return counts(levels)
    running, failed, tries, late = {}, {}, {}, False
    if a.fresh:
        for f in os.listdir(CACHE):
            if f.startswith(('make-', 'bake-')): os.remove(path(f))

    def state():
        """What could be done next: (jobs, everything finished?)"""
        ready, whole = [], True
        for lv in levels:
            made = {k: fresh_make(k, lv) for k in MAKES}
            src = {k: fresh_make(k, min(lv, 1)) for k in ('dash', 'trim')}
            for k in MAKES:
                if made[k] and not (k == 'pass' and made[k].get('key') != [src[q] and src[q]['hash'] for q in ('dash', 'trim')]): continue
                made[k] = None; whole = False
                if k == 'pass' and not all(src.values()): ready += [('make', q, min(lv, 1)) for q in src if not src[q]]; continue  # it is made from the driving version of the cabin
                ready.append(('make', k, lv))
            for k in BAKES:
                if not all(made[q] for q in NEEDS[k]): whole = False; continue
                if not fresh_bake(k, lv, made): whole = False; ready.append(('bake', k, lv))
        return [j for j in dict.fromkeys(ready) if j not in running and j not in failed and tries.get(j, 0) < 3 and (not only or j[1] in only)], whole

    # the longest first
    cost = lambda j: -((j[0] == 'make') * 100 + j[2] * 10 + (j[1] in ('out', 'dash', 'trim', 'engine', 'front')) * 5)
    todo, whole = state()
    while running or todo:
        todo.sort(key=cost)
        while todo and len(running) < a.jobs:
            if time.time() - t0 > a.budget: late = True; todo = []; break
            j = todo.pop(0); tries[j] = tries.get(j, 0) + 1; log = open(path('%s-%s-%d.log' % j), 'w')
            running[j] = (subprocess.Popen([BLENDER, '--background', '--factory-startup', '--python-exit-code', '1', '--python', os.path.abspath(__file__), '--', *map(str, j)], stdout=log, stderr=subprocess.STDOUT, env={**os.environ, 'R8_CACHE': CACHE}), time.time(), log)
        time.sleep(.1)
        for j, (p, t, log) in list(running.items()):
            if p.poll() is None: continue
            log.close(); del running[j]; lines = open(path('%s-%s-%d.log' % j), errors='replace').read().splitlines(); mine = [l[3:] for l in lines if l.startswith('r8 ')]
            print('%5.1fs %-5s%-7s%d  %4.1fs  %s' % (time.time() - t0, *j, time.time() - t, ' | '.join(mine) if p.returncode == 0 else 'FAILED: ' + ' / '.join(lines[-4:]))[:400], flush=True)
            if p.returncode: failed[j] = 1
            if not late: todo, whole = state()
    todo, whole = state()
    trouble = [('%s (version %d): %s' % (k, lv, e)) for lv in levels for q in MAKES for k, e in ((load_json(path('make-%s-%d.json' % (q, lv))) or {}).get('trouble') or {}).items()]
    for t in trouble: print('LEFT OUT  ' + t)
    if failed: print('FAILED    ' + ', '.join('%s %s %d' % j for j in failed) + '   (see the .log files in ' + CACHE + ')')
    if todo and not failed: print('NOT DONE  %d jobs waiting: run it again' % len(todo)); return 3
    if not whole and not failed and not only: print('NOT DONE  somebody changed a file meanwhile, or a job keeps going stale: run it again'); return 3
    if not only: ok = [write(a.out, 'r8.bin.gz', [0, 1], levels), write(a.out, 'r8-best.bin.gz', [2], levels)]
    return 1 if failed or trouble else 0


def write(out, name, which, levels):
    """One file for the game: how long the list is, the list, then every piece's bytes."""
    if not set(which) & set(levels): return True
    head, blobs = {'v': 2, 'mesh': []}, []
    for lv in which:
        for k in BAKES:
            m = load_json(path('bake-%s-%d.json' % (k, lv)))
            if not m: print('   no %s in %s yet' % (k, name)); continue
            head['mesh'] += m['mesh']; blobs.append(open(path('bake-%s-%d.bin' % (k, lv)), 'rb').read())
    more = (load_json(path('make-out-1.json')) or {}).get('mirror')
    if more and 1 in which: head['mirror'] = more
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); data = len(h).to_bytes(4, 'little') + h + b''.join(blobs); key = FILE + sha(data); p = os.path.join(out, name)
    old = load_json(path(name + '.json'))
    if not (old and old['key'] == key and hash_of(p) == old['is']):
        with open(p + '.new', 'wb') as f: f.write(gzip.compress(data, 9, mtime=0))
        os.replace(p + '.new', p)
        with open(path(name + '.json'), 'w') as f: json.dump({'key': key, 'is': hash_of(p)}, f)
    for lv in which:
        t = {}
        for m in head['mesh']:
            if m['level'] == lv: t[m['group']] = t.get(m['group'], 0) + m['t']
        print('%s  %-8s %s' % (name, LEVELS[lv], drawn(t)))
    print('%s  %.2f MB (%.1f MB unpacked, %.2f bytes a stored triangle)' % (name, os.path.getsize(p) / 1e6, len(data) / 1e6, os.path.getsize(p) / max(1, sum(m['t'] for m in head['mesh']))))
    return True


def drawn(t):
    g = lambda *k: sum(t.get(q, 0) for q in k)
    out = 2 * g('half', 'halfshell') + g('mid', 'midshell'); wheels = sum(2 * g(e + 'turn', e + 'still') + g(e + 'near', e + 'far', e + 'turnnear', e + 'turnfar') for e in 'fr'); cab = g('cabin', 'wheel', 'down', 'up')
    return 'outside %d + wheels %d + cabin %d = %d triangles drawn, %d stored' % (out, wheels, cab, out + wheels + cab, sum(t.values()))


def counts(levels):
    for lv in levels:
        for k in MAKES:
            m = load_json(path('make-%s-%d.json' % (k, lv))) or {'names': {}}
            for piece, names in m['names'].items(): print('%d %-7s %8d  ' % (lv, piece, sum(names.values())) + ', '.join('%s %d' % q for q in sorted(names.items(), key=lambda q: -q[1])[:18]))
        for k in BAKES:
            m = load_json(path('bake-%s-%d.json' % (k, lv)))
            if m: print('%d %-7s kept %d, %d bytes packed: ' % (lv, k, sum(q['t'] for q in m['mesh']), m['gz']) + ', '.join('%s/%s %d' % (q['group'], q['slot'], q['t']) for q in m['mesh']))


if __name__ == '__main__' and 'bpy' not in sys.modules:
    try: import bpy
    except ImportError: sys.exit(drive())

# ================================================================================================ inside Blender

import bpy, math, importlib, traceback
sys.path.insert(0, HERE)
if STAND: sys.path.append(STAND)
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
import carkit, r8_spec as S
from carkit import *

T0 = time.time()
AT_START = {os.path.join(d, f): hash_of(os.path.join(d, f)) for d in (HERE, STAND) if d for f in os.listdir(d) if f.endswith('.py')}  # somebody may be writing while we work
say = lambda *a: print('r8', *a, flush=True)
SLOT = list(SLOTS); SEE_THROUGH = [SLOT.index('glass'), SLOT.index('lens')]; BRIGHT = [SLOT.index(k) for k in ('head', 'tail', 'glow', 'glass', 'lens')]
UVMAPPED = [SLOT.index(k) for k in ('carbon', 'soft', 'leather')]
BITS = np.array([{'paint': 11, 'glass': 11, 'gloss': 10, 'carbon': 10, 'lens': 10, 'metal': 9}.get(k, 8) for k in SLOT])  # normals: where reflections show every ripple they are finer
STEP = {'car': .000076, 'wheel': .0000125, 'cabin': .0000460}  # metres: positions are whole numbers of these, in 16 bits either side of zero
FIELDS = {'P': np.float32, 'N': np.float32, 'C': np.float32, 'A': np.uint8, 'slot': np.uint8, 'ao': np.float32}


# ---------------------------------------------------------------- make: parts to loose triangles

trouble, missing, names = {}, [], {}


def piece(k):
    if not source_of('r8_' + k): missing.append('r8_' + k); trouble[k] = 'r8_%s.py is not there yet' % k; return None
    try: return importlib.import_module('r8_' + k)
    except Exception: trouble[k] = 'r8_%s.py cannot be read: %s' % (k, traceback.format_exc(limit=-2)[-300:]); return None


def run(k, m, fn, *a):
    """One step of a piece. If it breaks off, what it had made so far is taken away again."""
    n = len(Part.all)
    if m is None or not hasattr(m, fn): return
    try: getattr(m, fn)(*a)
    except Exception: del Part.all[n:]; trouble[k] = '%s() broke off: %s' % (fn, traceback.format_exc(limit=-2)[-400:])
    for p in Part.all[n:]: p.mod = k


def triangles(p):
    """A part as loose triangles: corner positions, normals, colours, and the axis each face looks along."""
    me = bpy.data.meshes.new('x'); me.from_pydata(p.V.tolist(), [], p.F); me.update()
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    if p.N is None: me.set_sharp_from_angle(angle=math.radians(p.smooth))
    me.calc_loop_triangles(); n = len(me.loop_triangles)
    L = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', L); V = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', V)
    if p.N is None:
        C = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', C); N = C.reshape(-1, 3)[L]
    else: N = np.asarray(p.N)[V]
    P = p.V[V].reshape(-1, 3, 3); bpy.data.meshes.remove(me)
    g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ok = np.linalg.norm(g, axis=1) > 1e-10
    if p.N is not None:  # the skin's normals decide which way it faces
        bad = (g * N.reshape(-1, 3, 3).sum(1)).sum(1) < 0
        if len(bad) and bad.mean() > .5: P, N = P[:, ::-1], N.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); g = -g; V = V.reshape(-1, 3)[:, ::-1].ravel()
    ax = np.argmax(np.abs(g), axis=1)
    return P[ok], N.reshape(-1, 3, 3)[ok], p.C[V].reshape(-1, 3, 3)[ok], ax[ok]


def soup(ps):
    """Parts as arrays, one row a triangle. group and mod (which piece it came from) and name are numbers into lists."""
    r = {k: [] for k in FIELDS}; tags = {k: [] for k in ('group', 'mod', 'name')}; lists = {k: [] for k in tags}
    for p in ps:
        if not len(p.F): continue
        if p.slot not in SLOT: trouble[getattr(p, 'mod', '?')] = 'unknown material %s in %s' % (p.slot, p.name); continue
        P, N, C, A = triangles(p); k = len(P); mod = getattr(p, 'mod', '?')
        for q, v in (('P', P), ('N', N), ('C', C), ('A', A), ('slot', np.full(k, SLOT.index(p.slot))), ('ao', np.full(k, p.ao))): r[q].append(np.asarray(v, FIELDS[q]))
        for q, v in (('group', p.group), ('mod', mod), ('name', p.name)):
            if v not in lists[q]: lists[q].append(v)
            tags[q].append(np.full(k, lists[q].index(v), np.uint16))
        n = names.setdefault(mod, {}); n[p.name] = n.get(p.name, 0) + k
    if not r['P']: return dict(P=np.zeros((0, 3, 3), np.float32), N=np.zeros((0, 3, 3), np.float32), C=np.zeros((0, 3, 3), np.float32), A=np.zeros(0, np.uint8), slot=np.zeros(0, np.uint8), ao=np.zeros(0, np.float32), **{k: np.zeros(0, np.uint16) for k in tags}), lists
    m = {**{k: np.concatenate(v) for k, v in r.items()}, **{k: np.concatenate(v) for k, v in tags.items()}}
    bad = ~np.isfinite(m['P']).all((1, 2)) | ~np.isfinite(m['N']).all((1, 2))
    if bad.any(): trouble[lists['mod'][m['mod'][bad][0]]] = '%d triangles without a place (%s)' % (bad.sum(), lists['name'][m['name'][bad][0]]); m = {k: v[~bad] for k, v in m.items()}
    return m, lists


def outline_of(P):
    """The edge of a flat, rounded thing, as points in a row: js/cockpit.js shows the view behind on the glass of the left door mirror."""
    from mathutils.geometry import convex_hull_2d
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]).sum(0); n /= np.linalg.norm(n); n = n if n[2] < 0 else -n; V = P.reshape(-1, 3); u = np.cross((0, 1, 0), n); u /= np.linalg.norm(u); v = np.cross(n, u)
    q = V[convex_hull_2d([Vector((float(a @ u), float(a @ v))) for a in V])] + n * .0008; q = q[::max(1, len(q) // 56)]; return np.round(q, 4).tolist()


def make(what, lv):
    S.LEVEL = lv; extra = {}
    try: import solstice_parts; carkit.comb.off = False
    except ImportError: pass
    bpy.ops.wm.read_factory_settings(use_empty=True); Part.all.clear()
    if what == 'out':
        B = {k: piece(k) for k in OUTSIDE}; s = c = None
        try: s, c = (B['body'].skin(S.pick(2, 3, 4)), B['body'].canopy(S.pick(2, 3, 4))) if B['body'] else (None, None)
        except Exception: trouble['body'] = 'skin() broke off: ' + traceback.format_exc(limit=-2)[-400:]
        if s is None:
            for k in ('front', 'rear', 'engine'):  # they are fitted to the body: nothing to fit them to yet
                if B[k]: trouble[k] = 'waits for the body'; B[k] = None
        with gather() as half:
            for k in OUTSIDE: run(k, B[k], 'build', s, c)
            if s: run('body', B['body'], 'finish', s, c)
        with gather() as mid:
            for k in OUTSIDE: run(k, B[k], 'middle', s, c)
        glass = [p for p in half if p.name == 'mirrorglass' and p.slot == 'metal']
        if glass: extra['mirror'] = outline_of(np.concatenate([triangles(p)[0] for p in glass]))
        for g, ps in (('half', half), ('mid', mid)):
            for p in ps: p.group = g + ('shell' if p.group == 'shell' else '')
    elif what == 'wheels':
        W = piece('wheels')
        for e, front in (('f', True), ('r', False)):
            # lettering is made for a wheel on the left (near) and one on the right (far), where the wheel is mirrored and it must still read right; the tyre's goes round with it
            for fn, a, g in (('turn', (front,), 'turn'), ('still', (front,), 'still'), ('letters', (front, False, 'turn'), 'turnnear'), ('letters', (front, True, 'turn'), 'turnfar'), ('letters', (front, False, 'still'), 'near'), ('letters', (front, True, 'still'), 'far')):
                with gather() as q: run('wheels', W, fn, *a)
                q.set(group=e + g)
    elif what in ('dash', 'trim'):
        M = piece(what)
        for fn, a, g in (('cabin', (), 'cabin'),) + ((('wheel', (), 'wheel'), ('paddle', (-1,), 'down'), ('paddle', (1,), 'up')) if what == 'dash' else ()):
            with gather() as q: run(what, M, fn, *a)
            q.set(group=g)
    elif what == 'pass': return passengers(lv)
    t = time.time(); m, lists = soup([p for p in Part.all])
    if what == 'out':  # badge, shut lines and arch behind the front wheel: from the seat they would be seen from behind, through the side of the car
        behind = np.array([n in ('v10', 'edges', 'seals', 'archlip', 'liner') for n in lists['name']] + [False])[m['name']] & (np.abs(m['P'][:, :, 0]).min(1) > .78) & (m['P'][:, :, 1].max(1) < .93); z = m['P'][:, :, 2]; G = lists['group']
        behind |= np.array([n == 'skin' for n in lists['name']] + [False])[m['name']] & (np.abs(m['P'][:, :, 0]).min(1) > .78) & (m['P'][:, :, 1].max(1) < .80) & (z.min(1) > -.55) & (z.max(1) < 1.0)
        for g in ('half', 'mid'):
            if g not in G: continue
            if g + 'shell' not in G: G.append(g + 'shell')
            m['group'][behind & (m['group'] == G.index(g))] = G.index(g + 'shell')
    save(what, lv, m, lists, extra, t)


def save(what, lv, m, lists, extra, t=None):
    homeless(m, lists)
    np.savez(path('make-%s-%d.tmp.npz' % (what, lv)), **m); os.replace(path('make-%s-%d.tmp.npz' % (what, lv)), path('make-%s-%d.npz' % (what, lv)))
    used = {k: [q.__file__, AT_START[q.__file__]] for k, q in list(sys.modules.items()) if getattr(q, '__file__', None) in AT_START and k != '__main__'}
    h = hashlib.sha1(repr((lists, sorted(m))).encode())
    for k in sorted(m): h.update(np.ascontiguousarray(m[k]).tobytes())
    with open(path('make-%s-%d.json' % (what, lv)), 'w') as f: json.dump({'v': MAKE, 'from': used, 'missing': missing, 'trouble': trouble, 'names': names, 'lists': lists, 'hash': h.hexdigest()[:16], **extra}, f)
    say('%d triangles' % len(m['P']), *(k + ' ' + str(sum(v.values())) for k, v in names.items()), *(['TROUBLE ' + ', '.join(trouble)] if trouble else []))


def load(what, lv):
    with np.load(path('make-%s-%d.npz' % (what, lv))) as z: return {k: z[k] for k in z.files}, load_json(path('make-%s-%d.json' % (what, lv)))


# ---------------------------------------------------------------- what is seen through the glass from outside

def passengers(lv):
    """The cabin made small and simple, and somebody driving."""
    src, key = [], []
    for k in ('dash', 'trim'):
        m, j = load(k, min(lv, 1)); key.append(j['hash']); L = j['lists']; name = np.array(L['name'] + [''])[m['name']]; group = np.array(L['group'] + [''])[m['group']]
        P = m['P']; wheel = np.isin(group, ['wheel', 'down', 'up']); r = S.RAKE
        X = np.array([[-1, 0, 0], [0, math.cos(r), math.sin(r)], [0, math.sin(r), -math.cos(r)]], np.float32)
        for g, off in (('wheel', (0, 0, 0)), ('down', (-.112, 0, -.05)), ('up', (.112, 0, -.05))):
            q = group == g; P[q] = (P[q] + np.array(off, np.float32)) @ X.T + np.array(S.WHEEL, np.float32); m['N'][q] = m['N'][q] @ X.T
        hi, lo = P[:, :, 1].max(1), P[:, :, 1].min(1); size = np.ptp(P, axis=1).max(1)
        keep = (hi < 1.13) & (lo > .30) & ~np.isin(m['slot'], SEE_THROUGH) & (np.abs(P[:, :, 0]).max(1) < .72) & (group != 'shell') & (P[:, :, 2].max(1) < 1.06) & (P[:, :, 2].min(1) > -.52) & (size > (.004, .0025, .0016)[lv])
        keep &= ~np.isin(name, ['stitch', 'letters', 'roof', 'lining', 'floor', 'mat', 'mats', 'carpet'])
        m = {a: v[keep] for a, v in m.items()}; m['group'][:] = 0; m['mod'][:] = 0; m['name'][:] = 0
        src.append(m)
    m = {a: np.concatenate([q[a] for q in src]) for a in src[0]}; T, G, Me = (SLOT.index(k) for k in ('trim', 'gloss', 'metal')); m['C'][m['slot'] == SLOT.index('carbon')] = lin(0x202228)
    m['slot'] = np.where(m['slot'] == Me, Me, T).astype(np.uint8); m['ao'][:] = 1
    if len(m['P']):
        eye = np.array([(0, 1.0, 3.2), (2.6, 1.15, 1.2), (-2.6, 1.15, 1.2), (2.6, 1.25, -.4), (-2.6, 1.25, -.4), (1.5, 2.2, 2.0), (-1.5, 2.2, 2.0)]); m = cull(m, solid(m), eye, say_so=False)
        want = (5000, 16000, 60000)[lv]
        if len(m['P']) > want: m = thin(m, want / len(m['P']))
    P = m['P']; P[:, :, 1] = S.FLOOR + (P[:, :, 1] - S.FLOOR) * .93; P[:, :, 0] *= .985
    Part.all.clear(); driver(lv)
    for p in Part.all: p.mod = 'pass'
    names['pass'] = {'cabin': len(m['P'])}; d, lists = soup(Part.all); lists = {'group': ['midshell'], 'mod': ['pass'], 'name': ['inside']}
    for k in ('group', 'mod', 'name'): d[k][:] = 0
    m = {k: np.concatenate([m[k], d[k]]) for k in d}; m['group'][:] = 0
    save('pass', lv, m, lists, {'key': key})


def driver(lv):
    X, hy, hz = S.EYE[0], 1.000, S.EYE[2] - .105; n = (14, 26, 56)[lv]; suit = 0x1b1c20; k = (9, 16, 34)[lv]
    dome = [(math.sin(a) * .118, math.cos(a) * .128) for a in np.linspace(PI * .93, .001, k)]; egg = lambda a: 1 + .10 * abs(math.sin(a)) ** 2; at = place((X, hy, hz))
    lathe(dome, n, 'gloss', 0xe9ebee, at, axis='y', shape=egg)
    lathe([(.1195, .012), (.121, .02), (.1205, .055), (.117, .062)], n, 'gloss', 0x0a0c10, at, axis='y', arc=PI * .94, a0=PI * 1.03, shape=lambda a: 1.012 + .10 * abs(math.sin(a)) ** 2)
    lathe([(.028, .1235), (.018, .1275), (0, .1288)], n, 'gloss', S.RED, at, axis='y')
    sweep([(X, .50, hz + .015), (X, .66, hz - .035), (X, .80, hz - .05), (X, .885, hz - .025)], circle(1, (10, 14, 28)[lv], (1, .62)), 'trim', suit, scale=lambda t: (.155 + .055 * math.sin(t * PI) - .10 * max(0, t - .7) / .3,) * 2, up=(0, .2, 1), smooth=70)
    for sx in (-1, 1):
        tube(spline([(X + sx * .185, .800, hz - .035), (X + sx * .235, .675, hz + .135), (X + sx * .205, .700, hz + .325), (X + sx * .150, .775, S.WHEEL[2] - .015)], (3, 4, 10)[lv]), lambda t: .050 - .018 * t, 'trim', suit, n=(8, 12, 20)[lv], smooth=70)
        box((X + sx * .152, .790, S.WHEEL[2] - .005), (.045, .075, .055), 'trim', S.RED, r=.018, seg=(1, 2, 4)[lv])


# ---------------------------------------------------------------- bake: what can be seen, and how much sky it sees

def mesh_from(P, F, name='m'):
    """A Blender mesh from arrays (P: points, F: triangles or quads as rows)."""
    me = bpy.data.meshes.new(name); n, k = F.shape; me.vertices.add(len(P)); me.vertices.foreach_set('co', np.asarray(P, np.float32).ravel())
    me.loops.add(n * k); me.loops.foreach_set('vertex_index', np.asarray(F, np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * k, k, dtype=np.int32))
    me.update(calc_edges=True); return me


def scene(samples):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'METAL'
    cy = sc.cycles; cy.device = 'GPU'; cy.samples = samples; cy.use_light_tree = False; cy.light_sampling_threshold = 0; cy.use_adaptive_sampling = False; cy.use_denoising = False
    sc.world = bpy.data.worlds.new('w'); sc.render.bake.target = 'VERTEX_COLORS'; sc.render.bake.margin = 0; sc.render.bake.use_pass_indirect = False; sc.render.bake.use_pass_color = False
    return sc


def baked(points, faces, walls, samples, reach=12.0, lights=None):
    """How much light each point gets: open sky within reach, or (lights) light from lamps at these places. walls: what stands in the way."""
    sc = scene(samples); link = bpy.context.collection.objects.link; me = mesh_from(points, faces); me.polygons.foreach_set('use_smooth', np.ones(len(faces), bool))
    at = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; ob = bpy.data.objects.new('probe', me); link(ob); ob.visible_shadow = False  # it takes no light away itself
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (1, 1, 1, 1); nt.links.new(d.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0]); me.materials.append(mat)
    if len(walls): link(bpy.data.objects.new('walls', mesh_from(walls.reshape(-1, 3), np.arange(len(walls) * 3).reshape(-1, 3))))
    if lights is not None:  # a new world is grey, and would light whatever faces outwards
        sc.world.color = (0, 0, 0)
        if sc.world.node_tree:
            for q in sc.world.node_tree.nodes:
                if q.type == 'BACKGROUND': q.inputs['Strength'].default_value = 0
    for e in (lights if lights is not None else ()):
        l = bpy.data.lights.new('l', 'POINT'); l.energy = 50; l.shadow_soft_size = 0; o = bpy.data.objects.new('l', l); link(o); o.location = e
    sc.world.light_settings.distance = reach; bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.bake(type='AO' if lights is None else 'DIFFUSE', target='VERTEX_COLORS', **({} if lights is None else {'pass_filter': {'DIRECT'}}))
    a = np.empty(len(points) * 4, np.float32); me.color_attributes['AO'].data.foreach_get('color', a)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me); return a.reshape(-1, 4)[:, 0]


GROUND = np.array([[(-20, 0, -20), (20, 0, 20), (20, 0, -20)], [(-20, 0, -20), (-20, 0, 20), (20, 0, 20)]], np.float32)
solid = lambda m: m['P'][~np.isin(m['slot'], SEE_THROUGH)]


def tray(walls):
    """What hides the underside in cull: the road under the car and a little way round it, with a rim 20 cm high. An endless road would also hide
    whatever only shows from low beside the car, such as the roof of a wheel house over the tyre."""
    x, z = (np.abs(walls[..., (0, 2)]).reshape(-1, 2).max(0) + .6).tolist(); h = .20; a, b, c, d = (-x, -z), (x, -z), (x, z), (-x, z); P = lambda p, y: (p[0], y, p[1])
    T = [(P(a, 0), P(c, 0), P(b, 0)), (P(a, 0), P(d, 0), P(c, 0))]
    for p, q in ((a, b), (b, c), (c, d), (d, a)): T += [(P(p, 0), P(q, 0), P(q, h)), (P(p, 0), P(q, h), P(p, h))]
    return np.array(T, np.float32)


def cull(m, walls, eyes=None, ground=False, say_so=True):
    """Keep what can be seen, from anywhere outside or from the places given, and make it face that way. The game draws only the
    front of a face: one that is seen from behind is turned round, one plainly seen from both sides is doubled."""
    P = m['P'].astype(np.float64); n = len(P)
    if not n: return m
    hard = ~np.isin(m['slot'], SEE_THROUGH); outside = np.concatenate([walls, tray(walls)])
    def look(P, rays=64):
        """How much each triangle sees at its corners and in its middle, on its front and on its back."""
        g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); g /= np.maximum(1e-12, np.linalg.norm(g, axis=1))[:, None]; mid = P.mean(1); i = np.arange(len(P))[:, None] * 4
        # corners pulled in a little: a long face can be hidden in the middle and still show at an end
        spots = np.concatenate([P * .86 + mid[:, None] * .14, mid[:, None]], 1)
        one = lambda sg, w: baked((spots + g[:, None] * (.0004 * sg)).reshape(-1, 3), np.concatenate([i + ([0, 1, 2] if sg > 0 else [0, 2, 1]), i + ([3, 0, 1] if sg > 0 else [3, 1, 0])], 0), w, rays if eyes is None else max(96, 12 * len(eyes)), 12.0, eyes).reshape(-1, 4)
        return one(1, outside if ground else walls), one(-1, outside if eyes is None else walls)
    F, B = look(P); plain = .02 if eyes is None else 1e-7
    # a large face behind something may still show between two of those places: look again at those that were not seen, in small pieces
    size = np.linalg.norm(P - P[:, [1, 2, 0]], axis=2).max(1); cuts = np.minimum(*((9, np.ceil(size / .0055)) if eyes is None else (4, np.ceil(size / .016)))).astype(int); lost = (F.max(1) <= 1e-7) & (B.max(1) <= plain); pieces, whose = [], []
    for k in range(2, 10):
        q = np.nonzero(lost & (cuts == k))[0]
        if not len(q): continue
        at = lambda u, v: P[q, 0] + (P[q, 1] - P[q, 0]) * (u / k) + (P[q, 2] - P[q, 0]) * (v / k)
        for u in range(k):
            for v in range(k - u):
                pieces.append(np.stack([at(u, v), at(u + 1, v), at(u, v + 1)], 1)); whose.append(q)
                if u + v < k - 1: pieces.append(np.stack([at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)], 1)); whose.append(q)
    if pieces:
        w = np.concatenate(whose); f, b = look(np.concatenate(pieces), 224); np.maximum.at(F[:, 0], w, f.max(1)); np.maximum.at(B[:, 0], w, b.max(1))
        if say_so: say('looked again at %d in %d pieces, found %d' % (sum(len(q) for q in {id(q): q for q in whose}.values()), len(w), (lost & ((F.max(1) > 1e-7) | (B.max(1) > plain))).sum()))
    front = F.max(1) > 1e-7
    # a face that sees the sky through a slit only may still be missed: whatever is joined to a seen one by an edge stays too
    _, corner = unique_rows(np.round(P.reshape(-1, 3) * 2e4).astype(np.int64)); T = corner.reshape(-1, 3); e = np.stack([T, T[:, [1, 2, 0]]], 2).reshape(-1, 2); way = e[:, 0] < e[:, 1]; _, e = unique_rows(np.sort(e, 1)); own = np.repeat(np.arange(n), 3); near = B.max(1) > plain; grown = 0
    for _ in range(1):
        gone = ~front & ~near & (size > .004); ends = np.zeros((e.max() + 1, 4), bool)  # which edges have a seen face on them: its front or its back, and running which way
        for q, s in ((front, 0), (near & ~front, 2)): ends[e[q[own] & way], s] = True; ends[e[q[own] & ~way], s + 1] = True
        a, b = (np.zeros(n, bool) for _ in range(2)); w = gone[own]  # neighbours in one surface run along their edge in opposite ways
        np.logical_or.at(a, own[w], np.where(way[w], ends[e[w], 1], ends[e[w], 0])); np.logical_or.at(b, own[w], np.where(way[w], ends[e[w], 3], ends[e[w], 2]))
        front |= a; b &= ~a; B[b, 0] = 1; near |= b; grown += int(a.sum() + b.sum())
    if say_so: say('kept %d for their neighbours' % grown)
    # from behind: plainly, not just through a crack or from under the car
    back = hard & np.where(front, B[:, 3] > (.12 if eyes is None else 1e-7), B.max(1) > plain)
    if say_so: say('front %d behind %d both %d of %d' % (front.sum(), back.sum(), (front & back).sum(), n))
    r = {}
    for k, v in m.items():
        t = v[back]
        if k in 'PNC': t = t[:, ::-1] * (-1 if k == 'N' else 1)
        r[k] = np.concatenate([v[front], t])
    return r


def unique_rows(K):
    """np.unique over rows, quickly: rows are mixed into one number first."""
    rng = np.random.default_rng(7); w = rng.integers(1, 1 << 62, K.shape[1], dtype=np.uint64) * np.uint64(2) + np.uint64(1); h = np.zeros(len(K), np.uint64)
    for i in range(K.shape[1]): h = (h ^ (K[:, i].astype(np.int64).astype(np.uint64) * w[i])) * np.uint64(0x9E3779B97F4A7C15); h ^= h >> np.uint64(29)
    _, first, inv = np.unique(h, return_index=True, return_inverse=True); return first, inv


def fold(N, bits):
    """A direction as two whole numbers (an octahedron folded flat)."""
    n = N / np.maximum(1e-9, np.abs(N).sum(1))[:, None]; o = n[:, :2].copy(); neg = n[:, 2] < 0; sg = np.where(n[:, :2] >= 0, 1, -1); o[neg] = ((1 - np.abs(n[:, 1::-1])) * sg)[neg]
    return np.round(o * ((1 << (bits - 1)) - 1)).astype(np.int64)


def weld(m, step):
    """Corners that agree in every way become one vertex. Places are rounded to the grid of the file here, so what is baked is what is drawn."""
    n = len(m['P']); P, N, C = (m[k].reshape(-1, 3) for k in 'PNC'); uv = np.isin(m['slot'], UVMAPPED); O = np.zeros((n * 3, 2), np.int64); three = np.repeat(BITS[m['slot']], 3)
    Q = np.round(P / step).astype(np.int64); L = np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]; N = N / L
    for b in np.unique(three): O[three == b] = fold(N[three == b], b)
    key = np.concatenate([Q, O, np.round(C * 400), np.repeat(np.where(uv, m['A'], 0), 3)[:, None], np.repeat(m['slot'], 3)[:, None], np.repeat(m['group'], 3)[:, None]], 1).astype(np.int64)
    first, inv = unique_rows(key); F = inv.reshape(-1, 3); t = first // 3
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    q = Q[first]; a, b, c = (q[F[:, i]] for i in range(3)); ok &= np.abs(np.cross(b - a, c - a)).sum(1) > 0  # rounding can flatten a sliver
    return dict(Q=q, P=q * step, N=N[first], C=C[first], A=np.where(uv, m['A'], 0)[t], ao=m['ao'][t], F=F[ok], slot=m['slot'][ok], group=m['group'][ok], name=m['name'][ok])


def shade(w, walls, reach, samples=96):
    """Bake how much sky each vertex sees."""
    a = np.clip(baked(w['P'] + w['N'] * .0005, w['F'], walls, samples, reach), 0, 1)  # half a millimetre out: the two sides of a sheet must not shade each other
    F = w['F']; e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])  # one gentle pass along the edges takes the grain out
    s = np.bincount(e.ravel(), np.stack([a[e[:, 1]], a[e[:, 0]]], 1).ravel(), len(a)); c = np.bincount(e.ravel(), minlength=len(a)); a = np.where(c > 0, a * .5 + s / np.maximum(1, c) * .5, 1)
    lit = np.zeros(len(a), bool); lit[F[np.isin(w['slot'], BRIGHT)].ravel()] = True; return np.where(lit, 1, a)


def lit_as(r, q):
    """Give the thinned triangles r the shading of the ones they came from, q: then a curve of few faces still mirrors like the fine one."""
    P, N = q['P'].astype(np.float64), q['N']; tree = BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), np.arange(len(P) * 3).reshape(-1, 3).tolist(), epsilon=0)
    F = np.cross(r['P'][:, 1] - r['P'][:, 0], r['P'][:, 2] - r['P'][:, 0]); F /= np.maximum(np.linalg.norm(F, axis=1), 1e-12)[:, None]; mid = r['P'].mean(1)
    for i in range(len(F)):
        for c in range(3):
            hit = tree.find_nearest(Vector((r['P'][i, c] * .94 + mid[i] * .06).tolist()))
            if hit[0] is None: continue
            A, B, C = P[hit[2]]; u, v, w = B - A, C - A, np.array(hit[0]) - A; d = [u @ u, u @ v, v @ v, w @ u, w @ v]; k = d[0] * d[2] - d[1] ** 2
            if k < 1e-20: continue
            b, g = (d[2] * d[3] - d[1] * d[4]) / k, (d[0] * d[4] - d[1] * d[3]) / k; n = N[hit[2]].T @ np.array([1 - b - g, b, g]); n = n / max(np.linalg.norm(n), 1e-9)
            if n @ F[i] > .5: r['N'][i, c] = n
    # corners that meet at one place and look nearly the same way share one normal, or every triangle would show
    _, at = unique_rows(np.round(r['P'].reshape(-1, 3) * 2e4).astype(np.int64)); at = at.ravel(); M = r['N'].reshape(-1, 3).astype(np.float64); by = np.argsort(at, kind='stable'); out = M.copy()
    for g in np.split(by, np.flatnonzero(np.diff(at[by])) + 1):
        n = ((M[g] @ M[g].T > .90) @ M[g]); out[g] = n / np.linalg.norm(n, axis=1)[:, None]
    r['N'] = out.reshape(-1, 3, 3).astype(np.float32)
    return r


def thin(m, share, lit=False):
    """Blender's decimate, one material and group at a time."""
    out = []; still = np.isin(m['slot'], BRIGHT)
    for s, g in sorted(set(zip(m['slot'].tolist(), m['group'].tolist()))):
        k = (m['slot'] == s) & (m['group'] == g); q = {a: v[k] for a, v in m.items()}
        if k.sum() < 200 or s in BRIGHT: out.append(q); continue
        P = q['P'].reshape(-1, 3); first, inv = unique_rows(np.round(P * 5000)); C = q['C'].reshape(-1, 3)[first]; F = inv.reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        me = mesh_from(P[first], F); me.validate(); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
        ob = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = share if not lit or s == SLOT.index('paint') else share * .62; d.use_collapse_triangulate = True
        bpy.context.view_layer.update(); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); c = np.empty(len(e.vertices) * 4, np.float32); e.color_attributes['Col'].data.foreach_get('color', c)
        p = Part([v.co[:] for v in e.vertices], [tuple(t.vertices) for t in e.polygons], SLOT[s], c.reshape(-1, 4)[:, :3], smooth=48); Part.all.remove(p); bpy.data.objects.remove(ob); r, _ = soup([p])
        r['group'][:] = g; r['name'][:] = q['name'][0]; r['mod'][:] = q['mod'][0]; out.append(lit_as(r, q) if lit else r); names.pop('?', None)
    return {a: np.concatenate([r[a] for r in out]) for a in m}


# ---------------------------------------------------------------- pack: few bytes, quick to read (js/unpack.js is the other half)

SHADES = 63


def order(F, n):
    """Triangles in an order that is good for the graphics chip and for packing: fans round one corner after another (Sander, Nehab and Barczak's 'tipsify')."""
    T = len(F); flat = F.ravel(); live = np.bincount(flat, minlength=n); start = np.concatenate([[0], np.cumsum(live)]).tolist(); near = (np.argsort(flat, kind='stable') // 3).tolist(); live = live.tolist()
    tri = F.tolist(); seen = bytearray(T); stamp = [0] * n; clock = 17; stack = []; out = []; cursor = 0; f = 0; K = 16
    while f >= 0:
        ring = []
        for i in range(start[f], start[f + 1]):
            t = near[i]
            if seen[t]: continue
            seen[t] = 1; out.append(t)
            for v in tri[t]:
                stack.append(v); ring.append(v); live[v] -= 1
                if clock - stamp[v] > K: stamp[v] = clock; clock += 1
        best = -1; f = -1
        for v in ring:
            if live[v] > 0:
                p = clock - stamp[v] if clock - stamp[v] + 2 * live[v] <= K else 0
                if p > best: best = p; f = v
        if f < 0:
            while stack:
                v = stack.pop()
                if live[v] > 0: f = v; break
            else:
                while cursor < n and live[cursor] <= 0: cursor += 1
                f = cursor if cursor < n else -1
    return out


def walk(tri, spot):
    """Triangles as bytes. tri: three vertices each; spot: where each vertex is (vertices that share a place differ in how they are lit).
    A triangle says which of the last 15 open edges it sits on (15: none) and its third place: new, one of the last 14 used, or spelled
    out; then for each corner which of the vertices at that place it uses, or that it needs another one."""
    code, more, looks, far = bytearray(), bytearray(), bytearray(), []; place = {}; edges, at = [None] * 16, {}; ne = 0; when = {}; nv = 0; seq, guess = [], []; here, now = {}, {}; born, told = [], []
    def corner(p, g):
        """How a place is named: 0 new, 1..14 one of the last, 15 spelled out."""
        nonlocal nv
        q = place.get(p)
        if q is None: place[p] = len(seq); seq.append(p); guess.append(g); k = 0
        else:
            k = nv - when[p]
            if 1 <= k <= 14: return k
            far.append(len(seq) - 1 - q); k = 15
        when[p] = nv; nv += 1; return k
    def look(v, p, same, i):
        """Which vertex: 0 the one the neighbour used here (same), else its turn among those last used here; 14: another one is made."""
        l = here.setdefault(p, []); q = now.get(v, -2); shift = same >= 0
        k = 0 if q == same else l.index(q) + shift if q in l else 14
        if k >= 14: k = 14; q = now[v] = len(born); born.append(v); told.append((len(tris), i, l[0] if l else -1, same)); l.insert(0, q)
        elif l[0] != q: l.remove(q); l.insert(0, q)
        return k, q
    tris = []
    for a, b, c in tri:
        pa, pb, pc = spot[a], spot[b], spot[c]; best = 99
        for x, y, z, u, v, w in ((pa, pb, pc, a, b, c), (pb, pc, pa, b, c, a), (pc, pa, pb, c, a, b)):
            p = at.get((x, y))
            if p is not None and ne - p <= 15 and ne - p < best and edges[p & 15][:2] == (x, y): best = ne - p; e = (x, y, z, u, v, w)
        if best < 99:
            x, y, z, u, v, w = e; o = edges[(ne - best) & 15]; code.append((best - 1) << 4 | corner(z, (x, y, o[2]))); i, u = look(u, x, o[3], 0); j, v = look(v, y, o[4], 1); k, w = look(w, z, -1, 2)
            new = ((z, y, x, w, v), (x, z, y, u, w))
        else:
            x, y, z, u, v, w = pa, pb, pc, a, b, c; last = seq[-1] if seq else -1; k = corner(x, (last, last, last)); code.append(240 | k); j = corner(y, (x, x, x)); more.append(j << 4 | corner(z, (y, y, y)))
            i, u = look(u, x, -1, 0); j, v = look(v, y, -1, 1); k, w = look(w, z, -1, 2); new = ((y, x, z, v, u), (z, y, x, w, v), (x, z, y, u, w))
        looks += bytes((i | j << 4, k)); tris.append((x, y, z, u, v, w))
        for q in new: edges[ne & 15] = q; at[q[:2]] = ne; ne += 1
    return bytes(code), bytes(more), bytes(looks), far, seq, guess, born, told, tris


zig = lambda d, bits: (lambda s: np.where(s < 0, -2 * s - 1, 2 * s))((d + (1 << (bits - 1))) % (1 << bits) - (1 << (bits - 1)))
two = lambda a: (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()


def folded(x, y, z, M):
    """fold(), written so that JavaScript gets the very same numbers."""
    s = np.abs(x) + np.abs(y); s = s + np.abs(z); s = np.where(s == 0, 1, s); a, b = x / s, y / s; n = z < 0; p, q = (1 - np.abs(b)) * np.where(x >= 0, 1, -1), (1 - np.abs(a)) * np.where(y >= 0, 1, -1)
    return np.floor(np.where(n, p, a) * M + .5).astype(np.int64), np.floor(np.where(n, q, b) * M + .5).astype(np.int64)


def unfolded(o, M):
    x, y = o[:, 0] / M, o[:, 1] / M; z = 1 - np.abs(x); z = z - np.abs(y); n = z < 0; p, q = (1 - np.abs(y)) * np.where(x >= 0, 1, -1), (1 - np.abs(x)) * np.where(y >= 0, 1, -1); x, y = np.where(n, p, x), np.where(n, q, y); l = np.sqrt(x * x + y * y + z * z); return x / l, y / l, z / l


def pack(w, k, lists, lv, unit):
    """One material of one group, in lumps of fewer than 65536 vertices."""
    out = []; slot, group = k; F = w['F'][(w['slot'] == slot) & (w['group'] == group)]; bits = int(BITS[slot]); M = (1 << (bits - 1)) - 1
    u, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); W = {q: w[q][u] for q in ('Q', 'N', 'C', 'A', 'k')}; first, spot = unique_rows(W['Q']); PF = spot[F]; F = F[order(PF, len(first))]; tri = F.tolist(); lumps, have, a = [], set(), 0; spot = spot.tolist()
    pal, pi = np.unique(np.round(srgb(W['C']) * 255).astype(np.int64) @ [65536, 256, 1], return_inverse=True)
    if len(pal) > 256: # too many colours: the 256 most used, and the nearest of those for the rest
        cnt = np.bincount(pi); top = np.argsort(-cnt)[:256]; rgb = np.stack([pal >> 16, pal >> 8 & 255, pal & 255], 1); near = np.array([np.argmin(((rgb[top] - q) ** 2).sum(1)) for q in rgb]); pi = near[pi]; pal = pal[top]
    OO = fold(W['N'], bits); PQ = np.concatenate([W['Q'][first], [[0, 0, 0]]]); last = lambda a, *z: np.concatenate([a, [z if len(z) > 1 else z[0]]])
    for i, t in enumerate(tri):
        have.update(t)
        if len(have) > 65000: lumps.append(tri[a:i]); a = i; have = set(t)
    lumps.append(tri[a:])
    for part in lumps:
        code, more, looks, far, seq, guess, born, told, tris = walk(part, spot); looks = bytearray(looks); g, s = np.array(guess), np.array(seq)
        dQ = zig(PQ[s] - (PQ[g[:, 0]] + PQ[g[:, 1]] - PQ[g[:, 2]]), 16)  # a new place is guessed from the triangle next to it; only how far off that is gets written
        T, B, D = np.array(tris), np.array(born), np.array(told); O, K, pp = OO[B], last(W['k'][B], 0), last(pi[B], 0); X = T[D[:, 0]]; i = D[:, 1]; p, q, r = PQ[X[:, 0]], PQ[X[:, 1]], PQ[X[:, 2]]; f = np.cross(q - p, r - p).astype(np.float64); flat = np.stack(folded(f[:, 0], f[:, 1], f[:, 2], M), 1)
        O = np.where((np.abs(O - flat).max(1) < 2)[:, None], flat, O)  # as good as flat is flat
        # which way a new vertex faces: like its triangle, or as far to the other side of that as the two known corners
        l = np.sqrt(f[:, 0] * f[:, 0] + f[:, 1] * f[:, 1] + f[:, 2] * f[:, 2]); l = np.where(l == 0, 1, l); a, b = unfolded(O[X[:, 3]], M), unfolded(O[X[:, 4]], M); bent = np.stack(folded(*[3 * (f[:, c] / l) - a[c] - b[c] for c in range(3)], M), 1)
        dO = [zig(O - np.where((i == 2)[:, None], way, flat), bits) for way in (flat, bent, (O[X[:, 3]] + O[X[:, 4]]) >> 1)]; way = int(np.argmin([np.log2(1 + d).sum() for d in dO])); dO = dO[way]; plain = (dO == 0).all(1)
        # shade and colour: like the vertex the neighbour has here, else like the corners before it
        prev = np.arange(len(B)) - 1; like = np.where(D[:, 3] >= 0, D[:, 3], np.where(D[:, 2] >= 0, D[:, 2], np.where(i == 0, prev, X[:, 3]))); two_ = (i == 2) & (D[:, 2] < 0); dK = zig(K[:-1] - np.where(two_, (K[X[:, 3]] + K[X[:, 4]]) >> 1, K[like]), 8)
        where = D[:, 0] * 2 + (i == 2); shift = np.where(i == 1, 4, 0); L = np.frombuffer(bytes(looks), np.uint8).copy(); np.add.at(L, where[plain == 0], (1 << shift[plain == 0]).astype(np.uint8)); dO = dO[~plain]
        A = W['A'][B].astype(np.int64); ax = np.argmax(np.abs(f), 1)
        raw = [code, more, L[0::2].tobytes(), L[1::2].tobytes(), two(np.array(far, np.int64))] + [two(dQ[:, c]) for c in range(3)] + [two(dO[:, c]) for c in range(2)] + [dK.astype(np.uint8).tobytes(), ((pp[:-1] - pp[like]) & 255).astype(np.uint8).tobytes()] + ([((A - ax) % 3).astype(np.uint8).tobytes()] if slot in UVMAPPED else [])
        if os.environ.get('SIZES'): say(SLOT[slot], 'triangles', len(part), 'places', len(seq), 'vertices', len(born), 'way', way, *('%s %.2f' % (n, len(gzip.compress(r, 9)) / len(part)) for n, r in zip(('code', 'more', 'looksxy', 'looksz', 'far', 'x', 'y', 'z', 'n', 'm', 'shade', 'colour', 'axis'), raw)))
        if os.environ.get('CHECK'): np.savez(path('check-%s-%s-%d-%d.npz' % (lists['group'][group], SLOT[slot], lv, len(B))), Q=W['Q'][B], O=O, k=W['k'][B], pal=pi[B], A=A, F=T[:, 3:])
        out.append((dict(level=lv, group=lists['group'][group], slot=SLOT[slot], n=len(born), t=len(part), p=len(seq), more=len(more), far=len(far), d=len(dO), bits=bits, way=way, step=unit, pal=[int(q) for q in pal]), b''.join(raw)))
    return out


srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)


def under_glass(pa, m, half):
    """The simplified cabin without what would stick out of the real car: the driver's own cabin has a higher roof and stands further out."""
    if not len(pa['P']) or not len(m['P']): return pa
    high = m['P'][:, :, 1].max(1) > .74; tree = lambda P: BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), np.arange(len(P) * 3).reshape(-1, 3).tolist()) if len(P) else None
    both, one = tree(m['P'][high & half]), tree(m['P'][high & ~half]); up = Vector((0, 1, 0)); known = {}
    def inside(x, y, z):
        if y < .80: return True
        q = (round(x, 3), round(y, 3), round(z, 3))
        if q not in known: known[q] = bool(both and both.ray_cast(Vector((abs(x), y + .008, z)), up)[0]) or bool(one and one.ray_cast(Vector((x, y + .008, z)), up)[0])
        return known[q]
    ok = np.array([all(inside(*v) for v in t) for t in pa['P'].tolist()])
    say('outside the glass', int((~ok).sum())); return {k: v[ok] for k, v in pa.items()}


# What the game can show where (see NAMES and STILL in js/studio.js, and AS in js/unpack.js); a material not listed would vanish without a word.
EVERY = set(SLOTS); SPINS = {'paint', 'gloss', 'trim', 'metal', 'carbon', 'soft', 'leather'}; HOME = {e + g: SPINS if g[:4] == 'turn' else {'gloss', 'trim', 'metal', 'soft', 'leather'} for e in 'fr' for g in ('turn', 'turnnear', 'turnfar', 'still', 'near', 'far')}
GROUPS = ['half', 'halfshell', 'mid', 'midshell', 'cabin', 'wheel', 'down', 'up', *HOME]


def homeless(m, lists):
    for g, k, n in sorted(set(zip(m['group'].tolist(), m['slot'].tolist(), m['name'].tolist()))):
        g, k, n = lists['group'][g], SLOT[k], lists['name'][n]
        if g not in GROUPS or k not in HOME.get(g, EVERY): trouble['%s %s' % (g, n)] = 'the game has no place for %s in "%s": it would not be seen' % (k, g)


def bake(what, lv):
    bpy.ops.wm.read_factory_settings(use_empty=True); made = {k: load(k, lv) for k in NEEDS[what]}; key = [BAKE] + [made[k][1]['hash'] for k in NEEDS[what]]
    pick = lambda m, q: {k: v[q] for k, v in m.items()}; flip = np.array([-1, 1, 1], np.float32)
    if what in OUTSIDE + ['pass']:
        m, j = made['out']; pa, pj = made['pass']; half = np.array([g.startswith('half') for g in j['lists']['group']] + [False])[m['group']]; hard = ~np.isin(m['slot'], SEE_THROUGH)
        pa = under_glass(pa, m, half)
        drums = [triangles(lathe([(0, -w / 2 + .005), (S.WR - .006, -w / 2 + .005), (S.WR - .006, w / 2 - .005), (0, w / 2 - .005)], 28, 'trim', 0, Matrix.Translation((sx * x, S.WR, z)), axis='x'))[0] for x, z, w in ((S.XWF, S.AXF, S.TYREF), (S.XWR, S.AXR, S.TYRER)) for sx in (-1, 1)]
        car = np.concatenate([m['P'][hard], m['P'][half & hard][:, ::-1] * flip, solid(pa)]); walls = np.concatenate([car, *map(np.float32, drums)])
        if what == 'pass': m, lists = pa, pj['lists']
        else: lists = j['lists']; m = pick(m, np.array([g == what for g in lists['mod']] + [False])[m['mod']])
        m = cull(m, walls if what != 'pass' else car, ground=lv == 2)
        if what == 'body' and lv == 0: n = len(m['P']); m = thin(m, THIN, True); say('thinned %d to %d' % (n, len(m['P'])))
        unit, reach, under, strength, floor = 'car', .55, GROUND, .92, .16
    elif what in ('wf', 'wr'):
        m, j = made['wheels']; lists = j['lists']; m = pick(m, np.array([g[:1] == what[1] for g in lists['group']] + [False])[m['group']]); far = np.array([g.endswith('far') for g in lists['group']] + [False])
        walls = solid(pick(m, ~far[m['group']])); m = cull(m, walls); unit, reach, under, strength, floor = 'wheel', .12, None, .85, .22
    elif what == 'sw':
        m, j = made['dash']; lists = j['lists']; g = np.array(lists['group'] + [''])[m['group']]; m = pick(m, g != 'cabin'); g = g[g != 'cabin']; r = S.RAKE
        # the driver's eye as the wheel sees it, for a wheel turned either way
        X = np.array([[-1, 0, 0], [0, math.cos(r), math.sin(r)], [0, math.sin(r), -math.cos(r)]]); eyes = (np.array(S.EYE_BOX) - S.WHEEL) @ X; turn = lambda a: np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
        pad = np.stack([(g == 'up') * .112 - (g == 'down') * .112, 0 * (g == 'up'), ((g == 'up') | (g == 'down')) * -.05], 1).astype(np.float32); m['P'] = m['P'] + pad[:, None]
        m['name'] = np.arange(len(m['P'])) * 0 + np.searchsorted(['cabin', 'down', 'up', 'wheel'], g); m = cull(m, solid(m), np.concatenate([eyes[[0, 5, 7, 9, 11]] @ turn(a) for a in (-1.42, -.7, 0, .7, 1.42)])); walls = solid(m)
        unit, reach, under, strength, floor = 'cabin', .05, None, .7, .3
    else:
        (a, ja), (b, jb) = (made[what], made['trim' if what == 'dash' else 'dash']); lists = ja['lists']; still = lambda m, j: pick(m, np.array([g not in ('wheel', 'down', 'up') for g in j['lists']['group']] + [True])[m['group']])
        m = still(a, ja); walls = np.concatenate([solid(m), solid(still(b, jb))]); m = cull(m, walls, np.array(S.EYE_BOX)); unit, reach, under, strength, floor = 'cabin', .30, None, .88, .20
    if not len(m['P']): m = None
    mesh, blob = [], b''
    if m:
        w = weld(m, STEP[unit]); say('%d vertices' % len(w['P'])); ao = shade(w, walls if under is None else np.concatenate([walls, under]), reach, 96 if unit != 'cabin' else 128)
        if what == 'sw':  # paddles back to their own origin
            un = np.zeros((len(w['P']), 3), np.int64)
            for t, x in ((1, -.112), (2, .112)): un[w['F'][w['name'] == t].ravel()] = np.round(np.array([x, 0, -.05]) / STEP[unit])
            w['Q'] = w['Q'] - un
        used = np.zeros(len(ao)); used[w['F'][w['slot'] == 0].ravel()] = 1  # the paint keeps more of its colour
        k = 1 - (1 - np.maximum(ao, floor)) * (strength - .24 * used) * w['ao']; w['k'] = np.clip(np.round(np.maximum(k, 0) ** (1 / 2.2) * SHADES), 0, SHADES).astype(np.int64)
        far = (np.abs(w['Q'][w['F']]) > 32767).any((1, 2))
        if far.any(): say('LEFT OUT %d triangles more than %.2f m from the middle:' % (far.sum(), 32767 * STEP[unit]), ', '.join('%s %d' % (lists['name'][i], n) for i, n in zip(*np.unique(w['name'][far], return_counts=True)))); w = {**w, **{q: w[q][~far] for q in ('F', 'slot', 'group', 'name')}}
        for kk in sorted(set(zip(w['slot'].tolist(), w['group'].tolist()))):
            for h, raw in pack(w, kk, lists, lv, STEP[unit]): h['len'] = len(raw); mesh.append(h); blob += raw
    with open(path('bake-%s-%d.bin' % (what, lv)), 'wb') as f: f.write(blob)
    z = len(gzip.compress(blob, 6)); t = sum(h['t'] for h in mesh)
    with open(path('bake-%s-%d.json' % (what, lv)), 'w') as f: json.dump({'key': key, 'mesh': mesh, 'gz': z}, f)
    say('%d triangles, %.2f bytes each packed' % (t, z / max(1, t)))


if __name__ == '__main__':
    kind, what, lv = sys.argv[sys.argv.index('--') + 1:]; lv = int(lv); say(kind, what, lv)
    make(what, lv) if kind == 'make' else bake(what, lv)
    say('%.1fs' % (time.time() - T0))
