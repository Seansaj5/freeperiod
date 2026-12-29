"""The Zuffen GT3 RS's cabin behind the dashboard: carbon buckets in black leather with dotted red middles, red belts, a black half cage with its cross where rear seats
would be, a high console with a short lever on a suede boot between two carbon edges, doors with a red loop to open them, everything sewn in red."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import trim as T, dash as K
from kit.trim import key, ring, rect, over, tunnelsides, traywell, arc, wide, word

RED, YELLOW, PIANO, SATIN, WHITE, SUEDE, HIDE, TUBE = 0xc4141c, 0xe9c31c, 0x0c0c0e, 0x7c8087, 0xe9ebee, 0x3d3d3f, 0x3f3f41, 0x303134
LOOK = T.Look(hide=HIDE, hide2=0x48484a, insert=0x57191d, insert_slot='soft', thread=RED, thread2=0x8c2a2e, cord=0x17181a, dark=0x232325, plastic=0x323234, carpet=0x2f2f30, mat=0x343435, lining=0x434345,
              accent=('carbon', 0xe0ccad), bright=('metal', SATIN), glow=0xf2f4f6, name='GT3 RS', badge='RS', pattern=('plain',))
E = S.EYE[2]
DECK, AT, SLOPE = .588, .245, .15                             # the console's height at the lever, where the lever stands (z), how much it climbs to the front
DOOR = -.520                                                  # rear end of the doors, as cut in body.py
ROOF_Z, GLASS = -.800, (.955, -1.500)                         # end of the roof lining; foot of the rear window (y, z)


def console():
    """From the front: a row of little switches between two knobs, the boot, the name, a tray, the parking brake's key, the pad for the elbow."""
    w, z0, z1 = .0900, E - .430, .640; deck = lambda z: DECK + SLOPE * (np.maximum(z, E - .05) - AT); ang = math.atan(SLOPE); O = over(0, DECK, AT, ang); L = lambda z: (z - AT) / math.cos(ang)
    tunnelsides(deck, z0, z1, LOOK, split=AT + .02, w=w, foot=.140, rail=(.0240, .0085)); a0, a1 = E - .300, E - .020; back, front = L(a1 - .004), L(.480)
    boot = rect(.1080, .1180, .0100, n=6); tray = rect(.0940, .1080, .0140, 0, L(.085), n=6)
    plate(K.ccw(rounded([(-w - .001, back), (w + .001, back), (w + .001, front), (-w - .001, front)], .002, 1)), .0040, 'gloss', PIANO, O @ Matrix.Translation((0, 0, -.0034)), r=.0008, holes=[np.asarray(tray)[::-1]], name='console panel')
    for sg in (-1, 1):  # bare carbon along both edges, a satin line inside it
        o = rounded([(sg * (w + .001), back), (sg * (w + .001), front), (sg * (w - .0170), front), (sg * (w - .0230), L(.140)), (sg * (w - .0230), back)], .002, 1); plate(K.ccw(o), .0034, 'carbon', 0xe0ccad, O @ Matrix.Translation((0, 0, .0002)), r=.0010, seg=S.pick(1, 1, 3), name='console edge')
        sweep([(O @ Vector((sg * x, v, .0012)))[:] for x, v in ((w - .0236, back), (w - .0236, L(.135)), (w - .0178, front))], [(-.0010, -.001), (.0010, -.001), (.0010, .0014), (-.0010, .0014)], *LOOK.bright, up=K.up_of(O), name='console line', smooth=30)
    B = O @ Matrix.Translation((0, 0, .0006)); ring(B, K.grow(np.asarray(boot), .0010), .0028, *LOOK.bright, z=.0012, name='boot frame'); key(B, boot, .0050, 'soft', SUEDE, .0016, name='boot'); T.gaiter(B @ Matrix.Translation((0, 0, .0040)), LOOK.but(hide=SUEDE), size=(.084, .092), height=.046, neck=.0130, frame_=False)
    G = B @ Matrix.Translation((0, 0, .0120)) @ Matrix.Rotation(-.10, 4, 'X'); n = S.pick(12, 26, 72)          # the short lever: a dark collar, a round suede grip, a cap with the car's letter
    lathe([(.0098, .026), (.0122, .030), (.0128, .046), (.0140, .064), (.0128, .069)], n, 'metal', 0x5b5e64, G, name='lever', smooth=50); lathe([(.0125, .066), (.0180, .076), (.0226, .090), (.0232, .102), (.0200, .1125), (.0160, .1180)], n, 'soft', SUEDE, G, name='lever', smooth=70)
    lathe([(.0165, .1172), (.0162, .1198), (.0146, .1206)], n, *LOOK.bright, G, name='lever'); lathe([(.0148, .1202), (.0080, .1216), (0, .1220)], n, 'gloss', PIANO, G, name='lever'); K.legend('Z', .0150, G @ Matrix.Translation((0, 0, .1222)), col=WHITE, slot='gloss', fat=.03) if S.LEVEL else None
    F = O @ Matrix.Translation((0, L(.352), .0008))
    for sg in (-1, 1): K.knob(F @ Matrix.Translation((sg * .0520, 0, 0)), .0125, .0090, 'ribbed', col=0x232427, collar=SATIN)
    for i in range(3):
        M = F @ Matrix.Translation(((i - 1) * .0225, 0, 0)); plate(rect(.0170, .0220, .0020), .0070, 'metal', 0x9a9ea5, M @ Matrix.Rotation(.20, 4, 'X'), r=.0014, seg=S.pick(1, 1, 3), name='switches')
        if S.LEVEL: K.legend(('FAN', 'A/C', 'TEMP')[i], .0052, M, 0, -.0190, WHITE)
    if S.LEVEL: M = O @ Matrix.Translation((0, L(.1640), .0010)); plate(rect(.0560, .0120, .0020), .0010, 'gloss', 0x131416, M, r=.0003, name='plaque'); K.legend('GT3 RS', .0088, M @ Matrix.Translation((0, 0, .0012)), col=YELLOW, slot='gloss', shear=.22, space=1.12, fat=.015)
    traywell(O, tray, LOOK, .034); P = O @ Matrix.Translation((0, L(-.012), .0008)); T.keys(P, LOOK, ('park',), w=.0460, h=.0260, lit=())
    T.armbox(a0 - .06, a1 - .035, float(deck(a1)) + .052, float(deck(a0)) - .02, w=w + .004, look=LOOK.but(hide=SUEDE)); box((0, float(deck(z0)) - .06, z0 + .02), (2 * w, .12, .05), 'leather', LOOK.hide, r=.010, seg=2, name='tunnel end')


