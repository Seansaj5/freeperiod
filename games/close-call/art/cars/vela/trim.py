"""The Vela LM's cabin behind the dashboard, laid out like that of the Formula 1 style road car it is modelled on: one bare carbon tub with a narrow spine down the middle,
two troughs for the legs that get narrower and rise to the feet, seats that are only thin suede pads laid on the carbon, black six-point belts, a thin strip of
switches on the spine, suede side walls under a lacquered carbon sill, and a suede roof with a carbon spine, the fire button at its front end."""
from carkit import *
import carspec as S
from kit import trim as T
from kit import dash as K
from kit.trim import box, lathe, tube, plate, rect, over, frameto, wide, ease, spline, rounded, grid, sweep, lerp

SUEDE, PAD, CARB, GLAZE, SATIN, PIANO = 0x323133, 0x3b3a3c, 0xe0ccad, 0xeedaba, 0x2b2a2a, 0x0c0c0d
LIME, THREAD, WEB = 0xb4cc2c, 0xa3b160, 0x3c3b38
LOOK = T.Look(hide=SUEDE, hide2=SUEDE, insert=PAD, insert_slot='soft', thread=THREAD, thread2=0x6d7050, cord=0x1c1b1a, dark=0x181716, plastic=SATIN, lining=0x39383a, carpet=0x2c2a28, glow=0xd9ff43, accent=('carbon', CARB), name='VELA LM', badge='VELA', pattern=('plain',))
#          y, z, half the flat middle, half width, how far the sides stand out: a shell with a narrow neck and a tower for the head
BACK = [(.270, .000, .120, .222, .070), (.345, -.020, .118, .238, .100), (.440, -.044, .118, .240, .108), (.530, -.066, .122, .236, .092), (.620, -.088, .126, .226, .066), (.695, -.106, .122, .206, .046), (.755, -.119, .108, .176, .034), (.810, -.128, .096, .150, .030), (.870, -.134, .092, .142, .032), (.940, -.138, .094, .146, .034), (1.010, -.142, .092, .142, .030), (1.070, -.149, .080, .122, .018), (1.110, -.158, .066, .100, .006)]
HIP = .444                                                                          # height of the seat pan
XC = S.EYE[0]


def foot(): return (S.XIN + .066, S.SCREEN_Y + .010, S.SCREEN_Z - .110)             # where the windscreen's pillars stand: the road must be free to 14 degrees left


def cabin():
    """Everything but the dashboard and the steering wheel."""
    T.wear(LOOK); q = T.roof(kind='smooth', ceil=T.Ceiling(-.62), visors=False, lamp=None, handles=False); ridge(q)
    for sg in (1, -1): T.pillar(q, sg, tag=None, r=.68, foot=foot()); band(q, sg); shoulder(sg); leg(sg); side(sg, q)
    keep = T.BACKS['race']; T.BACKS['race'] = BACK
    try:
        for x, o in ((-XC, -1), (XC, 1)): seat(x, o < 0); T.harness(x, kind='race', col=WEB, bar=(.80, -.36))
    finally: T.BACKS['race'] = keep
    spine(); rear(q)
    with T.gather() as g: T.pedals('race', clutch=False, rest=False, plate_=False)
    g.move(Matrix.Translation((0, .135, .050)))


def nap(p, k=.085):
    """Suede is never one even tone: brushed one way here, the other way there."""
    if p is None or not S.LEVEL: return p
    V = np.asarray(p.V, float); f = lambda a, b, c, d: np.sin(V[:, 0] * a + V[:, 1] * b + V[:, 2] * c + d); n = f(31, 17, 23, .4) + f(-19, 41, 37, 1.9) * .8 + f(67, -29, 53, 4.1) * .6 + f(-88, 71, -97, 2.2) * .45 + f(151, 133, 119, .9) * .3
    p.C = p.C * (1 + k * np.clip(n / 1.6, -1, 1))[:, None]; return p


# ------------------------------------------------------------------------------------------------ the tub

