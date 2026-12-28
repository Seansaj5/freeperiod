"""Tools for making the city's models in Blender from a script. Used by the art/city_*.py files.

A model is a function that adds Parts (see carkit.py) and gets a level: 2 = close up, 1 = across the street, 0 = far away.
Metres, +y up, the front looks along +z, and the middle of the foot is at 0, 0, 0. A Part's `slot` is what it is made of: one of
KINDS, the same list as in js/surface.js. On top of what carkit gives a Part, these may be set on it:

    p.UV    one (u, v) per vertex, metres along the surface; for 'room' one unit is one window bay. None: laid on by direction
    p.sway  how far wind moves it, 0..1, one number or one per vertex (tips of leaves near 1, trunks 0 at the foot)
    p.tint  how much of the copy's own colour it takes, 0..1 (paint it white-ish then)
    p.seed  any number 0..1, so that rooms and signs on one model differ
    p.N     your own normals: leaves look much better lit like the round crown they belong to, see puff()

    import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # Blender does not look beside the script
    from mapkit import *
    MODELS = {'palm': palm, ...};  if __name__ == '__main__': export(MODELS, leaves={'palm'})
    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 \\
        --python art/city_plants.py -- art/city-plants.bin.gz [--only palm,fern] [--blend somewhere/plants.blend]
"""
import bpy, sys, os, gzip, json, math, time, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from carkit import *
import carkit

KINDS = {k: i for i, k in enumerate('plaster paint concrete stone brick wood metal chrome room glass fabric leaf bark tiles neon lamp sign skin rubber grass sand asphalt pool deck'.split())}
LIT = {'neon', 'lamp', 'sign'}
EXTRA = ('UV', 'sway', 'tint', 'seed')
T0 = time.time()
say = lambda *a: print('%5.1fs' % (time.time() - T0), *a)

_copy = Part.copy
def _copy_all(s, M=None, **kw):
    c = _copy(s, M, **kw)
    for k in EXTRA:
        if k in s.__dict__ and k not in kw: setattr(c, k, s.__dict__[k])
    return c
Part.copy = _copy_all


def rnd(seed): return random.Random(seed)


def puff(p, centre, squash=1.0, keep=.35):
    """Give leaves the normals of the round crown they are part of (centre: its middle), keeping a little of their own."""
    V = p.V - np.asarray(centre, float); V[:, 1] *= squash; N = V / np.maximum(1e-6, np.linalg.norm(V, axis=1))[:, None]
    F = np.zeros_like(p.V)
    for f in p.F:
        n = np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]); l = np.linalg.norm(n)
        if l > 1e-12:
            n = n / l; n = n if n @ N[f[0]] >= 0 else -n
            for i in f: F[i] += n
    F /= np.maximum(1e-6, np.linalg.norm(F, axis=1))[:, None]; N = N * (1 - keep) + F * keep
    p.N = N / np.maximum(1e-6, np.linalg.norm(N, axis=1))[:, None]
    return p


def join(ps, **kw):
    """Several Parts of the same material as one (faster to bake). Colours, uv, sway and normals are kept."""
    ps = [p for p in ps if len(p.F)]; V, F, C, n = [], [], [], 0
    for p in ps: V.append(p.V); C.append(p.C); F += [tuple(i + n for i in f) for f in p.F]; n += len(p.V)
    q = Part(np.concatenate(V), F, ps[0].slot, np.concatenate(C), smooth=ps[0].smooth, name=ps[0].name)
    full = lambda p, k, w: np.broadcast_to(np.asarray(getattr(p, k, 0) if getattr(p, k, None) is not None else 0, float).reshape(-1, w) if w > 1 else np.asarray(getattr(p, k, 0), float).reshape(-1), (len(p.V), w) if w > 1 else (len(p.V),))
    if any(getattr(p, 'UV', None) is not None for p in ps): q.UV = np.concatenate([full(p, 'UV', 2) for p in ps])
    for k in ('sway', 'tint', 'seed'): setattr(q, k, np.concatenate([full(p, k, 1) for p in ps]))
    if all(p.N is not None for p in ps): q.N = np.concatenate([p.N for p in ps])
    for p in ps: Part.all.remove(p)
    for k, v in kw.items(): setattr(q, k, v)
    return q


