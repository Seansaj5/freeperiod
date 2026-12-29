"""The Barracuda 8's wheels: deep-dished five-spokes, grey in a wide polished lip, chrome nuts, and tyres with raised white letters."""
from kit import wheels as K
from kit.wheels import *

GREY, RED = 0x61636e, 0xd42128


def rim(d):
    return K.dish5(d, face=('metal', GREY), side=('metal', 0x4a4c55), well=('metal', 0x9a9fa8), lipcol=0xf4f5f6, bolt=dict(kind='nut', col=0xe6e8ec), capr=.0340, cap=dict(kind='dome', ring=0xe4e8ee, dish=0xe4e8ee, high=.012), emblem=dict(word='8', size=.0230, col=RED, slot='trim', bold=.015))


turn, still, letters = K.wheels(rim=rim,
    tyre=dict(tread='muscle', words=('BULLRAY', 'G/T 45'), loud=0xf1f0ea, both=True, cap=.0270, shear=0, bold=.030, space=1.14, protector=False, square=.72, ribs=None, wear=300, inch=19),
    disc=(dict(kind='iron', drilled='light', bell=('metal', 0x2a2c31)), dict(kind='iron', r=.182, drilled='light', bell=('metal', 0x2a2c31))),
    caliper=(dict(kind='mono', col=RED, words=('BARRACUDA', None)), dict(kind='mono', col=RED, words=('BARRACUDA', None))),
    carrier=dict(spring=0x1c1e23, damper=0xd8dade, driven='rear'))
