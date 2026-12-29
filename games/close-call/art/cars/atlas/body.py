"""The Atlas XR's body: a tall, broad-shouldered performance SUV. A straight shoulder runs from the lamps to the tail lamps with a wide shelf above it; the flank below
is hollow, a clamshell hood carries a flat power dome, and everything under the low line is dark cladding that climbs round square-cut wheel arches.
One continuous surface (kit/body.py has the lines of the net). Two things are this car's own: the lower part of the skin is another material (tag 3), and the wheel
arches are not round but cut from straight lines (POLY), so arches, bands, feet and wheel houses are made here."""
from kit.body import *
from kit import parts

CLAD, JET, SATIN = 0x3b3e45, 0x0a0b0d, 0x5d626b                                   # moulded cladding, gloss black, dark satin metal

ROWS = [  # name, z in the middle, z at the fender's crest, how the row bends
    ('nose', 2.385, 2.215, 5.0), ('', 2.310, 2.150, 4.2), ('', 2.180, 2.035, 3.4), ('', 1.980, 1.870, 2.8), ('', 1.760, 1.680, 2.4), ('axle', 1.520, 1.470, 2.2), ('', 1.320, 1.250, 2.0),
    ('cowl', 1.140, 1.030, 2.0), ('', .960, .870, 2.0), ('', .740, .660, 2.0), ('header', .490, .420, 2.0), ('', .200, .150, 2.0), ('', -.220, -.260, 2.0), ('', -.640, -.660, 2.0),
    ('haunch', -.980, -.940, 2.0), ('haunch2', -1.150, -1.110, 2.0), ('', -1.420, -1.380, 2.0), ('', -1.720, -1.660, 2.2), ('roofend', -2.030, -1.935, 3.0), ('', -2.158, -2.045, 4.0),
    ('deck', -2.285, -2.150, 5.0), ('', -2.326, -2.193, 5.5), ('tail', -2.362, -2.230, 6.0)]

f = steps


def flank(front, door, rear, tail0, tail1, z=(2.15, 1.87, 1.25, 1.03, .86, -.72, -.94, -1.11, -1.64, -2.11)):
    """A line's distance from the middle: corner of the nose, front fender, door, rear fender, corner of the tail. The fenders leave the door over 17 cm."""
    return f([(z[0], tail0), (z[1], front), (z[2], front), (z[3], front - .1 * (front - door)), (z[4], door), (z[5], door), (z[6], door + .12 * (rear - door)), (z[7], rear - .02 * (rear - door)), (z[8], rear), (z[9], tail1)])