def window(w, h, M=None, uv=(0, 0, 1, 1), seed=0.0, slot='room', col=0x10181c):
    """A pane of glass with a room behind it, w x h, standing on its bottom edge, looking along +z. uv: which bays it covers."""
    p = Part([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, 0), (-w / 2, h, 0)], [(0, 1, 2, 3)], slot, col, smooth=0); u0, v0, u1, v1 = uv
    p.UV = np.array([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], float); p.seed = seed
    return p.move(M) if M is not None else p


# ------------------------------------------------------------------------------------------------ to triangles

def _corners(p):
    me = bpy.data.meshes.new('x'); me.from_pydata(p.V.tolist(), [], p.F); me.update()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if p.N is None: me.set_sharp_from_angle(angle=math.radians(p.smooth))
    me.calc_loop_triangles(); n = len(me.loop_triangles); L = np.empty(n * 3, int); me.loop_triangles.foreach_get('loops', L); V = np.empty(n * 3, int); me.loop_triangles.foreach_get('vertices', V)
    if p.N is None: C = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', C); N = C.reshape(-1, 3)[L]
    else: N = np.asarray(p.N)[V]
    bpy.data.meshes.remove(me); k = len(V); one = lambda q: np.broadcast_to(np.asarray(getattr(p, q, 0.0), float).reshape(-1), (len(p.V),))[V]
    uv = getattr(p, 'UV', None); uv = np.asarray(uv, float)[V] if uv is not None else np.zeros((k, 2))
    P = p.V[V]; g = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); ok = np.repeat(np.linalg.norm(g, axis=1) > 1e-11, 3)
    return dict(P=P[ok], N=N[ok], C=p.C[V][ok], UV=uv[ok], sway=one('sway')[ok], tint=one('tint')[ok], seed=one('seed')[ok], kind=np.full(k, KINDS[p.slot])[ok], ao=np.full(k, float(p.ao))[ok], lit=np.full(k, p.slot in LIT)[ok])


def mesh_of(parts):
    """All Parts as one mesh; corners that agree in every way are shared."""
    q = [_corners(p) for p in parts if len(p.F)]; m = {k: np.concatenate([x[k] for x in q]) for k in q[0]}
    m['N'] /= np.maximum(1e-9, np.linalg.norm(m['N'], axis=1))[:, None]
    key = np.concatenate([np.round(m['P'] * 4000), np.round(m['N'] * 50), np.round(m['C'] * 255), np.round(m['UV'] * 1000), np.round(np.stack([m['sway'], m['tint'], m['seed']], 1) * 255), m['kind'][:, None]], 1).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1, 3)
    out = {k: v[first] for k, v in m.items()}; out['F'] = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return out


def bake(m, reach, ground=True, samples=48):
    """How much sky each vertex sees, 0..1 (Cycles on the graphics card)."""
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('ao'); me.from_pydata((m['P'] + m['N'] * .004).tolist(), [], m['F'].tolist()); me.update(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    at = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; ob = bpy.data.objects.new('ao', me); bpy.context.collection.objects.link(ob)
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; me.materials.append(mat)
    if ground: g = bpy.data.meshes.new('g'); r = 60; g.from_pydata([(-r, -.02, -r), (r, -.02, -r), (r, -.02, r), (-r, -.02, r)], [], [(0, 1, 2, 3)]); bpy.context.collection.objects.link(bpy.data.objects.new('g', g))
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'METAL'
    sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = reach; sc.render.bake.target = 'VERTEX_COLORS'
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    a = np.empty(len(m['P']) * 4, np.float32); me.color_attributes['AO'].data.foreach_get('color', a); a = np.clip(a.reshape(-1, 4)[:, 0], 0, 1)
    F = m['F']; e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); s = np.bincount(np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([a[e[:, 1]], a[e[:, 0]]]), len(a)); c = np.bincount(e.ravel(), minlength=len(a))
    a = np.where(c > 0, a * .5 + s / np.maximum(1, c) * .5, 1); return np.where(m['lit'], 1, 1 - (1 - a) * m['ao'])


# ------------------------------------------------------------------------------------------------ the file

