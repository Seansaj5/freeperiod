"""The Vorsa RS5's wheels: ten slim V-spokes, dark with milled faces, and dark grey brakes."""
from kit import wheels as K
from kit.wheels import *

FACE, BLACK, GREY = 0xc6ccd5, 0x15171c, 0x2a2d34


def star(d):
    """The painted middle: it reaches out between the V's and leaves their tips bright."""
    m = S.pick(20, 40, 160); a = np.arange(m) * TAU / m; return ring2((.0800 - .0055 * np.cos(a * 10)) * d.g, a)


def rim(d):
    return K.v10(d, face=('metal', FACE), hubface=('gloss', BLACK), side=('gloss', BLACK), border=star(d), cap=dict(ring=0xc9ced6, dish=0x0b0c0f), emblem=dict(sign='four'))


def marks(d, far):
    if S.LEVEL == 2: word('VORSA SPORT', .0060, in_barrel(d.R - .0132, d.e - .0285, TAU / 20), far, .00025, 'metal', 0xd5d9df, bold=.02, space=1.15, res=2)


turn, still, letters = K.wheels(rim=rim, marks=marks,
    tyre=dict(tread='sport', words=('TORVANE', 'GRIPLINE S'), wear=240),
    disc=(dict(kind='iron', drilled=True, floating=True, bell=('metal', 0x8c9099)), dict(kind='iron', drilled=True, floating=True, bell=('metal', 0x8c9099))),
    caliper=(dict(kind='mono', col=GREY, words=('RS', 'VORSA')), dict(kind='mono', col=GREY, words=('RS', None))),
    carrier=dict(spring=0x1c5fd6, damper=0x2b2d33))