LINES = {
    'y0': [(2.385, 1.030), (2.180, 1.066), (1.760, 1.096), (1.320, 1.113), (1.140, 1.116, 1), (.960, 1.290), (.740, 1.495), (.490, 1.698), (.200, 1.744), (-.220, 1.757), (-.640, 1.758), (-1.050, 1.753), (-1.420, 1.743), (-1.720, 1.729), (-2.030, 1.706, 1), (-2.158, 1.440), (-2.285, 1.164, 1), (-2.326, 1.140), (-2.362, 1.126)],
    'x2': [(2.360, .435), (2.000, .460), (1.700, .500), (1.400, .572), (1.200, .670), (1.066, .782, 1), (.900, .778), (.690, .770), (.450, .762), (.180, .756), (-.250, .752), (-1.050, .750), (-1.690, .746), (-1.985, .740, 1), (-2.105, .766), (-2.215, .796, 1), (-2.310, .790)],
    'y2': [(2.360, 1.004), (2.150, 1.024), (2.000, 1.036), (1.700, 1.054), (1.400, 1.072), (1.200, 1.094), (1.066, 1.126, 1), (.900, 1.292), (.690, 1.484), (.450, 1.660), (.180, 1.700), (-.250, 1.713), (-1.050, 1.710), (-1.690, 1.688), (-1.985, 1.667, 1), (-2.105, 1.424), (-2.215, 1.158, 1), (-2.310, 1.124)],
    'x4': [(2.260, .790), (1.900, .815), (1.500, .840), (1.070, .884), (.360, .890), (-1.050, .890), (-1.640, .884), (-2.120, .866), (-2.280, .836)],
    'y4': [(2.260, .984), (2.150, 1.010), (1.900, 1.038), (1.500, 1.067), (1.070, 1.104), (.360, 1.110), (-1.050, 1.128), (-1.640, 1.136), (-2.120, 1.133), (-2.280, 1.118)],
    'x5': f([(2.150, .898), (1.870, .914), (1.470, .924), (1.030, .930), (.360, .932), (-1.110, .932), (-1.640, .926), (-2.110, .906), (-2.170, .894)]),
    'y5': f([(2.150, 1.006), (2.035, 1.028), (1.870, 1.048), (1.470, 1.076), (1.030, 1.096), (.360, 1.101), (-1.110, 1.119), (-1.640, 1.126), (-2.110, 1.121), (-2.170, 1.118)]),
    'x6': flank(.970, .964, .972, .940, .944), 'y6': f([(2.150, .987), (2.035, 1.009), (1.870, 1.029), (1.470, 1.052), (1.030, 1.068), (.360, 1.073), (-1.110, 1.091), (-1.640, 1.097), (-2.110, 1.095), (-2.170, 1.092)]),
    'x7': flank(1.004, .989, 1.005, .970, .975), 'y7': f([(2.150, .950), (2.035, .973), (1.870, .991), (1.470, 1.008), (1.030, 1.016), (.360, 1.022), (-1.110, 1.038), (-1.640, 1.044), (-2.110, 1.046), (-2.170, 1.046)]),
    'x8': flank(1.008, .964, 1.009, .974, .979), 'y8': f([(2.150, .790), (1.870, .872), (1.470, .892), (.360, .885), (-1.110, .915), (-1.640, .915), (-2.110, .860), (-2.170, .852)]),
    'x9': flank(1.009, .951, 1.010, .978, .982), 'y9': f([(2.150, .600), (1.870, .650), (1.470, .670), (.360, .665), (-1.110, .700), (-1.640, .700), (-2.110, .620), (-2.170, .600)]),
    'x10': flank(1.010, .985, 1.011, .980, .984), 'y10': f([(2.150, .450), (1.870, .458), (1.470, .465), (.360, .475), (-1.110, .500), (-1.640, .520), (-2.110, .540), (-2.170, .540)]),
    'x11': flank(1.004, .978, 1.005, .976, .978), 'y11': f([(2.150, .338), (1.470, .335), (-1.110, .345), (-1.640, .370), (-2.110, .395), (-2.170, .397)]),
    'x12': flank(.986, .960, .987, .960, .962), 'y12': f([(2.150, .246), (1.870, .238), (-1.110, .240), (-1.640, .258), (-2.110, .288), (-2.170, .290)]),
}
SECTIONS = {z: [(float(LINES['x%d' % j](z)), float(LINES['y%d' % j](z))) for j in range(5, 13)] for z in (2.15, 1.47, .36, -.66, -1.64, -2.17)}
FRONT = dict(corner=[(.885, .985, 2.215), (.930, .966, 2.236), (.957, .926, 2.247), (.968, .760, 2.258), (.973, .590, 2.267), (.976, .446, 2.274), (.971, .336, 2.267), (.957, .248, 2.244), (.905, .208, 2.170)],
             middle=[(1.030, 2.385), (1.007, 2.422), (.950, 2.437), (.760, 2.446), (.590, 2.451), (.446, 2.455), (.336, 2.446), (.252, 2.412), (.214, 2.325)], bow=5.0)
REAR = dict(corner=[(.880, 1.114, -2.220), (.928, 1.096, -2.240), (.960, 1.048, -2.252), (.970, .850, -2.262), (.974, .596, -2.270), (.980, .540, -2.292), (.976, .400, -2.294), (.962, .296, -2.270), (.905, .254, -2.195)],
            middle=[(1.124, -2.350), (1.103, -2.372), (1.052, -2.382), (.850, -2.394), (.596, -2.402), (.540, -2.446), (.400, -2.456), (.300, -2.430), (.262, -2.340)], bow=6.0)

CREASES = [
    ('line', 1, [(2.37, .4), (2.20, .85), (1.40, .85), (1.15, .3), (1.05, 0)]),
    ('line', 2, [(2.30, .35), (1.40, .35), (1.10, .55), (.90, .35), (-1.70, .45), (-1.99, .55), (-2.17, .45), (-2.28, 0)]),
    ('line', 4, [(1.30, 0), (1.10, .4), (1.00, 1), (-2.10, 1), (-2.20, .8), (-2.26, .3)]),
    ('line', 7, [(2.22, .6), (2.05, .93), (-2.05, .93), (-2.20, .6)]), ('line', 10, .88), ('line', 12, .5),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'roofend', (.90, .90, .6, 0, 0)), ('row', 'deck', (.80, .80, .5, 0, 0)), ('row', 'nose', .55), ('row', 'tail', .60),
    ('front', 5, .88), ('front', 7, .5), ('rear', 4, .80), ('rear', 5, .88), ('rear', 7, .5)]

