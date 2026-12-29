"""The Zuffen GT3 RS's wheels: forged Y-spokes round one centre nut, on wide semi-slicks, with ceramic discs that nearly fill them."""
from kit import wheels as K
from kit.wheels import *

RED, DEEP = 0xa01019, 0x6c0a10


def rim(d):
    return K.finey(d, n=7, half=.0051, stem=.0100, split=.132, D=.030 if d.front else .052, face=('gloss', RED), side=('gloss', DEEP), well=('metal', 0x3a0a0e), lipcol=0xc81a24, cap=dict(nut=0x15161a))


def marks(d, far):
    if S.LEVEL == 2: word('GT3 RS  %s' % ('20 x 9.5J' if d.front else '21 x 12J'), .0052, in_barrel(d.R - .0118, d.e - .0290, TAU / 14), far, .00025, 'trim', 0xe9ecf0, bold=.02, space=1.15, res=2)


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='semi', words=('STRATOR', 'CUP R'), shear=.18, space=1.08, square=.9, ribs='fields', wear=80),
    disc=(dict(kind='ceramic', r=.192, bell=('metal', 0x24262b)), dict(kind='ceramic', r=.186, bell=('metal', 0x24262b))),
    caliper=(dict(kind='mono', col=0x15161a, words=('ZUFFEN', None), ink=0xe9ecf0), dict(kind='mono', col=0x15161a, words=('ZUFFEN', None), ink=0xe9ecf0, T=.086)),
    carrier=dict(spring=0xc4141c, damper=0x3a3d44, arm=0x2a2d33, driven='rear'))
