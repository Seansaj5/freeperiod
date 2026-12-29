"""Builds the Solstice R in Blender and packs it for the game.

    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 \\
        --python art/solstice.py -- art/solstice.bin.gz [somewhere/solstice-r.blend]

KEEP=art/solstice.bin.gz in front of it builds only the cabin and takes the outside from that file, byte for byte.

The outside (solstice_body.py, solstice_parts.py) and the cabin (solstice_cabin.py) are made twice, once in full and once
light for slow computers. Faces nobody can ever see are dropped, soft shadows are baked into the vertex colours with
Cycles, and everything is written as small whole numbers. js/solstice.js reads the file.
"""
import bpy, sys, os, gzip, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from carkit import *
import carkit, carspec, solstice_body as body, solstice_parts as parts, solstice_cabin as cabin

T0 = time.time()
say = lambda *a: print('%5.1fs' % (time.time() - T0), *a)
OUT = sys.argv[sys.argv.index('--') + 1:]
UVMAPPED = {'carbon', 'soft', 'leather'}


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); Part.all.clear()


def triangles(p):
    """A part as loose triangles: corner positions, normals, colours, and the axis each face looks along."""
    me = bpy.data.meshes.new('x'); me.from_pydata(p.V.tolist(), [], p.F); me.update()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if p.N is None: me.set_sharp_from_angle(angle=math.radians(p.smooth))
    me.calc_loop_triangles(); n = len(me.loop_triangles)
    L = np.empty(n * 3, int); me.loop_triangles.foreach_get('loops', L); V = np.empty(n * 3, int); me.loop_triangles.foreach_get('vertices', V)
    if p.N is None:
        C = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', C); N = C.reshape(-1, 3)[L]
    else: N = p.N[V]
    P = p.V[V].reshape(-1, 3, 3); bpy.data.meshes.remove(me)
    g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); area = np.linalg.norm(g, axis=1); ok = area > 1e-10
    if p.N is not None:  # the skin's normals decide which way it faces
        bad = (g * N.reshape(-1, 3, 3).sum(1)).sum(1) < 0
        if bad.mean() > .5: P, N = P[:, ::-1], N.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); g = -g; V = V.reshape(-1, 3)[:, ::-1].ravel()
    ax = np.repeat(np.argmax(np.abs(g), axis=1)[:, None], 3, 1)
    return P[ok], N.reshape(-1, 3, 3)[ok], p.C[V].reshape(-1, 3, 3)[ok], ax[ok]


SEE_THROUGH = {'glass', 'lens'}


def collect(ps, tag):
    """All the triangles of some parts, with what they are made of and which group they are in."""
    out = dict(P=[], N=[], C=[], A=[], slot=[], group=[], ao=[], name=[])
    for p in ps:
        if not len(p.F): continue
        P, N, C, A = triangles(p); k = len(P)
        for q, v in zip('PNCA', (P, N, C, A)): out[q].append(v)
        out['slot'] += [p.slot] * k; out['group'] += [p.group] * k; out['ao'] += [p.ao] * k; out['name'] += [p.name] * k
    r = {k: np.concatenate(v) if k in 'PNCA' else np.array(v) for k, v in out.items()}
    
    if tag: say(tag, len(r['P']), 'triangles')
    return r


def tree_of(m):
    keep = ~np.isin(m['slot'], list(SEE_THROUGH)); P = m['P'][keep]
    return BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), np.arange(len(P) * 3).reshape(-1, 3).tolist())