def turned(P, R, n):
    """An open line with its corners rounded: every corner becomes n + 1 points, so that lines at different places have the same number."""
    P = [np.asarray(p, float) for p in P]; Q = [P[0]]
    for a, b, c, r in zip(P, P[1:], P[2:], R):
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); r = min(r, lu * .49, lv * .49); p, s = b + u / lu * r, b + v / lv * r; Q += [(1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * s for t in np.linspace(0, 1, n + 1)]
    return np.array([*Q, P[-1]])


Z = [-.62, -.40, -.26, -.10, .08, .22, .30, .345, .42, .55, .70, .85, .97, 1.04]
YF = pchip(Z, [.47, .46, .445, .424, .430, .462, .480, .476, .400, .318, .306, .330, .390, .470])           # the trough's floor: the pan, its front lip, the leg room, up to the feet
XI = pchip([-.62, .10, .35, .70, 1.04], [.060, .060, .072, .110, .150]); XO = pchip([-.62, -.2, .25, .45, .70, 1.04], [.640, .640, .632, .612, .560, .490])
TOP = pchip([-.62, -.30, .02, .30, .52, .75, 1.04], [.640, .640, .630, .610, .640, .660, .700])                # the spine
WALL = .610                                                                         # where the carbon ends and the suede wall begins


def leg(sg):
    """One trough of the tub, from the middle of the spine to the foot of the side wall; the bulkhead over its end."""
    m = S.pick(1, 3, 11); G = []
    for z in wide(S.REAR + .004, 1.04, S.pick(12, 29, 150)):
        t, f, a, b = (float(k(z)) for k in (TOP, YF, XI, XO)); G.append([(sg * x, y, z) for x, y in turned([(0, t), (a - .012, t), (a + .012, f), (b - .03, f), (b + .014, WALL), (b + .034, WALL + .030)], [.016, .045, .070, .004], m)])
    towards_(grid(np.array(G), 'carbon', CARB, name='tub', smooth=50), (sg * .36, 1.2, .1))
    e = np.array(G[-1]); top = [(p[0], .800, 1.055) for p in e]; towards_(grid(np.array([e, (e + top) / 2 + (0, 0, .008), top]), 'carbon', CARB, name='bulkhead'), (0, .7, 0))
    x = sg * .355; y, z = float(YF(.42)), .395                                      # the cross-beam's little lever, and two ribs on the floor of the leg room
    box((x, y + .058, z + .004), (.050, .012, .020), 'metal', 0xb98a2e, r=.003, seg=S.pick(1, 1, 3), name='lever')
    for d in (S.pick((), (-.09, .09), (-.11, 0, .11))): tube([(x + d * (1 - .35 * t), float(YF(k)) + .0010, k) for t, k in ((t, lerp(.55, .92, t)) for t in wide(0, 1, S.pick(2, 5, 12)))], .0045, 'carbon', CARB, n=S.pick(3, 5, 9), name='tub')


def towards_(p, at):
    c, n = 0, 0
    for f in p.F: a, b, d = (p.V[i] for i in f[:3]); k = np.cross(b - a, d - a); c += float(np.dot(k, np.asarray(at, float) - a))
    if c < 0: p.F = [f[::-1] for f in p.F]
    return p


def wallskin(sg, z0=-.420, z1=1.05):
    """The side of the cabin over the tub as a Cloth: u = z, v = the way up from the tub's edge to the window."""
    zs = wide(z0, z1, 60); n = 9; G = []
    for z in zs:
        b = float(XO(z)) + .014; k = float(ease((z - .30) / .45)); s = turned([(b, WALL), (b + .006 + .010 * k, WALL + .040), (S.XIN - .040 - .010 * k, .706), (S.XIN - .026, .738)], [.03, .03], n); G.append([(sg * x, y, z) for x, y in s])
    G = np.array(G).transpose(1, 0, 2); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]); v = wide(0, d[-1], 24); G = np.array([[[np.interp(t, d, G[:, i, k]) for k in range(3)] for i in range(len(zs))] for t in v])
    return T.Cloth(zs, v, G, (sg * .2, 1.0, .1)), d[-1]


