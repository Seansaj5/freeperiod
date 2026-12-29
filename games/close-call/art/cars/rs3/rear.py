"""The Vorsa RS3's tail: L-shaped lamps whose long legs reach in under the tailgate's sharp edge, the number in a recess between two creases, and a black lower
part with an upright-finned diffuser between two big oval pipes. Shapes are drawn on the tail laid flat: u along the skin from the middle, v height."""
from kit.parts import *
from cars.rs3.front import diamonds, rsname

LAMP = Shape([(.405, .846), (.760, .834), (.812, .706), (1.075, .724), (1.105, .898), (.940, .905), (.418, .908)], [.012, .020, .020, .030, .020, .10, .012])
RECESS = Shape([(-.296, .578), (.296, .578), (.330, .706), (-.330, .706)], .014)
LOWER = Shape([(-.905, .200), (.905, .200), (.992, .515), (.945, .528), (.850, .408), (-.850, .408), (-.945, .528), (-.992, .515)], [.004, .004, .014, .010, .030, .030, .010, .014])
PIPE = dict(u=.590, v=.3010, a=.0980, b=.0640)
RAMP = .420                                                                        # half the width of the diffuser
GAME = dict(exhausts=[(.589, .301, -2.200, .058)])


def back(s): return tail(s, .215, .950)


def pipe_at(s):
    p = back(s).at(PIPE['u'], PIPE['v'], 0.0); return frame((p[0], PIPE['v'], p[2] - .030), (-1, 0, 0), (0, 1, 0))


def lamps(s):
    T = back(s); lampbox(s, T, LAMP, deep=.052, wall=0x1a0a0d, floor=0x0a0506, cover=0x7a3038); b = S.LEVEL == 2
    # the outer L: a broad line of light along the top that turns down at the corner; the inner L of thin fins
    lightline(T, [(.428, .890), (.700, .889), (.960, .886), (1.034, .880), (1.054, .860), (1.040, .748)], w=.0100, d=-.020, h=.0060, slot='tail', col=RUBY)
    lightline(T, [(.436, .866), (.770, .860)], w=.0150, d=-.034, h=.0060, style='fins', pitch=.0150, slot='tail', col=RUBY)
    for i in range(3):
        u = .842 + i * .066; q = Shape([(u - .004, .736 + i * .004), (u + .036, .738 + i * .004), (u + .046, .862 - i * .002), (u + .006, .863 - i * .002)], .004); lightblock(T, q, -.036, .009, 'ribs', size=.0050)


def lampgap(s):
    """Where the tailgate parts the lamps: a dark groove across the long leg."""
    if S.LEVEL: ribbon(back(s), [(.7175, .8385), (.7175, .9065)], bar(.0052, .0014, .0004, .0004), 'gloss', 0x060607, name='lamp housing')


def panel_(s):
    """What sits on the tailgate: the marque, the name, the number."""
    T = back(s); diamonds(T.frame(0, .8300, -.0002), .0400, .0060, .0036, 'metal', 0x9097a1); rsname(lambda x: T.frame(-.520 + x * T.hand, .7650, .0002), .0330, col=0x9097a1)
    surround(T, RECESS, [(.0008, -.003), (.0030, -.0150), (.0060, -.0180)], 'gloss', 0x0d0e11, name='plate recess'); panel(T, RECESS.ring(.0058), -.0180, 'trim', 0x0d0e11, name='plate recess', step=S.pick(.3, .1, .05), true=False)
    numberplate(T.frame(0, .6350, -.0100), 'KEYS RS3', .260, .055, 0xf2f3f0, 0x14161c, band=(0x1c3f9e, 'KW')); platelamps(T.frame(0, .7010, -.0080), .110)


def recess(s): opening(s, back(s), across(RECESS), depth=.008, slot='trim', col=INK, roll=.0045, name='plate recess')


def lower(s):
    T = back(s); L = across(LOWER); L[-1, 1] = L[-2, 1]; opening(s, T, L, depth=.020, slot='trim', col=INK, roll=.0030, name='lower lips'); M = pipe_at(s); u, v, a, b = PIPE['u'], PIPE['v'], PIPE['a'], PIPE['b']
    q = Shape([(T.u(RAMP) + .002, .206), (.900, .206), (.986, .513), (.946, .522), (.852, .404), (T.u(RAMP) + .002, .404)], [.002, .004, .012, .008, .028, .002]); O = [(u + math.cos(t) * (a + .010), v + math.sin(t) * (b + .010)) for t in np.linspace(0, TAU, S.pick(16, 36, 96), endpoint=False)]
    panel(T, q, -.0140, 'gloss', 0x101115, holes=[O], name='lower panel', step=S.pick(.12, .035, .014)); R = [(np.array(O), d) for d in (0,)]
    c = np.mean(O, 0); k = lambda f: c + (np.array(O) - c) * f; T.rings([(k(1.0), -.0140), (k(.985), -.0160), (k(.965), -.0220), (k(.955), -.080)][::1], 'gloss', 0x0b0c0e, name='lower panel')
    GAME['exhausts'] = [tailpipe(M, a, b, long=.22, finish='steel', squarer=2.35, wall=.0060, inner=.80, cut=(.10, .10))]
    turned([(a + .060, -.230), (.004, -.230)], 'trim', SHADE, M, S.pick(8, 14, 24), name='duct')
    belly(s, T, T.u(RAMP), .920, .2060, -1.730, meet=(.1055, -1.722)); belly(s, T, 0, T.u(RAMP), .2070, -1.775, floor=False)
    s.cut([(-2.06, .02), (-1.55, .02), (-1.55, .2120), (-2.06, .2120)], SideView(), facing=-2, where=lambda q: q.x > .55); below = lambda v: v[1] < .2125 and -2.06 < v[2] < -1.55 and v[0] > .55
    for p in [p for p in Part.all if p.name in ('archlip', 'archfoot')]: p.F = [f for f in p.F if not all(below(p.V[i]) for i in f)]; Part.all.remove(p) if not len(p.F) else None
    Z = np.linspace(-1.7065, -1.996, S.pick(4, 9, 24)); h = [s.hit((3, .2140, z), (-1, 0, 0)) for z in Z]; h = [(q.x, q.y, q.z) for q in h if q is not None]   # the painted corner ends in a black edge between pipe and wheel
    sweep(h, rounded([(-.0900, -.0170), (-.0060, -.0190), (.0060, -.0130), (.0050, .0070), (-.0060, .0090)], .0025, S.pick(1, 1, 3)), 'gloss', JET, up=(0, 1, 0), name='lower panel')
    reflector(T, Shape([(.640, .4420), (.838, .4460), (.846, .4590), (.640, .4550)], .0040)); ribbon(T, [(.918, .300), (.968, .505)], bar(.0070, .0160, .0014, -.0150), 'paint', 0xffffff, name='lower panel')


def under(s):
    T = back(s); diffuser(T, RAMP, .3860, low=.150, run=.46, inset=.012, curve=1.6, fins=(.090, .270), finlow=.135, slot='trim', col=0x101114, finslot='trim', fincol=0x0b0c0f, lipw=.0170, meet=(.1055, -1.722))


def spoiler(s, c):
    roofspoiler(c, .575, -1.650, .200, .004, thick=.026, side_=.07, slot='gloss', col=0x0a0b0d)


def build(s, c):
    lamps(s); lampgap(s); recess(s); lower(s)


def middle(s, c):
    panel_(s); under(s); spoiler(s, c)
