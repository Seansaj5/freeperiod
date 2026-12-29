"""The Vorsa RS7's cabin behind the dashboard: a fast lounge for four in quilted Cognac leather with black piping, a broad console with open-pore wood, a flat
selector like the throttle of a yacht, cup holders under a slatted lid, ambient light in warm red and a glass roof.
Pieces from art/kit/trim.py; the console is this car's own."""
from carkit import *
import carspec as S
from kit import trim as T
from kit.trim import key, ring, rect, over, cups, armbox, tunnelsides, traywell, arc, wide, word, sign, best, towards, bodied

HIDE, COGNAC, WOOD, THREAD, RED = 0x37302d, 0x7e533e, 0x594a40, 0xd8a873, 0xff3a26
LOOK = T.Look(hide=COGNAC, hide2=HIDE, insert=COGNAC, insert_slot='leather', thread=0x3a2a20, thread2=THREAD, cord=0x17161a, dark=0x17161a, plastic=0x25252a, carpet=0x2a2725, mat=0x34302d, lining=0x5b524c,
              accent=('soft', WOOD), bright=('metal', 0xa9aeb7), glow=RED, name='RS7', badge='RS', pattern=('diamond', .046, .062, .0066))
E = S.EYE[2]
DECK = .612                                                   # height of the console at the selector
DOOR, BACK = (-.070, .940), (-1.062, -.084)                   # front and rear doors (z0, z1), as cut in body.py
CREASE = E - .96                                              # crease of the rear seats
GLASS = (1.000, -2.060)                                       # foot of the rear window (y, z)


def selector(M):
    """A flat, broad lever lying over the console on a short neck: leather on top, a bright band round it, the parking key in its nose."""
    b = best(); o = rect(.086, .134, .012, n=7); key(M, o, .0034, 'gloss', T.PIANO, .0010, name='shifter'); ring(M, o, .0012, *LOOK.bright, z=.0026, name='shifter'); key(M @ Matrix.Translation((0, .004, .0030)), rect(.026, .058, .010, n=6), .0010, 'soft', 0x08090b, 0, name='shifter')
    tube([(M @ Vector(p))[:] for p in ((0, .006, .002), (0, .004, .014), (0, .002, .024))], lambda t: .0105 + .0030 * t, *LOOK.bright, n=S.pick(6, 12, 28), name='shifter')
    H = M @ Matrix.Translation((0, -.010, .0270)) @ Matrix.Rotation(.09, 4, 'X'); out = rounded([(-.0270, -.056), (.0270, -.056), (.0300, .012), (.0250, .050), (-.0250, .050), (-.0300, .012)], [.014, .014, .04, .014, .014, .04], S.pick(2, 5, 10))
    def body(rows, slot, col): bodied(grid(np.array([[(H @ Vector((x * k, y * k, z)))[:] for x, y in [*out, out[0]]] for k, z in rows]), slot, col, name='grip', smooth=60), H @ Vector((0, 0, -.010 if slot == 'leather' else .001)))
    body([(.70, -.0062), (.94, -.0052), (1.0, -.0022), (1.0, .0012), (.985, .0020)], *LOOK.bright); body([(.985, .0014), (1.0, .0034), (1.0, .0062), (.975, .0098), (.91, .0126), (.76, .0146), (.45, .0158), (.001, .0162)], 'leather', HIDE)
    if S.LEVEL: s_ = T.inset(np.asarray(out) * .80, 0); T.ring(H, s_, .0007, 'soft', THREAD, z=.0141, name='thread')
    P = H @ Matrix.Translation((0, .0285, .0146)) @ Matrix.Rotation(-.05, 4, 'X'); key(P, rect(.0190, .0110, .0036, n=5), .0024, 'gloss', T.PIANO, .0006, name='grip'); word('P', .0066, P @ Matrix.Translation((0, 0, .0026)), 'glow', RED)
    for i, ch in enumerate('RND'): word(ch, .0074, M @ Matrix.Translation((-.0370, .026 - i * .021, .0036)), 'glow', RED if i == 2 else 0xe9ecf2)


def tambour(O, w, v0, v1, n, h=.0052):
    """A lid of wooden slats that rolls away into the console, from v0 to v1 along it."""
    step = (v1 - v0) / n; prof = [(-w / 2, 0), (w / 2, 0)]
    for i in range(n): box((0, v0 + step * (i + .5), h / 2 - .0006), (w, step - .0014, h), *LOOK.accent, r=.0014 if S.LEVEL else 0, seg=S.pick(1, 1, 3), M=O, name='tambour')
    key(O @ Matrix.Translation((0, v0 + step * .7, h - .0008)), rect(w * .30, .0048, .0018, n=3), .0022, *LOOK.bright, .0006, name='tambour')