def side(sg, q):
    """The suede wall with its long flat pad, the scoop to pull the door, a slotted air outlet beside the wheel, and the lacquered sill above it."""
    c, v = wallskin(sg); z0, z1 = -.419, 1.049
    hole = rounded([(.150, v - .046), (.268, v - .040), (.262, v - .010), (.160, v - .012)], .012, S.pick(1, 3, 7)); air = rounded([(.330, v - .052), (.440, v - .044), (.440, v - .018), (.330, v - .024)], .010, S.pick(1, 3, 6))
    nap(c.pane([(z0, .001), (z1, .001), (z1, v - .001), (z0, v - .001)], 'soft', SUEDE, res=S.pick(.022, .022, .0065), edge=.003, sink=.0014, holes=[hole, air] if S.LEVEL else [], name='side wall'))
    if S.LEVEL:
        for o, d in ((hole, .024), (air, .016)): c.pane(T.inset(o, -.003), 'trim', 0x0d0d0d, res=.03, edge=0, lift=-d, name='scoop'); c.rib(o, [(-.0055, -.004), (-.0040, .0016), (.0004, .0026), (.0036, .0002), (.0036, -d)], 'trim', SATIN, closed=True, step=.008, name='scoop')
        for i in range(S.pick(0, 5, 7)): u = .345 + i * .080 / S.pick(1, 4, 6); c.rib([(u, v - .053), (u + .010, v - .020)], [(-.0026, -.010), (-.0014, .0004), (.0014, .0004), (.0026, -.010)], 'trim', SATIN, lift=-.001, step=.02, name='air outlet')
    pad = rounded([(-.330, .018), (.560, .018), (.470, .072), (.130, v - .054), (-.330, v - .040)], [.02, .03, .05, .05, .02], S.pick(2, 4, 8)); nap(c.pane(pad, 'soft', PAD, res=S.pick(.016, .016, .0058), edge=.008, sink=.0040, puff=.006, lift=.0050, wall=.002, name='wall pad')); c.sew(T.inset(pad, .010), closed=True, lift=.0100)
    P = lambda z: turned([(S.XIN - .027, .737), (S.XIN - .020, .756), (S.XIN - .002, S.BELT + .008), (S.XIN + .020, S.BELT + .007)], [.014, .014], S.pick(1, 3, 6)); G = np.array([[(sg * x, y, z) for x, y in P(z)] for z in wide(-.420, 1.050, S.pick(5, 12, 40))])      # the sill
    towards_(grid(G, 'carbon', GLAZE, name='sill', smooth=60), (0, 1.4, .1)); c.pipe([(z0, v), (z1, v)], .0022, 'soft', 0x151514, .0004, name='seam')
    with T.gather() as g:                                                          # behind the door: carbon below, suede above
        sd = T.Side(q, S.REAR, -.415); k = sd.c; b = S.BELT + .05
        k.pane([(sd.z0 + .001, S.FLOOR + .25), (sd.z1 - .001, S.FLOOR + .25), (sd.z1 - .001, b), (sd.z0 + .001, b)], 'carbon', CARB, res=.03, edge=0, name='quarter'); k.pane([(sd.z0 + .001, b), (sd.z1 - .001, b), (sd.z1 - .001, 1.2995), (sd.z0 + .001, 1.2995)], 'soft', LOOK.lining, res=.03, edge=.004, sink=.002, name='quarter')
        tube([k.at([(sd.z1 + .0005, y)], .004)[0][0] for y in wide(.42, 1.297, S.pick(6, 10, 22))], .0085, 'soft', T.RUBBER, n=S.pick(4, 6, 10), name='door seal')
    if sg < 0: g.mirror(); [Part.all.remove(p) for p in g]


