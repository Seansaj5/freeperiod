"""The Vorsa R8's body: one continuous surface from the nose over the roof to the tail, and everything fitted to it that is
not a lamp, a grille or the engine (see r8.py for how to run it, r8_spec.py for the measurements)."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import r8_spec as S

P = 0xffffff
SV, FV, RV, TV = SideView(), FrontView(), FrontView(-1), TopView()

# ------------------------------------------------------------------------------------------------ the surface
# A net of 20 rows (nose to tail) by 14 lines, with a front and a rear face let into its ends. The lines run along the car's
# own features, so that light flows along them: 0 the middle, 1 half-way out, 2 the hood's ridge that becomes the windscreen
# pillar, the roof's edge and the edge of the buttress, 3 the valley inside the fender / the middle of the side glass, 4 the
# belt line, 5 the crest of the fenders; then down the side: 6 the shoulder, 7 the line over the door, 8 the hollow below it,
# 9 the middle, 10 the low line that climbs towards the rear wheel, 11, 12 the sill, 13 its fold.
ZS = [1.82, 1.645, 1.46, 1.276, 1.07, .87, .66, .42, .22, .02, -.18, -.38, -.56, -.76, -.97, -1.19, -1.41, -1.60, -1.77, -1.92]   # rows at the fender crest
ZC = [2.13, 1.93, 1.71, 1.50, 1.34, 1.19, .93, .67, .42, .15, -.12, -.36, -.56, -.76, -.97, -1.19, -1.41, -1.64, -1.86, -2.085]  # and in the middle
BOW = [2.3] + [2.0] * 17 + [2.4, 2.6]
N = len(ZS)
SCREEN, LID = 5, 18  # rows: the foot of the windscreen, the end of the engine cover

T = {k: pchip(*zip(*v)) for k, v in {
    'y0': [(2.13, .600), (1.98, .652), (1.84, .692), (1.70, .730), (1.56, .764), (1.42, .793), (1.28, .817), (1.19, .834), (.93, .956), (.67, 1.077), (.42, 1.172), (.15, 1.224), (-.12, 1.238), (-.36, 1.219), (-.56, 1.182), (-.76, 1.137), (-.97, 1.083), (-1.19, 1.022), (-1.41, .960), (-1.64, .902), (-1.86, .864), (-2.085, .852)],
    'x2': [(2.05, .50), (1.80, .545), (1.58, .585), (1.38, .625), (1.17, .672), (.98, .712), (.75, .672), (.53, .625), (.33, .587), (.10, .567), (-.14, .560), (-.37, .558), (-.56, .556), (-1.19, .556), (-1.41, .558), (-1.62, .562), (-1.80, .552), (-2.04, .50)],
    'y2': [(2.05, .5955), (1.8, .688), (1.58, .7555), (1.38, .8), (1.17, .829), (.98, .8425), (.75, .947), (.53, 1.047), (.33, 1.124), (.1, 1.174), (-.14, 1.188), (-.37, 1.17), (-.56, 1.138), (-.76, 1.1), (-.97, 1.053), (-1.19, 1), (-1.41, .946), (-1.62, .9), (-1.8, .871), (-2.04, .851)],
    'x3': [(2.0, .62), (1.73, .662), (1.51, .695), (1.32, .722), (1.10, .752), (.93, .785), (.72, .787), (.49, .768), (.28, .748), (.06, .737), (-.16, .733), (-.38, .732), (-.56, .727), (-.76, .713), (-.97, .693), (-1.19, .670), (-1.41, .655), (-1.62, .648), (-1.80, .646), (-2.0, .635)],
    'y3': [(2, .602), (1.73, .691), (1.51, .7515), (1.32, .783), (1.1, .807), (.93, .832), (.72, .893), (.49, .965), (.28, 1.012), (.06, 1.038), (-.16, 1.044), (-.38, 1.034), (-.56, 1.015), (-.76, .99), (-.97, .958), (-1.19, .925), (-1.41, .9), (-1.62, .88), (-1.8, .864), (-2, .848)],
    'x4': [(1.93, .72), (1.68, .762), (1.47, .782), (1.285, .797), (1.08, .812), (.88, .832), (.67, .845), (.43, .852), (.03, .856), (-.38, .856), (-.56, .850), (-.76, .835), (-.97, .812), (-1.19, .785), (-1.41, .762), (-1.62, .748), (-1.80, .744), (-1.96, .748)],
    'y4': [(1.93, .622), (1.68, .722), (1.47, .783), (1.285, .813), (1.08, .829), (.88, .836), (.67, .84), (.43, .846), (.23, .85), (.03, .853), (-.17, .856), (-.38, .86), (-.56, .868), (-.76, .877), (-.97, .884), (-1.19, .887), (-1.41, .885), (-1.62, .877), (-1.8, .863), (-1.96, .8465)],
    'x5': [(1.86, .80), (1.66, .835), (1.46, .853), (1.276, .862), (1.07, .868), (.87, .878), (.66, .884), (.22, .890), (-.38, .896), (-.56, .898), (-.76, .898), (-.97, .892), (-1.19, .880), (-1.41, .868), (-1.60, .857), (-1.77, .845), (-1.92, .83)],
    'y5': [(1.86, .630), (1.66, .742), (1.46, .800), (1.276, .826), (1.07, .832), (.87, .826), (.66, .822), (.22, .826), (-.18, .832), (-.38, .838), (-.56, .848), (-.76, .862), (-.97, .876), (-1.19, .884), (-1.41, .884), (-1.60, .876), (-1.77, .861), (-1.92, .842)],
    'x6': [(1.8, .88), (1.62, .909), (1.45, .919), (1.276, .924), (1.07, .925), (.87, .921), (.66, .916), (.42, .915), (.02, .914), (-.38, .918), (-.56, .925), (-.76, .931), (-.97, .93), (-1.19, .925), (-1.41, .921), (-1.62, .916), (-1.8, .904), (-1.9, .885)],
    'y6': [(1.8, .592), (1.62, .716), (1.45, .785), (1.276, .8145), (1.07, .815), (.87, .8), (.66, .789), (.02, .791), (-.38, .797), (-.76, .822), (-1.19, .864), (-1.41, .868), (-1.62, .858), (-1.8, .831), (-1.9, .798)],
    'x7': [(1.8, .915), (1.62, .952), (1.45, .971), (1.276, .978), (1.07, .974), (.87, .957), (.66, .948), (.42, .946), (.02, .946), (-.18, .948), (-.38, .952), (-.56, .958), (-.76, .966), (-.97, .975), (-1.19, .98), (-1.41, .982), (-1.62, .971), (-1.8, .946), (-1.9, .912)],
    'y7': [(1.8, .535), (1.62, .673), (1.45, .7525), (1.276, .7835), (1.07, .783), (.87, .764), (.66, .748), (.42, .734), (.02, .714), (-.18, .703), (-.38, .692), (-.56, .7), (-.76, .728), (-.97, .78), (-1.19, .816), (-1.41, .822), (-1.62, .806), (-1.8, .769), (-1.9, .73)],
    'x8': [(1.8, .93), (1.62, .966), (1.45, .986), (1.276, .991), (1.07, .977), (.87, .944), (.66, .925), (.42, .913), (.02, .904), (-.18, .899), (-.38, .893), (-.56, .93), (-.76, .965), (-.97, .98), (-1.19, .988), (-1.41, .989), (-1.62, .978), (-1.8, .95), (-1.9, .917)],
    'y8': [(1.8, .465), (1.62, .56), (1.45, .632), (1.276, .668), (1.07, .672), (.87, .664), (.66, .655), (.02, .625), (-.38, .6), (-.76, .62), (-1.19, .698), (-1.41, .706), (-1.62, .69), (-1.9, .65)],
    'x9': [(1.8, .933), (1.62, .965), (1.276, .988), (1.07, .974), (.87, .941), (.66, .922), (.42, .91), (.02, .902), (-.18, .898), (-.38, .893), (-.56, .932), (-.76, .966), (-1.19, .986), (-1.41, .987), (-1.62, .977), (-1.8, .955), (-1.9, .92)],
    'y9': [(1.80, .37), (1.62, .42), (1.276, .47), (.87, .49), (-.38, .47), (-1.41, .52), (-1.90, .53)],
    'x10': [(1.8, .932), (1.62, .962), (1.276, .982), (1.07, .969), (.87, .938), (.66, .919), (.42, .907), (.02, .899), (-.18, .897), (-.38, .894), (-.56, .93), (-.76, .965), (-1.41, .984), (-1.62, .975), (-1.8, .955), (-1.9, .925)],
    'y10': [(1.8, .275), (1.62, .29), (1.276, .28), (.87, .248), (.66, .268), (.42, .293), (.02, .335), (-.18, .358), (-.38, .386), (-.56, .378), (-.76, .358), (-1.19, .36), (-1.41, .385), (-1.9, .42)],
    'x11': [(1.8, .93), (1.62, .958), (1.276, .972), (.87, .955), (-.38, .957), (-.76, .965), (-1.41, .977), (-1.62, .97), (-1.8, .95), (-1.9, .92)],
    'y11': [(1.80, .195), (1.276, .200), (.87, .215), (.02, .235), (-.38, .240), (-.76, .240), (-1.41, .270), (-1.90, .310)],
    'x12': [(1.80, .925), (1.62, .950), (1.276, .960), (.87, .958), (-.38, .960), (-1.41, .975), (-1.62, .968), (-1.80, .945), (-1.90, .910)],
    'y12': [(1.80, .150), (-1.41, .155), (-1.90, .190)],
}.items()}
FRONT = dict(xc=[.80, .872, .905, .920, .925, .925, .925, .920, .870], yc=[.630, .585, .520, .460, .370, .275, .195, .150, .112], zc=[1.82, 1.805, 1.80, 1.805, 1.825, 1.84, 1.85, 1.85, 1.81],
             y=[.600, .565, .505, .445, .355, .265, .195, .140, .108], z=[2.135, 2.150, 2.166, 2.178, 2.190, 2.200, 2.205, 2.200, 2.160], bow=2.3)
REAR = dict(xc=[.83, .885, .912, .917, .920, .925, .920, .910, .860], yc=[.842, .795, .725, .650, .530, .420, .310, .190, .150], zc=[-1.92, -1.93, -1.935, -1.94, -1.945, -1.97, -1.98, -1.97, -1.93],
            y=[.852, .800, .735, .650, .530, .430, .320, .205, .155], z=[-2.085, -2.100, -2.100, -2.105, -2.120, -2.165, -2.190, -2.185, -2.120], bow=2.6)


def cage():
    """The control net (both halves), its creases, and which faces belong to the glasshouse."""
    V, F, crease, tag, idx = [], [], {}, [], {}

    def put(key, p): idx[key] = len(V); V.append(tuple(float(q) for q in p))

    def across(i):
        """Lines 0..5 of a row: solve each line's own z from how far out it is."""
        e = FRONT if i == 0 else REAR
        x5, y5 = (float(T['x5'](ZS[i])), float(T['y5'](ZS[i]))) if 0 < i < N - 1 else (e['xc'][0], e['yc'][0])
        out = [(0, float(T['y0'](ZC[i])), ZC[i])]
        for j in (2, 3, 4):
            z = ZC[i]
            for _ in range(12): x = float(T['x%d' % j](z)); z = ZC[i] + (ZS[i] - ZC[i]) * (x / x5) ** BOW[i]
            out.append((x, float(T['y%d' % j](z)), z))
        x2, y2 = out[1][:2]; x1 = x2 * .52
        out.insert(1, (x1, y2 + (out[0][1] - y2) * (.86 if i <= SCREEN else .78), ZC[i] + (ZS[i] - ZC[i]) * (x1 / x5) ** BOW[i]))
        return out + [(x5, y5, ZS[i])]

    for i in range(N):
        for j, p in enumerate(across(i)): put((i, j), p)
        for r in range(1, 9):
            if i in (0, N - 1): e = FRONT if i == 0 else REAR; p = (e['xc'][r], e['yc'][r], e['zc'][r])
            elif r < 8: p = (T['x%d' % (5 + r)](ZS[i]), T['y%d' % (5 + r)](ZS[i]), ZS[i])
            else: p = (T['x12'](ZS[i]) - .055, .110 if ZS[i] > -1.5 else .110 + .04 * (-1.5 - ZS[i]) / .42, ZS[i])
            put((i, 5 + r), p)
    for end, i, e in (('f', 0, FRONT), ('r', N - 1, REAR)):
        for r in range(1, 9):
            for j in range(5):
                f = V[idx[(i, j)]][0] / e['xc'][0]; g = f ** e['bow']
                put((end, j, r), (e['xc'][r] * f, e['y'][r] + (e['yc'][r] - e['y'][r]) * f ** 1.8, e['z'][r] + (e['zc'][r] - e['z'][r]) * g))
    for i in range(N - 1):
        for j in range(13):
            F.append((idx[(i, j)], idx[(i, j + 1)], idx[(i + 1, j + 1)], idx[(i + 1, j)])); tag.append(1 if j < 4 and SCREEN <= i < LID else 0)

    def at(end, j, r):
        i = 0 if end == 'f' else N - 1
        return idx[(i, j)] if r == 0 else idx[(i, 5 + r)] if j == 5 else idx[(end, j, r)]
    for end in 'fr':
        for r in range(8):
            for j in range(5):
                q = (at(end, j, r), at(end, j, r + 1), at(end, j + 1, r + 1), at(end, j + 1, r))
                F.append(q if end == 'f' else q[::-1]); tag.append(0)

    def cr(a, b, k):
        if k > 0: crease[(a, b)] = k
    for i in range(N - 1):
        z = (ZS[i] + ZS[i + 1]) / 2; line = lambda j, k: cr(idx[(i, j)], idx[(i + 1, j)], float(np.interp(-z, *zip(*[(-a, b) for a, b in k]))))
        line(2, [(1.97, .7), (1.7, .85), (1.2, .85), (.98, .7), (.7, .45), (-.4, .40), (-.6, .55), (-1.5, .55), (-1.72, .3), (-1.84, 0)])
        line(4, [(1.1, 0), (.9, .5), (.75, 1), (-.35, 1), (-.48, .7), (-.62, .25), (-.8, 0)])
        line(7, [(1.76, .3), (1.70, .9), (1.5, .95), (1.0, .95), (.7, .9), (-.3, .92), (-.48, .8), (-.60, .0), (-.86, 0), (-1.06, .85), (-1.3, .95), (-1.7, .9), (-1.84, .4)])
        line(10, [(1.2, 0), (.97, .7), (.8, .92), (-.3, .92), (-.5, .6), (-.8, 0)])
        line(12, [(3, .5), (-3, .5)])
    for j in range(5):
        cr(idx[(SCREEN, j)], idx[(SCREEN, j + 1)], (.95, .95, .85, .45, .0)[j]); cr(idx[(N - 1, j)], idx[(N - 1, j + 1)], (.8, .8, .8, .8, .8)[j]); cr(idx[(0, j)], idx[(0, j + 1)], .92)
        cr(at('r', j, 7), at('r', j + 1, 7), .5); cr(at('f', j, 7), at('f', j + 1, 7), .5); cr(at('r', j, 5), at('r', j + 1, 5), .3)
    for r in range(1, 7): cr(at('f', 5, r), at('f', 5, r + 1), .3); cr(at('r', 5, r), at('r', 5, r + 1), .3)
    cr(at('r', 5, 0), at('r', 5, 1), .6)
    # the other side
    m = len(V); out = {}
    for i, v in enumerate(V[:m]):
        if abs(v[0]) < 1e-9: out[i] = i
        else: out[i] = len(V); V.append((-v[0], v[1], v[2]))
    F += [tuple(out[i] for i in f)[::-1] for f in F]; tag += tag
    crease.update({(out[a], out[b]): k for (a, b), k in list(crease.items())})
    return V, F, crease, tag