def console():
    """The broad console: leather sides with a padded rail, a wooden deck between bright lines, selector, slatted lid over two cup holders, tray, armrest."""
    w, z0, z1 = .1010, E - .47, .640; at = (.0, .165); slope = .10; deck = lambda z: DECK + slope * (np.maximum(z, E) - at[1]); zf = .345; ang = math.atan(slope)
    f = tunnelsides(deck, z0, z1, LOOK, split=at[1] + .02, w=w, foot=.150, rail=(.0270, .0085)); O = over(0, DECK, at[1], ang); L = lambda z: (z - at[1]) / math.cos(ang); a0, a1, ay = E - .32, E - .015, DECK + .078
    back, front = L(a1 - .004), L(zf + .030); W = 2 * w; well_ = rect(W - .034, .150, .014, 0, L(a1 + .010) + .075, n=6); tr = rect(W - .040, .052, .012, 0, L(zf - .052), n=6)
    p = plate(rounded([(-w - .001, back), (w + .001, back), (w + .001, front), (-w - .001, front)], .002, 1), .0042, *LOOK.accent, O @ Matrix.Translation((0, 0, -.0035)), r=.0008, holes=[np.asarray(h)[::-1] for h in (well_, tr)], name='console panel')
    r = p.V @ np.array(O.to_3x3()); g = np.sin(r[:, 0] * 130 + 2.2 * np.sin(r[:, 1] * 9) + .6 * np.sin(r[:, 1] * 33)); p.C = np.clip(p.C * (1 + .16 * g[:, None]), 0, 1)
    for sg in (-1, 1): tube([(O @ Vector((sg * (w - .0006), v, .0012)))[:] for v in wide(back, front, S.pick(3, 8, 20))], .0013, *LOOK.bright, n=S.pick(4, 5, 8), name='console line'); tube([(O @ Vector((sg * (w + .0305), v, -.0125)))[:] for v in wide(back, L(z1 - .02), S.pick(3, 8, 20))], .0011, 'glow', RED, n=S.pick(3, 4, 5), name='ambient light')
    if S.LEVEL:  # an aluminium inlay on each side of the selector
        for x, m in ((-.088, 0), (-.0765, 1), (.0765, 1), (.088, 0)): lo, hi = (L(a1 + .172), L(zf - .086)) if m else (back + .004, front - .004); box((x, (lo + hi) / 2, .0007), (.0011, hi - lo, .0006), 'metal', 0xb9bec7, r=0, M=O, name='inlay')
    selector(O @ Matrix.Translation((-.0230, 0, .0006))); traywell(O, tr, LOOK, .018)
    sq = O @ Matrix.Translation((.0560, -.004, .0008)); [T.keys(sq @ Matrix.Translation((0, y, 0)), LOOK, (k,), w=.0300, h=.0240, lit=(0,) if k == 'hold' else ()) for y, k in ((.0370, 'hold'), (0, 'park'), (-.0370, 'boot'))]
    # the well of the cup holders: a black tray with two rings, half closed by the lid
    c = float(np.asarray(well_)[:, 1].mean()); M = O @ Matrix.Translation((0, 0, -.0060)); cups(M, LOOK, ((-.0405, c + .018), (.0405, c + .018)), .0355, plate_=False, depth=.050, light=True); hole = [arc(x, c + .018, .0360, 0, TAU, S.pick(12, 24, 60) + 1)[:-1][::-1] for x in (-.0405, .0405)]
    plate(T.inset(well_, .0004), .0030, 'gloss', 0x101115, M @ Matrix.Translation((0, 0, -.0028)), r=0, holes=hole, name='cup holder'); ring(O, well_, .0013, *LOOK.bright, z=.0010, name='console line')
    tambour(O, W - .036, c - .0740, c - .0200, 6)
    armbox(a0, a1, ay, float(deck(a0)) - .02, w=w + .012, look=LOOK.but(hide2=COGNAC), quilted=bool(S.LEVEL)); box((0, float(deck(z0)) - .05, (z0 + a0) / 2), (W, .10, a0 - z0 + .02), 'leather', LOOK.hide, r=.010, seg=2, name='tunnel end')


def cabin():
    """Everything but the dashboard and the steering wheel."""
    n = len(Part.all); T.wear(LOOK); q = T.roof(kind='glass', ceil=T.Ceiling(-1.40, S.HEADER[1] - .070), lamp='modern', handles='both'); [T.pillar(q, sg) for sg in (1, -1)]
    T.seat('lounge', -S.EYE[0], -1, words='RS7'); T.seat('lounge', S.EYE[0], 1, fine=False); console()
    with_ = LOOK.but(pattern=('diamond', .058, .078, .0066)); T.rearseats('buckets', look=with_, z=CREASE, y=.31, top=.54, half=.60, fine=False)
    side = T.Side(q, GLASS[1] - .02, BACK[0] + .01, tuck=(.05, -1.2, -1.5), fall=GLASS)
    for sx in (1, -1):
        T.door(sx, 'lounge', z0=DOOR[0], z1=DOOR[1], words='RS7'); T.door(sx, 'lounge', look=with_, z0=BACK[0], z1=BACK[1], rear=True); T.sill(sx); T.belt(sx); T.bpost(sx, q); box((sx * (S.XIN + .012), .62, (DOOR[0] + BACK[1]) / 2), (.010, .72, .060), 'trim', 0x15151a, r=0, name='door gap'); T.quarter(sx, side, hook=False)
    T.floor(z0=E - 1.0); T.pedals('bars', clutch=False); T.backlight(q, GLASS, w0=.56, w1=.50, half0=.70); T.shelf(GLASS[1] - .02, CREASE - .16, .955, .70)
    if not S.LEVEL:                                                                   # the smallest version: no seams, piping and loudspeakers behind the front seats; the body's skin gets those triangles
        for p in [p for p in Part.all[n:] if p.name in ('seam', 'piping', 'speaker', 'seat pocket', 'headrest posts') and float(np.mean([v[2] for v in p.V])) < E - .45]: Part.all.remove(p)
