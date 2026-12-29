"""Under the slats either side of the Vela LM's spine: one bank of the 3.8 V8 each, its headers, its turbo, the charge pipe and the tubes that carry the gearbox."""
from kit.parts import *

CARB, CAST, ALU, BLACK, GOLD, HOT = 0xffffff, 0x8f959e, 0x9aa1ab, 0x15161a, 0x9c7b43, [0x8a7a5c, 0x8f6d4a, 0x7c5a58, 0x5d5a78, 0x76757c]
BAY = [(.480, -.800), (.590, -.850), (.606, -1.600), (.560, -1.735), (.205, -1.735), (.248, -1.420), (.358, -1.100)]
CYL = [-1.02 - i * .110 for i in range(4)]
CAM = lambda: spin(frame((.335, .583, sum(CYL) / 4), (0, 0, -1), (.62, .785, 0)), 0)   # x along the engine towards the tail, y up out of the cover


def pipe(pts, r, slot, col, n=None, k=6, **kw): return tube(spline(pts, S.pick(2, 4, k + 4)), r, slot, col, n=n or S.pick(5, 10, 26), smooth=60, **kw)


def aim(p, d, up=(0, 1, 0)):
    d = Vector(d).normalized(); u = Vector(up); u = u if abs(d.dot(u)) < .95 else Vector((1, 0, 0)); x = u.cross(d).normalized(); return frame(p, x, d.cross(x))


def deck(s):
    """The hole in the deck, its rolled lip, the walls below it and the slats across."""
    T = hood(s, -.70, -1.85, .95); B = Shape(BAY, [.030, .030, .050, .040, .025, .10, .10]); rolledcut(s, T, B); h = rolled(T, B, roll=(.007,) * 3, sink=.007, throat=.012, taper=.001, rim=.007, rimslot='carbon', rimcol=CARB, deep=.024, name='deck edge')
    surround(T, h, [(-.001, -.022), (-.001, -.075)], 'metal', GOLD, name='heat foil'); surround(T, h, [(-.001, -.075), (.004, -.330)], 'trim', 0x0b0c0e, name='bay'); panel(T, h.ring(-.001), -.330, 'trim', 0x060607, step=S.pick(.3, .15, .08), true=False, name='bay')
    lo, hi = h.P[:, 1].min(), h.P[:, 1].max(); n = 9; p = (hi - lo) / n; at_ = [lo + p * (i + .5) for i in range(n)]
    slats(T, h, at_, .0050, .040, -.0010, [(-.5, -1.0), (.5, -1.0), (.5, -.12), (.2, 0), (-.2, 0), (-.5, -.12)], slot='carbon', col=CARB, lean=-.034, name='deck slats')
    if S.LEVEL:  # one rib under them, quick fasteners round the panel
        ribbon(T, [(.455, lo + .012), (.430, hi - .012)], bar(.0050, .020, .0008, -.030), 'gloss', 0x101114, name='deck slats')
        for u, v in ((.625, -.90), (.632, -1.22), (.632, -1.55), (.590, -1.765), (.400, -1.768), (.440, -.845)): dzus(T.frame(u, v, .0003))


def dzus(M, r=.0095):
    """A quarter-turn fastener: a steel dish with a slot."""
    lathe([(r, -.0005), (r, .0008), (r * .82, .0013), (r * .62, .0004), (0, .0004)], S.pick(6, 8, 28), 'metal', 0x9aa1ab, M, name='fasteners')
    if S.LEVEL: box((0, 0, .0007), (r * 1.05, r * .20, .0006), 'trim', 0x0c0d10, r=0, seg=1, M=M, name='fasteners')