def band(q, sg):
    """The band of lacquered carbon round the teardrop of the side window: over the door, down the pillar in one curve, and back along the sill."""
    h, zh = q.half, S.HEADER[0]; F = foot(); e = lambda z: float(q.edge(z)) - .020; A = (h + .016, e(zh) - .004, zh + .034)
    P = [(h + .012, e(-.40) - .010, -.400), (h + .013, e(-.15) - .004, -.150), (h + .014, e(.06) - .003, .060), A] + [(A[0] + (F[0] - A[0]) * t ** 1.22 + .012, A[1] + (F[1] - A[1]) * t + .004 * math.sin(PI * t), A[2] + (F[2] - A[2]) * t - .012) for t in (.25, .5, .75, .92)]
    c = spline([(sg * x, y, z) for x, y, z in P], S.pick(2, 4, 10)); n = len(c); up = np.array([(-sg * .9, -.25, -.34 * float(ease((i / n - .4) / .3))) for i in range(n)])
    sweep(c, rounded([(-.0125, -.0060), (.0125, -.0060), (.0125, .0060), (-.0125, .0060)], .0040, S.pick(1, 2, 4)), 'carbon', GLAZE, up=up, smooth=60, name='window band')


def shoulder(sg):
    """The car's own shoulder as the driver sees it, outside his window: between the door's edge and the fender the real skin lies lower than he may look."""
    Z = np.linspace(-.40, 1.02, S.pick(6, 16, 60)); U = np.linspace(0, 1, S.pick(3, 5, 14)); out = pchip([-.40, .10, .62, 1.02], [.060, .046, .040, .034]); G = []
    for z in Z: w = float(out(z)); G.append([(sg * (S.XIN + .012 + w * u), S.BELT + .004 - .010 * u + .012 * math.sin(PI * min(1, u * 1.15)) - .030 * max(0, u - .8) / .2 * (z > .2), z) for u in U] + [(sg * (S.XIN + .012 + w + a), S.BELT - .006 - .030 * (z > .2) - b, z) for a, b in ((.012, .030), (.026, .075), (.034, .130))])      # and down to the body
    p = grid(np.array(G), 'carbon', GLAZE, name='shoulder', smooth=60); n = np.cross(p.V[p.F[0][1]] - p.V[p.F[0][0]], p.V[p.F[0][2]] - p.V[p.F[0][0]])
    if n[1] < 0: p.F = [f[::-1] for f in p.F]


# ------------------------------------------------------------------------------------------------ seats

