"""The Vorsa RS7's wheels: five wide V's of milled blades over black, very large, on ceramic brakes with silver calipers."""
from kit import wheels as K
from kit.wheels import *

FACE, BLACK, SILVER = 0xd6dae0, 0x17191f, 0xb9bec6


def rim(d):
    return K.blade5v(d, face=('metal', FACE), hubface=('gloss', BLACK), side=('gloss', BLACK), border=ring2(.0800 * d.g, np.arange(S.pick(20, 40, 80)) * TAU / S.pick(20, 40, 80)), cap=dict(ring=0xc9ced6, dish=0x0b0c0f), emblem=dict(sign='four'))


def marks(d, far):
    if S.LEVEL == 2: word('VORSA SPORT', .0062, in_barrel(d.R - .0118, d.e - .0285, .62), far, .00025, 'metal', 0xd5d9df, bold=.02, space=1.15, res=2)


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='touring', words=('TORVANE', 'GRIPLINE GT'), wear=260),
    disc=(dict(kind='ceramic'), dict(kind='ceramic')),
    caliper=(dict(kind='mono', col=SILVER, slot='metal', words=('VORSA', 'ceramic'), ink=0x15171b), dict(kind='mono', col=SILVER, slot='metal', words=('VORSA', None), ink=0x15171b)),
    carrier=dict(spring=0x7d1428, damper=0x2b2d33))