D = dict(rows=ROWS, lines=LINES, sections=SECTIONS, front=FRONT, rear=REAR, creases=CREASES, fair=6e-5, bulge=.010)
DOME = [(2.385, .335, .002), (2.310, .338, .010), (2.180, .344, .016), (1.980, .356, .019), (1.760, .374, .019), (1.520, .400, .018), (1.320, .430, .012), (1.140, .480, .002)]   # the power dome's edge: z, x, how far it stands over a plain arch


class Body(Net):
    def across(n, i):
        """Line 1 is the edge of the hood's flat power dome, line 2 its foot."""
        p = Net.across(n, i); z0, zs, bow = n.ZC[i], n.ZS[i], n.rows[i][3]
        if i <= n.cowl: Z, X, H = zip(*sorted(DOME)); x = float(np.interp(z0, Z, X)); p[1] = np.array([x, float(n.T['y0'](z0)) - .007 + float(np.interp(z0, Z, H)), z0 + (zs - z0) * (x / p[5][0]) ** bow])
        return p

    def surface(n, level, glasshouse):
        """As in the kit, but the faces under the low line remember that they are cladding (tag 3)."""
        if n.done is None:
            V, F, c, tag = n.cage(); m = (n.N - 1) * 13
            for k in range(len(F)): q = k % (len(F) // 2); tag[k] = 3 if (q < m and q % 13 >= 10) or (q >= m and (q - m) % 40 >= 25) else tag[k]
            n.done = settle(V, F, c), F, c, tag
        V, F, c, tag = n.done; s = Skin(V, F, c, level, None, tag); s.net = n
        for bm in (s.bm, s.ref):
            t = bm.faces.layers.int.get('tag'); bmesh.ops.delete(bm, geom=[q for q in bm.faces if (q[t] == 1) != glasshouse], context='FACES')
        s.ref.verts.ensure_lookup_table(); s.ref.faces.ensure_lookup_table(); s.tree = BVHTree.FromBMesh(s.ref); return s


NET = Body(**D)


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


# ------------------------------------------------------------------------------------------------ square-cut wheel arches

POLY = dict(planes=[(0, .438), (47, .472), (90, .442), (133, .472), (180, .438)], p=20)              # the opening: straight lines (direction from the hub in degrees, distance), softly joined
OUTER = dict(planes=[(0, .515), (47, .562), (90, .508), (133, .562), (180, .515)], p=30)             # the outer edge of the cladding round it


def reach(a, L=POLY):
    """How far the outline L is from the hub in the direction a (0 forward, a quarter turn up)."""
    return sum((max(0.0, math.cos(a - math.radians(d))) / r) ** L['p'] for d, r in L['planes']) ** (-1 / L['p'])


def foot(low, L=POLY): d = L['planes'][0][1]; return -math.atan2(S.WR - low, d)                     # the direction of the outline's end at the height `low`


def way(z, low, n, L=POLY):
    """The outline as (z, y), from its front end over the top to the rear one, evenly spaced."""
    a0 = foot(low, L); A = np.linspace(a0, PI - a0, 600); P_ = np.array([(z + reach(a, L) * math.cos(a), S.WR + reach(a, L) * math.sin(a)) for a in A])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P_, axis=0), axis=1))]); return np.stack([np.interp(np.linspace(0, d[-1], n), d, P_[:, i]) for i in (0, 1)], 1)


def squarearches(k):
    for z in (S.AXF, S.AXR):
        A = [tuple(q) for q in way(z, S.CLEAR + .02, S.pick(32, 64, 110))]; k.take(A + [(A[-1][0], .02), (A[0][0], .02)], SV, where=lambda q: q.x > .6, facing=-2, r=.0012, d=.034, slot='trim', col=CLAD, wall='trim', wallcol=CLAD, lift=.0024, inward=(-1, 0, 0), name='archlip')


BAND = [(0, -.006), (0, .0110), (.045, .0140), (.50, .0155), (.86, .0135), (.95, .0105), (1.0, .0030), (1.0, -.0015)]      # the cladding's section from the opening outwards (share of its width, height over the paint)


