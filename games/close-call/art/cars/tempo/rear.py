"""The Tempo 88's tail: an upright black panel under the louvres with a grid of square lamps at each end (amber outside, three red, white inside, three rows)
and the plate between them; a black bumper with a row of slots; two round pipes under it."""
from kit.parts import *

JB, FRAME = 0x0c0d0f, 0x1f2022
PANEL = Shape([(-.800, .6250), (.800, .6250), (.745, .8520), (-.745, .8520)], [.010, .010, .014, .014])
COLS = [(.330, .378, 'white'), (.384, .476, 'red'), (.482, .574, 'red'), (.580, .672, 'red'), (.678, None, 'amber')]
ROWS_ = [(.6500, .7070), (.7130, .7700), (.7760, .8330)]
PIPE = dict(u=.420, v=.2850, r=.0360)
GAME = dict(exhausts=[(.420, .2850, -2.100, .0320)])


def back(s): return tail(s, .330, .872)
def edge(v): return float(np.interp(v, [.625, .852], [.785, .730]))          # the outer end of the lamps leans in with the body


def lamps(s):
    T = back(s)
    for y0, y1 in ROWS_:
        for u0, u1, kind in COLS:
            L = Shape([(u0, y0), (u1 or edge(y0), y0), (u1 or edge(y1), y1), (u0, y1)], .003); col, dim_ = dict(red=(0xd41424, 0x7a0a12), amber=(0xf0800e, 0xa85206), white=(0xe6e9ec, 0x9a9da0))[kind]
            if kind == 'red': lightblock(T, L, d=-.0110, h=.0050, style='cells' if S.LEVEL else 'plain', slot='tail', col=RUBY, dim=dim_, rim=FRAME, size=.0085)
            else: panel(T, L.ring(.002), -.0060, 'gloss', col, true=False, name='lamp %s' % kind, step=S.pick(.06, .03, .014))
            if kind != 'red' and S.LEVEL == 2: pillows(T, L.ring(.003), .0036, -.0058, .0010, 'gloss', col, name='lamp %s' % kind)


def build(s, c):
    T = back(s); opening(s, T, across(PANEL), depth=.026, roll=.0030, slot='trim', col=FRAME, name='panel edge'); lamps(s)
    F = flank(s, -1.92, -1.45, .50, .66); reflector(F, Shape([(-1.760, .5740), (-1.615, .5740), (-1.615, .5980), (-1.760, .5980)], .003))
    for u in (.045, .135, .225, .315): opening(s, T, Shape([(u - .036, .3920), (u + .036, .3920), (u + .036, .4060), (u - .036, .4060)], .003), depth=.030, name='bumper slots')
    M = frame((PIPE['u'], PIPE['v'], -2.100), (-1, 0, 0), (0, 1, 0)); GAME['exhausts'] = [tailpipe(M, PIPE['r'], long=.30, finish='steel', wall=.0035, inner=.80)]


def middle(s, c):
    T = back(s); panel(T, PANEL.ring(.001), -.0140, 'trim', FRAME, true=False, name='tail panel', step=S.pick(.10, .05, .025))
    N = T.frame(0, .7400, -.0060); numberplate(N, 'TEMPO', top='FLORIDA', bottom='V6', line=0x9a9da0, rim=0x15171b, size=.080); platelamps(T.frame(0, .8330, -.010), .075)
    M = shift(T.frame(-.560, .4900, .0008)); word('TEMPO', .034, .0022, 'metal', 0xb4b8bb, M, bold=.02, space=1.35, name='name')
    silencer((-.36, .300, -1.930), (.36, .300, -1.930), .110, .070)