def flares(co):
    """The fenders swell a little towards the wheels."""
    if abs(co.x) > .7:
        for z in (S.AXF, S.AXR):
            d = math.hypot(co.z - z, co.y - S.WR)
            co.x += (1 if co.x > 0 else -1) * .005 * float(ease((.56 - d) / .15)) * float(ease((abs(co.x) - .84) / .10))
    return co


def settle(V, F, creases, turns=4):
    """Subdivision draws a net inwards; move its points out until the finished surface passes through the measurements."""
    want = np.array(V); at = want.copy()
    me = bpy.data.meshes.new('net'); me.from_pydata(V, [], F); me.update()
    a = me.attributes.new('crease_edge', 'FLOAT', 'EDGE'); look = {tuple(sorted(e.vertices)): e.index for e in me.edges}
    for (i, j), k in creases.items(): a.data[look[tuple(sorted((i, j)))]].value = k
    ob = bpy.data.objects.new('net', me); bpy.context.collection.objects.link(ob)
    mod = ob.modifiers.new('s', 'SUBSURF'); mod.levels = mod.render_levels = 3; mod.boundary_smooth = 'PRESERVE_CORNERS'
    for _ in range(turns):
        me.vertices.foreach_set('co', at.astype(np.float32).ravel()); me.update(); bpy.context.view_layer.update()
        fine = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        got = np.array([fine.vertices[i].co[:] for i in range(len(V))]); at += .85 * (want - got)
    bpy.data.objects.remove(ob)
    return [tuple(p) for p in at]


def surface(level, glasshouse):
    """Both skins come from the same net: the reflections run on from one into the other without a joint."""
    V, F, c, tag = cage(); V = settle(V, F, c)
    s = Skin(V, F, c, {2: 2, 3: 2, 4: 3}.get(level, level), flares, tag)
    for bm in (s.bm, s.ref):  # (the normals stay those of the whole)
        t = bm.faces.layers.int.get('tag'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f[t] == 1) != glasshouse], context='FACES')
    s.ref.verts.ensure_lookup_table(); s.ref.faces.ensure_lookup_table(); s.tree = BVHTree.FromBMesh(s.ref)
    return s


def skin(level): return surface(level, False)
def canopy(level): return surface(level, True)


# ------------------------------------------------------------------------------------------------ openings and shut lines

BLACK, INK, RUBBER, CARBON = S.BLACK, S.INK, 0x101114, 0xffffff


def on(view, pts, r=0.0, step=0.03):
    """A closed outline for a board: 2D points, or points in space seen from that board. Corners rounded, edges kept fine."""
    q = [view.uv(Vector(p)) if len(p) == 3 else p for p in pts]
    return dense(rounded(q, r) if np.any(r) else q, step, True)


def grow(L, d):
    """An outline moved outwards by d (inwards when negative)."""
    L = np.asarray(L, float); a, b = L - np.roll(L, 1, 0), np.roll(L, -1, 0) - L
    n = lambda e: np.stack([e[:, 1], -e[:, 0]], 1) / np.maximum(1e-9, np.linalg.norm(e, axis=1))[:, None]
    m = n(a) + n(b); m /= np.maximum(.5, (m * m).sum(1) / 2)[:, None]
    area = np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1])
    return L + m * d * (1 if area > 0 else -1)


def ribbon(pts, w):
    """The outline of a line w wide."""
    Q = dense(pts, .03); t = np.gradient(Q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1) * w / 2
    return np.concatenate([Q + n, (Q - n)[::-1]])


def bend(pts, r, n=5):
    """An open path with its inner corners rounded; r: one radius per inner corner."""
    Q = [np.asarray(p, float) for p in pts]; out = [Q[0]]
    for a, b, c, q in zip(Q, Q[1:], Q[2:], r):
        u, v = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b); q = min(q, np.linalg.norm(a - b) * .48, np.linalg.norm(c - b) * .48)
        out += [(1 - t) ** 2 * (b + u * q) + 2 * t * (1 - t) * b + t * t * (b + v * q) for t in np.linspace(0, 1, n)] if q > 1e-4 else [b]
    return np.array(out + [Q[-1]])


