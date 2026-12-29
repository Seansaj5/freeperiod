"""What makes a street car a track car: louvres on the front wings, cut-outs and blades round the wheels, fins on the roof, the side stripe."""
from kit.parts import *
from kit.body import SV, SHELL, turned as toward
from kit import body as B

SATIN, CARB, RED, DARKRED = 0x3f3d3b, 0xffffff, 0xc4141c, 0x8a0d14      # black plastic, carbon, the red of the stripes
OUT = (-.62, -.78, 0)                                 # how one looks at the shoulder of the front wing


def flat(o): return ccw(np.array(o, float))


# ---------------------------------------------------------------- blades and cut-outs

def blade(outline, x, thick, r=.012, col=SATIN):
    """An upright black blade beside the body: outline (z, y), its outer face at x."""
    o = rounded(outline, r, S.pick(1, 3, 6)); M = frame((x - thick, 0, 0), (0, 0, -1), (0, 1, 0)); plate(flat([(-z, y) for z, y in o]), thick, 'trim', col, M, r=S.pick(0, .003, .005), seg=S.pick(1, 2, 3), name='side blades')


def ring(a0, a1, z, r, n): return [(z + r * math.cos(a), S.WR + r * math.sin(a)) for a in np.radians(np.linspace(a0, a1, n))]


def wall(s, zs, xs, y0, y1, slot, col, name):
    """The inner side of a cut-out: heights y0..y1, from station to station of z with its own x (one per height)."""
    m = S.pick(4, 9, 24); Y = np.linspace(y0, y1, m); u = np.linspace(0, 1, S.pick(5, 12, 36)); zf, xf = np.interp(u, np.linspace(0, 1, len(zs)), zs), [np.interp(u, np.linspace(0, 1, len(zs)), [q[k] for q in xs]) for k in (0, 1)]
    G = np.array([[(a + (b - a) * (y - y0) / (y1 - y0), y, z) for y in Y] for z, a, b in zip(zf, *xf)]); toward(grid(G, slot, col, name=name, smooth=60), (1, 0, 0))


def sides(s):
    n = S.pick(4, 9, 22); skinx = lambda z, y: s.hit((3, y, z), (-1, 0, 0)).x
    # behind the front wheel: the body steps in and comes out again at the door
    e = lambda y: skinx(.690, max(.12, y)) - .002
    wall(s, [.800, .765, .725, .686], [(.818, .828), (.848, .858), (.879, .889), (e(.13), e(.58))], .100, .600, 'paint', 0xffffff, 'notch'); wall(s, [.965, .880, .840, .800], [(.774, .780), (.780, .786), (.790, .800), (.818, .828)], .100, .600, 'trim', 0x17181b, 'notch')
    ceiling = [(z, x) for z, x in ((.970, .775), (.735, .885))]
    G = np.array([[(x, .5975, z) for x in np.linspace(a, skinx(z, .612) - .003, S.pick(2, 4, 8))] for z, a in zip(np.linspace(.965, .720, S.pick(3, 8, 20)), np.linspace(.770, .880, S.pick(3, 8, 20)))]); toward(grid(G, 'trim', 0x0c0d0f, name='notch'), (0, -1, 0))
    blade([(.900, .508), (.795, .524), (.752, .492), (.712, .360), (.674, .112), (.948, .104)] + ring(217, 160, S.AXF, .404, n), .9385, .030, [.02, .03, .05, .2, .012, .008] + [.001] * n)
    blade([(.878, .470), (.800, .486), (.775, .460), (.738, .340), (.712, .135), (.900, .130)] + ring(211, 166, S.AXF, .436, n), .9120, .070, [.02, .03, .05, .2, .012, .008] + [.001] * n, 0x1a1b1e)   # its deeper inner half
    # behind the rear wheel: a dark outlet that opens to the rear, a blade outside it
    wall(s, [-1.50, -1.62, -1.74, -1.83], [(.800, .800), (.812, .812), (.835, .845), (.846, .872)], .110, .565, 'trim', 0x0c0d0f, 'notch')
    G = np.array([[(x, .5615, z) for x in np.linspace(.79, skinx(z, .575) - .003, S.pick(2, 4, 8))] for z in np.linspace(-1.46, -1.715, S.pick(3, 8, 20))]); toward(grid(G, 'trim', 0x0c0d0f, name='notch'), (0, -1, 0))
    blade([(-1.590, .532), (-1.690, .536), (-1.738, .500), (-1.772, .330), (-1.812, .125), (-1.500, .112)] + ring(216, 157, S.AXR, .404, n), .9400, .034, [.02, .03, .05, .2, .012, .008] + [.001] * n)
    if S.LEVEL:
        for y in (.24, .34, .44): box((.876, y, -1.690 - (.50 - y) * .15), (.052, .006, .050), 'trim', 0x101113, r=.0015, seg=1, name='side blades')   # guide vanes in the outlet
    # in front of the front wheel: a blade that lies on the bumper's corner, with a slot behind its edge
    T = flank(s, 1.58, 1.95, .10, .56); o = Shape([(1.668, .505), (1.742, .506), (1.784, .470), (1.866, .128), (1.590, .128)] + ring(-33, 17, S.AXF, .3955, S.pick(4, 7, 14)), [.010, .025, .04, .010, .006] + [.004] * S.pick(4, 7, 14)); slab(T, o, -.004, .0120, 'trim', SATIN, r=.004, name='side blades')
    q = Shape([(1.690, .440), (1.722, .440), (1.752, .210), (1.690, .210)], .008); panel(T, q, .0124, 'trim', 0x08090a, name='side blades')
    louvres_(s); stripe(s)