def seat(x, fine):
    """A carbon shell that belongs to the tub, and the pads on it: head, a narrow one up the back with pressed chevrons, two at each side, and the big one to sit on."""
    lift = S.EYE[1] - S.FLOOR - 1.003; z = S.EYE[2] - .143
    with T.gather() as g:
        b = T.Slab(BACK, .040, .055, .30, fat=.030); f, u, vt, up = b.front, b.u, b.v, b.at; wr, a, ed = u['wrap'], u['seam'], u['edge']
        f.pane([(-wr - .004, .0), (wr + .004, .0), (wr + .004, vt - .0008), (-wr - .004, vt - .0008)], 'carbon', CARB, res=.015, edge=0, name='seat shell'); e = b.end - wr; b.hind.pane([(-e, .0), (e, .0), (e, vt - .001), (-e, vt - .001)], 'carbon', CARB, res=.018, edge=0, name='seat shell')
        si = u['side']; f.pipe([*[(-si, t) for t in wide(.004, vt * .94, 14)], (-si * .97, vt * .985), (-si * .86, vt - .002), (0, vt - .001), (si * .86, vt - .002), (si * .97, vt * .985), *[(si, t) for t in wide(vt * .94, .004, 14)]], .0042, 'soft', 0x1b1a19, .0010, name='shell edge')
        def pad(o, r, nm='seat pad', puff=.007, **kw): o = rounded(o, r, S.pick(2, 4, 7)); nap(f.pane(o, 'soft', PAD, res=S.pick(.0100, .0100, .0048), edge=.008, sink=.0080, puff=puff, lift=.0085, wall=.002, name=nm, **kw)); f.sew(T.inset(o, .0085), closed=True, lift=.0145); f.pipe(o, .0022, 'soft', 0x1c1b1a, .0030, closed=True, name='pad edge'); return o
        w = a * .92; pad([(-w * .96, up(.845)), (w * .96, up(.845)), (w * 1.04, up(.94)), (w * .92, vt - .030), (-w * .92, vt - .030), (-w * 1.04, up(.94))], [.03, .03, .05, .035, .035, .05], 'headrest', .014)
        mid = pad([(-w, .020), (w, .020), (w, up(.560)), (w * .36, up(.700)), (w * .30, up(.790)), (-w * .30, up(.790)), (-w * .36, up(.700)), (-w, up(.560))], [.012, .012, .04, .04, .016, .016, .04, .04])
        if S.LEVEL:                                                                 # the pressed chevrons
            for i in range(S.pick(0, 9, 15)):
                y = up(.330) + i * .0265 * S.pick(1, 15 / 9, 1); k = min(w * .74, float(np.interp(y + .035, [up(.56), up(.70)], [w * .74, w * .22])))
                f.rib([(-k, y + k * .62), (0, y), (k, y + k * .62)], [(-.0036, -.001), (-.0016, .0016), (.0016, .0016), (.0036, -.001)], 'soft', 0x625e5a, lift=.0155, step=.012, name='chevrons')
        for sg in (1, -1):
            m = lambda o: [(sg * p, y) for p, y in o][::sg]; pad(m([(a + .010, .030), (ed, .030), (ed, up(.420)), (a + .010, up(.420))]), .022, 'seat bolster'); pad(m([(a + .012, up(.445)), (ed, up(.445)), (ed - .004, up(.580)), (a + .030, up(.640)), (a + .012, up(.600))]), [.022, .022, .04, .03, .03][::sg], 'seat bolster')
        T.slits(b, LOOK, [(sg * a * .62, (up(.735) + up(.80)) / 2 + .004) for sg in (1, -1)], w=a * .70, h=.026)
        T.embroider(f, 'VELA', .024, (0, (up(.845) + vt - .030) / 2), LOOK, lift=.0240)
    g.move(Matrix.Translation((x, S.FLOOR + lift, z)))
    # -- the pad to sit on lies in the pan: follows the tub's floor up to the lip, with a slot for the belts and a thin pad at each thigh
    us, vs = wide(-.24, .24, 33), wide(-.235, .345, 40); s = 1 if x > 0 else -1; rise = lambda p, z: .085 * float(ease((abs(p) - .150) / .085)) * (1 - .55 * float(ease((z - .10) / .22)))
    c = T.Cloth(us, vs, np.array([[(x + p * .985, float(YF(z_)) + .006 + rise(p, z_), z_) for p in us] for z_ in vs]), (x, 2, 0)); slot = rect(.052, .026, .012, 0, .045, n=S.pick(2, 4, 6))
    o = rounded([(-.150, -.225), (.150, -.225), (.168, .100), (.150, .318), (-.150, .318), (-.168, .100)], [.02, .02, .10, .045, .045, .10], S.pick(2, 4, 8)); nap(c.pane(o, 'soft', PAD, res=S.pick(.012, .010, .0045), edge=.010, sink=.010, puff=.012, lift=.012, wall=.004, holes=[slot[::-1]] if S.LEVEL else [], name='seat cushion')); c.sew(T.inset(o, .011), closed=True, lift=.0200); c.pipe(o, .0024, 'soft', 0x1c1b1a, .0040, closed=True, name='pad edge')
    if S.LEVEL: c.pane(T.inset(slot, -.002), 'trim', 0x0a0a0a, res=.03, edge=0, lift=.004, name='belt slot'); c.pipe(slot, .0036, 'trim', SATIN, .0200, closed=True, step=.006, name='belt slot')
    for sg in (1, -1): o = rounded([(sg * p, y) for p, y in ((.176, -.150), (.232, -.150), (.232, .110), (.186, .150))][::sg], .018, S.pick(2, 4, 7)); nap(c.pane(o, 'soft', PAD, res=S.pick(.012, .012, .0048), edge=.007, sink=.007, puff=.006, lift=.0080, wall=.002, name='thigh pad')); c.sew(T.inset(o, .0085), closed=True, lift=.0130)