def arcs(r, z, a0=-0.62, a1=PI + 0.62, n=64): return [(z + r * math.cos(a0 + (a1 - a0) * i / n), S.WR + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def stand(p, n, lift=0.0):
    """A board standing on the surface at p: x to the right for somebody looking at it, y up along the surface, z outwards."""
    n = Vector(n).normalized(); x = Vector((0, 1, 0)).cross(n).normalized(); y = n.cross(x); p = Vector(p) + n * lift
    return Matrix(((x[0], y[0], n[0], p[0]), (x[1], y[1], n[1], p[1]), (x[2], y[2], n[2], p[2]), (0, 0, 0, 1)))


def wrap(q, skin, M):
    """Bend a flat piece made on the board M (lettering, say) so that it follows the surface."""
    n = Vector((M[0][2], M[1][2], M[2][2]))
    for i, v in enumerate(q.V):
        o = M @ Vector((v[0], v[1], 0)); h = skin.hit(o + n * .05, -n)
        q.V[i] = (o + n * v[2] if h is None else h + skin.normal(h) * v[2])[:]
    return q


def loose(piece, skin):
    """A piece taken out of a skin, as a skin of its own (with the big one's normals)."""
    q = Skin.__new__(Skin); q.ref, q.tree, q.tag = skin.ref, skin.tree, None; q.bm = bmesh.new()
    vs = [q.bm.verts.new(v) for v in piece[0]]
    for f in piece[1]:
        try: q.bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    q.bm.verts.index_update(); q.bm.normal_update()
    return q


def sparse(P, closed, tol):
    """An outline without the points that hardly bend it (for the lighter levels)."""
    P = [Vector(p) for p in P]; n = len(P)
    if tol <= 0 or n < 8: return P

    def run(i, j):
        if j < i + 2: return []
        a, d = P[i], P[j % n] - P[i]; l = max(1e-12, d.length_squared)
        far, k = max(((P[q] - a - d * max(0, min(1, (P[q] - a).dot(d) / l))).length, q) for q in range(i + 1, j))
        return run(i, k) + [k] + run(k, j) if far > tol else []
    h = max(range(n), key=lambda q: (P[q] - P[0]).length) if closed else n - 1
    return [P[i] for i in ([0] + run(0, h) + [h] + run(h, n) if closed else [0] + run(0, h) + [h])]


def sheet(fn, u, v):
    """A skin from a formula: fn(u, v) -> point, over two lists of values."""
    bm = bmesh.new(); G = [[bm.verts.new(fn(a, b)) for b in v] for a in u]
    for i in range(len(u) - 1):
        for j in range(len(v) - 1): bm.faces.new((G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]))
    bm.normal_update()
    if sum(f.normal.x for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.normal_update()
    q = Skin.__new__(Skin); q.bm, q.tag = bm, None; q.ref = bm.copy(); q.ref.verts.ensure_lookup_table(); q.ref.faces.ensure_lookup_table(); q.ref.normal_update(); q.tree = BVHTree.FromBMesh(q.ref)
    return q


def rim(loop, skin, closed, r=.0018, d=.016, slot='paint', col=P, wall='trim', wallcol=INK, lift=0.0, inward=None, **kw):
    """The rolled edge of sheet metal: from the open edge it turns a quarter round and runs d down into the gap."""
    Q = straighten(loop, closed=closed); n = len(Q)
    if n < 2 or sum((b - a).length for a, b in zip(Q, Q[1:])) < .002: return  # a crumb where two cuts meet
    k = S.pick(1, 2, 4); rows, nor = [[] for _ in range(k + 2)], [[] for _ in range(k + 2)]
    for i in range(n):
        a, b = (Q[i - 1], Q[(i + 1) % n]) if closed else (Q[max(0, i - 1)], Q[min(n - 1, i + 1)])
        no = skin.normal(Q[i]); t = (b - a).normalized(); out = t.cross(no).normalized(); p = Q[i] + no * lift
        for j in range(k + 1):
            h = PI / 2 * j / k; rows[j].append((p + out * r * math.sin(h) - no * r * (1 - math.cos(h)))[:]); nor[j].append((out * math.sin(h) + no * math.cos(h))[:])
        rows[k + 1].append((p + out * r + (-no if inward is None else Vector(inward)) * d)[:]); nor[k + 1].append(out[:])
    R, M = np.array(rows), np.array(nor)
    if closed: R, M = np.concatenate([R, R[:, :1]], 1), np.concatenate([M, M[:, :1]], 1)
    m = R.shape[1]; name = kw.pop('name', 'edges')

    def strip(a, b, slot, col, name):
        V, O = R[a:b].reshape(-1, 3), M[a:b].reshape(-1, 3)
        F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(b - a - 1) for j in range(m - 1)]
        s = sum(np.dot(np.cross(V[f[1]] - V[f[0]], V[f[3]] - V[f[0]]), O[f[0]]) for f in F)
        return Part(V, F if s > 0 else [f[::-1] for f in F], slot, col, N=O, name=name, **kw)
    strip(0, k + 1, slot, col, name); strip(k, k + 2, wall, wallcol, name)


def panel(piece, skin, slot, col, lift=0.0, r=.0015, d=.006, name='panel', edge=None, **kw):
    """A separate piece of the body: its face, and rolled edges all round."""
    q = loose(piece, skin); skin.patch(piece, slot, col, lift, name=name, **kw)
    e = edge or (slot, col)
    for loop, closed in q.rims():
        if len(loop) > 2: rim(loop, skin, closed, r, d, *e, wall=e[0] if e[0] != 'glass' else 'trim', wallcol=e[1], lift=lift, name=name, **kw)
    return q


class Cuts:
    """Openings and shut lines in one skin: first everything is cut, then all the edges are rolled in one go, so that lines
    that meet run into each other."""
    def __init__(s, skin): s.skin, s.all = skin, []

    def take(s, L, view, where=None, facing=.05, **style):
        L = np.asarray(L, float); s.all.append((L, view, style))
        return s.skin.cut(L, view, facing=facing, **({'where': where} if where else {}))

    def line(s, pts, view, w=.0084, **style): return s.take(ribbon(pts, w), view, **{'facing': .2, 'r': .0013, **style})

    def fold(s, tol=.0016, extra=None):
        for L, _, _ in s.all: pass
        def style(co, no):
            best, w = None, tol
            for L, view, st in s.all:
                if -no.dot(view.d) < -.1 or (view.only and not view.only(co)): continue
                q = np.array(view.uv(co)); E = np.roll(L, -1, 0) - L; t = np.clip(((q - L) * E).sum(1) / np.maximum(1e-12, (E * E).sum(1)), 0, 1)
                d = np.min(np.linalg.norm(L + E * t[:, None] - q, axis=1))
                if d < w: best, w = st, d
            if best is not None and best.get('name') == 'archlip' and no.y < -.4: return None
            return best if best is not None else extra(co) if extra else None
        for loop, closed in s.skin.rims():
            m = len(loop); st = [style((loop[i] + loop[(i + 1) % m]) / 2, s.skin.normal(loop[i])) for i in range(m if closed else m - 1)]
            if closed and all(x is st[0] for x in st):
                if st[0] is not None: rim(loop, s.skin, True, **st[0])
                continue
            if closed:  # start where the kind of edge changes
                k = next(i for i in range(m) if st[i] is not st[i - 1]); loop = loop[k:] + loop[:k + 1]; st = st[k:] + st[:k]
            i = 0
            while i < len(st):
                j = i
                while j + 1 < len(st) and st[j + 1] is st[i]: j += 1
                if st[i] is not None: rim(loop[i:j + 2], s.skin, False, **st[i])
                i = j + 1


def bead(skin, L, view, r, slot='soft', col=RUBBER, lift=0.0, closed=True, flat=1.0, n=None, **kw):
    """A rubber seal or a moulding along an outline."""
    if not closed: L = [q for q in L if skin.hit(view.at(q) - view.d * 4, view.d)]
    Q, O = skin.drape(L, view); K = sparse(straighten([Vector(p) for p in Q], closed=closed), closed, S.pick(.0012, .0005, 0)); O = [skin.normal(p) for p in K]
    prof = [(math.cos(a) * r, math.sin(a) * r * flat) for a in np.linspace(0, TAU, n or S.pick(3, 4, 8), endpoint=False)]
    return sweep([(p + o * lift)[:] for p, o in zip(K, O)], prof, slot, col, closed=closed, up=[o[:] for o in O], **{'smooth': 80, 'name': 'seals', **kw})


# ------------------------------------------------------------------------------------------------ where things are

DOORLINE = [(.838, .90), (.842, .80), (.850, .62), (.851, .42), (.8475, .285)]                          # (z, y): the door's front edge
DOORREAR = [(-.292, .27), (-.306, .31), (-.336, .43), (-.383, .595), (-.427, .738), (-.447, .80), (-.470, .90)]  # and its rear one
SIDEBLADE = [(-.308, .309), (-.336, .43), (-.383, .595), (-.4255, .730), (-.60, .7325), (-.845, .722), (-.915, .695), (-.905, .62), (-.853, .50), (-.782, .395), (-.690, .335), (-.60, .319)]
GLASSLINE = [(.735, .8565), (.60, .940), (.44, 1.022), (.27, 1.090), (.08, 1.128), (-.14, 1.138), (-.34, 1.122), (-.502, 1.088), (-.468, .8785), (-.20, .8705), (.20, .8645), (.50, .8595)]
UPBLADE = [(-.5125, 1.086), (-.4785, .8855), (-.72, .8955), (-.930, .9035), (-.945, .930), (-.880, .990), (-.72, 1.042)]
FENDERLINE, TAILLINE = .605, .634


def hoodline(): return spline([(.6005, 2.02), (.625, 1.90), (.662, 1.70), (.700, 1.48), (.735, 1.28), (.768, 1.10), (.784, .985), (.787, .90)], 6)


def screen(x, off=0.0):
    """The lower edge of the windscreen, seen from above; off: how far behind the hood's edge."""
    return ZC[SCREEN] - (ZC[SCREEN] - ZS[SCREEN]) * (x / .878) ** 2 - off


def windscreen(d=0.0):
    low = [(x, screen(x, .058)) for x in np.linspace(-.05, .645, 12)]; side = [(.6815, .895), (.668, .84), (.640, .72), (.612, .60), (.585, .48), (.563, .385)]
    top = [(.535, .350), (.40, .392), (.25, .424), (.10, .439), (-.05, .441)]
    L = np.array(low + side + top); L = dense(rounded(L, [0] + [.05] * (len(L) - 2) + [0], 4), .02, True)
    return grow(L, d) if d else L


# ------------------------------------------------------------------------------------------------ the left half

def build(s, c):
    k = Cuts(s)
    for z in (S.AXF, S.AXR): A = arcs(S.ARCH, z, n=S.pick(32, 64, 96)); k.take(A + [(A[-1][0], .05), (A[0][0], .05)], SV, where=lambda q: q.x > .6, facing=-2, r=.0012, d=.034, wall='paint', wallcol=P, lift=.0024, inward=(-1, 0, 0), name='archlip')
    # ---- shut lines
    door = bend(spline(DOORLINE, 5).tolist() + [(.8435, .2325), (.30, .2350), (-.10, .2375), (-.2795, .2395)] + spline(DOORREAR, 5).tolist(), [0] * (5 * len(DOORLINE) - 5) + [.036, .2, .2, .042] + [0] * (5 * len(DOORREAR) - 5)).tolist()
    k.line(door, SV); hole = on(SV, SIDEBLADE, [.004, .3, .3, .008, .3, .10, .05, .10, .2, .15, .10, .2])
    k.take(grow(hole, .0034), SV, r=.003, d=.020, name='bladehole')
    k.line([(1.80, FENDERLINE + .004), (1.56, FENDERLINE)], SV); k.line([(1.0, FENDERLINE), (.848, FENDERLINE)], SV)
    k.line([(-1.62, TAILLINE), (-1.80, TAILLINE + .008), (-1.935, TAILLINE + .013)], SV)
    k.line(hoodline(), TV, where=lambda q: q.y > .585); k.line(spline([(-.05, .6262), (.12, .6255), (.30, .6215), (.44, .6135), (.560, .6005), (.592, .5945)], 6), FV)
    cowl = lambda co: dict(r=.004, d=.020, wall='paint', wallcol=P, name='hoodedge') if abs(co.x) < .755 and .93 < co.z < 1.5 and co.y < .87 else None
    k.fold(extra=cowl)
    seals(s, door)
    glasshouse(s, c)
    blade(s, hole)
    handle(s)
    markers(s)
    mirror(s)
    sill(s)
    for z in (S.AXF, S.AXR): archband(s, z); archfeet(s, z); liner(s, z)
    under(s)


def archband(s, z):
    """The thin flat lip round the arch: twelve millimetres wide, standing a little proud, with crisp edges."""
    A = np.linspace(-.505, PI + .505, S.pick(20, 44, 150)); R, N_ = [], []
    for r_, h, e in ((0, .0024, 0), (.0112, .0024, 0), (.0119, .0021, .7), (.0122, .0010, 1), (.0124, -.0008, 1)):
        for a in A:
            q = (S.WR + (S.ARCH + r_) * math.sin(a), z + (S.ARCH + r_) * math.cos(a)); p = s.hit((3, *q), (-1, 0, 0)) or s.near((.93, *q)); n = s.normal(p); o = Vector((0, math.sin(a), math.cos(a))); o = (o - n * o.dot(n)).normalized()
            R.append((p + n * h)[:]); N_.append((n * (1 - e) + o * e).normalized()[:])
    m = len(A); F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(4) for j in range(m - 1)]; V = np.array(R)
    if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][3]] - V[F[0][0]])[0] < 0: F = [f[::-1] for f in F]
    Part(V, F, 'paint', P, N=np.array(N_), name='archlip')


