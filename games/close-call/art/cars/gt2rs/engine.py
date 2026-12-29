"""On the Zuffen GT2 RS's engine lid: a carbon panel with two humps whose mouths look forward, a mesh over the coolers between them, and the third brake lamp at its front edge."""
from kit.parts import *
from kit.body import TV

PANEL = Shape([(-.410, -1.850), (.410, -1.850), (.432, -1.640), (-.432, -1.640)], [.040, .040, .020, .020])
GRID = Shape([(-.185, -1.812), (.185, -1.812), (.200, -1.700), (-.200, -1.700)], .012)


def lid(s): return hood(s, -2.00, -1.60, .60)


def build(s, c):
    T = lid(s); half = across(PANEL); L = half.P if hasattr(half, 'P') else np.asarray(half); piece = fastcut(s, L, TV, .02); s.patch(piece, 'carbon', 0xffffff, .0006, name='engine panel')
    scoop(T, -1.850, -1.665, .070, .098, .050, x=.300, slot='carbon', col=0xffffff, wall=.0040, mouth=.05, bars=0, name='ram scoop')


def middle(s, c):
    T = lid(s); slab(T, GRID, -.004, .0040, 'gloss', 0x0b0c0e, r=.0015, name='engine grille'); hole = Shape(GRID.ring(.010), smooth=True)
    if S.LEVEL: honey(T, hole, .0150, .0090, .0068, .002, .0010, 'diamond', 0x2a2c30, lift=0, close=.0005)
    brakelight([T.at(x, -1.672, .010) for x in np.linspace(-.170, .170, S.pick(3, 11, 41))], .0090, 28)
