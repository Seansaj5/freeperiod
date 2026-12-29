"""The Tempo 88's face: a black grille of thin level slats between two square sealed-beam lamps a side, all in one sunk black band under the steel edge of the lid;
a black bumper with a low amber lamp each side; a black air dam with one wide slot."""
from kit.parts import *

GAME = dict(lens=0xc8d2dc)
JB, STEELY = 0x0b0c0e, 0x9a9da0
BAND = Shape([(-.800, .5960), (.800, .5960), (.792, .6880), (-.792, .6880)], .006)
LAMPS = [(.4720, .0790), (.6480, .0790)]                     # u of the middle, half width
YM, YH = .6420, .0405
SLOT = Shape([(-.430, .2600), (.430, .2600), (.450, .3250), (-.450, .3250)], .010)


def face(s): return nose(s, .225, .696)


def turnlamp(s):
    """Amber lamp let into the bumper, and the amber marker at the bumper's end."""
    T = face(s); O = Shape([(.500, .4450), (.660, .4450), (.660, .4980), (.500, .4980)], .005); opening(s, T, O, depth=.020, slot='trim', col=0x101113, name='turn lamp'); panel(T, O.ring(.001), -.008, 'gloss', 0xe8720c, true=False, name='indicator', step=S.pick(.06, .03, .012))
    if S.LEVEL: [ribbon(T, [(u, .4480), (u, .4950)], bar(.0030, .0016, .0006, -.0080), 'gloss', 0xb85406, name='indicator') for u in np.linspace(.520, .640, S.pick(0, 6, 14))]


def build(s, c):
    T = face(s); opening(s, T, across(BAND), depth=.050, roll=.0030, slot='metal', col=STEELY, name='lamp band'); rolledcut(s, T, SLOT)
    F = flank(s, 1.45, 1.92, .50, .66); reflector(F, Shape([(1.600, .5740), (1.755, .5740), (1.755, .5980), (1.600, .5980)], .003), col=0xf07a10, dim=0xb85406, lens=0xffd8a8)
    turnlamp(s)
    for u, w in LAMPS: M = T.frame(u, YM, -.012); rectlamp(M, w, YH, col=ICE, r=.006, rim='metal', rimcol=0xb9bec4, deep=.045, flutes=.0068 if S.LEVEL == 2 else .013, dome=.004)


def middle(s, c):
    T = face(s); panel(T, BAND.ring(.001), -.048, 'trim', JB, true=False, name='band floor', step=S.pick(.10, .06, .03)); G = Shape([(-.380, .5990), (.380, .5990), (.380, .6850), (-.380, .6850)], .003)
    slats(T, G, tuple(np.linspace(.6060, .6780, S.pick(4, 8, 8))), .0046, .024, -.0080, BLADE, col=0x1b1c1f)
    M = T.frame(0, .6420, -.0050); box((0, 0, 0), (.062, .046, .006), 'gloss', JB, r=.004, seg=S.pick(1, 2, 3), M=M, name='badge'); word('T', .046, .003, 'metal', 0xc9ccd0, shift(M, 0, 0, .003), bold=.03, name='badge')
    hole = rolled(T, SLOT, roll=(.008, .010, .010), throat=.026, slot='trim', col=0x17181a, rim=.003); duct(T, hole, -.044, -.200, .010); slats(T, hole, (.2800, .3030), .0050, .022, -.0260, BLADE, col=0x1b1c1f)