def cull(m, eyes=None, n=64):
    """Keep what can be seen, from anywhere outside or from the places given, and make it face that way. The game draws
    only the front of a face: one that is seen from behind is turned round, one plainly seen from both sides is doubled."""
    tree = tree_of(m); P = m['P']; g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); g /= np.linalg.norm(g, axis=1)[:, None]; mid = P.mean(1)
    i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = PI * (1 + 5 ** .5) * i; D = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1)
    # corners pulled in a little: a long face can be hidden in the middle and still show at an end
    spots = [mid] + [P[:, k] * .86 + mid * .14 for k in range(3)]; ray = tree.ray_cast
    def seen(f, nn):
        for s in spots:
            o = s[f] + nn * .0004
            if eyes is None: dirs, far = D[(D @ nn) > .04], None
            else:
                d = eyes - o; l = np.linalg.norm(d, axis=1); k = (d @ nn) > 1e-4; dirs, far = d[k] / l[k][:, None], l[k]
            for q, v in enumerate(dirs.tolist()):
                if ray(o.tolist(), v, 12.0 if far is None else float(far[q]))[0] is None: return True
        return False
    def plainly(f, nn):  # from behind, not just through a crack or from under the car
        o = mid[f] + nn * .0004
        if eyes is not None: return seen(f, nn)
        dirs = D[((D @ nn) > .1) & (D[:, 1] > -.10)].tolist(); need = max(2, len(dirs) * .12); hits = 0
        for q, v in enumerate(dirs):
            if ray(o.tolist(), v, 12.0)[0] is None:
                hits += 1
                if hits >= need: return True
            elif hits + len(dirs) - q - 1 < need: return False
        return False
    # the wheel houses show through slits that 64 directions can miss: they always stay, and face the wheel
    kept = np.isin(m['name'], ['liner', 'arch']) if eyes is None else np.zeros(len(P), bool); hub = np.where(mid[:, 2] > 0, body.AXF, body.AXR); inward = g[:, 1] * (body.WR - mid[:, 1]) + g[:, 2] * (hub - mid[:, 2]) - g[:, 0] * np.sign(mid[:, 0]) * -.02 > 0
    front = np.array([inward[f] if kept[f] else seen(f, g[f]) for f in range(len(P))]); solid = ~np.isin(m['slot'], list(SEE_THROUGH)); back = np.array([solid[f] and (not front[f] if kept[f] else (plainly if front[f] else seen)(f, -g[f])) for f in range(len(P))])
    turned = {k: (v[back][:, ::-1] * (-1 if k == 'N' else 1) if k in 'PNCA' else v[back]) for k, v in m.items()}
    r = {k: np.concatenate([v[front], turned[k]]) for k, v in m.items()}; say('   front', front.sum(), 'behind', back.sum(), 'both', (front & back).sum(), 'of', len(P))
    if os.environ.get('PARTS'): n, c = np.unique(r['name'], return_counts=True); print('     ', ', '.join('%s %d' % (n[i], c[i]) for i in np.argsort(-c)[:26]))
    return r


def weld(m):
    """Corners that agree in every way become one vertex."""
    P, N, C, A = (m[k].reshape(-1, *m[k].shape[2:]) for k in 'PNCA'); uv = np.repeat(np.isin(m['slot'], list(UVMAPPED)), 3)
    slots, si = np.unique(m['slot'], return_inverse=True); groups, gi = np.unique(m['group'], return_inverse=True)
    key = np.concatenate([np.round(P * 20000), np.round(N * 60), np.round(C * 400), np.where(uv, A.ravel(), 0)[:, None], np.repeat(si, 3)[:, None], np.repeat(gi, 3)[:, None]], 1).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    N = N / np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
    return dict(P=P[first], N=N[first], C=C[first], A=A.ravel()[first], ao=np.repeat(m['ao'], 3)[first], F=inv.reshape(-1, 3), slot=m['slot'], group=m['group'])