def band(s, z):
    """The broad moulded frame round a wheel arch: its inner edge follows the opening, its outer one a larger outline with crisper corners."""
    low = S.CLEAR + .034; n = S.pick(26, 60, 170); I, O = way(z, low, n), way(z, low, n, OUTER); prof = BAND if S.LEVEL else [BAND[0], BAND[1], BAND[4], BAND[-1]]; memo = []
    for a, b in zip(I, O):
        row = []
        for t, h in prof: q = a + (b - a) * t; p = side(s, q[1], q[0]); row.append((p + s.normal(p) * h)[:])
        memo.append(row)
    turned(grid(np.array(memo), 'trim', CLAD, name='arch cladding', smooth=34), (1, 0, 0))
    for row, d in ((memo[0], -1), (memo[-1], -1)): turned(Part(np.array(row), [tuple(range(len(row)))], 'trim', CLAD, name='arch cladding'), (0, d, 0))


def feet(s, z):
    """The four ends of an arch: the folded edge turns under the car, and a dark wall closes the hollow behind it (as kit's arch_feet, for a straight-cut opening)."""
    XI = (S.XWF - S.TYREF / 2 if z > 0 else S.XWR - S.TYRER / 2) - .102; E = POLY['planes'][0][1]
    for d in (-1, 1):
        zc = z + d * E; hi = S.CLEAR + .150; pts, x9 = [], None
        for y in np.linspace(hi, S.CLEAR - .004, 70):
            h = s.hit((3, y, zc + d * .0035), (-1, 0, 0))
            if h is None or (x9 is not None and h.x < x9 - .030) or h.x < XI + .06: break
            x9 = h.x; pts.append((h.x, y))
        if len(pts) < 4: continue
        x, y = pts[-1]; pts.append((x - .014, y - .0015)); keep = [pts[0]] + [pts[i] for i in range(S.pick(14, 5, 2), len(pts) - 5, S.pick(14, 5, 2))] + pts[-5::2]; m = len(keep) - 1
        no = lambda i: Vector((keep[min(i + 1, m)][1] - keep[max(0, i - 1)][1], keep[max(0, i - 1)][0] - keep[min(i + 1, m)][0])).normalized() * -1
        rows = [[(x + no(i).x * h, y + no(i).y * h, zc + d * q) for h, q in ((-.004, .0060), (.0036, .0054), (.0046, .0030), (.0036, .0004), (-.0010, -.0008), (-.036 + .024 * float(ease((i / m - .3) / .5)), -.0008))] for i, (x, y) in enumerate(keep)]
        turned(grid(np.array(rows), 'trim', CLAD, name='archfoot', smooth=40), (.5, 0, -d))
        W = [(x + no(i).x * -.004, y + no(i).y * -.004) for i, (x, y) in enumerate(keep)]; turned(grid(np.array([[(x - .02, y, zc + d * .010), (XI - .025, y, zc + d * .010)] for x, y in W]), 'trim', 0x0d0e11, name='archfoot', smooth=30), (0, 0, -d))


def house(s, z, col=0x0c0d10):
    """The wheel house behind a square-cut arch: the kit's ribbed liner, but it follows the outline of the opening."""
    fine = min(1, S.LEVEL); bot = S.CLEAR + .012; a0 = foot(bot); A = np.linspace(a0 - .02, PI - a0 + .02, S.pick(24, 60, 60)); m = S.pick(3, 5, 5); XI = (S.XWF - S.TYREF / 2 if z > 0 else S.XWR - S.TYRER / 2) - .102
    top = lambda x, y, q: min(y, (s.hit((x, 4, q), (0, -1, 0)) or Vector((0, 9, 0))).y - .014); rows = []
    for a in A:
        R = reach(a); y, q = S.WR + R * math.sin(a), z + R * math.cos(a); x0 = side(s, max(S.CLEAR + .030, y), q, .95).x - .030; row = []
        for u in np.linspace(0, 1, m): r_ = R + .0055 + .012 * float(ease(u / .3)); yy = S.WR + r_ * math.sin(a); X = x0 + (XI - x0) * u; row.append((X, max(bot, top(X, yy, z + r_ * math.cos(a)) if yy > S.WR + .25 else yy), z + r_ * math.cos(a)))
        rows.append(row)
    mid = np.array([.75, S.WR, z]); turned(grid(np.array(rows), 'trim', col, name='liner', smooth=50), lambda p: mid - p)
    k = S.pick(16, 36, 72); W = []
    for g, x in ((1.045, XI + .0015), (.98, XI - .0015), (.70, XI - .005), (.63, XI - .019), (.28, XI - .019), (.002, XI - .019)): W.append([(x, max(bot, S.WR + g * reach(a) * math.sin(a)) if a <= PI + 1e-6 else max(bot, S.WR + g * .436 * math.sin(a)), z + g * (reach(a) if a <= PI + 1e-6 else .436 / max(abs(math.cos(a)), .75)) * math.cos(a)) for a in np.linspace(0, TAU, k, endpoint=False)])
    turned(grid(np.array(W), 'trim', 0x090a0c, wrap=True, name='liner'), (1, 0, 0))