def archfeet(s, z):
    """Black corner guards where the arch ends below: they cap the folded edge, the liner's end and the body's underside."""
    for d in (-1, 1):
        rows = []; k = S.pick(5, 9, 22)
        e = [(y, S.ARCH * math.sqrt(max(0, 1 - ((y - S.WR) / S.ARCH) ** 2))) for y in np.linspace(.168, .124, k)]
        for o, h in ((-.0016, -.030), (-.0016, .0022), (-.0006, .0034), (.0135, .0034), (.0148, .0026), (.0150, -.0012)):
            row = []
            for y, r_ in e:
                q = z + d * (r_ + o); p = s.hit((3, y, q), (-1, 0, 0)) or s.near((.93, y, q)); n = s.normal(p); n = Vector((n.x, n.y, 0)).normalized(); row.append((p + (n * h if h > -.02 else Vector((h, 0, 0))))[:])
            q = z + d * (e[-1][1] + o); low = [row[-1][0] - t for t in (.006, .022, .050)]; y0 = row[-1][1]
            for i, x in enumerate(low): row.append((x, y0 - (.0110, .0175, .0190)[i] + (.012 if h < 0 else 0), q))
            rows.append(row)
        g = grid(np.array(rows), 'trim', 0x0d0e11, name='archfoot', smooth=40)
        if sum(np.dot(np.cross(g.V[f[1]] - g.V[f[0]], g.V[f[2]] - g.V[f[0]]), (1, -.4, 0)) for f in g.F) < 0: g.F = [f[::-1] for f in g.F]


def seals(s, door):
    """Rubber at the bottom of the gaps."""
    for pts, view, r in ((door, SV, .0055), ([q for q in hoodline() if q[1] < 1.985], TV, .0055), ([(1.80, FENDERLINE + .004), (1.56, FENDERLINE)], SV, .004), ([(1.0, FENDERLINE), (.848, FENDERLINE)], SV, .004),
                         ([(-1.62, TAILLINE), (-1.80, TAILLINE + .008), (-1.94, TAILLINE + .013)], SV, .004), (spline([(0, .6262), (.12, .6255), (.30, .6215), (.44, .6135), (.560, .6005), (.585, .596)], 6), FV, .005)):
        bead(s, dense(pts, .03), view, r, lift=-.0135, closed=False, col=0x08090b)


def glasshouse(s, c):
    shell = dict(group='shell'); k = Cuts(c)
    # ---- the windscreen: glass, its black printed border with a fade of dots, the rubber round it; the scuttle in front of it
    W = windscreen(); inner = grow(W, -.030); inner = inner[(inner[:, 0] > -.03)]; inner = np.concatenate([inner, [(-.05, inner[-1][1]), (-.05, inner[0][1])]])
    i = next(i for i, q in enumerate(inner) if q[0] < .118 and .3 < q[1] < .6); top = inner[i][1]  # wider round the sensors behind the mirror
    bay = rounded([(.150, top - .004), (.112, top - .001), (.074, top + .068), (-.05, top + .068)], [0, .018, .016, 0], 5); inner = np.concatenate([inner[:i], bay[1:], inner[-1:]])
    c.cut(inner, TV, keep=True); g = k.take(W, TV, r=.0015, d=.012, **shell, name='screenedge')
    pane = [inside(inner, TV.uv(sum((g[0][i] for i in f), Vector()) / len(f))) for f in g[1]]
    c.patch((g[0], [f for f, k_ in zip(g[1], pane) if k_]), 'glass', 0x5f6a78, -.0022, name='windscreen', **shell)
    c.patch((g[0], [f for f, k_ in zip(g[1], pane) if not k_]), 'gloss', 0x050608, -.0022, name='frit', **shell)
    bead(c, [q for q in W if q[0] > -.02], TV, .0032, lift=-.0012, closed=False, **shell)
    if S.LEVEL == 2:
        for n, (off, size) in enumerate(((-.0335, .0021), (-.0385, .0016), (-.0430, .0011))):
            D = dense([q for q in grow(W, off) if q[0] > (.122 if .3 < q[1] < .6 else 0)], .0072); D = D + (D[1] - D[0]) * (.5 if n == 1 else 0)
            D = np.concatenate([D, dense(grow(np.concatenate([bay[1:], [(-.05, .3), (.3, .3)]]), .0035 - off - .0335)[1:len(bay) - 1], .0072)]); D = D[D[:, 0] > 0]
            V, F = [], []
            for q in D:
                p = c.hit((q[0], 3, q[1]), (0, -1, 0))
                if p is None: continue
                no = c.normal(p); a = no.cross(Vector((1, 0, 0))).normalized(); b = no.cross(a); i = len(V); p = p - no * .0016
                V += [(p + a * size * math.cos(h) + b * size * math.sin(h))[:] for h in np.arange(6) * TAU / 6]; F.append(tuple(range(i, i + 6)))
            q = Part(V, F, 'gloss', 0x050608, name='fritdots', **shell)
            if np.cross(q.V[1] - q.V[0], q.V[2] - q.V[0])[1] < 0: q.F = [f[::-1] for f in q.F]
    # ---- side glass: one opening; door glass, black post, quarter glass
    G = on(SV, GLASSLINE, [.006, .2, .2, .2, .3, .3, .2, .014, .012, .3, .3, .3])
    for z in (-.309, -.336): c.split((0, 0, z), (0, .10, 1), where=lambda q: q.x > .6 and q.y > .8)
    g = k.take(G, SV, where=lambda q: q.x > .45, r=.0018, d=.012, **shell, name='windowedge')
    post = lambda f: (lambda m: m.z + .10 * m.y)(sum((g[0][i] for i in f), Vector()) / len(f))
    pick_ = lambda a, b: (g[0], [f for f in g[1] if a < post(f) < b])
    c.patch(pick_(-.309, 9), 'glass', 0x4c5663, -.0045, name='doorglass', **shell); c.patch(pick_(-.336, -.309), 'gloss', INK, -.0030, name='post', **shell); c.patch(pick_(-9, -.336), 'glass', 0x3c444f, -.0045, name='quarterglass', **shell)
    bead(c, G, SV, .0030, lift=-.0020, **shell)
    low = [q for q in dense([(.690, .8590), (.60, .8600), (.45, .8620), (.20, .8655), (-.10, .8700), (-.30, .8745), (-.455, .8800)], .03)]  # the seal the glass slides down behind
    Q = sparse(c.drape(low, SV)[0], False, S.pick(.0012, .0005, 0)); O = [c.normal(p) for p in Q]; sweep([(p + n * .0002)[:] for p, n in zip(Q, O)], rounded([(-.0052, -.004), (.0056, -.004), (.0050, .0014), (.0008, .0026), (-.0044, .0016)], .0008, S.pick(1, 1, 3)), 'gloss', 0x08090b, up=[o[:] for o in O], name='waistseal', **shell)
    # ---- the roof: one gloss black panel between two channels
    R = on(TV, [(-.05, .4305), (.10, .4285), (.25, .4135), (.40, .3815), (.523, .3435), (.533, .22), (.5235, .05), (.519, -.14), (.517, -.37), (.516, -.503), (.25, -.511), (-.05, -.513)], [0, .1, .1, .1, .012, .1, .1, .1, .1, .008, .2, 0])
    g = c.cut(R, TV); k.take(grow(R, .0062), TV, r=.0022, d=.012, **shell, name='roofedge')
    panel(g, c, 'gloss', 0x0a0b0d, 0, r=.0022, d=.010, name='roof', **shell)
    bead(c, [q for q in grow(R, .0031) if q[0] > -.02], TV, .0036, lift=-.0062, closed=False, **shell)
    # ---- engine cover: its shut line, just inside the edge of the buttress
    F = [(x, screen(x, -.03)) for x in np.linspace(-.05, .735, 14)] + [(.752, screen(.752, .0))] + [(.722, screen(.722, .040)), (.690, screen(.690, .052))] + [(x, screen(x, .0575)) for x in np.linspace(.645, -.05, 14)]
    cowl = k.take(dense(F, .02, True), TV, facing=.02, r=.0016, d=.015, name='scuttleedge')
    U = on(SV, UPBLADE, [.004, .006, .3, .012, .02, .2, .3]); up = c.cut(U, SV, where=lambda q: q.x > .4); k.take(grow(U, .0036), SV, where=lambda q: q.x > .4, r=.0018, d=.012, name='upbladehole')
    bead(c, grow(U, .0018), SV, .0040, lift=-.0105, col=0x08090b)
    lid = [(-.05, -.5365), (.46, -.5365), (.525, -.5385), (.5355, -.552), (.5365, -1.0), (.5375, -1.5), (.5395, -1.735), (.531, -1.780), (.50, -1.791), (.25, -1.822), (-.05, -1.833)]
    k.line(rounded(lid, [0, .02, .008, .01, .2, .2, .03, .01, .05, .1, 0], 4).tolist(), TV, name='lidgap')
    # ---- where the door and the rear fender part, over the window sill and up behind the glass
    k.line([(-.4545, .852), (-.4735, .885)], SV, where=lambda q: q.x > .6); k.line([(-.506, 1.080), (-.5135, 1.115), (-.520, 1.20)], SV)
    k.fold()
    # ---- the scuttle: a sunken black panel under the hood's edge, slotted for the cabin's air
    if len(cowl[1]):
        lift = lambda v: -.0040 - .0125 * float(ease((v.z - screen(v.x, .056)) / .055))
        c_, nn = cowl[0], [c.normal(v) for v in cowl[0]]
        Part([(v + n * lift(v))[:] for v, n in zip(c_, nn)], cowl[1], 'trim', 0x0b0c0e, name='scuttle')
    for x in np.arange(.022, .655, S.pick(9, .030, .0105)):
        a, b = [c.hit((x, 3, screen(x, o)), (0, -1, 0)) for o in (.014, .046)]
        if a is None or b is None or (S.LEVEL == 2 and .285 < x < .315): continue
        n = c.normal(a); box((0, 0, 0), (.0052, .0052, .031), 'trim', 0x15161a, r=.0012 if S.LEVEL == 2 else 0, seg=1, M=frame((a + b) / 2 - n * .0098, (1, 0, 0), n), name='scuttle')
    # ---- the upper blade behind the quarter glass (made in middle(), because only the right one has the fuel flap)
    KEEP['up'] = up


