"""The Vorsa RS3's wheels: five pairs of spokes that part into a sharp Y, gloss black with milled faces, and red six-piston brakes."""
from kit import wheels as K
from kit.wheels import *

FACE, BLACK, RED = 0xd6dae0, 0x14161b, 0xc8161f


def border(d):
    """Milled from here outwards: a star with a slanting cut across every spoke."""
    a = []
    for i in range(5):
        for ph, r in ((-.36, .066), (-.095, .112), (0, .088), (.095, .112), (.36, .066)): a.append(ring2(r * d.g, i * TAU / 5 + ph))
    return np.array(a)


def rim(d):
    return K.y5(d, face=('metal', FACE), hubface=('gloss', BLACK), side=('gloss', BLACK), border=border(d), cap=dict(ring=0xc9ced6, dish=0x0b0c0f), emblem=dict(sign='four'))


def marks(d, far):
    if S.LEVEL == 2: word('VORSA SPORT', .0060, in_barrel(d.R - .0132, d.e - .0285, TAU / 10 * 3), far, .00025, 'metal', 0xd5d9df, bold=.02, space=1.15, res=2)
    for i in range(5): word('RS3', .0060, on_face(d.rim.X, .2230 * d.g, i * TAU / 5 + .285, .0), far, .00018, 'gloss', 0x14161a, bold=.05, space=1.05, res=S.pick(1, 1, 3))


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='sport', words=('TORVANE', 'GRIPLINE R')),
    disc=(dict(kind='iron', drilled=True, wave=.0045, floating=True, bell=('metal', DARKALU)), dict(kind='iron', drilled=True, r=.180, wave=.0045, floating=True, bell=('metal', DARKALU))),
    caliper=(dict(kind='mono', col=RED, words=('RS', 'VORSA')), dict(kind='mono', col=RED, words=('RS', None), T=.084)),
    carrier=dict(spring=0xc8161f, damper=0x2b2d33, strut=True))