def curtains():
    """Two narrow black arcs over each tyre: where the best version loses parts of the wheel house's ceiling, these close the view (from the Mango)."""
    for z, x in ((S.AXF, S.XWF - S.TYREF / 2 - .012), (S.AXR, S.XWR - S.TYRER / 2 - .012)):
        for x_, r0 in ((.880, S.WR + .003), (x, S.WR - .015)):
            turn = np.linspace(math.radians(16), math.radians(164), 41); g = grid(np.array([[(x_, S.WR + (r0 + (reach(a) + .002 - r0) * u) * math.sin(a), z + (r0 + (reach(a) + .002 - r0) * u) * math.cos(a)) for a in turn] for u in (0, .5, 1)]), 'trim', 0x050506, name='curtain')
            parts.turn_out(g, (0, S.WR, z))


# ------------------------------------------------------------------------------------------------ the shut lines

BPOST = [(-.112, 1.115), (-.122, .90), (-.126, .70), (-.124, .52), (-.120, .30)]                    # the line between the doors (z, y), from the top
FRONTEDGE = [(.948, 1.040), (.948, .90), (.945, .70), (.940, .50), (.936, .30)]
GATE_X, GATE_Y, SPLIT = .676, .612, .800                                                            # the tailgate: half its width between the lamps, its lower edge, where upper and lower half part


def reardoor():
    """The rear door's last edge: from the belt down, then along the outside of the arch's cladding."""
    a = [(z, y) for z, y in way(S.AXR, S.CLEAR + .10, 200, dict(planes=[(d, r + .012) for d, r in OUTER['planes']], p=30)) if z > S.AXR + .30 and y < .865]; return [(-1.176, 1.150), (-1.176, .98)] + [a[i] for i in np.linspace(len(a) - 1, 0, 9).astype(int)]


def s_hit(s, x, y): return s.hit((x, y, -4), (0, 0, 1))


def tailgates(k, g):
    """The split tailgate: across the roof's end, down outside the window, straight down between the lamps; the lower half parts from the upper one over the number plate."""
    n = NET; top = n.names['roofend'] - .12; v = Board((0, -.55, .83)); line = 2.0; A = [n.at(top, j) for j in np.linspace(0, line, 10)]; A[0] = Vector((-.05, A[0].y, A[0].z)); z0 = max(p.z for p in A) + .02
    shut(g, flat(v, A), v, facing=.02, group='shell', where=lambda q: q.z < z0); d = n.deck
    seam(g, n.path([(top, line), ((top + d) / 2, line + .03), (d, line + .05)], 12), group='shell'); t = n.at(d, line + .05)
    down = [t] + [q for q in (s_hit(k.skin, GATE_X + (t.x - GATE_X) * (1 - u) ** 2, t.y - .016 - (t.y - .016 - .92) * u) for u in np.linspace(0, 1, 7)) if q is not None]; seam(k, down, bend_=24)
    low = fillet([[(down[-1].x, down[-1].y), (GATE_X, GATE_Y)], [(GATE_X, GATE_Y), (-.05, GATE_Y - .004)]], .030); shut(k, [RV.uv(Vector((x, y, -2))) for x, y in low], RV, facing=.05)
    shut(k, [RV.uv(Vector((x, SPLIT, -2))) for x in np.linspace(GATE_X, -.05, 12)], RV, facing=.05)


def darkedges(s):
    """The rolled edges of the shut lines that run through the cladding are cladding too."""
    t = s.ref.faces.layers.int.get('tag')
    for p in [p for p in Part.all if p.slot == 'paint' and p.name in ('edges', 'lip', 'handle')]:
        low = [s.ref.faces[s.tree.find_nearest(Vector(np.mean([p.V[i] for i in q], 0)))[2]][t] == 3 for q in p.F]
        if not any(low): continue
        Part(p.V.copy(), [q for q, a in zip(p.F, low) if a], 'trim', CLAD, group=p.group, smooth=p.smooth, name=p.name, N=None if p.N is None else p.N.copy()); p.F = [q for q, a in zip(p.F, low) if not a]
        if not len(p.F): Part.all.remove(p)