def bank():
    """Head, cam cover, coils and injector rail of one bank."""
    M = CAM(); L = .470; seg = S.pick(1, 2, 4)
    box((0, -.070, 0), (L, .090, .150), 'trim', CAST, r=.008, seg=seg, M=M, name='head'); box((0, -.008, 0), (L - .012, .040, .132), 'trim', 0x23262c, r=.013, seg=seg, M=M, name='cam cover'); box((0, -.026, 0), (L + .004, .008, .146), 'metal', ALU, r=.002, seg=1, M=M, name='cam cover')
    box((0, .013, 0), (L - .060, .012, .046), 'paint', 0xffffff, r=.005, seg=seg, M=M, name='coil cover')
    for z in CYL:
        u = -(z - sum(CYL) / 4)
        box((u, .021, 0), (.030, .010, .026), 'gloss', BLACK, r=.003, seg=S.pick(1, 1, 3), M=M, name='coils')
        if S.LEVEL:
            for w in (-.050, .050): box((u, .011, w), (.070, .006, .010), 'trim', 0x2e323a, r=.002, seg=1, M=M, name='cam cover')
            a, b = M @ Vector((u + .010, .026, -.010)), M @ Vector((u + .030, .020, -.060)); pipe([a[:], ((a + b) / 2 + Vector((0, .010, 0)))[:], b[:]], .0032, 'trim', 0x0c0d10, n=S.pick(4, 6, 10), name='wires')
    if S.LEVEL:
        for u in np.linspace(-L / 2 + .014, L / 2 - .014, 6):
            for w in (-.066, .066): hexbolt(M @ frame((u, -.021, w), (1, 0, 0), (0, 0, -1)), .0050, .0045)
        lathe([(.021, 0), (.021, .012), (.018, .016), (0, .016)], S.pick(8, 14, 36), 'trim', 0xe8b21a, M @ frame((-.205, .012, .034), (1, 0, 0), (0, 0, -1)), name='oil cap')
        # runners up to the plenum, which hides under the spine
    for z in CYL: pipe([(.285, .600, z + .02), (.225, .632, z + .02), (.150, .640, z + .02), (.08, .640, z + .02)], .021, 'metal', ALU, name='runners')
    if S.LEVEL: pipe([(.262, .632, CYL[0] + .06), (.262, .632, CYL[-1] - .02)], .0065, 'metal', 0x9aa1ab, n=S.pick(5, 8, 16), name='rail')


def turbo():
    """Headers into the turbo behind the bank, its two snails, the pipe forward to the cooler and the one out to the tail."""
    C = Vector((.475, .578, -1.560)); n = S.pick(8, 16, 44); q = lambda t: HOT[min(4, int(t * 5))]
    for i, z in enumerate(CYL): pipe([(.415, .520, z), (.462, .520, z - .012), (.500, .535 - i * .006, z - .06), (.500, .535 - i * .005, -1.40), (.478, .560, -1.500)], .0170, 'metal', HOT[i], n=S.pick(5, 9, 22), name='headers')
    # snails: a pipe that winds up round the shaft, thickest at its mouth
    for sg, r0, col, slot, dz in ((1, .052, 0x9aa1ab, 'metal', .052), (-1, .047, 0x6b5a4a, 'metal', -.052)):
        A = np.linspace(0, TAU * .93, S.pick(9, 18, 54)); P_ = [(C.x + math.cos(a) * r0, C.y + math.sin(a) * r0, C.z + dz) for a in A]
        tube(P_, lambda t: .012 + .017 * t, slot, col, n=S.pick(5, 10, 24), smooth=60, name='turbo'); M = aim((C.x, C.y, C.z + dz), (0, 0, sg))
        lathe([(.050, -.022), (.050, .012), (.040, .020), (.036, .040), (.040, .042), (.040, .050), (.032, .050), (.030, .010), (0, .004)], n, slot, col, M, name='turbo')
        if S.LEVEL: clamp((M @ Vector((0, 0, .046)))[:], (0, 0, sg), .0405, .010)
    lathe([(.030, -.040), (.026, -.020), (.026, .020), (.030, .040)], n, 'trim', CAST, aim(C, (0, 0, 1)), name='turbo')
    # the charge pipe: silicone bends, polished tube, clamps
    pipe([(C.x + .052, C.y + .010, C.z + .052), (.548, .625, -1.44), (.560, .655, -1.36)], .0265, 'trim', 0x1c1f25, name='hose'); pipe([(.560, .655, -1.38), (.562, .664, -1.20), (.556, .662, -.98)], .0245, 'metal', ALU, name='charge pipe'); pipe([(.556, .662, -1.00), (.548, .650, -.90), (.530, .600, -.82)], .0265, 'trim', 0x1c1f25, name='hose')
    if S.LEVEL:
        for z, y in ((-1.392, .6545), (-.992, .662)): clamp((.561, y, z), (0, .02, 1), .0272, .009)
    # out to the tail, wrapped
    pipe([(C.x, C.y, C.z - .095), (.470, .578, -1.72), (.400, .582, -1.95), (.330, .588, -2.12)], .046, 'metal', 0x7d6b52, name='downpipe')
    if S.LEVEL == 2:
        for t in np.linspace(.04, .50, 9): p = Vector((.475, .578, -1.655 - t * .30)); lathe([(.0472, -.004), (.0480, 0), (.0472, .004)], 36, 'trim', 0x5b503f, aim(p, (0, 0, 1)), name='downpipe')
    # the wastegate's screamer and a water line
    if S.LEVEL: pipe([(.520, .560, -1.50), (.560, .575, -1.56), (.568, .600, -1.68)], .0140, 'metal', HOT[2], name='headers'); pipe([(.300, .650, -.98), (.372, .668, -1.02), (.440, .660, -1.22), (.430, .630, -1.46)], .0075, 'metal', 0x8d939c, n=S.pick(5, 8, 16), name='lines'); pipe([(.380, .655, -.90), (.420, .672, -1.05), (.500, .668, -1.25), (.515, .620, -1.45)], .0065, 'trim', 0x1c4ea8, n=S.pick(5, 8, 16), name='lines')