BLOB, HEAD = [], {'v': 2, 'mesh': []}
_steps = lambda q: np.diff(q, axis=0, prepend=0) % 65536
_two = lambda a: (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()


def pack(name, level, m, ao, both):
    srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
    u, first = np.unique(m['F'].ravel(), return_index=True); u = u[np.argsort(first)]; back = np.zeros(len(m['P']), int); back[u] = np.arange(len(u)); F = back[m['F']]
    P, N, UV = m['P'][u], m['N'][u], m['UV'][u]; lo, hi = P.min(0), P.max(0); q = np.round((P - lo) / np.maximum(1e-9, hi - lo) * 65535).astype(np.int64)
    n = N / np.abs(N).sum(1)[:, None]; o = n[:, :2].copy(); neg = n[:, 2] < 0; sg = np.where(n[:, :2] >= 0, 1, -1); o[neg] = ((1 - np.abs(n[:, 1::-1])) * sg)[neg]; o = np.round(o * 32767).astype(np.int64)
    has = bool(np.abs(UV).max() > 0); ul, uh = UV.min(0), UV.max(0); t = np.round((UV - ul) / np.maximum(1e-9, uh - ul) * 65535).astype(np.int64)
    by = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8); col = by(srgb(m['C'][u]))
    raw = b''.join(_two(_steps(q)[:, i]) for i in range(3)) + b''.join(_two(_steps(o)[:, i]) for i in range(2)) + (b''.join(_two(_steps(t)[:, i]) for i in range(2)) if has else b'')
    raw += b''.join(col[:, i].tobytes() for i in range(3)) + m['kind'][u].astype(np.uint8).tobytes() + b''.join(by(x[u]).tobytes() for x in (ao, m['tint'], m['sway'], m['seed']))
    f = np.diff(F.ravel().astype(np.int64), prepend=0); z = (np.abs(f) * 2 - (f < 0)).astype(np.uint32); raw += b''.join(((z >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(3)); BLOB.append(raw)
    r = lambda a: [round(float(x), 5) for x in a]; HEAD['mesh'].append(dict(name=name, level=level, n=len(u), i=int(F.size), lo=r(lo), hi=r(hi), uv=r([*ul, *uh]) if has else 0, both=int(both)))


def export(models, leaves=(), levels=(2, 1, 0), reach=None, ground=True, samples=48):
    """Build every model at every level and write the file. leaves: models with sheets seen from both sides.
    reach: how far (metres) corners shade each other: a number, or {name: metres}; about a third of the model's height if left out.
    A model may return False for a level to say: use the next one up."""
    arg = sys.argv[sys.argv.index('--') + 1:]; opt = lambda k: arg[arg.index(k) + 1] if k in arg else None; only = opt('--only'); keep = []
    for name, fn in models.items():
        if only and name not in only.split(','): continue
        count = []
        for level in levels:
            Part.all.clear(); random.seed(hash(name) % 9973 if False else sum(map(ord, name))); np.random.seed(sum(map(ord, name)))
            if fn(level) is False: count.append('-'); continue
            m = mesh_of(Part.all); h = float(np.ptp(m['P'][:, 1])); far = (reach or {}).get(name) if isinstance(reach, dict) else reach
            pack(name, level, m, bake(m, far or max(.12, min(6, h * .34)), ground, samples), name in leaves); count.append(len(m['F']))
            if level == levels[0]: keep.append((name, m))
        say(name.ljust(18), 'triangles', *count)
    head = json.dumps(HEAD, separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 4) % 4); data = len(head).to_bytes(4, 'little') + head + b''.join(BLOB)
    with open(arg[0], 'wb') as f: f.write(gzip.compress(data, 9, mtime=0))
    say('wrote', arg[0], os.path.getsize(arg[0]) // 1024, 'KB from', len(data) // 1024)
    if opt('--blend'): _blend(keep, opt('--blend'))


def _blend(keep, path):
    """All models side by side in a file to open in Blender."""
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    names = {v: k for k, v in KINDS.items()}; mats = {}
    for i, k in names.items():
        mt = mats[i] = bpy.data.materials.new(k); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; c = mt.node_tree.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; mt.node_tree.links.new(c.outputs[0], b.inputs['Base Color'])
        b.inputs['Metallic'].default_value = k in ('metal', 'chrome'); b.inputs['Roughness'].default_value = .1 if k in ('chrome', 'glass', 'room', 'pool') else .75
    x = 0
    for name, m in keep:
        w = float(np.ptp(m['P'][:, 0])); me = bpy.data.meshes.new(name); me.from_pydata(m['P'].tolist(), [], m['F'].tolist()); used = sorted(set(m['kind'].tolist()))
        for k in used: me.materials.append(mats[k])
        me.polygons.foreach_set('material_index', [used.index(k) for k in m['kind'][m['F'][:, 0]].tolist()]); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([m['C'], np.ones((len(m['C']), 1))], 1).astype(np.float32).ravel()); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.matrix_world = Matrix.Translation((x + w / 2, 0, 0)) @ UPRIGHT; x += w + 1.5
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path), compress=True); say('saved', path)