def rail(c):
    """Roof rails: solid square bars on the roof's edge that grow out of the roof in front and sink into it behind, held by three feet."""
    n = c.net; a, b = n.names['header'] + .12, n.names['roofend'] - .30; m = S.pick(12, 30, 80); T_ = np.linspace(0, 1, m); Q = [c.near(n.at(a + (b - a) * t, 1.90)) for t in T_]; O = [c.normal(p) for p in Q]; h = .050; kw = dict(name='roofrail', group='shell')
    up = lambda t: h * float(ease(min(t / .050, (1 - t) / .085))) - .012; sweep([(p + o * up(t))[:] for p, o, t in zip(Q, O, T_)], rounded([(-.0165, -.012), (.0165, -.012), (.0140, .012), (-.0140, .012)], .005, S.pick(1, 2, 4)), 'metal', 0x3a3d44, up=[o[:] for o in O], **kw)
    for t in (.27, .52, .77): i = int(t * (m - 1)); p, o = Q[i], O[i]; w = (Q[min(m - 1, i + 1)] - p).normalized(); box((0, 0, 0), (.110, .026, h), 'metal', 0x33363c, r=.006, seg=S.pick(1, 1, 3), M=frame(p + o * h * .34, w, o.cross(w)), **kw)


def gill(s):
    """The air outlet behind the front wheel: a leaning slot between the arch and the door with two blades and the engine's name."""
    T = parts.flank(s, .97, 1.26, .90, 1.0); L = parts.Shape([(.984, .912), (1.158, .912), (1.226, .976), (.984, .976)], [.006, .008, .008, .006]); h = .5 * (.912 + .976)
    parts.louvres(s, T, L, 3, rise=.0030, deep=.030, thick=.0062, lean=-.010, slot='gloss', col=0x0f1013, frame_=dict(w=.0060, h=.0034, slot='gloss', col=JET), dark=-.036, mesh=S.LEVEL == 2)


def step_(s):
    """The side step: a flat board of satin metal between the wheels, on dark brackets, with rubber treads let in."""
    z0, z1, y = S.AXR + .545, S.AXF - .545, .262; x0, x1 = .900, 1.020; m = S.pick(8, 16, 40); Z = np.linspace(z0, z1, m); e = lambda z: float(ease(min(z - z0, z1 - z) / .06)); O = [(x0, y - .016), (x1 - .016, y - .020), (x1, y - .010), (x1, y + .004), (x1 - .007, y + .012), (x0, y + .014)]
    g = grid(np.array([[(x0 + (x - x0) * (.55 + .45 * e(z)), q, z) for x, q in O] for z in Z]), 'metal', SATIN, name='side step', smooth=35); outward(g)
    for z in (z0, z1): turned(Part(np.array([(x0 + (x - x0) * .55, q, z) for x, q in O]), [tuple(range(6))], 'metal', SATIN, name='side step'), (0, 0, z))
    plate([(x0 + .035, z0 + .10), (x1 - .014, z0 + .10), (x1 - .014, z1 - .10), (x0 + .035, z1 - .10)], .003, 'soft', 0x141519, frame((0, y + .0118, 0), (1, 0, 0), (0, 0, -1)) @ Matrix.Diagonal((1, -1, 1, 1)), name='side step')
    if S.LEVEL:
        for z in np.arange(z0 + .13, z1 - .11, S.pick(1, .060, .022)): box(((x0 + x1) / 2 + .012, y + .0152, z), (.062, .0030, S.pick(0, .020, .0085)), 'soft', 0x24262b, r=.0008 if S.LEVEL == 2 else 0, seg=1, name='side step')
    for z in np.linspace(z0 + .16, z1 - .16, 4): box((.880, y - .016, z), (.120, .020, .060), 'trim', 0x101114, r=.004, seg=S.pick(1, 1, 2), name='side step')


