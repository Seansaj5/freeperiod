"""The Marlin S6's wheels: forged five-spokes that split in two before the lip, on directional tyres, with orange-red four- and two-piston brakes."""
from kit import wheels as K
from kit.wheels import *

SILVER, BRIGHT, ORANGE = 0x9aa1ab, 0xdfe3e8, 0xf94a1c


def rim(d):
    return K.fork5(d, face=('metal', SILVER), side=('metal', 0x767c86), edge=dict(kind='forged', w=.0044, h=.0046, col=BRIGHT), well=('metal', 0x5d626b), channel=(.092, .150, .0042, .0018), lipcol=0xe8ebef,
                   bolt=dict(kind='open', col=0x2b2e35, slot='metal'), cap=dict(ring=0xc9ced6, dish=0x222932), emblem=dict(sign='marlin', size=.040, col=0xe8ebf0))


def marks(d, far):
    if S.LEVEL == 2:
        for i in range(5): word('S6', .0068, on_face(d.rim.X, .1615 * d.g, i * TAU / 5), far, .00018, 'gloss', 0x2a2f38, bold=.04, space=1.1, shear=.2, res=2)
        word('FORGED  %s' % ('19 x 9J  ET22' if d.front else '19 x 10J  ET18'), .0050, in_barrel(d.R - .0132, d.e - .0285, TAU / 10), far, .00025, 'metal', 0x3a3f48, bold=.01, space=1.1)


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='arrow', words=('HAYATEK', 'ZERO-3'), shear=.18, space=1.12, square=.95, ribs='fields', wear=180, inch=19),
    disc=(dict(kind='iron', drilled='light', slots=8, floating=True, bell=('metal', 0x24262b)), dict(kind='iron', drilled='light', slots=8, floating=True, bell=('metal', 0x24262b))),
    caliper=(dict(kind='block', col=ORANGE, words=('MARLIN', None), T=.098, at=78), dict(kind='block', col=ORANGE, words=('MARLIN', None), T=.080)),
    carrier=dict(spring=0x12a89e, damper=0xc9a227, driven='rear'))
