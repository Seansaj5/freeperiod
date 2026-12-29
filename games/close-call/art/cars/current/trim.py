"""The Current GT's cabin behind the dashboard: a bright, calm lounge for five under a roof of glass.

Seats in knitted cloth between cream leather, doors with a broad inlay of pale oak and a thread of blue light, a console that floats over an open tray, with a
selector cut like a glass stopper, two leaning beds for telephones and cup holders under a lid of oak slats; pedals marked + and -; a load bay behind the bench.
Pieces from art/kit/trim.py; the console and the pedals' marks are this car's own."""
import contextlib
from carkit import *
import carspec as S
from kit import trim as T
from kit.trim import key, ring, rect, over, cups, armbox, word, sign, best, wide, arc, frameto, rounded, inset, lerp

CREAM, SAND, KNIT, TAUPE, SLATE, OAK, THREAD, BLUE = 0xd8cbb8, 0xb6a78f, 0x969a9f, 0x6f665b, 0x37393d, 0xb08d66, 0x69aaff, 0x69aaff
LOOK = T.Look(hide=CREAM, hide2=SAND, insert=KNIT, insert_slot='soft', thread=THREAD, thread2=0x8f8069, cord=0x7b6f60, dark=0x37322c, plastic=TAUPE, carpet=0x5b554e, mat=0x6d665d, lining=0xcfc6b8,
              accent=('leather', SAND), bright=('metal', 0xaab0b9), glow=BLUE, name='CURRENT', badge='GT', pattern=('roll', .058, .0060))
F, E = S.FLOOR, S.EYE[2]
DOOR, BACK = (-.330, .945), (-1.258, -.346)                   # front and rear doors (z0, z1), as cut in body.py
POST, CREASE = -.338, E - 1.0                                  # middle pillar; crease of the bench
GLASS = (.990, -2.110)                                         # foot of the rear window (y, z)
WINDOW = [(-1.292, .978), (-1.650, .984), (-1.800, 1.062), (-1.735, 1.165), (-1.500, 1.296), (-1.292, 1.312)]      # the third side window
DECK = .500                                                    # height of the console


def knit(p):
    """Melange: every stitch a slightly different thread, and fine ribs."""
    rng = np.random.default_rng(3); n = len(p.V); f = 1 + rng.normal(0, .055, n) + .05 * np.sin(p.V[:, 0] * 420) * np.sin(p.V[:, 1] * 300 + p.V[:, 2] * 300); p.C = np.clip(p.C * f[:, None], 0, 1)


@contextlib.contextmanager
def knitted():
    """In the best version the cloth of seats and doors really is knitted: rows of small folded loops over the kit's padded inserts."""
    was = T.fill
    def fill(c, o, *a, **kw):
        p = was(c, o, *a, **kw)
        if S.LEVEL == 2 and kw.get('name', 'seat insert') in ('seat insert', 'door insert') and p is not None and p.slot == 'soft': loops(c, np.asarray(o, float), p)
        return p
    T.fill = fill
    try: yield
    finally: T.fill = was


def loops(c, L, p, w=.0062, h=.0050):
    """One loop: two slender leaves that meet below, each folded along its middle."""
    T_ = BVHTree.FromPolygons([tuple(v) for v in p.V], [tuple(f) for f in p.F]); lo, hi = L.min(0), L.max(0); u, v = np.arange(lo[0], hi[0], w), np.arange(lo[1], hi[1], h); q = np.stack(np.meshgrid(u, v), 2).reshape(-1, 2); q = q[T.within(L, q)]; q = q[T.away(L, q) > .0075]
    leaf = np.array([(.44, .62, .0015), (.47, .02, .0005), (.05, -.52, .0015), (.03, .10, .0005)]); two = np.concatenate([leaf, leaf * [-1, 1, 1]]); uv = q[:, None] + two[None, :, :2] * [w, h]; P, N = [np.asarray(a, float).reshape(-1, 3) for a in c.at(uv.reshape(-1, 2), 0.0)[:2]]; up = np.tile(two[:, 2], len(q)); out, ok = np.empty_like(P), np.ones(len(P), bool)
    for i, (a, n) in enumerate(zip(P, N)):
        k = T_.ray_cast(Vector(a + n * .020), Vector(-n), .040)[0]; ok[i] = k is not None; out[i] = np.array(k) + n * up[i] if k is not None else a
    ok = ok.reshape(-1, 8).all(1); out = out.reshape(-1, 8, 3)[ok]; n = len(out); rng = np.random.default_rng(4); tone = np.repeat(lin(KNIT)[None] * np.array([.88, .97, 1.05, 1.16])[rng.integers(0, 4, n)][:, None], 8, 0); f = np.array([(0, 1, 2), (0, 2, 3), (4, 6, 5), (4, 7, 6)]); g = (np.arange(n)[:, None, None] * 8 + f[None]).reshape(-1, 3); V = out.reshape(-1, 3)
    a, b, d = V[g[:, 0]], V[g[:, 1]], V[g[:, 2]]; flip = (np.cross(b - a, d - a) * N.reshape(-1, 8, 3)[ok].reshape(-1, 3)[g[:, 0]]).sum(1) < 0; g[flip] = g[flip][:, ::-1]; T.tris(V, g, 'soft', np.clip(tone, 0, 1), name='knit')