def halfcage(q):
    """Behind the seats: a hoop that hugs the roof, a cross in it, a bar for the belts, two stays to the rear with braces, feet with bolts."""
    z, h, F = E - .455, q.half - .050, S.FLOOR; r, n, m = .0190, S.pick(6, 10, 28), S.pick(1, 3, 8); top = float(q.edge(z)) - .044; W = S.XIN - .085; name = 'half cage'
    t = lambda *p, k=1.0: tube(spline(list(p), m) if len(p) > 2 else list(p), r * k, 'gloss', TUBE, n=n, name=name)
    t((W, F + .01, z), (W, .62, z), (W - .006, .92, z), (h + .012, top - .10, z), (h - .045, top - .012, z), (h - .16, top, z), (0, top + .010, z), (-h + .16, top, z), (-h + .045, top - .012, z), (-h - .012, top - .10, z), (-W + .006, .92, z), (-W, .62, z), (-W, F + .01, z))
    a, b = (h - .040, top - .030, z), (W - .004, .560, z); f = lambda p, sg, dz=0: (sg * p[0], p[1], p[2] + dz)
    t(f(a, 1), f(b, -1), k=.92); t(f(a, -1, -.030), f(b, 1, -.030), k=.92); t((W, .800, z + .002), (-W, .800, z + .002), k=.9)
    for sg in (1, -1):
        s1 = (sg * .500, .660, -1.290); t((sg * (h - .10), top - .012, z), s1); t(f(b, sg), (sg * .515, .800, -1.145), k=.80)
        for p, d in ((s1, (0, .75, .60)), ((sg * W, F + .012, z), (0, 1, 0))):
            M = frame(p, (1, 0, 0), Vector(d).cross(Vector((1, 0, 0)))); plate(rect(.085, .075, .010, n=4), .0050, 'gloss', TUBE, M, r=.0010, name=name)
            if S.LEVEL: [K.screw(M @ Matrix.Translation((x, y, .005)), .0060, 'cap', SATIN) for x in (-.030, .030) for y in (-.025, .025)]
        if S.LEVEL: lathe([(r * 1.35, -.030), (r * 1.5, -.024), (r * 1.5, .024), (r * 1.35, .030)], n, 'soft', 0x2b2c2f, frame((sg * W, .800, z), (1, 0, 0), (0, 0, 1)), name=name)