# ------------------------------------------------------------------------------------------------ the spine, the roof, the rear

def spine():
    """The strip of switches on the middle of the tub, and the suede arm pad with pressed slats behind it."""
    a, b = .045, .335; y = lambda z: float(TOP(z)); t = math.atan2(y(b) - y(a), b - a); zm = (a + b) / 2; M = over(0, (y(a) + y(b)) / 2 + .0008, zm, t); n = S.pick(1, 3, 7); L = (b - a) / 2
    o = rounded([(-.0200, -L), (.0200, -L), (.0270, -L * .2), (.0270, L * .72), (.0215, L), (-.0215, L), (-.0270, L * .72), (-.0270, -L * .2)], [.019, .019, .05, .03, .014, .014, .03, .05], n); O = np.asarray(o)
    K.ringband(M, [(K.grow(O, .0060), -.004), (K.grow(O, .0050), .0040), (K.grow(O, .0030), .0062), (K.grow(O, .0008), .0060), (O, .0030)], 'carbon', GLAZE, name='switch strip', to=(0, 0, 9)); plate(o, .0028, 'trim', SATIN, M, name='switch strip'); at = lambda v, h=.0028: M @ Matrix.Translation((0, v, h))
    u = at(L - .026); plate(rect(.026, .020, .004, n=n), .0040, 'trim', 0x1c1c1c, u, r=.0010, name='usb'); box((0, 0, .0042), (.0125, .0052, .0008), 'trim', 0x050505, r=0, seg=1, M=u, name='usb')
    p = at(L * .36); w = rect(.040, .060, .006, n=n); K.ringband(p, [(K.grow(w, .0024), 0), (K.grow(w, .0014), .0022), (w, .0018), (w, .0002)], 'trim', SATIN, name='brake switch', to=(0, 0, 9)); plate(w, .0003, 'trim', 0x0a0a0a, p, name='brake switch'); r = p @ Matrix.Translation((0, -.010, .0004)) @ Matrix.Rotation(.10, 4, 'X'); plate(rect(.034, .034, .005, n=n), .0075, 'trim', 0x232323, r, r=.0018, seg=S.pick(1, 1, 3), name='brake switch')
    if S.LEVEL: K.icon('brake' if 'brake' in K.ICON else 'lamp', .0150, r @ Matrix.Translation((0, 0, .0078)), w=.10)
    for i, (nm, col) in enumerate((('hazard', 0xff3a2a), ('defrost', K.WHITE), ('fog', K.WHITE))):
        k = at(-L * .22 - i * .036); lathe([(.0150, 0), (.0148, .0024), (.0134, .0032), (.0130, .0022)], S.pick(8, 18, 44), 'trim', SATIN, k, name='key'); lathe([(.0128, .0022), (.0126, .0060), (.0114, .0070), (0, .0064)], S.pick(8, 18, 44), 'trim', 0x232323, k, name='key'); f = k @ Matrix.Translation((0, 0, .0073))
        if S.LEVEL: K.ribbon(TRI, .0010, f, col) if nm == 'hazard' else K.icon(nm if nm in K.ICON else 'lamp', .0125, f, w=.11)
    us, vs = wide(-.058, .058, 25), wide(-.330, .020, 30); c = T.Cloth(us, vs, np.array([[(p, y(z) - .030 * float(ease((abs(p) - .034) / .024)), z) for p in us] for z in vs]), (0, 2, -.1)); o = rounded([(-.054, -.325), (.054, -.325), (.054, .010), (-.054, .010)], .012, n)
    nap(c.pane(o, 'soft', PAD, res=S.pick(.012, .012, .0045), edge=.007, sink=.006, puff=.012, lift=.0080, wall=.006, name='arm pad')); c.sew(T.inset(o, .010), closed=True, lift=.0170)
    for i in range(S.pick(0, 7, 13)): z = -.285 + i * .0195 * S.pick(1, 2, 1); c.rib([(-.030, z), (.030, z)], [(-.0042, -.002), (-.0024, .0016), (.0024, .0016), (.0042, -.002)], 'soft', 0x625e5a, lift=.0195, step=.012, name='arm pad')


