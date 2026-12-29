"""The Tempo 88's wheels: silver turbines with many thin straight blades inside a smooth lip, four bolts round a plain hub."""
from kit import wheels as K
from kit.wheels import *

SILVER = 0xa2a5a8


def rim(d):
    return K.turbine(d, n=40, sweep=.0, fill=.50, face=('metal', SILVER), side=('metal', 0x66686b), well=('metal', 0x17181a), lipcol=0xb4b7ba, bolt=dict(kind='nut', col=0xb9bcc0), capr=.0300, cap=dict(ring=0x8d9092, dish=0x1b1c1e), pcd=.052, bolts=4)


turn, still, letters = K.wheels(rim=rim,
    tyre=dict(tread='touring', words=('GOLDLINE', 'NCT'), protector=False, square=.95, inch=15),
    disc=dict(kind='iron', r=.150), caliper=dict(kind='fist', col=0x3d4043), carrier=dict(spring=0x2a2c30, damper=0x3a3c40, driven='rear'))