def frame_():
    """The tubes that brace gearbox and suspension, with their nodes, and the expansion tank in front."""
    for a, b, r in (((.540, .650, -.830), (.240, .655, -1.340), .0125), ((.240, .655, -1.340), (.560, .690, -1.735), .0125), ((.240, .652, -1.340), (.225, .652, -1.760), .0110)): tube([a, b], r, 'gloss', 0x2a2d33, n=S.pick(5, 9, 24), name='frame tubes')
    M = frame((.240, .656, -1.340), (1, 0, 0), (0, 0, -1)); lathe([(.026, -.012), (.026, .010), (.020, .015), (0, .015)], S.pick(8, 14, 36), 'metal', ALU, M, name='frame tubes')
    box((.475, .615, -.905), (.120, .080, .090), 'trim', 0xb9bec6, r=.014, seg=S.pick(1, 2, 4), name='tank'); lathe([(.024, 0), (.024, .014), (.019, .019), (0, .019)], S.pick(8, 14, 36), 'gloss', 0xc4141c, frame((.475, .655, -.905), (1, 0, 0), (0, 0, -1)), name='tank')
    if S.LEVEL: hexbolt(shift(M, 0, 0, .015), .0085, .0065)


def build(s, c):
    deck(s)
    if S.LEVEL: bank(); turbo(); frame_()
    else: box((.36, .60, -1.20), (.20, .06, .52), 'trim', 0x23262c, r=0, seg=1, name='head'); tube([(.545, .650, -.90), (.560, .655, -1.40)], .024, 'metal', ALU, n=5, name='charge pipe')


def middle(s, c):
    if not S.LEVEL: return
    for sg in (1, -1):  # what the two cam covers say, readable from beside the car
        M = CAM(); O = Vector((M[0][3] * sg, M[1][3], M[2][3])); up = Vector((.62 * sg, .785, 0)).normalized(); x = Vector((0, 0, -sg)); y = up.cross(x)
        o = O + up * .0125 + y * -.046; word('3.8 BITURBO', .024, .0012, 'metal', 0xc6cbd3, frame(o, x, y), bold=.02, space=1.10, name='letters')
