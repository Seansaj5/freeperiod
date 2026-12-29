"""The Vela LM's wheels: racing wheels with one centre nut and nine fine Y-spokes drawn deep inside, on wide semi-slicks with painted letters."""
from kit import wheels as K
from kit.wheels import *

DARK, ACID = 0x4c505d, 0xdbfc20


def rim(d):
    return K.finey(d, face=('metal', DARK), side=('metal', 0x363a44), well=('metal', 0x2b2e36), lipcol=0x5c616d, cap=dict(nut=0x1f5fd0))


def marks(d, far):
    if S.LEVEL == 2: word('MAGNESIO  %s' % ('19 x 10J' if d.front else '19 x 13J'), .0052, in_barrel(d.R - .0118, d.e - .0290, TAU / 18), far, .00025, 'trim', ACID, bold=.02, space=1.15, res=2)


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='semi', words=('STRATOR', 'LM-R'), loud=0xf2d21b, both=True, cap=.0190, shear=.2, bold=.045, space=1.08, ribs='full', wear=60),
    disc=(dict(kind='ceramic', bell=('metal', 0x24262b)), dict(kind='ceramic', r=.188, bell=('metal', 0x24262b))),
    caliper=(dict(kind='race', col=ACID, words=('VELA', None), ink=0x14161a), dict(kind='race', col=ACID, words=('VELA', None), ink=0x14161a, T=.096)),
    carrier=dict(spring=ACID, damper=0x3a3d44, arm=0x2a2d33, driven='rear'))