def slats(p, sg):
    """The inlay p of a door becomes the dark ground of a row of oak slats, which carry the dashboard's face on round the cabin."""
    p.C = np.tile(lin(0x3b2d22), (len(p.V), 1)); T_ = BVHTree.FromPolygons([tuple(v) for v in p.V], [tuple(f) for f in p.F]); pitch = S.pick(.0250, .0125, .0125); w = pitch * .60; z0, z1 = p.V[:, 2].min(), p.V[:, 2].max(); rng = np.random.default_rng(11); base = lin(OAK); V, Fc, Q = [], [], []
    hit = lambda z, y: T_.ray_cast(Vector((0, y, z)), Vector((sg, 0, 0)))[0]; ys = np.arange(p.V[:, 1].min(), p.V[:, 1].max(), .0015); prof = [(-w / 2, .0004), (-w / 2, -.0044), (-w * .32, -.0054), (w * .32, -.0054), (w / 2, -.0044), (w / 2, .0004)] if S.LEVEL else [(-w / 2, .0004), (-w / 2, -.0050), (w / 2, -.0050), (w / 2, .0004)]; m = len(prof)
    for i in range(int((z1 - z0) / pitch)):
        z = z0 + (i + .5) * pitch; on_ = [y for y in ys if hit(z - w / 2, y) and hit(z + w / 2, y)]
        if not on_ or abs(z - POST) < .058: continue
        for run in np.split(np.array(on_), np.where(np.diff(on_) > .004)[0] + 1):                        # above and below the bowl of the door handle
            if run[-1] - run[0] < .015: continue
            tone = base * (1 + rng.uniform(-.15, .13)) * np.array([1, 1 + rng.uniform(-.03, .02), 1 + rng.uniform(-.07, .04)]); ph = rng.uniform(0, 6); vs = np.linspace(run[0] + .0022, run[-1] - .0022, S.pick(2, 2, 9)); k = len(V)
            for y in vs:
                x = hit(z, y).x if hit(z, y) else hit(z - w / 2, y).x
                for dz, d in prof: V.append((x + sg * d, y, z + dz)); Q.append(tone * ((.90 + .11 * math.sin(y * 130 + ph + dz * 900) + .05 * math.sin(y * 400 + ph * 3 + dz * 2100)) if d < -.005 else .62))
            Fc += [(k + a * m + j, k + a * m + j + 1, k + (a + 1) * m + j + 1, k + (a + 1) * m + j) for a in range(len(vs) - 1) for j in range(m - 1)] + [tuple(range(k, k + m)), tuple(range(k + (len(vs) - 1) * m, k + len(vs) * m))[::-1]]
    T.towards(Part(np.array(V), Fc, 'soft', np.clip(np.array(Q), 0, 1), name='slats of oak', smooth=35), (0, S.BELT, (z0 + z1) / 2))