KEEP = {}


def blade(s, L):
    """The side blade: it carries the rear fender's surface on over the hollow of the door, and air goes in behind its front edge."""
    ys = np.linspace(.29, .75, 14); X0 = pchip(ys, [s.hit((3, y, -.925), (-1, 0, 0)).x for y in ys])

    def x(z, y, d=0.0):
        k = s.hit((3, y, z), (-1, 0, 0)); u = max(0.0, (z + .925) / .5); f = float(X0(y)) - .017 * u ** 1.7
        w = float(ease((-.74 - z) / .16)); t = float(ease((y - .690) / .042))  # flush behind and along the top
        w = max(w, t); return ((k.x if k else f) * w + f * (1 - w)) - d, y, z
    U, W = np.linspace(-.965, -.27, S.pick(12, 24, 44)), np.linspace(.28, .765, S.pick(8, 18, 32))
    B = sheet(x, U, W); O = grow(L, -.0004); piece = B.cut(O, SV)
    panel(piece, B, 'carbon', CARBON, r=.0035, d=.007, name='sideblade')
    q = Skin.patch(B, piece, 'gloss', 0x0b0c0e, -.0095, name='sideblade'); q.F = [f[::-1] for f in q.F]; q.N = -q.N
    # ---- the duct behind it: walls, a mesh standing across the opening, two stays, the cooler at its end
    zr = pchip(*zip(*[(y, z) for z, y in DOORREAR])); hx = lambda y: s.hit((3, y, float(zr(y)) + .012), (-1, 0, 0)).x
    y0, y1 = .322, .7265; V = np.linspace(y0, y1, S.pick(4, 8, 14)); D = np.array([0, .03, .09, .18, .30, .42])
    IN = np.array([[(hx(y) - .0215 - .135 * float(ease((d + .02) / .34)), y + (.5 * (y0 + y1) - y) * .20 * d / .42, float(zr(y)) - .004 - d) for y in V] for d in D])
    grid(IN, 'trim', 0x0a0b0d, flip=False, name='duct')
    OUT = np.array([[(x(max(-.90, float(zr(y)) - .012 - d), y)[0] - .013 - .05 * d, y, float(zr(y)) - .012 - d) for y in V] for d in D])
    for a, flip in ((0, True), (-1, False)): grid(np.stack([IN[:, a], (IN[:, a] + OUT[:, a]) / 2, OUT[:, a]]), 'trim', 0x0a0b0d, flip=flip, name='duct')
    grid(np.stack([IN[-1], (IN[-1] + OUT[-1]) / 2, OUT[-1]]), 'trim', 0x050607, name='duct')
    for q in [q for q in Part.all[-4:]]:  # walls are seen from inside the duct
        mid = np.array([.88, .53, float(zr(.53)) - .16]); s_ = sum(np.dot(np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]]), mid - q.V[f[0]]) for f in q.F)
        if s_ < 0: q.F = [f[::-1] for f in q.F]

    def put(q, d):  # q: 0..1 across the opening, height
        a = Vector((hx(q[1]) - .030, q[1], float(zr(q[1])) - .030)); b = Vector(x(float(zr(q[1])) - .135, q[1], .013)); p = a + (b - a) * q[0]; return p + (b - a).cross(Vector((0, 1, 0))).normalized() * -d
    if S.LEVEL:  # the cooler behind it, slanting across the duct: tubes and fins
        A_, B_ = (lambda y: np.array([hx(y) - .150, y, float(zr(y)) - .235])), (lambda y: np.array([min(hx(y) + .028, x(float(zr(y)) - .300, y)[0] - .032), y, float(zr(y)) - .300]))
        for i, y in enumerate(np.linspace(y0 + .02, y1 - .03, S.pick(2, 9, 22))):
            tube([A_(y), (A_(y) + B_(y)) / 2, B_(y)], .0042, 'metal', 0x2c2f35, n=S.pick(4, 4, 6), name='cooler')
        for u in np.linspace(.03, .97, S.pick(2, 14, 64)):
            q = np.array([A_(y) * (1 - u) + B_(y) * u for y in np.linspace(y0 + .012, y1 - .022, 4)]); e = np.array([-.010, 0, .026]); V_ = np.concatenate([q - e * .3, q + e * .5])
            Part(V_, [(j, j + 1, j + 5, j + 4) for j in range(3)] + [(j + 4, j + 5, j + 1, j) for j in range(3)], 'metal', 0x24272c, name='cooler', smooth=5)
    w = .118; O = [(-.02, y0 + .004), (1.02 * w, y0 + .004), (1.02 * w, y1 - .004), (-.02, y1 - .004)]
    comb(O, S.pick(.034, .018, .0088), S.pick(.0036, .0030, .0020), lambda q, d: put((q[0] / w, q[1]), d), 'gloss', 0x111216, thick=.0055, name='ductmesh')
    for y in (.455, .595):
        p = [put((u, y), -.004)[:] for u in np.linspace(-.05, .97, 6)]; sweep(p, rounded([(-.010, -.0022), (.010, -.0022), (.010, .0022), (-.010, .0022)], .0018, 2), 'gloss', 0x0d0e11, up=(0, 1, 0), name='ductstay')


def handle(s):
    """A pull handle let in flush under the door's line, a hollow for the fingers behind it, and the lock."""
    L = on(SV, [(-.146, .6885), (-.150, .6680), (-.170, .6590), (-.338, .6455), (-.3515, .6530), (-.3510, .6795)], [.004, .008, .012, .010, .006, .004], .02)
    piece, _ = s.hole(L, SV, .024, 'paint', P, roll=.0022, name='handle')
    s.patch(piece, 'trim', 0x0a0b0d, -.0235, name='handle')
    H = on(SV, [(-.1475, .6872), (-.1512, .6745), (-.174, .6695), (-.335, .6565), (-.3495, .6605), (-.3495, .6783)], [.003, .005, .010, .008, .004, .003], .02)
    q = loose(piece, s); V, F = q.cut(H, SV)
    if len(F): panel((V, F), s, 'paint', P, .0006, r=.0018, d=.0085, name='handle')
    p = Vector(s.hit((3, .6655, -.3715), (-1, 0, 0))); M = stand(p, s.normal(p))
    k = S.pick(10, 16, 32); lathe([(.0068, -.002), (.0068, .0006), (.0060, .0012), (.0056, .0004), (0, .0004)], k, 'metal', S.TITAN, M, name='lock')
    if S.LEVEL: box((0, 0, .0006), (.0012, .0062, .0006), 'trim', INK, r=0, M=M, name='lock')


def markers(s):
    """Side marker lamps: amber in front, red behind, with their prisms under a clear cover."""
    for L, col, deep in (([(1.768, .4985), (1.681, .4915), (1.674, .4755), (1.761, .4815)], 0xff8a18, 0xc04a00), ([(-1.763, .5045), (-1.850, .5105), (-1.857, .4945), (-1.770, .4885)], 0xff2418, 0x90000c)):
        O = on(SV, L, .005, .02); piece, _ = s.hole(O, SV, .010, 'gloss', INK, roll=.0014, name='marker')
        s.patch(piece, 'trim', deep, -.0080, name='marker'); s.patch(piece, 'lens', col, -.0008, name='marker')
        if S.LEVEL:
            a, b = np.array(L[0]), np.array(L[1]); h = np.array(L[3]) - a
            for u in np.linspace(.05, .95, S.pick(4, 9, 22)):
                e = [s.hit((3, q[1], q[0]), (-1, 0, 0)) for q in (a + (b - a) * u + h * .16, a + (b - a) * u + h * .84)]; n = s.normal(e[0])
                sweep([(p - n * .0052)[:] for p in e], [(-.0016, -.002), (.0016, -.002), (0, .0016)], 'tail' if col == 0xff2418 else 'head', deep if S.LEVEL < 2 else (0x7a1206 if col == 0xff2418 else 0x8a3c04), up=n[:], name='marker')


