"""The Zuffen GT2 RS's wheels: forged magnesium with ten slim double spokes that reach the lip, one centre nut, wide semi-slicks, drilled ceramic discs and yellow calipers."""
from kit import wheels as K
from kit.wheels import *

GOLD, YELLOW = 0x94846e, 0xf2c30f


def rim(d): return K.finey(d, n=10, split=.118, face=('metal', GOLD), side=('metal', 0x786b59), well=('metal', 0x5e5446), lipcol=0x9e8f79, cap=dict(nut=0x15161a))


def marks(d, far):
    if S.LEVEL == 2: word('ZUFFEN  %s' % ('20 x 9.5J' if d.front else '21 x 12.5J'), .0052, in_barrel(d.R - .0118, d.e - .0290, TAU / 20), far, .00025, 'trim', 0x2a2b2e, bold=.02, space=1.15, res=2)


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='semi', words=('STRATOR', 'CUP-R'), shear=.2, bold=.045, space=1.08, ribs='full', wear=60, inch=20),
    disc=(dict(kind='ceramic', bell=('metal', 0x24262b)), dict(kind='ceramic', bell=('metal', 0x24262b))),
    caliper=(dict(kind='mono', col=YELLOW, words=('ZUFFEN', None), ink=0x14161a), dict(kind='mono', col=YELLOW, words=('ZUFFEN', None), ink=0x14161a)),
    carrier=dict(spring=0xd81e24, damper=0x3a3d44, arm=0x2a2d33, driven='rear'))