def cladding(s):
    """The skin under the low line becomes dark cladding: it stands a little proud, and a rounded edge runs along its top right round the car."""
    t = s.bm.faces.layers.int.get('tag'); runs = {}
    for e in s.bm.edges:                                                              # where the two materials meet
        if len(e.link_faces) == 2 and (e.link_faces[0][t] == 3) != (e.link_faces[1][t] == 3): a, b = e.verts; runs.setdefault(a, []).append(b); runs.setdefault(b, []).append(a)
    p = s.part('trim', CLAD, where=lambda q: q[t] == 3, name='cladding'); up = .0075 * ease((p.V[:, 1] - .27) / .10); p.V = p.V + p.N * up[:, None]; lighten(p, S.pick(.32, .40, 1))
    seen = set()
    for v0 in [v for v, q in runs.items() if len(q) == 1] + list(runs):
        if v0 in seen: continue
        P_, v = [v0], v0; seen.add(v0)
        while True:
            w = next((q for q in runs[v] if q not in seen), None)
            if w is None: break
            seen.add(w); P_.append(w); v = w
        Q = [q.co.copy() for q in P_]
        if len(Q) < 2 or sum((b - a).length for a, b in zip(Q, Q[1:])) < .02: continue
        Q = sparse(Q, False, S.pick(.0016, .0006, .0001)); prof = [(-.0050, -.004), (-.0050, .0062), (-.0025, .0086), (.0060, .0090), (.0090, .0082), (.0090, -.004)] if S.LEVEL else [(-.005, -.004), (-.004, .0080), (.009, .0082), (.009, -.004)]
        g = sweep([q[:] for q in Q], prof, 'trim', CLAD, up=[s.normal(q)[:] for q in Q], name='cladding edge', smooth=50); outward(g)
    s.bm.faces.ensure_lookup_table(); bmesh.ops.delete(s.bm, geom=[q for q in s.bm.faces if q[t] == 3], context='FACES')


def innerwall(s, W):
    """What one sees of the doors' inner side through the windows from outside: the cabin's own door cards stand too close to the skin and are left out of that view,
    and a skin is not drawn from behind. W: the side windows (z, y). In the shell, so it is not there when you sit inside."""
    W = np.array(W, float); B = S.BELT; low = W[W[:, 1] < B + .10]; low = low[np.argsort(low[:, 0])]; Z = np.linspace(low[0, 0] - .06, low[-1, 0] + .03, S.pick(7, 15, 31)); top = np.interp(Z, low[:, 0], low[:, 1]) - .016
    A = np.linspace(.02, PI - .02, 60); o = np.array([(S.AXR + reach(a) * math.cos(a), S.WR + reach(a) * math.sin(a)) for a in A]); o = o[np.argsort(o[:, 0])]; house_ = np.interp(Z, o[:, 0] + .05 * np.sign(o[:, 0] - S.AXR), o[:, 1] + .045, left=0, right=0)   # it ends above the wheel house
    at = lambda y, d: np.array([(side(s, max(.52, yy), z).x - d, yy, z) for yy, z in zip(y, Z)]); low_ = lambda y: np.minimum(top - .014, np.maximum(y, house_))
    G = np.array([at(top - .004, .040), at(top - .010, .062), at(low_(.90), .070), at(low_(.70), .074), at(low_(.42), .074)]); turned(grid(G, 'trim', 0x3a3531, name='inner wall', smooth=60), (-1, 0, 0)).group = 'shell'


def innerroof(p):
    """The roof and the pillars from inside, as one sees them through the glass from outside: the same skin 12 mm further in, looking inwards. The packer doubles only
    those faces of the skin itself that see plenty of light from behind: under a glass roof that is every other one, and the rest was a torn pattern of sky."""
    q = Part(p.V - p.N * .012, [tuple(f)[::-1] for f in p.F], 'soft', 0x857a69, group='shell', smooth=60, name='inner roof'); lighten(q, S.pick(.08, .14, .4))


HIDE, INK = 0x4b3a30, 0x10131c


def rest(x, y0, y1, z0, z1, w):
    """A headrest as seen from outside: the packer's cabin for that view ends at the driver's eyes, and what stood higher was cut off (open bowls behind the glass)."""
    box((x, (y0 + y1) / 2, (z0 + z1) / 2), (w, y1 - y0, z1 - z0), 'trim', HIDE, r=.026, seg=S.pick(1, 2, 5), name='inner rest', group='shell')


