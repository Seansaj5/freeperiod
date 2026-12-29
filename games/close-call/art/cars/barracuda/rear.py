"""The Barracuda 8's tail: cut off short under a lip, a black band sunk between the hips with three upright lamps a side and the name between them, the plate in the
bumper, and a black lower part with two pairs of pipes and a finned undertray."""
from kit.parts import *
from kit import parts as PK

BAND = [(-.880, .650), (0, .640), (.880, .650), (.888, .866), (0, .884), (-.888, .866)]
BR = [.026, .5, .026, .030, .5, .030]
BLOCKS = [(.8130, .066), (.7160, .066), (.6190, .066)]                       # x of the middle, width; they lean like the slots behind the front wheels
LEAN = .044
LOWER, LR = [(-.800, .236), (.800, .236), (.742, .408), (-.742, .408)], [.020, .020, .046, .046]
PIPES = dict(x=.590, y=.308, r=.0470, gap=.0120)
GAME = dict(exhausts=[(.643, .308, -2.4155, .0420), (.537, .308, -2.4155, .0420)])


def back(s): return tail(s, .200, .905)


def cutout(s, T, pts, r): return S.piece('front').cutout(s, T, pts, r)


def upright(T, x, w, y0, y1, r=.012, lean=LEAN):
    return Shape(T.xy([(x - w / 2 - lean / 2, y0), (x + w / 2 - lean / 2, y0), (x + w / 2 + lean / 2, y1), (x - w / 2 + lean / 2, y1)]), r)


def lamps(s):
    """Three upright lamps: each a bright frame round a cushion of ribs, with a brighter core that has a dark line round it."""
    T = back(s)
    for i, (x, w) in enumerate(BLOCKS):
        q = upright(T, x, w, .676, .846); k = (S.pick(2, 4, 8), S.pick(.09, .03, .012))
        T.rings([(q.ring(-t, *k), d) for t, d in ([(.0048, -.042), (.0048, -.0245), (.0036, -.0225), (.0018, -.0225), (.0006, -.0240), (.0006, -.036)] if S.LEVEL == 2 else [(.0048, -.042), (.0036, -.0225), (.0006, -.0235), (.0006, -.036)])], 'metal', 0x8d939d, name='lamp frames', smooth=32)
        lightblock(T, q, -.036, .0095, 'ribs', name='lit', col=0xd0131f)
        f = .5; inner = upright(T, x, w * .36, .676 + .170 * .16, .676 + .170 * .84, .007, lean=LEAN * .68)
        T.rings([(inner.ring(-t, *k), d) for t, d in [(.0034, -.030), (.0028, -.0215), (.0004, -.0215), (.0002, -.030)]], 'gloss', 0x16070a, name='lamp frames', smooth=32)
        if i < 2: panel(T, inner.ring(-.0006, *k), -.0232, 'tail', 0xff6a52, name='lit', step=S.pick(.09, .04, .012))
        else: panel(T, inner.ring(-.0006, *k), -.0232, 'lens', 0xf2f4f6, name='reversing lamp', step=S.pick(.09, .04, .012))


def band(s):
    T = back(s); hole = rolled(T, Shape(T.xy(BAND), BR), roll=(.010, .010, .010), sink=.012, throat=.034, taper=.003, rim=.004, deep=.024, name='rolled lip'); panel(T, hole.ring(-.001), -.0400, 'gloss', 0x0b0c0e, true=True, name='lamp panel', step=S.pick(.12, .05, .024))
    if S.LEVEL:  # fine ribs across the middle, above and below the name
        for y in (.700, .820): ribbon(T, [(u, y) for u in np.linspace(-T.u(.560), T.u(.560), S.pick(2, 15, 61))], bar(.0032, .0022, .0008, -.0405), 'metal', 0x7f858f, name='panel line')
    wordmark(T, 0, .7595, 'BARRACUDA', .0880, .0060, 'metal', 0xd5d9df, -.0402, bold=.022, space=1.36, bevel=.0008)


def plateset(s):
    T = back(s); numberplate(T.frame(0, .520, .0045), 'KEYS', top='FLORIDA', bottom='6.4 V8', base=0x15161a, ink=0xf2c230, topink=0xe8dcc0, line=0xf2c230, w=.1525, h=.0700, size=.086); platelamps(T.frame(0, .600, .0005), .075)


def pipe_at(s):
    a = back(s).at(back(s).u(PIPES['x']), PIPES['y'], 0.0); return frame((a[0], PIPES['y'], a[2] - .034), (-1, 0, 0), (0, 1, 0))


def lower(s):
    T = back(s); cutout(s, T, LOWER, LR); M = pipe_at(s); GAME['exhausts'] = twinpipe(M, PIPES['r'], PIPES['gap'], finish='steel')
    for sg in (1, -1): turned([(PIPES['r'] + .006, -.055), (PIPES['r'] + .010, -.24)], 'trim', SHADE, shift(M, sg * (PIPES['r'] + PIPES['gap'] / 2), 0, 0), S.pick(8, 14, 32), name='duct')
    with gather() as g: reflector(T, Shape(T.xy([(.665, .468), (.850, .468), (.856, .490), (.665, .490)]), .0040))
    [Part.all.remove(p) for p in g if p.slot == 'lens']              # (its clear face only mirrors the sky)


def undertray(s):
    T = back(s); h = rolled(T, Shape(T.xy(LOWER), LR), (.010, .012, .012), sink=.012, throat=.030, taper=.004, rim=.004, deep=.030, name='rolled lip'); duct(T, h, -.052, -.21, .006); P = PIPES
    diffuser(T, .400, .396, low=.196, run=.40, inset=.034, curve=1.5, fins=(.0, .135, .270), finlow=.182, slot='gloss', col=0x17181c, finslot='gloss', fincol=0x1b1c21, lipw=.014)


def lip(s):
    """A thin black blade under the bumper."""
    T = back(s); splitter(s, T, .194, out=.018, corner=.014, back=.070, at=.222, thick=.010, slot='gloss', col=0x101115, rim=0x0d0e11)


def build(s, c):
    T = back(s); cutout(s, T, BAND, BR); lamps(s); lower(s); lip(s)
    if S.LEVEL == 0: B = S.piece('body'); s.part('paint', B.P, where=B.doormiddle, name='skin')      # see there


def middle(s, c):
    band(s); plateset(s); undertray(s)