def stopper(M):
    """The selector: a cut stopper of pale glass in a bright collar, standing in a ring of light."""
    n = S.pick(12, 24, 60); b = LOOK.bright; lathe([(.0345, -.0010), (.0345, .0014), (.0330, .0024), (.0300, .0024), (.0292, .0008)], n, *b, M, name='shifter'); lathe([(.0292, .0010), (.0262, .0010)], n, 'glow', BLUE, M, name='shifter')
    k = 10; lathe([(.0245, -.001), (.0262, .0040), (.0258, .0140), (.0222, .0290), (.0205, .0320)], k, 'gloss', 0x8fb4da, M, smooth=0, name='shifter'); lathe([(.0205, .0320), (.0196, .0344), (.0170, .0352), (.0162, .0342), (0, .0342)], n, *b, M, name='shifter')
    C = M @ Matrix.Translation((0, 0, .0344)); lathe([(.0150, 0), (.0146, .0006), (0, .0010)], n, 'gloss', T.PIANO, C, name='shifter'); word('P', .0130, C @ Matrix.Translation((0, 0, .0011)), 'glow', 0xe9f2ff)
    for i, ch in enumerate('RND'): word(ch, .0092, M @ Matrix.Translation((-.0520, .0230 - i * .0230, .0008)), 'glow', BLUE if i == 2 else 0xd6dde8, least=1)


def tambour(O, w, v0, v1, n, h=.0052):
    """A lid of oak slats that rolls away into the console, from v0 to v1 along it."""
    step = (v1 - v0) / n; rng = np.random.default_rng(5)
    for i in range(n): box((0, v0 + step * (i + .5), h / 2 - .0006), (w, step - .0016, h), 'soft', T_tone(OAK, 1 + rng.uniform(-.12, .10)), r=.0014 if S.LEVEL else 0, seg=S.pick(1, 1, 3), M=O, name='tambour')
    key(O @ Matrix.Translation((0, v0 + step * .5, h - .0008)), rect(w * .30, .0042, .0018, n=3), .0022, *LOOK.bright, .0006, name='tambour')


def T_tone(c, k): return sum(int(min(255, (c >> s & 255) * k)) << s for s in (16, 8, 0))