def cowl_(c):
    """The far end of the dash under the windscreen, from outside: that view's cabin stops 13 cm before the glass, and behind it stood the teeth of the air tray's walls."""
    X = np.linspace(0, .715, S.pick(4, 8, 16)); far = np.interp(X, (0, .2, .4, .6, .715), (1.128, 1.120, 1.102, 1.080, 1.066)); Z = np.linspace(0, 1, 4)
    turned(grid(np.array([[(x, 1.123 - .004 * t, .975 + (f - .975) * t) for x, f in zip(X, far)] for t in Z]), 'trim', 0x18223a, name='inner cowl', smooth=60), (0, 1, 0)).group = 'shell'


def innerband():
    """The black bands of rear window and windscreen from inside."""
    for p in [p for p in Part.all if S.LEVEL and p.name == 'frit' and (p.V[:, 2].mean() < -1.8 or (S.LEVEL == 2 and p.V[:, 2].mean() > .3))]: Part(p.V + np.array([0, -.0006, .0024]), [tuple(f)[::-1] for f in p.F], 'trim', 0x0b0c0f, group='shell', name='liner')


def build(s, c):
    k, g = Cuts(s), Cuts(c); n = NET; B = S.BELT; cw = n.cowl
    squarearches(k); hood(k, over=[(cw + .42, 5.55), (cw - 1, 5.52), (3, 5.50), (1.2, 5.45), (.42, 5.40)], front=.42, r=.045)
    door(k, FRONTEDGE, BPOST, bottom=.285, over=[(.985, .948), (.950, .948), (.915, .950), (.885, .962), (.862, .985)], kc=g)
    door(k, BPOST, reardoor(), bottom=.285, shared=True); tailgates(k, g)
    if S.LEVEL: fuel_flap(s, -1.905, .985, .066, 'square', .014)
    k.fold(edges=[('cowl', 2.5, dict(r=.0035, d=.020, wall='trim', wallcol=0x08090b, name='hoodedge'))]); darkedges(s)
    for z in (S.AXF, S.AXR): band(s, z); feet(s, z); house(s, z)
    if S.LEVEL == 2: curtains()
    was = S.ARCH; S.ARCH = .478; under(s, smooth=False, tunnel=.06); S.ARCH = was; step_(s); gill(s)
    # ---- the glasshouse
    L, v = screen_outline(n, 'front', gap=.055, pillar=.052, top=.028); pane(c, g, L, v); scuttle(c, g, .055)
    L, v = screen_outline(n, 'rear', gap=.055, pillar=.085, top=.085, head='roofend', view=Board((0, -.4, .92)), r=(.05, .05)); pane(c, g, L, v, name='rearwindow', heater=12)
    W = dlo(n, [(.905, B), (.500, 1.52)], [(-1.760, B + .03), (-1.640, 1.58)], sill=.014, rail=.046, r=(.016, .030, .050, .035))
    sidewindows(c, g, W, [('sail', (.690, .10)), ('glass', (-.075, -.04)), ('post', (-.170, -.04)), ('glass', (-1.105, -.05)), ('post', (-1.185, -.05)), ('fixed', None)], frame=(.016, 'gloss', JET))
    roof_panel(c, g, kind='glass', i0='header', i1=n.names['roofend'] - 1.6, drop=(.090, .05), line=1.60, r=(.05, .05)); g.fold(); innerwall(s, W); cowl_(c); innerband()
    rest(S.EYE[0], 1.372, 1.556, -.330, -.196, .300); rest(.436, 1.346, 1.466, -1.284, -1.201, .246)
    for p in Part.all:                                                                # the air tray before the glass: not drawn from the seat, and by this name the packer keeps it whole (else every other triangle: teeth)
        if p.name in ('scuttle', 'scuttleedge', 'hoodedge'): p.group, p.name = 'shell', 'liner' if p.name == 'hoodedge' or S.LEVEL == 2 else p.name
    for z, y, key in ((.055, .962, True), (-.945, .972, False)): handle(s, z, y, 'pull', w=.230, h=.044, key=key)
    mirror(s, c, (1.060, 1.215, .700), 'suv', cap=('paint', P)); rail(c)


def middle(s, c):
    if S.LEVEL: fuel_flap_fit(s)
    rest(0, 1.346, 1.466, -1.284, -1.201, .246); wipers(c); rear_wiper(c, 1.24, .32); antenna(c, -1.72, 'fin')


def finish(s, c):
    cladding(s); lighten(s.part('paint', P, name='skin'), S.pick(.72, .465, 1)); p = c.part('paint', P, name='pillars', group='shell'); innerroof(p); lighten(p, S.pick(.66, .66, 1))