def shade(m, reach, ground=False, samples=96, others=()):
    """Bake how much sky each vertex sees."""
    fresh_objects(); w = m
    me = bpy.data.meshes.new('ao'); keep = ~np.isin(w['slot'], list(SEE_THROUGH)); F = w['F'][keep]
    me.from_pydata((w['P'] + w['N'] * .0005).tolist(), [], F.tolist()); me.update()  # half a millimetre out: the two sides of a sheet must not shade each other
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))  # corners are already split where edges are sharp
    at = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.ones(len(w['P']) * 4, np.float32)); me.color_attributes.active_color = at
    ob = bpy.data.objects.new('ao', me); bpy.context.collection.objects.link(ob); mat = bpy.data.materials.new('m'); mat.use_nodes = True; me.materials.append(mat)
    if ground:
        g = bpy.data.meshes.new('g'); g.from_pydata([(-9, 0, -9), (9, 0, -9), (9, 0, 9), (-9, 0, 9)], [], [(0, 1, 2, 3)]); bpy.context.collection.objects.link(bpy.data.objects.new('g', g))
    for P in others:
        g = bpy.data.meshes.new('o'); g.from_pydata(P.reshape(-1, 3).tolist(), [], np.arange(len(P) * 3).reshape(-1, 3).tolist()); bpy.context.collection.objects.link(bpy.data.objects.new('o', g))
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'METAL'
    sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = reach; sc.render.bake.target = 'VERTEX_COLORS'; sc.render.bake.margin = 0
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    a = np.empty(len(w['P']) * 4, np.float32); me.color_attributes['AO'].data.foreach_get('color', a); a = np.clip(a.reshape(-1, 4)[:, 0], 0, 1)
    # one gentle pass along the edges takes the grain out
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); s = np.bincount(e.ravel(), np.concatenate([a[e[:, 1]][:, None], a[e[:, 0]][:, None]], 1).ravel(), len(a)); c = np.bincount(e.ravel(), minlength=len(a))
    a = np.where(c > 0, a * .5 + s / np.maximum(1, c) * .5, 1); lit = np.zeros(len(a), bool); lit[w['F'][np.isin(w['slot'], ['head', 'tail', 'glow', 'glass', 'lens'])].ravel()] = True
    say('   baked', len(a), 'vertices, mean', round(float(a.mean()), 2)); return np.where(lit, 1, a)


def fresh_objects():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def thin(m, share):
    """Blender's decimate, one material at a time, for the light versions."""
    res = []
    for s in np.unique(m['slot']):
        for g in np.unique(m['group'][m['slot'] == s]):
            k = (m['slot'] == s) & (m['group'] == g); q = {a: v[k] for a, v in m.items()}
            word = k & np.isin(m['name'], ['letters'])  # lettering stays as it is, or it cannot be read
            if word.any(): res.append({a: v[word] for a, v in m.items()}); k = k & ~word; q = {a: v[k] for a, v in m.items()}
            if k.sum() < 200 or s in ('head', 'tail', 'glow', 'glass', 'lens'): res.append(q); continue
            P = q['P'].reshape(-1, 3); _, f, inv = np.unique(np.round(P * 5000).astype(int), axis=0, return_index=True, return_inverse=True); C = q['C'].reshape(-1, 3)[f]
            me = bpy.data.meshes.new('d'); me.from_pydata(P[f].tolist(), [], [t for t in inv.reshape(-1, 3).tolist() if len(set(t)) == 3]); me.validate(); me.update()
            at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
            ob = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = share; d.use_collapse_triangulate = True
            bpy.context.view_layer.update(); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.set_sharp_from_angle(angle=math.radians(48)) if hasattr(e, 'set_sharp_from_angle') else None
            c = np.empty(len(e.vertices) * 4, np.float32); e.color_attributes['Col'].data.foreach_get('color', c)
            p = Part([v.co[:] for v in e.vertices], [tuple(t.vertices) for t in e.polygons], s, c.reshape(-1, 4)[:, :3], group=g, smooth=48); Part.all.remove(p); bpy.data.objects.remove(ob); res.append(collect([p], None))
    return {a: np.concatenate([r[a] for r in res]) for a in m}


# ------------------------------------------------------------------------------------------------ what is built

SHELL = {'rails', 'buttress', 'windscreen', 'sideglass', 'quarter', 'roof'}


def outside(low):
    """The outside and its wheel. Pieces of the glasshouse are the 'shell': left out when you sit inside."""
    parts.LOW = carkit.comb.off = low
    s, c = body.assemble(0xffffff, 2 if low else 3)
    high = lambda p: p.V[:, 1].mean() > .84 and p.V[:, 2].max() < 1.35 and p.V[:, 2].min() > -1.75
    for p in Part.all: p.group = 'shell' if p.name in SHELL or high(p) else 'body'
    with gather() as g: passengers(low)
    g.set(group='shell')
    car = list(Part.all); Part.all.clear()
    turn, still, letters, tyre = parts.wheel(); near, far, tnear, tfar = letters(False), letters(True), tyre(False), tyre(True)
    for q, k in ((turn, 'turn'), (still, 'still'), (near, 'near'), (far, 'far'), (tnear, 'turnnear'), (tfar, 'turnfar')):
        if len(q): q.set(group=k)
    w = list(Part.all); Part.all.clear()
    return car, w


