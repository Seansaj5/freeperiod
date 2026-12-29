"""The Current GT's wheels: nearly closed blade wheels for low drag, silver over black, with cyan brakes behind the slits."""
from kit import wheels as K
from kit.wheels import *

SILVER, CYAN = 0xbdc3d6, 0x07f0db


def rim(d):
    return K.aero(d, slit=(.112, .243, .0056), face=('metal', SILVER), side=('gloss', 0x14161b), lipcol=0xc3c9d8, cap=dict(ring=('trim', CYAN), dish=0x0c0d11), emblem=dict(sign='bolt', size=.040, col=0xe8ebf0))


turn, still, letters = K.wheels(rim=rim,
    tyre=dict(tread='touring', words=('AEROLL', 'e-GT SILENT'), shear=0, space=1.35, bold=.02, ribs=None, wear=420, line=(.86, .0022, 0x0a9f93)),
    disc=(dict(kind='iron', bell=('metal', 0x3a3d44)), dict(kind='iron', r=.180, bell=('metal', 0x3a3d44))),
    caliper=(dict(kind='mono', col=CYAN, words=('CURRENT', None), ink=0x0c1a1c), dict(kind='mono', col=CYAN, words=('CURRENT', None), ink=0x0c1a1c)),
    carrier=dict(spring=0x07a99b, damper=0x2b2d33))
