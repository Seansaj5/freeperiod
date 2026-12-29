"""The Atlas XR's wheels: five pairs of thick bars, gunmetal with bright chamfers, on tall blocky tyres, with amber brakes."""
from kit import wheels as K
from kit.wheels import *

GUN, AMBER = 0x5b6274, 0xffac2d


def rim(d):
    return K.twin5(d, face=('metal', GUN), side=('metal', 0x343946), edge=dict(kind='forged', w=.0048, h=.0060, col=0xdfe4ea), lipcol=0xc9ced6, well=('gloss', 0x1a1c21), bolt=dict(kind='nut', col=0x34373f), capr=.0370, cap=dict(ring=0xc9ced6, dish=0x101216), emblem=dict(sign='peak', size=.044, col=0xe8ebf0))


turn, still, letters = K.wheels(rim=rim,
    tyre=dict(tread='suv', words=('SUMMITRA', 'RIDGE X/T'), square=.66, lugs=True, ribs='full', shear=0, bold=.04, space=1.06, wear=400, inch=22),
    disc=(dict(kind='iron', slots=10, floating=True, bell=('metal', 0x2a2c31)), dict(kind='iron', slots=10, r=.184, floating=True, bell=('metal', 0x2a2c31))),
    caliper=(dict(kind='block', col=AMBER, words=('ATLAS', None), ink=0x14161a, T=.112), dict(kind='block', col=AMBER, words=('ATLAS', None), ink=0x14161a, T=.090)),
    carrier=dict(spring=0x2c2f36, damper=0x9aa0aa))