def passengers(low):
    """What you see through the glass: the real cabin made small and simple, and somebody driving."""
    with gather() as g:
        cabin.dash(); cabin.pod(); cabin.tablet(); cabin.console(); cabin.seats()
        with gather() as w: cabin.wheel()
        r = cabin.RAKE; w.move(Matrix(((-1, 0, 0, cabin.WHEEL[0]), (0, math.cos(r), math.sin(r), cabin.WHEEL[1]), (0, math.sin(r), -math.cos(r), cabin.WHEEL[2]), (0, 0, 0, 1))))
    keep = {'dashtop', 'fascia', 'dashlow', 'hood', 'spine', 'spinetop', 'armrest', 'shell', 'pad', 'rim', 'hub', 'spoke'}
    drop = [p for p in g if p.name == 'seats' or p.name not in keep and not (p.slot in ('gloss', 'metal') and np.ptp(p.V, axis=0).max() > .14)]
    for p in drop: Part.all.remove(p); g.remove(p)
    m = collect(g, '   cabin seen from outside'); m['slot'] = np.where(np.isin(m['slot'], ['metal']), 'metal', 'trim'); m['group'] = np.full(len(m['P']), 'shell'); carb = np.all(m['C'] > .99, axis=2); m['C'][carb] = lin(0x202228)
    for p in g: Part.all.remove(p)
    q = thin(m, .03 if low else .11)
    P = q['P'].reshape(-1, 3) * [1, .90, .93] + [0, .0163, 0]; n = len(P); 
    for s in np.unique(q['slot']):
        k = np.repeat(q['slot'] == s, 3); V = P[k]; Part(V, np.arange(len(V)).reshape(-1, 3).tolist(), str(s), q['C'].reshape(-1, 3)[k], smooth=50, name='inside', N=q['N'].reshape(-1, 3)[k])
    suit, n = 0x1c1e26, 14 if low else 26
    X, hy, hz = cabin.EX, .985, -.115
    dome = lambda k, h: [(math.sin(a) * .118 * k, math.cos(a) * .128 * h) for a in np.linspace(PI * .93, 0.001, 9 if low else 16)]
    lathe(dome(1, 1), n, 'gloss', 0xf2f0ea, place((X, hy, hz)), axis='y', shape=lambda a: 1 + .10 * abs(math.sin(a)) ** 2)
    lathe([(.1195, .012), (.121, .02), (.1205, .055), (.117, .062)], n, 'gloss', 0x0a0c10, place((X, hy, hz)), axis='y', arc=PI * .94, a0=PI * 1.03, shape=lambda a: 1.012 + .10 * abs(math.sin(a)) ** 2)
    lathe([(.028, .1235), (.018, .1275), (0, .1288)], n, 'gloss', EMBER_, place((X, hy, hz)), axis='y')
    sweep([(X, .50, -.10), (X, .66, -.15), (X, .80, -.165), (X, .87, -.14)], circle(1, 12, (1, .62)), 'trim', suit, scale=lambda t: (.155 + .055 * math.sin(t * PI) - .10 * max(0, t - .7) / .3,) * 2, up=(0, .2, 1), smooth=70)
    for sx in (-1, 1): tube(spline([(X + sx * .185, .790, -.15), (X + sx * .235, .665, .02), (X + sx * .205, .700, .22), (X + sx * .150, .785, .415)], 4), lambda t: .050 - .018 * t, 'trim', suit, n=8 if low else 12, smooth=70); box((X + sx * .152, .800, .438), (.045, .075, .055), 'trim', EMBER_, r=.018)


EMBER_ = 0xff5a24


