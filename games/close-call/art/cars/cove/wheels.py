"""The Cove 92's wheels: nineties turbines, sixteen turned blades in silver inside a polished stepped lip, with red floating brakes."""
from kit import wheels as K
from kit.wheels import *

SILVER, PINK, RED = 0xaeb0b0, 0xff4676, 0xe83044


def rim(d):
    return K.turbine(d, face=('metal', SILVER), side=('metal', 0x9c9c95), well=('metal', 0x6c6d6b), lipcol=0xf3f4f5, bolt=dict(kind='nut', col=0xd0d3d8), rivets=(32, d.R - .026 * d.g + .0058, 0x8d9198),
                     capr=.0340, cap=dict(ring=0xe3e6ea, dish=0x15161a), emblem=dict(word='92', size=.0220, col=PINK, slot='trim', shear=.2, bold=.05))


turn, still, letters = K.wheels(rim=rim,
    tyre=dict(tread='nineties', words=('PACIFEX', 'GT 60'), protector=False, square=.9, shear=.25, space=1.1, ribs='full', wear=200, inch=16),
    disc=(dict(kind='iron', bell=('metal', 0x8a8d94)), dict(kind='iron', r=.180, bell=('metal', 0x8a8d94))),
    caliper=(dict(kind='fist', col=RED, words=('COVE',), at=72), dict(kind='fist', col=RED, words=('COVE',))),
    carrier=dict(spring=PINK, damper=0x26282d, strut=True, driven='rear'))
