"""The black louvred lid over the engine, from the rear window to the ducktail."""
from kit.parts import *
from kit.body import TV, dense, lighten

SATIN = 0x3b3a38
LID = Shape([(-.492, -1.592), (0, -1.622), (.492, -1.592), (.508, -1.840), (.455, -1.905), (0, -1.925), (-.455, -1.905), (-.508, -1.840)], [.012, .9, .012, .05, .05, .9, .05, .05])
VENT = Shape([(-.225, -1.660), (.225, -1.660), (.225, -1.872), (-.225, -1.872)], .012)


def board(s): return deck(s, -1.56, -2.02, .66)


def build(s, c):
    T = board(s); rolledcut(s, T, VENT); q = opening(s, T, across(LID), depth=.026, slot='paint', col=0xffffff, roll=.0040, name='engine lid edge'); lighten(s.patch(q, 'trim', SATIN, -.0060, name='engine lid'), S.pick(.4, .7, 1))
    if S.LEVEL:  # small outer hatches and the ribs beside the vent
        slab(T, Shape([(.385, -1.690), (.470, -1.682), (.478, -1.800), (.392, -1.812)], .008), -.0060, -.0036, 'trim', 0x222326, r=.0012, name='engine lid')
        for x in (.262, .300): ribbon(T, [(x, -1.650), (x + .006, -1.880)], bar(.010, .0060, .002, -.0065), 'trim', SATIN, name='engine lid')


def middle(s, c):
    """Slats across the middle, open to the fans below."""
    T = board(s); surround(T, VENT, [(-.004, -.0055), (-.003, -.0030), (.002, -.0030), (.003, -.040)], 'trim', SATIN, name='engine lid'); panel(T, VENT.ring(-.001), -.075, 'trim', 0x060607, step=.2, true=False, name='engine bay')
    n = 7
    for i in range(n):
        v = -1.660 - .212 * (i + .5) / n; U = np.linspace(-.223, .223, S.pick(3, 9, 26)); loft(T, U, [(v - .0135, -.0010), (v - .0100, .0030), (v + .0040, .0010), (v + .0150, -.0140), (v + .0140, -.0165), (v - .0100, -.0030)], 'trim', SATIN, name='slats')
    if S.LEVEL:
        for sg in (-1, 1):  # the two fans under it
            M = T.frame(sg * .105, -1.766, -.066); turned([(.088, .004), (.088, .010), (.084, .010), (.084, 0)], 'trim', 0x24262a, M, name='fans'); lathe([(.022, 0), (.022, .012), (.018, .016), (0, .016)], S.pick(8, 14, 36), 'trim', 0x2b2d32, M, name='fans')
            for i in range(7): a = i * TAU / 7; plate(ccw(np.array([(.018, -.010), (.082, -.020), (.084, .012), (.020, .010)])), .002, 'trim', 0x1f2125, spin(M, rz=a) @ Matrix.Rotation(.35, 4, 'X'), name='fans')