TRI = [K.shut((-.0056, -.0036), (.0056, -.0036), (0, .0060)), K.shut((-.0026, -.0018), (.0026, -.0018), (0, .0027))]


def ridge(q):
    """The carbon housing along the middle of the roof, wider at its front end, where the mirror hangs and the fire button sits."""
    zs = wide(-.55, S.HEADER[0] - .030, S.pick(5, 12, 40)); w = pchip([-.55, -.10, .06, S.HEADER[0]], [.036, .040, .062, .074]); d = pchip([-.55, -.10, .06, S.HEADER[0]], [.010, .014, .022, .026]); m = S.pick(1, 3, 6)
    G = []
    for z in zs: y = float(q.mid(z)); a, h = float(w(z)), float(d(z)); G.append([(x, v, z) for x, v in turned([(-a - .012, y + .006), (-a, y - h), (a, y - h), (a + .012, y + .006)], [.014, .014], m)])
    towards_(grid(np.array(G), 'carbon', CARB, name='roof spine', smooth=50), (0, .5, -.1)); e = np.array(G[-1]); c = e.mean(0) + (0, .010, .012); towards_(grid(np.array([e, e * .5 + c * .5 + (0, 0, .006), np.repeat(c[None], len(e), 0)]), 'carbon', CARB, name='roof spine'), (0, 1.2, 2))
    B = lambda x, z: frameto((x, float(q.mid(z)) - float(d(z)) - .0004, z), (-1, 0, 0), (0, .0, -1), (0, -1, 0))[0]
    if S.LEVEL: [T.screw(B(sg * .026, z), .0040, 0x8b8a88) for z in (-.46, -.28, -.10) for sg in (1, -1)]
    M = B(.030, S.HEADER[0] - .082); n = S.pick(10, 24, 64); lathe([(.0200, -.002), (.0200, .0050), (.0184, .0072), (.0160, .0072), (.0150, .0050)], n, 'metal', 0xc9c7c2, M, name='fire button'); lathe([(.0150, .0050), (.0140, .0066), (0, .0070)], n, 'gloss', 0xb01a18, M, name='fire button')
    if S.LEVEL: K.ribbon([K.shut((-.0032, -.0070), (.0032, -.0070), (.0032, .0030), (-.0032, .0030)), [(0, .0030), (0, .0066)], [(-.0044, .0064), (.0040, .0064)], [(-.0044, .0064), (-.0060, .0010)]], .0011, M @ Matrix.Translation((0, 0, .0074)), K.WHITE)


def rear(q):
    """The carbon bulkhead behind the seats. There is no rear window: the mirror shows a camera's picture."""
    h = S.XIN - .02; top = float(q.mid(-.60)) + .01; u, v = wide(-h, h, 40), wide(.40, top, 40); X, Y = np.meshgrid(u, v); c = T.Cloth(u, v, np.stack([X, Y, S.REAR + .012 + .035 * np.abs(X / h) ** 4 + .030 * np.cos(np.clip(X / .10, -1, 1) * PI / 2) ** 2], 2), (0, .9, 0)); m = 1.02
    c.pane([(-h + .001, .401), (h - .001, .401), (h - .001, m), (-h + .001, m)], 'carbon', CARB, res=.034, edge=0, name='rear wall'); c.pane([(-h + .001, m), (h - .001, m), (h - .001, top - .001), (-h + .001, top - .001)], 'soft', LOOK.lining, res=.03, edge=.005, sink=.002, name='rear wall'); c.pipe([(-h, m), (h, m)], .0030, 'soft', 0x1b1a19, .0004, name='seam')
    if S.LEVEL:
        for sg in (1, -1):
            for y in (.56, .72, .88): P, N = c.at([(sg * .085, y)]); T.screw(frameto(P[0], (-1, 0, 0), (0, 1, 0), (0, 0, 1))[0], .0044, 0x8b8a88)