def liner(s, z):
    """The wheel house: a ribbed plastic liner that takes over from the arch's folded edge, with its screws, and the inner wall."""
    A = np.linspace(-.655, PI + .655, S.pick(18, 36, 210)); m = S.pick(3, 5, 22)
    top = lambda x, y, q: min(y, (s.hit((x, 4, q), (0, -1, 0)) or Vector((0, 9, 0))).y - .014)
    rows = []
    for a in A:
        y, q = S.WR + S.ARCH * math.sin(a), z + S.ARCH * math.cos(a); e = s.hit((3, max(.13, y), q), (-1, 0, 0)); x0 = (e.x if e else .95) - .030
        h = float(ease((abs(((a / .131) % 1) - .5) - .16) / .10)) if S.LEVEL == 2 else 0  # ribs across, every seven and a half degrees
        row = []
        for u in np.linspace(0, 1, m):
            g = float(ease((abs(((u * 5) % 1) - .5) - .36) / .08)) if S.LEVEL == 2 else 0
            r_ = S.ARCH + .0055 + (.0045 * h * float(ease(u / .10)) * float(ease((1 - u) / .10))) * (1 - g) + .012 * float(ease(u / .3)); X = x0 + (.585 - x0) * u
            yy = S.WR + r_ * math.sin(a); row.append((X, max(.112, top(X, yy, z + r_ * math.cos(a)) if yy > .60 else yy), z + r_ * math.cos(a)))
        rows.append(row)
    g = grid(np.array(rows), 'trim', 0x0c0d10, name='liner', smooth=50)
    mid = np.array([.75, S.WR, z]); s_ = sum(np.dot(np.cross(g.V[f[1]] - g.V[f[0]], g.V[f[2]] - g.V[f[0]]), mid - g.V[f[0]]) for f in g.F)
    if s_ < 0: g.F = [f[::-1] for f in g.F]
    # inner wall, dished, with rubber-lipped openings where the shaft, the steering, the arms and the damper pass (see r8_wheels.still)
    k = S.pick(16, 28, 72); W = []
    for r_, x in ((S.ARCH + .0195, .5865), (S.ARCH - .01, .5835), (.30, .580), (.275, .566), (.12, .566), (.001, .566)):
        W.append([(lambda q: (x if q == r_ else .5865, S.WR + q * math.sin(a), z + q * math.cos(a)))(min(r_, (S.WR - .112) / max(1e-6, -math.sin(a)))) for a in np.linspace(0, TAU, k, endpoint=False)])
    w = grid(np.array(W), 'trim', 0x090a0c, wrap=True, name='liner'); Part.all.remove(w)
    if sum(np.cross(w.V[f[1]] - w.V[f[0]], w.V[f[2]] - w.V[f[0]])[0] for f in w.F) < 0: w.F = [f[::-1] for f in w.F]
    wall = Skin.__new__(Skin); wall.bm, wall.tag = bmesh.new(), None; vs = [wall.bm.verts.new(v) for v in w.V]
    for f in w.F: wall.bm.faces.new([vs[i] for i in f])
    wall.bm.normal_update(); wall.ref = wall.bm.copy(); wall.ref.verts.ensure_lookup_table(); wall.ref.faces.ensure_lookup_table(); wall.ref.normal_update(); wall.tree = BVHTree.FromBMesh(wall.ref)
    g = 1 if z > 0 else -1; ring = lambda y, dz, r_: [(z + g * dz + r_ * math.cos(a), y + r_ * math.sin(a)) for a in np.linspace(0, TAU, S.pick(8, 12, 36), endpoint=False)]
    slot = lambda y0, y1, d0, d1, r_: rounded([(z + g * a, b) for a, b in ((d0, y0), (d1, y0), (d1, y1), (d0, y1))][::g], r_, S.pick(1, 2, 6))
    for O in (ring(.350, 0, .038), ring(.305, -.094, .031), slot(.182, .226, -.122, -.056, .018), slot(.182, .226, .062, .128, .018), slot(.448, .606, -.032, .094, .030), slot(.478, .546, -.122, -.044, .022)):
        wall.cut(O, SV, facing=-2)
        if S.LEVEL: bead(wall, O, SV, .0046, lift=.0012, n=S.pick(3, 4, 10), name='liner')
    wall.part('trim', 0x090a0c, name='liner')
    b = lathe([(.33, .470), (0, .470)], S.pick(8, 16, 32), 'trim', 0x040405, Matrix.Translation((0, S.WR, z)) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))), name='liner'); b.V[:, 1] = np.maximum(b.V[:, 1], .114)
    if sum(np.cross(b.V[f[1]] - b.V[f[0]], b.V[f[2]] - b.V[f[0]])[0] for f in b.F) < 0: b.F = [f[::-1] for f in b.F]
    for q, d in ((z - S.ARCH * math.cos(.62), -1), (z + S.ARCH * math.cos(.62), 1)):  # what closes the body's section below the liner's ends
        X = lambda y: (s.hit((3, y, q + d * .020), (-1, 0, 0)) or Vector((.93, 0, 0))).x - .0035
        O = [(.560, .1045), (X(.130) - .052, .1045), (X(.130) - .018, .1090), (X(.130), .130), (X(.150), .150), (X(.164), .164), (.560, .164)]
        plate(rounded(O, [.004, .02, .02, .01, 0, .004, .004], 4) if d > 0 else [(-a, b) for a, b in rounded(O, [.004, .02, .02, .01, 0, .004, .004], 4)][::-1], .010, 'trim', 0x0d0e11, frame((0, 0, q + d * .0125), (d, 0, 0), (0, 1, 0)), r=.0012 if S.LEVEL == 2 else 0, seg=1, name='liner')
    if S.LEVEL == 2:
        for a in np.linspace(-.42, PI + .42, 13):
            for f in (.12, .86):
                e = s.hit((3, max(.13, S.WR + S.ARCH * math.sin(a)), z + S.ARCH * math.cos(a)), (-1, 0, 0)); X = (e.x - .030) * (1 - f) + .585 * f; r_ = S.ARCH + .0035 + .012 * float(ease(f / .3)); d = Vector((0, -math.sin(a), -math.cos(a)))
                p = Vector((X, S.WR, z)) - d * r_; p.y = min(p.y, top(p.x, p.y, p.z))
                if p.y > .13: screw(frame(p, (1, 0, 0), d.cross(Vector((1, 0, 0)))), .0062, 'trim', 0x1b1d21)


def screw(M, r, slot='metal', col=S.STEEL, washer=True):
    """A flanged Torx screw, standing on the plane z = 0 of M."""
    if washer: lathe([(r * 1.5, 0), (r * 1.5, .0008), (r * 1.35, .0012), (r * .9, .0014)], 14, slot, col, M, name='screws')
    lathe([(r * .9, .0010), (r * .9, .0026), (r * .72, .0036), (r * .42, .0036)], 12, slot, col, M, name='screws')
    lathe([(r * .42, .0036), (r * .40, .0016), (0, .0016)], 12, slot, 0x0c0d0f, M, shape=lambda a: 1 + .16 * math.cos(6 * a), name='screws')


def sill(s):
    """The carbon strip along the bottom, its raised fin in front of the rear wheel, a red line, and the jacking pads below."""
    n = S.pick(10, 24, 56); Z = np.concatenate([[.947, .944, .936, .923], np.linspace(.897, -.992, n), [-1.018, -1.031, -1.039, -1.042]]); xs = pchip([-1.05, -.95, -.6, 0, .6, .86, .95], [.984, .989, .987, .980, .980, .984, .978])
    sk = lambda z, y: (s.hit((3, y, z), (-1, 0, 0)) or Vector((.945, 0, 0))).x
    ytop = pchip([-1.04, -.985, -.90, -.34, -.24, .945], [.132, .150, .209, .194, .133, .131])
    rows = []
    for z in Z:
        xo, yt = float(xs(z)), float(ytop(z)); f = (yt - .131) / .07; xi = sk(z, max(.14, yt)); e = min(1.0, (.947 - z) / .05, (z + 1.042) / .05); e = math.sqrt(max(0.0, 1 - (1 - max(0.0, e)) ** 2)); xo = xi - .006 + (xo - xi + .006) * e
        row = [(xi - .10, .1035, z), (xo - .022, .1035, z), (xo - .0022, .1055, z), (xo, .1080, z), (xo, .1145, z), (xo - .0022, .1170, z), (xo - .010, .1200 + .002 * f, z), (xo - .013 - .003 * f, .124 + .012 * f, z), (xi + .0105 + .0015 * f, yt - .007, z), (xi + .0085, yt - .0014, z), (xi + .0060, yt, z), (xi - .010, yt + .001, z)]
        low = float(T['x12'](z)); body = lambda y: sk(z, y) if y > .152 else low - .055 * (1 - max(0, y - .108) / .044) ** 2 - .001  # the body's own section, down to its fold
        rows.append([(min(a, body(b) - .007 + (a - body(b) + .007) * min(1, 1.6 * e)), b, q) for a, b, q in row])
    q = grid(np.array(rows), 'carbon', CARBON, name='sill', smooth=28); outward(q) if False else None
    s_ = sum(np.dot(np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]]), q.V[f[0]] - np.array([.90, .16, q.V[f[0]][2]])) for f in q.F)
    if s_ < 0: q.F = [f[::-1] for f in q.F]
    P_ = [r[3] for r in rows[4:-4]]; sweep([(p[0] - .0002, p[1] + .0031, p[2]) for p in P_], rounded([(-.0013, -.0012), (.0013, -.0012), (.0013, .0008), (-.0013, .0008)], .0004, 1), 'gloss', 0xc01a24, up=(1, 0, 0), name='sill')
    for z in (.70, -.74):
        box((.800, .1015, z), (.070, .012, .110), 'soft', 0x111215, r=.004, seg=S.pick(1, 1, 3), name='jack')
        for i in range(S.pick(0, 3, 7)): box((.800, .0950, z - .045 + i * (.09 / max(1, S.pick(0, 3, 7) - 1))), (.058, .0034, .006), 'soft', 0x16171b, r=.0010, seg=1, name='jack')