def inside(low):
    carkit.comb.off = low; carspec.LEVEL = 0 if low else 2                       # how finely the shared kit draws letters and signs
    cabin.cabin(); still = list(Part.all); Part.all.clear()
    cabin.wheel(); w = list(Part.all); Part.all.clear()
    pads = []
    for sg in (-1, 1): cabin.paddle(sg); pads.append(list(Part.all)); Part.all.clear()
    cabin.display(); fold = list(Part.all); Part.all.clear()  # the display that folds: it turns about its own origin
    for q, k in ((still, 'cabin'), (w, 'wheel'), (pads[0], 'down'), (pads[1], 'up'), (fold, 'fold')):
        for p in q: p.group = k
    if low: still, w, fold = [[p for p in q if p.name not in ('stitch', 'lace')] for q in (still, w, fold)]
    return still, w, pads, fold


# ------------------------------------------------------------------------------------------------ the file

BLOB, HEAD = [], {'v': 1, 'mesh': []}


def pack(m, ao, model, strength, floor_):
    """Each material of each group: positions as steps between neighbours, folded normals, colours, then the triangles."""
    srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
    used = np.zeros(len(m['P'])); used[m['F'][m['slot'] == 'paint'].ravel()] = 1  # the paint keeps more of its colour
    k = 1 - (1 - np.maximum(ao, floor_)) * (strength - .24 * used) * m['ao']; col = np.clip(np.round(srgb(m['C'] * k[:, None]) * 255), 0, 255).astype(np.uint8)
    order = {'body': 0, 'shell': 1}
    kinds = sorted({(s, 'car' if g in order else g) for s, g in zip(m['slot'], m['group'])})
    for s, g in kinds:
        sel = [(m['slot'] == s) & (m['group'] == q) for q in (order if g == 'car' else [g])]; F = np.concatenate([m['F'][q] for q in sel]); outer = int(sel[0].sum()) * 3
        # vertices in the order the triangles first use them: neighbours stay close together
        u, first = np.unique(F.ravel(), return_index=True); u = u[np.argsort(first)]; back = np.zeros(len(m['P']), int); back[u] = np.arange(len(u)); F = back[F]
        P, N = m['P'][u], m['N'][u]; lo, hi = P.min(0), P.max(0); q = np.round((P - lo) / np.maximum(1e-9, hi - lo) * 65535).astype(np.int64); d = np.diff(q, axis=0, prepend=0) % 65536
        n = N / np.abs(N).sum(1)[:, None]; o = n[:, :2].copy(); neg = n[:, 2] < 0; sgn = np.where(n[:, :2] >= 0, 1, -1); o[neg] = ((1 - np.abs(n[:, 1::-1])) * sgn)[neg]
        o = np.round(o * 32767).astype(np.int64); o = np.diff(o, axis=0, prepend=0) % 65536; f = np.diff(F.ravel().astype(np.int64), prepend=0) % (1 << 32)
        planes = [d[:, i].astype('<u2') for i in range(3)] + [o[:, i].astype('<u2') for i in range(2)] + [col[u][:, i] for i in range(3)] + [m['A'][u].astype(np.uint8)]
        raw = b''.join((lambda a: (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes() if a.dtype == np.dtype('<u2') else a.tobytes())(a) for a in planes)
        z = np.where(f >= 1 << 31, f - (1 << 32), f); z = (np.abs(z) * 2 - (z < 0)).astype(np.uint32); raw += b''.join(((z >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(3))
        HEAD['mesh'].append(dict(model=model, group=g, slot=str(s), n=len(u), i=F.size, outer=outer if g == 'car' else F.size, lo=[round(float(x), 6) for x in lo], hi=[round(float(x), 6) for x in hi])); BLOB.append(raw)


INSIDE = {'cabin', 'wheel', 'down', 'up', 'fold'}


def kept(path, model):
    """The outside of a file made earlier, untouched."""
    with gzip.open(path) as f: data = f.read()
    n = int.from_bytes(data[:4], 'little'); at = 4 + n
    for h in json.loads(data[4:at])['mesh']:
        size = h['n'] * 14 + h['i'] * 3
        if h['model'] == model and h['group'] not in INSIDE: HEAD['mesh'].append(h); BLOB.append(data[at:at + size])
        at += size
    assert at == len(data), 'the file is laid out differently'


def cabin_of(low, tag, keep):
    fresh(); still, sw, pads, fold = inside(low); keep['in' + tag] = (still, sw, pads[0] + pads[1], fold)
    eyes = np.array(cabin.EYE_BOX); m = cull(collect(still, tag + ' cabin'), eyes); m = thin(m, LIGHT[0]) if low else m; m = weld(m); pack(m, shade(m, .30, samples=128), tag, .80, .28)
    for ps, name, strength, floor_ in ((sw, 'steering wheel', .7, .3), (pads[0], 'paddle', .5, .5), (pads[1], 'paddle', .5, .5), (fold, 'folding display', .6, .4)):
        m = cull(collect(ps, tag + ' ' + name)); m = thin(m, LIGHT[1]) if low else m; m = weld(m); pack(m, shade(m, .05), tag, strength, floor_)


LIGHT = (.24, .36)                                        # how much of the cabin, and of what moves in it, the light version keeps


def main():
    keep = {}; old = os.environ.get('KEEP')
    for low in (False, True):
        tag = 'low' if low else 'high'; fresh()
        if old: kept(old, tag); cabin_of(low, tag, keep); continue
        car, w = outside(low)
        # wheels as solid drums: they shade the arches but are not part of the body
        drums = []
        for z in (body.AXF, body.AXR):
            for x in (-.853, .853): q = lathe([(0, -.15), (.34, -.15), (.34, .15), (0, .15)], 24, 'trim', 0, Matrix.Translation((x, parts.WR, z)), axis='x'); drums.append(triangles(q)[0])
        Part.all.clear(); keep[tag] = (car, w)
        m = cull(collect(car, tag + ' body')); m = thin(m, .40) if low else m; m = weld(m); pack(m, shade(m, .55, True, others=drums), tag, .92, .16)
        m = cull(collect(w, tag + ' wheel')); m = weld(m); pack(m, shade(m, .12), tag, .85, .22)
        cabin_of(low, tag, keep)
    head = json.dumps(HEAD, separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 4) % 4)
    data = len(head).to_bytes(4, 'little') + head + b''.join(BLOB)
    if OUT:
        with open(OUT[0], 'wb') as f: f.write(gzip.compress(data, 9, mtime=0))
        say('wrote', OUT[0], os.path.getsize(OUT[0]) // 1024, 'KB from', len(data) // 1024)
    for md in ('high', 'low'):
        t = {}
        for h in HEAD['mesh']:
            if h['model'] == md: t[h['group']] = t.get(h['group'], 0) + h['i'] // 3
        say(md, t)
    if len(OUT) > 1: blend(keep, OUT[1])


def blend(keep, path):
    """A .blend to open and look at: the car on its wheels, the cabin beside it."""
    import preview
    fresh(); M = preview.materials(); (car, w), (still, sw, pads, fold) = keep.get('high', ((), ())), keep['inhigh']
    def add(ps, name, X=Matrix.Identity(4), tint=False):
        col = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(col)
        for p in ps:
            if not len(p.F): continue
            c = p.C; p.C = c * lin(0xff5422) if tint and p.slot == 'paint' else c; o = preview.mesh_of(p, M); p.C = c; bpy.context.collection.objects.unlink(o); col.objects.link(o); o.matrix_world = UPRIGHT @ X
    add(car, 'Solstice R', tint=True)
    for i, (x, z) in enumerate(((.849, body.AXF), (-.849, body.AXF), (.857, body.AXR), (-.857, body.AXR))): add([p for p in w if p.group not in (('far', 'turnfar') if x > 0 else ('near', 'turnnear'))], 'Wheel %d' % (i + 1), Matrix.Translation((x, parts.WR, z)) @ Matrix.Diagonal((1 if x > 0 else -1, 1, 1, 1)))
    add(still, 'Cabin', Matrix.Translation((3, 0, 0))); r = cabin.RAKE; add(fold, 'Display', Matrix.Translation((3, 0, 0)) @ cabin.board(cabin.PIVOT, 0, cabin.POD_RAKE))
    add(sw, 'Steering wheel', Matrix.Translation((3, 0, 0)) @ Matrix(((-1, 0, 0, cabin.WHEEL[0]), (0, math.cos(r), math.sin(r), cabin.WHEEL[1]), (0, math.sin(r), -math.cos(r), cabin.WHEEL[2]), (0, 0, 0, 1))))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path), compress=True); say('saved', path)


if __name__ == '__main__': main()