def console():
    """A beam of cream leather that floats from the armrest to under the screen, on one foot at the back and a slim metal frame in front."""
    W, y = .1060, DECK; a0, a1, t1, zf = -.455, -.070, .205, .392; br = LOOK.bright; ck = .0220
    side = rounded([(a0, F + .004), (a0 + .150, F + .004), (a0 + .175, y - .078), (zf - .130, y - .078), (zf, y + .042), (zf - .014, y + .062), (t1, y), (a1 - .03, y - .004), (a0, y - .004)], [.02, .02, .05, .09, .016, .010, .07, .01, .03], S.pick(2, 4, 8))
    core = [(a0, F + .004), (a0 + .148, F + .004), (a0 + .173, y - .077), (zf - .131, y - .077), (zf - .001, y + .041), (zf - .015, y + .060), (t1 + .004, y - .001), (t1 + .004, y - .058), (a1 + .004, y - .058), (a1 + .004, y - .008), (a0, y - .008)]
    for x, t, sh, r in ((-W, ck, side, .0105), (W - ck, ck, side, .0105), (-W + ck - .001, 2 * (W - ck) + .002, core, 0)): M, fl = frameto((x, 0, 0), (0, 0, 1), (0, 1, 0), (1, 0, 0)); plate(np.array([(a * fl, b) for a, b in sh])[::fl], t, 'leather', LOOK.hide, M, r=r, seg=S.pick(1, 2, 5) if r else 1, name='console')
    lo = [(a0 + .200, y - .060), (zf - .135, y - .060), (zf - .040, y + .026)]
    for sg in (1, -1):  # a bright line and a seam along the flank, light under the edge
        L = spline([(sg * (W + .0006), b, a) for a, b in ((a0 + .010, y - .058), (a0 + .170, y - .058), (zf - .150, y - .058), (zf - .090, y - .034), (zf - .022, y + .030))], S.pick(2, 5, 12)); tube(L, .0014, *br, n=S.pick(4, 5, 8), name='console line')
        tube([(sg * (W - .030), y - .0795, z) for z in wide(a0 + .20, zf - .16, S.pick(3, 6, 14))], .0024, 'glow', BLUE, n=S.pick(3, 4, 6), name='ambient light')
        P = spline([(sg * (W - .040), y - .076, .215), (sg * (W - .040), F + .10, .262), (sg * (W - .040), F + .012, .300)], S.pick(1, 3, 6)); sweep(P, rounded([(-.0130, -.0045), (.0130, -.0045), (.0130, .0045), (-.0130, .0045)], .003, S.pick(1, 2, 3)), 'metal', 0x8b919b, up=(1, 0, 0), name='console frame', smooth=40)
    # -- the open tray under it
    G = over(0, F + .004, .030); o = rect(2 * W - .020, .520, .030, n=7); key(G, o, .030, 'leather', LOOK.hide2, .006, name='lower tray'); key(G @ Matrix.Translation((0, 0, .0290)), rect(2 * W - .048, .492, .018, n=6), .0020, 'soft', 0x4a453f, .0004, name='lower tray'); ring(G, rect(2 * W - .044, .496, .020, n=6), .0013, *br, z=.0302, name='lower tray')
    # -- the deck: black glass, with a well for two cups half closed by the slats
    O = over(0, y, (a1 + t1) / 2); ln = t1 - a1 - .008; V = lambda z: z - (a1 + t1) / 2; w = 2 * (W - ck) + .0004; c = V(a1 + .068); well = rect(w - .016, .108, .014, 0, c, n=6)
    plate(rect(w, ln, .0015, n=2), .0042, 'gloss', 0x101216, O @ Matrix.Translation((0, 0, -.0044)), r=.0006, holes=[np.asarray(well)[::-1]], seg=1, name='console deck'); ring(O, rect(w - .003, ln - .003, .002, n=2), .0008, *br, z=.0000, name='console line')
    N = O @ Matrix.Translation((0, 0, -.0066)); at = ((-.0400, c + .012), (.0400, c + .012)); cups(N, LOOK, at, .0350, plate_=False, depth=.048, light=True); plate(inset(well, .0004), .0030, 'gloss', 0x16181d, N @ Matrix.Translation((0, 0, -.0028)), r=0, holes=[arc(x, v, .0355, 0, TAU, S.pick(12, 24, 60) + 1)[:-1][::-1] for x, v in at], name='cup holder'); ring(O, well, .0012, *br, z=.0006, name='console line'); tambour(O, w - .018, c - .0530, c - .0070, 6)
    Q = O @ Matrix.Translation((0, V(t1 - .062), 0)); stopper(Q @ Matrix.Translation((.004, 0, 0)))
    for i, (k, on_) in enumerate((('hold', 1), ('park', 0))): T.keys(Q @ Matrix.Translation((.0605, .0185 - i * .0370, .0004)), LOOK, (k,), w=.0270, h=.0250, lit=(0,) if on_ else (), bed=False)
    # -- two beds for telephones lean towards you at its front end
    s_ = math.atan2(.062, zf - .014 - t1); mid = (zf - .014 + t1) / 2; P = over(0, y + .0310 + .0004, mid, s_); lg = (zf - .014 - t1) / math.cos(s_) - .016
    key(P, rect(w, lg, .010, n=6), .0024, 'gloss', 0x101216, .0008, name='charging pad'); ring(P, rect(w, lg, .010, n=6), .0011, *br, z=.0018, name='charging pad')
    for sg in (1, -1):
        B = P @ Matrix.Translation((sg * w * .245, .002, .0022)); r_ = rect(w * .455, lg - .024, .008, n=6); key(B, r_, .0018, 'soft', 0x5b554e, .0006, name='charging pad')
        for i in range(S.pick(0, 5, 11)): v = lerp(-.42, .42, i / S.pick(1, 4, 10)) * (lg - .024); box((0, v, .0020), (w * .38, .0016, .0012), 'soft', 0x6d665d, r=0, M=B, name='charging pad')
        T.strokes(B @ Matrix.Translation((0, 0, .0028)), [[(-1.6, 3.4), (-3.0, -.4), (0, -.4), (-1.0, -3.8), (2.8, 1.0), (.2, 1.0), (1.4, 3.4), (-1.6, 3.4)]], .0006, 0xcfe2ff, 1.7)
        box((sg * w * .245, -lg / 2 + .0060, .0050), (w * .43, .0040, .0072), *br, r=.0012, seg=S.pick(1, 1, 2), M=P, name='charging pad')
    # -- armrest; at its back two vents and a socket for the bench
    armbox(a0, a1, y + .064, y - .012, w=W + .003, look=LOOK); R, f2 = frameto((0, 0, a0 - .0006), (-1, 0, 0), (0, 1, 0), (0, 0, -1)); key(R @ Matrix.Translation((0, y - .085, 0)), rect(.150, .120, .012, n=6), .0040, 'gloss', 0x101216, .0010, name='rear vents')
    for i in range(S.pick(3, 6, 9)): box((0, y - .062 + (i - S.pick(1, 2.5, 4)) * .050 / S.pick(2, 5, 8), .0044), (.124, .0018, .0030), 'trim', 0x3a4048, r=0, M=R, name='rear vents')
    word('21.0', .0150, R @ Matrix.Translation((0, y - .118, .0042)), 'glow', 0xe9f2ff, least=1)