# ---------------------------------------------------------------- louvres on top of the front wings

def louvres_(s):
    """Two raised black vanes that run obliquely up and back over the wing, painted ramps that dive under them, a black edge along the wheel that runs out to the rear."""
    V = (-.78, .62, 0); T = Cast(s, OUT, (0, 0, 1), V, .86, 1.50, -.42, .02); v = lambda x, y: -.78 * x + .62 * y
    top, low = v(.800, .848), v(.922, .752); K = -.125 / (top - low); sh = lambda w: K * (np.asarray(w, float) - low)                                     # how far back a point lies for its height
    H = Shape([(1.402, low + .012), (1.410 + sh(low + .060), low + .060), (1.410 + sh(top - .020), top - .022), (1.385 + sh(top), top), (1.178 + sh(top), top), (1.150 + sh(low + .030), low + .024), (1.165, low)], [.020, .2, .030, .020, .008, .012, .020]); opening(s, T, H, depth=.016, slot='trim', col=SATIN, roll=.0030, name='louvre edge')
    L = H.fine(); v0, v1 = low + .006, top - .003; z = [1.416, 1.300, 1.192]; m = S.pick(4, 9, 26)
    def span(u):  # where the hole is open along the oblique line through u
        r = spans(L, (u + float(sh(-1)), -1), (K, 1)); return (r[0][0] / (1 + K * K) - 1 + .001, r[-1][1] / (1 + K * K) - 1 - .001) if r else (v0, v1)
    for a, b in zip(z, z[1:]):  # a painted ramp, flush in front, 40 mm deep where it meets the next vane
        G = []
        for t in np.linspace(0, 1, m): u = a + (b - a) * t; p, q = span(min(1.400, max(1.176, u))); w = np.linspace(p, q, S.pick(4, 8, 20)); G.append(T.at(u + sh(w), w, -.0012 - .046 * float(ease(t)) ** 1.15))
        toward(grid(np.array(G), 'paint', 0xffffff, name='louvres', smooth=60), (.6, .8, 0))
    for u in z[1:]:  # the vane: it stands up in front of the gap and lies down to the rear
        p, q = span(u + .006); W = np.linspace(p - .004, q + .004, S.pick(4, 9, 26)); e = np.minimum(1, np.minimum(np.linspace(0, 1, len(W)), np.linspace(1, 0, len(W))) / .10 + .25)
        rows = [(u + .056, -.050 * e), (u + .054, .004 * e), (u + .047, .0135 * e), (u + .028, .0125 * e), (u - .004, .0035 * e), (u - .012, -.002 * e), (u - .012, -.030 * e)]; G = np.array([T.at(a + sh(W), W, d) for a, d in rows]); toward(grid(G, 'trim', SATIN, name='louvres', smooth=45), (.55, .75, .2))
    panel(T, H.ring(.0005), -.052, 'trim', 0x08090a, step=S.pick(.2, .08, .04), true=False, name='louvres')
    # the black edge between the opening and the wheel, drawn out into a point behind
    E = Shape([(1.424, low + .016), (1.330, low + .003), (1.180, low + .008), (1.095, low + .006), (1.015, v(.931, .704)), (.944, v(.930, .650)), (.952, v(.930, .636)), (1.040, v(.934, .676)), (1.140, v(.930, .722)), (1.300, v(.930, .734)), (1.426, low + .004)], [.004, .06, .03, .06, .08, .003, .003, .08, .08, .06, .006]); slab(T, E, -.003, .0050, 'trim', SATIN, r=.0020, name='louvres')