def rear(q):
    """No seats: a carpeted shelf from behind the buckets back to the glass."""
    X = wide(-1, 1, S.pick(6, 14, 40)); half = lambda z: float(np.interp(-z, [.70, .95, 1.50], [.655, .585, .560])); P = spline([(-.740, .175), (-.760, .420), (-.815, .560), (-.960, .590), (-1.180, .605), (-1.330, .680), (-1.440, .850), (-1.500, .950)], S.pick(1, 3, 8))
    G = np.array([[(x * half(z), y + .030 * abs(x) ** 6, z) for x in X] for z, y in P]); K.towards(grid(G, 'soft', LOOK.carpet, name='rear shelf', smooth=60), (0, 1.3, -.4))
    if S.LEVEL: M = over(0, .6060, -1.060, .02); K.nameplate(M, 'GT3 RS', .034, col=0x9ea2a8, shear=.22, fat=.02)


def loop(sg):
    """The red webbing that opens the door: out of a slot in the card, round, and back into it."""
    M = Matrix.Translation((sg * .664, .7850, .150)); L = [(0, .0050, .034), (-.0130, .0052, .012), (-.0220, .0030, -.030), (-.0225, .0000, -.066), (-.0165, -.0030, -.078), (-.0085, -.0030, -.066), (-.0080, .0000, -.030), (-.0040, .0020, .010), (.0040, .0030, .034)]
    P = np.array([(M @ Vector((sg * x, y, z)))[:] for x, y, z in spline(L, S.pick(1, 3, 8))]); D = np.gradient(P, axis=0); U = np.cross(D, (0, 1, 0)); U /= np.linalg.norm(U, axis=1)[:, None]; T.ribbon(P, U, .0270, 'soft', 0xd01822, t=.0016, rows=3, name='door loop')
    box((sg * .676, .7870, .176), (.018, .040, .030), 'trim', LOOK.plastic, r=.004, seg=S.pick(1, 2, 3), name='door loop')


def headrests():
    """The pad for the head is black leather, not red like the middle of the seat, and carries the car's name in red thread."""
    black = np.asarray(lin(LOOK.hide), float)
    for p in list(Part.all):
        if p.slot != 'soft' or not len(p.F): continue
        V, C = np.asarray(p.V, float), np.asarray(p.C, float)
        if V[:, 1].mean() < .98 or abs(abs(V[:, 0].mean()) - S.EYE[0]) > .03 or V[:, 2].mean() > E or C[:, 0].mean() < 3 * C[:, 1].mean() or np.ptp(V[:, 0]) < .08 or np.ptp(V[:, 1]) < .08: continue   # (only the red pads behind the two heads)
        p.C = np.tile(black, (len(V), 1)); m = V.mean(0)
        if not S.LEVEL: continue
        Q = V[np.array([(f[0], f[i], f[i + 1]) for f in p.F for i in range(1, len(f) - 1)])]; e1, e2 = Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]; det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; g = np.abs(det) > 1e-12; Q, e1, e2, det = Q[g], e1[g], e2[g], det[g]

        def front(x, y):  # how far forward the pad reaches at this point
            dx, dy = x - Q[:, 0, 0], y - Q[:, 0, 1]; s, w = (dx * e2[:, 1] - dy * e2[:, 0]) / det, (e1[:, 0] * dy - e1[:, 1] * dx) / det; on = (s > -1e-6) & (w > -1e-6) & (s + w < 1 + 1e-6); return (Q[:, 0, 2] + s * e1[:, 2] + w * e2[:, 2])[on].max() if on.any() else m[2]
        n0 = len(Part.all); K.legend('GT3 RS', .030, frame((m[0], m[1] + .012, 0), (1, 0, 0), (0, 1, 0)), col=RED, slot='soft', shear=.22, space=1.10, fat=.010)
        for w in Part.all[n0:]: W = np.asarray(w.V, float); h = W[:, 2] - W[:, 2].min(); W[:, 2] = np.array([front(x, y) for x, y in W[:, :2]]) + S.pick(0, .0016, .0008) + h * min(1, .0008 / max(1e-9, h.max())); w.V = W; w.N = None      # sewn on: the letters follow the pad


