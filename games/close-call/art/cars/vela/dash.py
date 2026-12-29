"""The Vela LM's dashboard and wheel: a flocked shelf under the glass, a cross tube, bolted carbon panels, rows of guarded switches, a tall telemetry
screen turned to the driver, a yoke with a bridge of shift lights. art/kit/dash.py has the pieces."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import dash as K
from kit.dash import q, on, at, board, rect, disc

CARB, DARK, LIME = 0xffffff, 0x15161a, 0xb6ff3b
D = board((S.EYE[0], S.WHEEL[1] + .056, S.WHEEL[2] + .112), 0, .26); W = .222; H = W * 232 / 512                 # the driver's display
C = board((-.018, .868, .470), -.34, .20); CW, CH = .150, .150 * 300 / 264                                      # the telemetry screen
RIM = K.Rim(.160, .017, 3.65, .742, thumb=.8, gap=math.radians(47))
GAME = dict(dials=K.glass(D, W, H, .0012), screens=[K.glass(C, CW, CH, .0012, show='perf')], rim=RIM.game(), lights=dict(n=9, step=.094), light=2.1)


def cabin():
    P, M = K.race(w=.40, high=.17, cover=('soft', 0x2b302e)); a = K.screen(D, W, H, 'dials', 'cowl', body=('trim', DARK), edge=None); GAME['dials'] = a
    b = K.screen(C, CW, CH, 'perf', 'slim', body=('gloss', 0x101114), edge=0x3a3e46, foot=0); GAME['screens'] = [b]; K.column(DARK, (), deep=.14)
    for sg in (-1, 1):  # beside the wheel: what the driver needs in the dark
        for i in range(2): K.toggle(P(sg * (.145 + i * .032), .030), up=i == 0, guard=K.SATIN if i else None, label=('lamp', 'wipe')[i] if sg > 0 else ('fan', 'fuel')[i])
        K.knob(P(sg * .161, -.030), .0125, .014, 'pointer', 0xe0b020 if sg > 0 else 0x2a7de0, turn=sg * .6); K.legend(('DASH', 'WIPER')[sg > 0], .0052, P(sg * .161, -.053), col=0xe9ecf1)
    switches(M); flags(); electronics(); K.facing([GAME['dials']] + GAME['screens'])


def switches(M):
    """The panel under the telemetry screen: two rows of guarded switches and the start button."""
    names = ('IGN', 'PUMP 1', 'PUMP 2', 'FAN', 'ALT'), ('RAIN', 'LIGHT', 'RADIO', 'DRINK')
    for i, w in enumerate(names[0]): K.toggle(M(-.088 + i * .044, -.022), up=i < 3, guard='flip' if i == 0 else K.SATIN, label=w)
    for i, w in enumerate(names[1]): K.toggle(M(-.034 + i * .038, -.074), up=i == 2, guard=None, label=w, col=(K.ALU, K.ALU, 0x2a7de0, K.ALU)[i])
    K.startbutton(M(-.086, -.074), .0160, 0x1f8f3a, ('ENGINE', 'START'), halo=LIME)
    if S.LEVEL: plate(rounded([(-.052, -.0995), (.100, -.0995), (.100, -.0510), (-.052, -.0510)], .004, 3), .0008, 'trim', 0x20242a, M(0, 0), name='panel'); sweep(on(M(0, 0), [(-.108, -.047, .0004), (.108, -.047, .0004)]), rect(.0016, .0008, .0003, 1), 'gloss', 0x7fd02a, up=np.array(M(0, 0).to_3x3().col[1]), name='panel')


def flags(M=None):
    """Three lamps on the shelf for what the marshals show."""
    M = board((S.EYE[0] - .235, S.WHEEL[1] + .052, .575), -.20, .20); plate(rect(.096, .034, .006, q(1, 3, 6)), .018, 'trim', DARK, M, r=.002, seg=q(1, 1, 3), name='flags')
    for i, c in enumerate((0x1d5a2a, 0x7a5a10, 0x6a1418)): F = at(M, (i - 1) * .029, 0, .018); lathe([(.0115, 0), (.0115, .003), (.0098, .0042)], q(8, 16, 40), 'metal', K.DARK, F, name='flags'); lathe([(.0098, .0036), (.0070, .0060), (0, .0072)], q(8, 16, 40), 'gloss', c, F, name='flags')


def electronics():
    """In front of the passenger: the car's brains, bolted to the cross tube, with their looms. Nothing is hidden in a race car."""
    yb, zb = S.WHEEL[1] - .035, S.WHEEL[2] + .25; M = board((-.375, .800, .505), .12, .42)
    plate(rounded([(-.165, -.075), (.165, -.075), (.165, .062), (-.165, .062)], .010, q(1, 3, 6)), .0032, 'carbon', CARB, M, r=.0006, name='tray'); E = at(M, -.055, .000, .0032)
    plate(rect(.170, .092, .006, q(1, 3, 5)), .030, 'metal', 0x3c424b, E, r=.003, seg=q(1, 1, 3), name='ecu')
    if S.LEVEL:
        for i in range(q(0, 7, 13)): n = q(1, 7, 13); box((-.070 + .140 * i / (n - 1), .018, .0325), (.0045, .046, .0075), 'metal', 0x3c424b, r=.0008, seg=1, M=E, name='ecu')
        plate(rect(.120, .026, .002, 2), .0008, 'gloss', 0x7fd02a, at(E, 0, -.026, .030), name='ecu'); K.legend('VELA  EC-7', .0130, at(E, 0, -.026, .0312), col=0x0c0d10, slot='trim', fat=.02, shear=.16)
        for x, y in ((-.077, -.038), (.077, -.038), (-.077, .038), (.077, .038)): K.screw(at(E, x, y, .030), .0036, 'cap', 0x9aa1ab)
        for x in (-.150, .150):
            for y in (-.062, .050): K.screw(at(M, x, y, .0032), .0042, 'cap', 0x9aa1ab)
    for i in range(6):  # round breakers with their ratings
        B = at(M, .062 + (i % 3) * .036, .028 - (i // 3) * .046, .0032); lathe([(.0110, 0), (.0110, .0040), (.0098, .0052), (.0070, .0052), (.0070, .0110), (.0060, .0122), (0, .0122)], q(7, 14, 36), 'trim', 0x17181c, B, name='breakers')
        if S.LEVEL: lathe([(.0060, .01225), (0, .01225)], q(7, 14, 36), 'trim', (0xe9ecf1, 0xe0b020, 0xd01a1a)[i % 3], B, name='breakers'); K.legend(('5', '10', '15', '20', '25', '40')[i], .0056, at(B, 0, .0155), col=0xe9ecf1)
    # looms: out of three round plugs, along the cross tube, tied to it in green
    loom = [at(E, x, .046, .015) for x in (-.050, 0, .050)]; n = q(5, 8, 16)
    for i, L in enumerate(loom):
        a, u = L.translation, L.to_3x3().col[1]; lathe([(.0100, 0), (.0110, .004), (.0110, .016), (.0085, .020), (.0070, .034)], q(7, 14, 32), 'metal', (0xb8862a, 0x3a3e46, 0x3a3e46)[i], Matrix.Translation(a) @ u.to_track_quat('Z', 'Y').to_matrix().to_4x4(), name='plugs')
        if S.LEVEL: tube(spline([(a + u * .030)[:], (a + u * .055 + Vector((.02, 0, .02)))[:], (-.300 + i * .05, yb + .030, zb - .012), (-.10 + i * .02, yb + .028 - i * .006, zb - .010)], q(2, 4, 9)), .0060, 'soft', (0x1b1d22, 0x24272d, 0x1b1d22)[i], n=n, name='loom')
    if S.LEVEL:
        tube(spline([(-.62, yb + .022, zb - .015), (-.30, yb + .027, zb - .016), (.10, yb + .024, zb - .014), (.60, yb + .022, zb - .015)], q(2, 4, 8)), .0085, 'soft', 0x1b1d22, n=n, name='loom')
        for x in (-.55, -.42, -.24, -.10, .12, .56): lathe([(.0315, -.0026), (.0325, -.0020), (.0325, .0020), (.0315, .0026)], q(8, 14, 32), 'trim', 0x7fd02a, Matrix.Translation((x, yb + .008, zb - .004)) @ Matrix.Rotation(PI / 2, 4, 'Y'), name='ties')
    # a plate that says which one of the cars this is
    F = board((-.430, S.WHEEL[1] + .012, .575), .0, .55)
    if S.LEVEL: G = at(M, .100, -.056, .0034); plate(rect(.100, .020, .002, 2), .0008, 'metal', 0x9aa1ab, G, name='chassis plate'); K.legend('VELA LM   CHASSIS 038', .0062, at(G, 0, 0, .0010), col=0x14161a, slot='trim')


def wheel():
    RIM.cover([(47, 180, 'suede', 0x2a2c32)], stitch=LIME, style='cross', cuts=False); F = K.raceplate(RIM, show=True); RIM.shiftbar(9, .094)
    e = math.radians(47); T = np.linspace(-e, e, q(9, 17, 45)); lie = lambda t: (RIM.out(t)[0], RIM.out(t)[1] - .004 * float(ease(1 - abs(t) / .5)), -.0050)   # a slim bridge from grip to grip carries the shift lights
    sweep([lie(t) for t in T], rounded([(-.0058, -.0052), (.0058, -.0052), (.0058, .0052), (-.0058, .0052)], .003, q(1, 2, 4)), 'carbon', CARB, up=(0, 0, 1), name='bridge')
    for sg in (-1, 1):
        if S.LEVEL:
            for y, w in ((.046, ('PIT', 'FLASH')[sg > 0]), (-.0045, ('RADIO', 'DRINK')[sg > 0])): K.legend(w, .0048, F, sg * .108, y, 0xe9ecf1)
    if S.LEVEL:  # what the car is set to stands in the wheel's window
        G = at(F, 0, .022, .0008); L = lambda *a, **k: K.legend(*a, **k)
        for i, (n, v) in enumerate((('MAP', '4'), ('TC', '6'), ('ABS', '3'))): x = -.027 + i * .027; L(n, .0052, G, x, .0135, 0x7f9a68); L(v, .0150, G, x, .0010, LIME, fat=.01)
        L('BIAS', .0052, G, -.027, -.0150, 0x7f9a68); L('54.5', .0088, G, -.006, -.0150, 0xf2f4f6); L('FUEL', .0052, G, .016, -.0150, 0x7f9a68); L('62', .0088, G, .031, -.0150, 0xf2f4f6)
        sweep(on(G, [(-.040, -.0085, .0002), (.040, -.0085, .0002)]), rect(.0008, .0002, .0001, 1), 'glow', 0x4a6a2a, up=(0, 1, 0), name='legend')


def paddle(sg): K.paddle(sg)