def under(s):
    """The floor: smooth panels with pressed ribs, their screws, ducts that feed the brakes and the gearbox."""
    y = .1085; F = frame((0, y, 0), (1, 0, 0), (0, 0, 1))  # the board's front looks down
    zf = lambda x: 2.150 - .34 * (x / .87) ** 2.3 - .03
    nose = [(0, zf(0))] + [(x, zf(x)) for x in np.linspace(.12, .80, 8)] + [(.845, 1.80), (.845, 1.690), (0, 1.690)]
    duct = [(0, .10), (.012, .10), (.020, .06), (.030, .02), (.042, -.02), (.042, -.045), (0, -.045)]; naca = lambda x, z, k=1.0: [(x + a * k, z + b * k) for a, b in duct] + [(x - a * k, z + b * k) for a, b in duct[::-1] if a > 0]
    boards = [(nose, []), ([(0, 1.684), (.560, 1.684), (.560, .930), (0, .930)], [naca(.33, 1.34, 1.3)]), ([(0, .924), (.900, .924), (.905, .30), (.905, -.035), (0, -.035)], [naca(.62, .55, 1.2)]),
              ([(0, -.041), (.905, -.041), (.905, -.60), (.895, -.985), (0, -.985)], [naca(.60, -.52, 1.5), naca(.25, -.52, 1.5)]), ([(0, -.991), (.560, -.991), (.560, -1.720), (0, -1.720)], [])]
    for L, holes in boards:
        O = rounded(L, .012, 3); O[:, 0] = np.maximum(O[:, 0], 0)
        plate([(a, b) for a, b in O], .004, 'trim', 0x0c0d10, F, r=.0012 if S.LEVEL == 2 else 0, seg=1, holes=holes if S.LEVEL else (), name='floor')
        if not S.LEVEL: continue
        x1, z0, z1 = max(a for a, _ in L), min(b for _, b in L), max(b for _, b in L)
        for h in holes:
            cx = (min(a for a, _ in h) + max(a for a, _ in h)) / 2; b0, b1 = min(b for _, b in h), max(b for _, b in h); w = max(a for a, _ in h) - cx
            R = [[(cx + u * w * 1.05, y + .004 + .040 * float(ease((b1 - z) / (b1 - b0))), z) for u in (-1, -.5, 0, .5, 1)] for z in np.linspace(b1, b0, 7)]; g = grid(np.array(R), 'trim', 0x08090b, name='floor')
            if np.cross(g.V[g.F[0][1]] - g.V[g.F[0][0]], g.V[g.F[0][2]] - g.V[g.F[0][0]])[1] > 0: g.F = [f[::-1] for f in g.F]
        # pressed ribs, stopping short of the ducts and the wheels
        for x in np.arange(.075, x1 - .05, S.pick(1, .15, .075)):
            a, b = z0 + .045, min(z1, zf(x) if z1 > 1.7 else 9) - .045; cuts = sorted([(min(q for _, q in h) - .03, max(q for _, q in h) + .03) for h in holes if abs(x - (min(p for p, _ in h) + max(p for p, _ in h)) / 2) < .085])
            spans, e = [], a
            for u, v in cuts: spans.append((e, u)); e = v
            for u, v in spans + [(e, b)]:
                if v - u > .06: sweep(dense([(x, y, u), (x, y - .0032, u + .012), (x, y - .0032, v - .012), (x, y, v)], .2), [(-.011, 0), (-.006, .0032), (.006, .0032), (.011, 0)], 'trim', 0x0e0f12, up=(0, -1, 0), caps=False, name='ribs')
        if S.LEVEL == 2:
            for x in np.arange(.045, x1, .145):
                for z in (z0 + .018, min(z1, zf(x) if z1 > 1.7 else 9) - .018):
                    if not any(inside(h, (x, z)) for h in holes): screw(frame((x, y - .0001, z), (1, 0, 0), (0, 0, 1)), .0058, 'metal', 0x6a6e76)


def mirror(s):
    """The aerodynamic door mirror: carbon cap, black housing, indicator, framed glass, on a stalk that stands on the door."""
    n = S.pick(16, 28, 84); m = S.pick(5, 7, 20); C = Vector((.960, .8950, .595))
    def outline(a, k=1.0):  # seen from behind, x outwards: high inside, low and round outside
        ca, sa = math.cos(a), math.sin(a); u = np.sign(ca) * abs(ca) ** .72; v = np.sign(sa) * abs(sa) ** .74
        return u * .090 * k, (v * (.0575 - .0110 * u) + .004 * (1 - u) * (1 if sa > 0 else -.2) + .002 * u) * k
    def at(a, h, g=1.0):  # h: 0 the frame of the glass .. 1 the tip in front
        t = max(0.0, 1 - h ** 2.6) ** .46; x, y = outline(a, t * g); return C + Vector((x - .016 * h ** 2, y + .004 * h, -.028 + .142 * h * (1 - .16 * x / .090)))
    A = np.linspace(0, TAU, n, endpoint=False); H = np.concatenate([[0, .015], np.linspace(.06, .9, m - 3), [.965, 1.0]])
    lo, hi = -.18, PI + .20  # the cap spans these angles
    def shell(aa, hh, g, slot, col, wrap, **kw):
        q = grid(np.array([[at(a, h, g)[:] for a in aa] for h in hh]), slot, col, wrap=wrap, name='mirror', **kw)
        v = sum(np.dot(np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]]), q.V[f[0]] - np.array(C + Vector((0, 0, .02)))) for f in q.F)
        if v < 0: q.F = [f[::-1] for f in q.F]
        return q
    shell(A, H, .985, 'gloss', 0x0c0d10, True)
    cap = np.linspace(lo, hi, n); hc = np.linspace(.055, 1.0, m); shell(cap, hc, 1.012, 'carbon', CARBON, False)
    for aa, hh in ((cap, None), (None, (lo, hi))):  # the cap's own thickness
        if hh is None: R = [[at(a, .055, g)[:] for a in aa] for g in (1.012, .985)]; q = grid(np.array(R), 'carbon', CARBON, name='mirror'); q.F = q.F if np.cross(q.V[q.F[n // 2][1]] - q.V[q.F[n // 2][0]], q.V[q.F[n // 2][2]] - q.V[q.F[n // 2][0]])[2] < 0 else [f[::-1] for f in q.F]
        else:
            for a in hh:
                q = grid(np.array([[at(a, h, g)[:] for h in hc] for g in (1.012, .985)]), 'carbon', CARBON, name='mirror')
                if np.mean([np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])[1] for f in q.F]) > 0: q.F = [f[::-1] for f in q.F]
    # indicator: a light strip in the seam between cap and housing, wrapping round the outer end
    I = [at(a, h, 1.004)[:] for a, h in [(lo - .055, .10), (lo - .06, .3), (lo - .065, .5), (lo - .07, .66), (lo - .085, .80), (lo - .13, .90)]]
    sweep(spline(I, S.pick(2, 4, 8)), rounded([(-.0021, -.004), (.0021, -.004), (.0021, .0024), (-.0021, .0024)], .0008, S.pick(1, 1, 3)), 'head', 0xff9a2a, up=(.6, -.2, .4), name='mirror')
    # frame and glass
    z = lambda h: C.z - .028 - h
    R = [[(C.x + outline(a, k)[0], C.y + outline(a, k)[1], z(h)) for a in A] for k, h in ((.985, 0), (.978, .0030), (.955, .0040), (.930, .0030), (.922, -.006))]
    q = grid(np.array(R), 'gloss', 0x0a0b0d, wrap=True, name='mirror'); v = sum(np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])[2] for f in q.F)
    if v > 0: q.F = [f[::-1] for f in q.F]
    g = [[(C.x + outline(a, k)[0], C.y + outline(a, k)[1], z(-.0045 + .0022 * (1 - k * k))) for a in A] for k in np.linspace(.914, .001, S.pick(2, 4, 9))]
    q = grid(np.array(g), 'metal', 0xa9b8c8, wrap=True, name='mirrorglass'); v = sum(np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])[2] for f in q.F)
    if v > 0: q.F = [f[::-1] for f in q.F]
    if S.LEVEL == 2:  # blind spot sign, the seam round the housing
        M = frame((C.x + .062, C.y + .012, z(-.0030)), (-1, 0, 0), (0, 1, 0)); tri_ = [(-.005, -.004), (.005, -.004), (0, .0048)]
        plate(rounded(tri_, .001, 2), .0002, 'glow', 0x5a3206, M, holes=[rounded([(a * .62, b * .62) for a, b in tri_], .0005, 1)], name='mirrorglass')
    # the stalk: a flat strut from the door up into the housing's inner end, in a black foot with a gasket
    foot = s.near((.908, .800, .618)); no = s.normal(foot); t1 = Vector((0, 0, 1)); t1 = (t1 - no * no.dot(t1)).normalized(); t2 = no.cross(t1); k = S.pick(12, 24, 60)
    if t2.x < 0: t2 = -t2
    def oval(a, b, w, tip=.18): return a * math.cos(w) * (1 - tip * math.cos(w) * .5), b * math.sin(w) * (1 - tip * math.cos(w))
    way = spline([foot, foot + no * .014 + Vector((.001, .010, 0)), Vector((.922, .832, .620)), Vector((.930, .852, .624)), Vector((.940, .878, .628))], S.pick(1, 3, 7)); rows = []
    for i, q in enumerate(way):
        u = i / (len(way) - 1); e = float(ease(u / .45)); A_, B_ = .050 - .017 * e, .0235 - .0125 * e; row = []
        for w in np.linspace(0, TAU, k, endpoint=False):
            a, b = oval(A_, B_, w); on_ = foot + t1 * a + t2 * b; flat = Vector(q) + Vector((0, 0, 1)) * a + Vector((.90, .10, 0)).normalized() * b
            row.append((s.near(on_).lerp(flat, float(ease(u / .30))) - no * (.003 if i == 0 else 0))[:])
        rows.append(row)
    outward(grid(np.array(rows), 'gloss', 0x0c0d10, wrap=True, name='mirror'))
    ring = [s.near(foot + t1 * oval(.0512, .0247, w)[0] + t2 * oval(.0512, .0247, w)[1]) for w in np.linspace(0, TAU, k, endpoint=False)]
    sweep([(p + no * .0003)[:] for p in ring], circle(.0019, S.pick(4, 5, 8)), 'soft', RUBBER, closed=True, up=[no[:]] * len(ring), name='mirror')