def perforate():
    """The middles are black cloth pricked all over in red. On the seats' backs the red fades away downwards; the cushions only show a faint weave, close up. (LOOK.insert only marks what belongs to it.)"""
    red, black = np.asarray(lin(LOOK.insert), float)[:3], np.asarray(lin(0x2b2325), float)[:3]; pitch, r, n, up = S.pick(.02, .0110, .0046), S.pick(.004, .0021, .00105), S.pick(3, 4, 10), S.pick(.001, .0011, .0007)
    for p in list(Part.all):
        if p.slot != 'soft' or not len(p.F): continue
        C = np.asarray(p.C, float)
        if np.abs(np.median(C[:, :3], 0) - red).max() > .02: continue
        p.C = C * np.r_[black / red, np.ones(C.shape[1] - 3)]; V = np.asarray(p.V, float)
        if not S.LEVEL: continue
        T3 = np.array([(f[0], f[i], f[i + 1]) for f in p.F for i in range(1, len(f) - 1)]); Q = V[T3]; N = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]); a = np.linalg.norm(N, axis=1); m = N.sum(0) / max(1e-9, a.sum())
        m /= max(1e-9, np.linalg.norm(m)); flat = abs(m[1]) > .75; ref = (0, 0, 1) if flat else (0, 1, 0)
        if a.sum() < .02 or flat and S.LEVEL < 2: continue                                       # small pieces stay plain
        side = np.cross(ref, m); side /= np.linalg.norm(side); high = np.cross(m, side); N /= np.maximum(1e-12, a)[:, None]; ok = (N @ m > .90) & (a > 1e-9); P2 = np.stack([Q @ side, Q @ high], 2); lo, hi = V[:, 1].min(), V[:, 1].max(); seat = abs(m[2]) > .6; got = {}
        for q3, q2, nn in zip(Q[ok], P2[ok], N[ok]):                                              # every point of a slanted net that falls on a face of the cloth
            e1, e2 = q2[1] - q2[0], q2[2] - q2[0]; det = e1[0] * e2[1] - e1[1] * e2[0]
            if abs(det) < 1e-12: continue
            v0, v1 = np.ceil(q2[:, 1].min() / pitch), np.floor(q2[:, 1].max() / pitch)
            for j in range(int(v0), int(v1) + 1):
                off = .5 * (j % 2); u0, u1 = np.ceil(q2[:, 0].min() / pitch - off), np.floor(q2[:, 0].max() / pitch - off)
                for i in range(int(u0), int(u1) + 1):
                    d = np.array(((i + off) * pitch, j * pitch)) - q2[0]; s, w = (d[0] * e2[1] - d[1] * e2[0]) / det, (e1[0] * d[1] - e1[1] * d[0]) / det
                    if s < 0 or w < 0 or s + w > 1: continue
                    x = q3[0] + s * (q3[1] - q3[0]) + w * (q3[2] - q3[0]) + nn * up; h = x @ m
                    if (i, j) not in got or got[i, j][0] < h: got[i, j] = (h, x, nn)
        ring_ = [(math.cos(2 * PI * k / n) * r, math.sin(2 * PI * k / n) * r) for k in range(n)]; v, f, c = [], [], []
        for (i, j), (_, x, nn) in got.items():
            if any((i + di, j + dj) not in got for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1))): continue   # nothing on the rim, where the cloth goes under the seam
            k = .25 + .75 * min(1, max(0, (x[1] - lo) / (hi - lo) - .12) / .55) if seat else 1; s1 = np.cross(ref, nn); s1 /= np.linalg.norm(s1); s2 = np.cross(nn, s1); b = len(v)
            v += [x + s1 * a1 + s2 * a2 for a1, a2 in ring_]; c += [np.asarray(lin(0x463c3e), float)[:3] if flat else black * (1 - k) + np.asarray(lin(0xa5161f), float)[:3] * k] * n; f += [(b, b + g, b + g + 1) for g in range(1, n - 1)]
        if v: c = np.asarray(c); Part(v, f, 'soft', np.c_[c, np.ones((len(c), C.shape[1] - 3))], p.group, name='red dots')


def cabin():
    """Everything but the dashboard and the steering wheel."""
    T.wear(LOOK); q = T.roof(kind='plain', ceil=T.Ceiling(ROOF_Z, 1.272), lamp='modern', handles=False); [T.pillar(q, sg, tag=None) for sg in (1, -1)]
    T.seat('bucket', -S.EYE[0], -1, look=LOOK.but(badge=' '), shell=('carbon', 0xe0ccad)); T.seat('bucket', S.EYE[0], 1, look=LOOK.but(badge=' '), shell=('carbon', 0xe0ccad), fine=False); headrests(); console(); halfcage(q); rear(q)
    side = T.Side(q, GLASS[1] - .02, DOOR, tuck=(.110, -.62, -.94), fall=GLASS)
    for sx in (1, -1):
        T.door(sx, 'modern', z0=DOOR, words='GT3 RS'); loop(sx); T.sill(sx); T.belt(sx, col=0xc4141c, post=(S.XIN - .030, 1.040, -.575))
        T.quarter(sx, side, window=[(-.610, S.BELT + .046), (-1.120, S.BELT + .066), (-.880, 1.150), (-.610, 1.215)], hook=False)
    T.backlight(q, GLASS, w0=.50, w1=.44, half0=.580); T.floor(z0=-.745); T.pedals('sport', clutch=False); perforate(); Part.all[:] = [p for p in Part.all if not (p.name == 'ambient light' and abs(np.asarray(p.V)[:, 0].mean()) > .5)]   # no line of light in the doors