def sail(sx):
    """The corner of the front window that carries the mirror: a plate of dark trim with a small round of cloth-covered speaker in it."""
    B, x = S.BELT, S.XIN + .014; M, fl = frameto((sx * x, 0, 0), (0, 0, 1), (0, 1, 0), (-sx, -.10, 0)); p = rounded([(.690, B + .006), (.925, B + .006), (.800, 1.012), (.690, 1.066)], [.006, .012, .05, .010], S.pick(2, 4, 8))
    plate(np.array([(q * fl, v) for q, v in p])[::fl], .010, 'trim', SLATE, M, r=.0026, seg=S.pick(1, 2, 4), name='mirror sail'); C = M @ Matrix.Translation((.758 * fl, B + .046, .0100)); T.speaker(C, .024, LOOK, 'ring') if S.LEVEL else None


def pedalmarks():
    """+ and - let into the treads."""
    z, x = T.pedalz(), S.EYE[0]
    for dx, y, dz, lean, k, s in ((-.124, .118, 0, .50, 1, .026), (-.022, .150, -.030, .42, 0, .030)):
        M = Matrix.Translation((x + dx, F + y, z + dz)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-lean, 4, 'X') @ Matrix.Translation((0, 0, .0105))
        for a, b in (((s, .0055), 1), ((.0055, s), k)): box((0, 0, 0), (*a, .0030), 'soft', 0x101216, r=0, M=M, name='pedal mark') if b else None


def cabin():
    """Everything but the dashboard and the steering wheel."""
    n = len(Part.all); T.wear(LOOK); q = T.roof(kind='glass', ceil=T.Ceiling(-1.50, S.HEADER[1] - .058), lamp='modern', handles='both'); [T.pillar(q, sg) for sg in (1, -1)]
    with knitted(): T.seat('lounge', -S.EYE[0], -1, words='CURRENT'); T.seat('lounge', S.EYE[0], 1, fine=False)
    console()
    with knitted(): T.rearseats('bench', z=CREASE, y=.33, top=.55, half=.61, fine=False)
    sd = T.Side(q, POST - .05, POST + .05, belly=0); post = tuple(sd.c.at([(POST - .008, sd.v(1.085, POST))], .016)[0][0]); side = T.Side(q, GLASS[1] - .02, BACK[0] + .01, tuck=(.05, -1.25, -1.50), fall=GLASS)
    for sx in (1, -1):
        with knitted(): T.door(sx, 'lounge', z0=DOOR[0], z1=DOOR[1])
        with knitted(): T.door(sx, 'lounge', z0=BACK[0], z1=BACK[1], rear=True)
        T.sill(sx); sail(sx); T.belt(sx, post=post, col=0x8f8577); T.bpost(sx, q, z=POST); T.quarter(sx, side, window=WINDOW, hook=False)
    box((0, .50, 1.030), (2 * S.XIN, .66, .006), 'soft', LOOK.carpet, r=0, name='bulkhead'); [box((sg * (S.XIN + .006), .50, .930), (.006, .66, .22), 'soft', LOOK.carpet, r=0, name='bulkhead') for sg in (1, -1)]       # behind the kit's kick panels, whose corners do not quite meet
    T.floor(z0=E - 1.0); T.pedals('bars', clutch=False); pedalmarks(); T.loadbay(q, GLASS[1] - .02, CREASE - .22, F + .30, half=.52, cover=True); T.backlight(q, GLASS, w0=.56, w1=.50, half0=.66)
    for p in list(Part.all[n:]):
        if p.name == 'seat insert': knit(p)
        if p.name == 'door inlay': slats(p, 1 if p.V[:, 0].mean() > 0 else -1)
    if not S.LEVEL:                                                                   # the smallest version: no seams, piping and loudspeakers behind the front seats
        for p in [p for p in Part.all[n:] if p.name in ('seam', 'piping', 'speaker', 'seat pocket', 'headrest posts') and float(np.mean([v[2] for v in p.V])) < E - .45]: Part.all.remove(p)
