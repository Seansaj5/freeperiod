"""The Mango RS's wheels: white eight-spoke rally wheels with open nuts, chunky gravel tyres and red brakes."""
from kit import wheels as K
from kit.wheels import *

WHITE, RED = 0xf1f2ef, 0xed2e35


def rim(d):
    return K.rally(d, face=('gloss', WHITE), side=('gloss', WHITE), back=('gloss', 0xc9cac7), well=('gloss', 0xb9bbb8), lipcol=('gloss', WHITE), bolt=dict(kind='open', col=0x25272c, seat=('gloss', 0x8f918f)),
                   cap=dict(ring=('gloss', 0x101216), dish=0x101216), emblem=dict(word='RS', size=.0185, col=0xffc317, slot='trim', shear=.2, bold=.05))


def marks(d, far):
    for i in range(2 if S.LEVEL else 0): word('MANGO SPORT', .0056, on_side(d.xs, d.rim.ro + .0010, i * PI), far, .0003, 'trim', RED, bold=.03, space=1.12, shear=.2, res=S.pick(1, 1, 2))


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='gravel', words=('TERRAGRIT', 'RALLYE G2'), square=.62, protector=False, lugs=True, ribs='full', fast=False, shear=0, bold=.022, space=1.16, wear=300, inch=17),
    disc=(dict(kind='iron', slots=6, drilled=True, bell=('metal', 0x2a2c31)), dict(kind='iron', r=.180, slots=6, drilled=True, bell=('metal', 0x2a2c31))),
    caliper=(dict(kind='block', col=RED, words=('MANGO', None), T=.092), dict(kind='fist', col=RED, words=('RS',))),
    carrier=dict(spring=0xffc317, damper=0x1d1f24, strut=True, driven='front'))