# ------------------------------------------------------------------------------------------------ what is not the same on both sides

FLAP = (-.735, .962, .047)  # fuel flap in the right upper blade: z, y, radius


def upper_blades(c):
    V, F = KEEP['up']; z, y, r = FLAP; p = Vector(c.hit((3, y, z), (-1, 0, 0))); B = View(-c.normal(p), o=p)  # drawn square to the surface, so that it is round
    ring = [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, TAU, 72, endpoint=False)]
    panel((V, F), c, 'carbon', CARBON, r=.0020, d=.008, name='upperblade')
    with gather() as g:
        q = loose((V, [f for f in F]), c); disc = q.cut(grow(ring, .0018), B); face = loose(disc, c).cut(grow(ring, -.0018), B)
        q.bm.verts.index_update(); rest = ([v.co.copy() for v in q.bm.verts], [[v.index for v in f.verts] for f in q.bm.faces])
        panel(rest, c, 'carbon', CARBON, r=.0016, d=.008, name='upperblade'); panel(face, c, 'metal', 0x6c7078, .0006, r=.0016, d=.006, name='fuelflap')
        M = stand(p, c.normal(p), .0006); k = S.pick(24, 40, 96)
        lathe([(r * .80, -.004), (r * .80, .0012), (r * .77, .0018), (r * .73, .0018), (r * .70, .0010), (r * .70, -.004)], k, 'metal', S.STEEL, M, name='fuelflap')
        if S.LEVEL == 2:
            for a in np.arange(6) * TAU / 6 + .3: screw(M @ Matrix.Translation((r * .86 * math.cos(a), r * .86 * math.sin(a), .0004)), .0026, 'metal', S.STEEL, washer=False)
    g.move(np.diag([-1.0, 1, 1, 1]))
    if S.LEVEL:  # reads the right way round, so it is made on the right side
        p = Vector(c.hit((-3, y, z), (1, 0, 0))); M = stand(p, c.normal(p), .0016)
        text('V10', .021, .0010, 'metal', S.STEEL, M @ Matrix.Translation((0, .0055, 0)), shear=.18, res=2, name='fuelflap'); text('98 RON', .0078, .0008, 'metal', S.STEEL, M @ Matrix.Translation((0, -.0135, 0)), res=2, space=1.15, name='fuelflap')


def wipers(c):
    """Two arms, parked low: spindle, sprung joint, tapered arm, and a jointless blade with its rubber."""
    glass = lambda x, off, h: (lambda p: p + c.normal(p) * h)(Vector(c.hit((x, 3, screen(abs(x), off)), (0, -1, 0))))
    kw = dict(group='shell', name='wipers')
    for px, tip, b0, b1, o1 in ((.560, -.055, .520, -.150, .120), (-.060, -.420, -.115, -.660, .104)):
        hub = glass(px, .034, -.004); n = c.normal(hub - Vector((0, 0, .03))); M = frame(hub, (1, 0, 0), Vector((1, 0, 0)).cross(n) * -1); M = M if (M.to_3x3() @ Vector((0, 0, 1))).dot(n) > 0 else frame(hub, (1, 0, 0), Vector((1, 0, 0)).cross(n))
        k = S.pick(8, 16, 32); lathe([(.0165, -.012), (.0165, .004), (.0150, .0075), (.0125, .0090), (0, .0100)], k, 'trim', 0x0d0e11, M, **kw)
        if S.LEVEL == 2: lathe([(.0070, .0095), (.0070, .0125), (.0060, .0138), (0, .0138)], 6, 'metal', 0x2a2c31, M, smooth=20, **kw)
        A = [hub + n * .006, glass(px + (tip - px) * .16, .050, .0165), glass(px + (tip - px) * .5, o1 * .66, .0205), glass(px + (tip - px) * .85, o1 * .93, .0185), glass(tip, o1, .0145)]
        path = [Vector(p) for p in spline(A, S.pick(2, 5, 12))]; up = [c.normal(p)[:] for p in path]
        sweep([p[:] for p in path], rounded([(-.0085, -.0028), (.0085, -.0028), (.0070, .0030), (-.0070, .0030)], .0016, S.pick(1, 1, 3)), 'trim', 0x0e0f12, up=up, scale=lambda t: (1.25 - .75 * t, 1.15 - .45 * t), **kw)
        if S.LEVEL:  # the joint with its spring
            j = path[len(path) // 5]; w = (path[len(path) // 5 + 1] - j).normalized(); box((0, 0, 0), (.040, .0185, .0105), 'trim', 0x101114, r=.0025, seg=S.pick(1, 1, 3), M=frame(j + Vector(up[0]) * .001, w, Vector(up[0]).cross(w)), **kw)
        if S.LEVEL == 2:
            w = (path[len(path) // 5 + 1] - j).normalized(); e = Vector(up[0]).cross(w).normalized(); L_ = [(j + w * (.014 + .036 * i / 90) + e * .0024 * math.cos(i * .72) + Vector(up[0]) * (-.0062 + .0024 * math.sin(i * .72)))[:] for i in range(91)]
            tube(L_, .0005, 'metal', 0x8a8e96, n=5, **kw)
        # blade: spoiler section on a rubber strip that touches the glass, end caps, the clip in the middle
        off = lambda x: o1 + .013 - .022 * abs((x - tip) / .5) ** 1.5; X_ = np.linspace(b0, b1, S.pick(8, 20, 60))
        for h, prof, slot, col in ((.0100, [(-.0060, -.0030), (.0060, -.0030), (.0052, -.0005), (.0012, .0048), (-.0012, .0048), (-.0052, -.0005)], 'trim', 0x0c0d10), (.0038, [(-.0012, -.0036), (.0012, -.0036), (.0030, .0010), (.0030, .0032), (-.0030, .0032), (-.0030, .0010)], 'soft', 0x08090a)):
            Q = [glass(x, off(x), h) for x in X_]; sweep([p[:] for p in Q], prof, slot, col, up=[c.normal(p)[:] for p in Q], **kw)
        for x in (b0, b1): p = glass(x, off(x), .0085); u = glass(x + .01, off(x + .01), .0085) - p; box((0, 0, 0), (.012, .0135, .0105), 'trim', 0x0e0f12, r=.002, seg=S.pick(1, 1, 2), M=frame(p, u, c.normal(p).cross(u)), **kw)
        p = glass(tip, off(tip), .0135); u = glass(tip + .01, off(tip + .01), .0135) - p; box((0, 0, 0), (.046, .0150, .0120), 'trim', 0x101114, r=.0028, seg=S.pick(1, 1, 3), M=frame(p, u, c.normal(p).cross(u)), **kw)


def middle(s, c):
    upper_blades(c); wipers(c)
    # ---- behind the mirror: the camera's window and the rain sensor
    if S.LEVEL:
        for x, off, r_, col in ((0, .036, .0105, 0x1a2a3e), (.026, .052, .0065, 0x101216), (-.026, .052, .0065, 0x101216)):
            q = .441 + .030 + off; p = Vector(c.hit((x, 3, q), (0, -1, 0))); M = stand(p, c.normal(p), -.0016)
            k = S.pick(8, 16, 36); lathe([(r_ * 1.14, .0001), (r_ * 1.10, .0006), (r_ * 1.02, .0006), (r_, .0002)], k, 'trim', 0x24262b, M, name='sensor', group='shell'); lathe([(r_, .0002), (r_ * .5, .0005), (0, .0006)], k, 'gloss', col, M, name='sensor', group='shell')
    # ---- aerial: a small fin on its gasket
    p = Vector(c.hit((0, 3, -.415), (0, -1, 0))); fw = c.hit((0, 3, -.36), (0, -1, 0)) - p; n = c.normal(p); M = frame(p, (1, 0, 0), fw.normalized()); M = M if (M.to_3x3() @ Vector((0, 0, 1))).y > 0 else frame(p, (-1, 0, 0), fw.normalized())
    m, k = S.pick(5, 8, 18), S.pick(12, 20, 44); R = []
    for h in np.linspace(0, 1, m):
        L_, w = .078 * (1 - h) ** .60 + .004, .0170 * (1 - h) ** 1.5 + .0019 * (1 - h ** 6)
        R.append([(np.sign(math.sin(a)) * abs(math.sin(a)) ** 1.1 * w * (1 - .35 * math.cos(a)), math.cos(a) * L_ - .050 * h ** 1.1, .042 * h) for a in np.linspace(0, TAU, k, endpoint=False)])
    outward(grid(np.array(R), 'gloss', 0x0a0b0d, wrap=True, name='aerial', group='shell').move(M))
    sweep([(M @ Vector((math.sin(a) * .0198 * (1 - .35 * math.cos(a)), math.cos(a) * .0830, -.0002)))[:] for a in np.linspace(0, TAU, k, endpoint=False)], circle(.0018, S.pick(4, 5, 8)), 'soft', RUBBER, closed=True, up=[n[:]] * k, name='aerial', group='shell')
    # ---- V10 on both front fenders
    if S.LEVEL:
        for q in (1, -1):
            p = Vector(s.hit((3 * q, .7020, .985), (-q, 0, 0))); wrap(text('V10', .036, .0024, 'metal', 0x34373d, Matrix.Translation((0, 0, .0010)), bevel=.0005 if S.LEVEL == 2 else 0, shear=.16, space=1.12, res=S.pick(1, 2, 6), name='v10'), s, stand(p, s.normal(p)))


def finish(s, c):
    s.part('paint', P, name='skin')
    c.split((0, 0, -.5245), (0, 0, 1))
    c.part('paint', P, where=lambda f: f.calc_center_median().z > -.5245, name='pillars', group='shell')
    c.part('paint', P, where=lambda f: f.calc_center_median().z <= -.5245, name='buttress')