# ---------------------------------------------------------------- on the roof

def roof(c):
    """Two black fins that steer the hot air of the radiator outwards, away from the engine's intake."""
    T = Cast(c, (0, -1, 0), (1, 0, 0), (0, 0, 1), .30, .62, -.95, -.30); P_ = [(.452, -.392), (.468, -.52), (.474, -.68), (.468, -.835)]
    with gather() as g: finon(T, P_, [.004, .026, .034, .036, .034], .012, 'trim', SATIN, lean=-.10, foot=True, name='roof fins')
    g.set(**SHELL)


# ---------------------------------------------------------------- the stripe

def cutup(q, step):
    """Cut a flat piece into small cells, so that it can follow a curved surface."""
    bm = bmesh.new(); V = [bm.verts.new(v) for v in q.V]
    for f in q.F:
        if len(set(f)) > 2:
            try: bm.faces.new([V[i] for i in f])
            except ValueError: pass
    for a in (0, 1):
        for c in np.arange(math.floor(q.V[:, a].min() / step) + 1, q.V[:, a].max() / step) * step: bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), dist=1e-6, plane_co=(c, 0, 0) if a == 0 else (0, c, 0), plane_no=(1, 0, 0) if a == 0 else (0, 1, 0))
    bm.verts.index_update(); col = q.C[0].copy(); q.V = np.array([v.co[:] for v in bm.verts]); q.F = [tuple(v.index for v in f.verts) for f in bm.faces]; q.C = np.tile(col, (len(q.V), 1)); q.N = None; bm.free(); return q


def onskin(q, k, M, lift=.0003):
    """Lay a flat piece drawn on the board M on the left half's skin k, or on its mirror image."""
    n = Vector((M[0][2], M[1][2], M[2][2]))
    for i, v in enumerate(q.V):
        o = M @ Vector((v[0], v[1], 0)); sg = -1 if o.x < 0 else 1; o.x = abs(o.x); d = Vector((n.x * sg, n.y, n.z)); h = k.hit(o + d * .30, -d) or k.near(o); a = h + k.normal(h) * (v[2] + lift); q.V[i] = (sg * a.x, a.y, a.z)
    return q


def stripe(s):
    """A red band low on the door and the rear wing, cut out of the skin itself."""
    L = rounded([(.672, .272), (.684, .362), (-.700, .362), (-.700, .290), (-.682, .272)], [.004, .004, .004, .018, .018], S.pick(1, 3, 6)); B.lighten(s.patch(s.cut(B.dense(L, .03, True), SV, where=lambda q: q.x > .6, facing=.05), 'gloss', RED, .0, name='stripe'), S.pick(.4, .6, 1))


def lettering(s):
    """What stands in it, large, reaching out over the band's upper edge: white letters on a wider dark red copy of themselves. Own letters; readable from both sides."""
    for sg in (1, -1):
        M = frame((sg * .9, .3370, -.115), (0, 0, -sg), (0, 1, 0))
        for w, col, up in ((.075, DARKRED, .0003), (.004, 0xf4f5f6, .0008)):
            q = word('GT3 RS', .122, .0002, 'gloss', col, None, name='stripe', bold=w, shear=.70, space=1.10, res=S.pick(1, 2, 6)); q.V = q.V - [(q.V[:, 0].max() + q.V[:, 0].min()) / 2, (q.V[:, 1].max() + q.V[:, 1].min()) / 2, 0]; q.V = q.V * [3.05, 1.42, 1]; onskin(cutup(q, S.pick(.20, .060, .016)), s, M, up if S.LEVEL else up + .0030)
