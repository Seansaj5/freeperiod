"""The Cove 92's face: pop-up headlamps, standing up (two sealed beams in a black bezel under a lid cut out of the hood), slim lamps with amber
indicators that wrap round the corner above the rubbing strip, a smooth nose, one slim slot under the bumper with yellow fog lamps in its ends."""
from kit.parts import *
from kit.body import SV, TV, loose, panel as skinpanel, stand

GAME = dict(lens=0xc8d2dc)

LID = Shape([(.470, 1.580), (.735, 1.580), (.708, 1.815), (.470, 1.815)], [.012, .012, .022, .022])   # seen from above: x, z
UP = .50                                                   # how far the lids stand open (radians)
SIDE = Shape([(.415, .4960), (1.060, .4960), (1.268, .4985), (1.268, .5270), (1.060, .5370), (.430, .5290)], [.005, .02, .012, .010, .05, .008])
CUTS = (.780, 1.012)                                        # where the slim lamp changes from clear to amber, and the amber's inner edge
SLOT = Shape([(-.655, .2020), (.655, .2020), (.676, .3080), (-.676, .3080)], [.034, .034, .046, .046])
JB = 0x0b0c0f


def face(s): return nose(s, .130, .552)


def popup(s):
    """One headlamp, up. The lid is cut out of the hood and drawn flat, turned about its rear edge; under it a painted box with the lamps in a black bezel."""
    T = hood(s, 1.52, 1.90, .80); b = S.LEVEL == 2; piece = opening(s, T, LID, depth=.030, slot='paint', col=0xffffff, roll=.0022, name='popup well'); panel(T, LID.ring(-.002), -.030, 'trim', 0x0a0b0d, name='popup well', true=False)
    # the lid's own face: straight across, a little crowned (the hood under it dips between its middle and the fender)
    Y = lambda x, z: float(T.at(x, z, 0.0)[1]); h0, h1, f0, f1 = Y(.475, 1.584), Y(.730, 1.584), Y(.475, 1.810), Y(.705, 1.810); f0 = f1 = (f0 + f1) / 2 + .004
    def flat(x, z): a, k = (x - .4725) / .245, (z - 1.584) / .226; return (h0 + (h1 - h0) * a) * (1 - k) + (f0 + (f1 - f0) * a) * k + .0070 * (1 - (2 * a - 1) ** 2) * min(1, max(0, k * 2)) + .0050 * (1 - (2 * k - 1) ** 2)
    o = Vector((.475, h0, 1.584)); ax = (Vector((.730, h1, 1.584)) - o).normalized(); R = Matrix.Translation(o) @ Matrix.Rotation(-UP, 4, ax) @ Matrix.Translation(-o)
    if (R @ Vector((.59, flat(.59, 1.8), 1.8))).y < flat(.59, 1.8): R = Matrix.Translation(o) @ Matrix.Rotation(UP, 4, ax) @ Matrix.Translation(-o)
    up = lambda x, z, d=0.0: np.array((R @ Vector((x, flat(x, z) + d, z)))[:])          # a point of the lid when it is up
    O = LID.ring(.0030); c = O.mean(0); rows = []
    for k, d in ((.0, 0), (.35, 0), (.70, 0), (.92, 0), (.985, -.0004), (1.0, -.0026), (1.0, -.0120), (.94, -.0125)) if S.LEVEL else ((0, 0), (.70, 0), (.985, 0), (1.0, -.003), (1.0, -.012)): rows.append([up(*(c + (p - c) * max(k, .002)), d) for p in O])
    lid = grid(np.array([r + r[:1] for r in rows]), 'paint', 0xffffff, name='popup lid', smooth=42); turn_out(lid, np.array(up(.59, 1.70, .5)))
    # the box: walls down from just inside the lid's edge
    zf = 1.800; x0, x1 = .4785, lambda z: float(np.interp(z, [1.58, 1.815], [.7265, .7000])); Zs = np.linspace(1.592, zf, S.pick(3, 6, 14))
    def wall(xf, out):
        rows = []
        for z in Zs: p = up(xf(z), z, -.009); y0 = Y(xf(z), min(p[2], 1.815)) - .026; rows.append([p, (p[0], min(p[1], y0 + .02) if p[1] < y0 else y0, p[2])])
        m = grid(np.array(rows), 'paint', 0xffffff, name='popup box', smooth=30); turn_out(m, (.6 + 3 * out, .7, 1.7)); return rows[-1]
    L_, R_ = wall(lambda z: x0, -1), wall(x1, 1)
    # the front: a painted frame that turns in round a black bezel, two sealed beams in it (z out of the board: forward)
    zc = float(L_[0][2]) - .002; yt = min(L_[0][1], R_[0][1]) - .001; xa, xb = float(L_[0][0]), float(R_[0][0]); ya = lambda x: float(np.interp(x, [xa, xb], [Y(xa, zc), Y(xb, zc)])) - .022
    M = frame((0, 0, zc), (1, 0, 0), (0, 1, 0)); O = Shape([(xa, ya(xa)), (xb, ya(xb)), (xb, R_[0][1]), (xa, L_[0][1])], [.002, .002, .014, .014])
    stack([(O.ring(t), d) for t, d in ([(0, -.012), (0, -.0030), (.0010, -.0008), (.0030, 0), (.0050, -.0010), (.0058, -.0040), (.0066, -.0160)] if b else [(0, -.012), (.001, -.001), (.005, -.001), (.0066, -.016)])], 'paint', 0xffffff, M, name='popup box')
    yb = max(Y(xa, zc), Y(xb, zc)) + .0030; h = (yt - yb) / 2 - .0070; ym = (yt + yb) / 2 - .0030; w = (xb - xa) / 2 - .0100; xm = (xa + xb) / 2; I = O.ring(.0062); w1 = w * .56; u1 = xm + w - w1 + .0010; w2 = w - w1 - .0045; u2 = xm - w + w2 - .0010
    holes = [Shape([(c - k, ym - h), (c + k, ym - h), (c + k, ym + h), (c - k, ym + h)], .011) for c, k in ((u1, w1), (u2, w2))]
    panel(Flat(M), I, -.0130, 'gloss', JB, [q_.ring(.001) for q_ in holes], true=False, name='popup bezel', step=S.pick(.2, .05, .02))
    for c, k in ((u1, w1), (u2, w2)): rectlamp(shift(M, c, ym, -.0105), k, h, col=ICE if k == w1 else WARM, r=.011, rim='metal', rimcol=0xb9bec7, deep=.050, flutes=.0062 if b else .012, dome=.0045)
    q, e_ = face(s).at(.60, .5125, 0.0), face(s).at(.34, .5125, 0.0); GAME['headglow'] = [[xm, ym, zc], [float(q[0]), float(q[1]), float(e_[2]) + .030]]   # (far enough forward that the flat glow does not cut into the nose)
    if b:
        for x, y in ((xa + .010, yt - .006), (xb - .010, yt - .006)): screw(shift(M, x, y, -.0130), .0024, 0x7d838d)


def slim(s):
    """The slim lamp above the strip: clear inside, amber round the corner."""
    T = face(s); b = S.LEVEL == 2; lampbox(s, T, SIDE, deep=.030, wall=0x14161a, floor=0x1c1e23, cover=None, band=.0035, name='slim lamp')
    a, e = CUTS; mid = lambda u: float(np.interp(u, [.415, 1.06, 1.268], [.5125, .5165, .5120])); half = lambda u: float(np.interp(u, [.415, 1.06, 1.268], [.0125, .0168, .0098]))
    clear_ = Shape([(.424, .5010), (a, .5010), (a + .010, .5290), (.436, .5245)], [.004, .002, .002, .006]); amber = Shape([(a + .008, .5010), (1.060, .5010), (1.258, .5030), (1.258, .5225), (1.060, .5320), (a + .018, .5292)], [.002, .02, .008, .008, .05, .002])
    panel(T, clear_, -.0090, 'metal', 0xc0c6d0, name='reflector', step=S.pick(.08, .03, .012))
    lightline(T, [(u, mid(u)) for u in np.linspace(.455, a - .030, S.pick(4, 10, 26))], w=.0110, d=-.0088, h=.0040, col=SOFT)
    panel(T, clear_, -.0008, 'lens', 0xe4ebf2, name='lens', step=S.pick(.06, .022, .011)); panel(T, amber, -.0008, 'gloss', 0xf0700a, name='indicator', step=S.pick(.06, .022, .011))   # (solid amber: under a clear lens the bright sky washes it out)
    ribbon(T, [(a + .0040, .4990), (a + .0140, .5310)], bar(.0060, .0030, .0010, -.0040), 'gloss', JB, name='slim lamp')
    if b:
        for u in np.arange(a + .026, 1.246, .0085): ribbon(T, [(u, mid(u) - half(u) + .002), (u + .003, mid(u) + half(u) - .002)], bar(.0022, .0010, .0004, -.0010), 'gloss', 0xd85c04, name='lens flutes')
        for u in np.arange(.444, a - .010, .0100): ribbon(T, [(u, mid(u) - half(u) + .002), (u + .003, mid(u) + half(u) - .002)], bar(.0012, .0008, .0003, -.0024), 'lens', 0xeef3f8, name='lens flutes')


def slot_cut(s): rolledcut(s, face(s), SLOT)


def slot(s):
    """The slot under the bumper: rolled lip in the car's colour, three thin blades, a cooler in the dark behind, a yellow fog lamp in each end."""
    T = face(s); hole = rolled(T, SLOT, roll=(.009, .014, .016), sink=.016, throat=.030, taper=.003, rim=.004, deep=.030); f = .515
    duct(T, hole, -.056, -.260, .010); z = float(T.at(np.linspace(0, .50, 12), .255, 0.0)[:, 2].min()) - .085
    if S.LEVEL: core(Matrix.Translation((0, .255, z)), .92, .130, col=0x5d636d, bars=0x4a4f58, finslot='trim')
    slats(T, hole, (.2285, .2550, .2815), .0046, .026, -.0330, BLADE, col=0x17191e)
    for sg in (1, -1):
        M = T.frame(sg * .5780, .2550, -.0540); slats(T, hole, (sg * f,), .0050, .024, -.0310, BLADE, axis='v', col=0x17191e)
        rectlamp(M, .0500, .0360, col=0xffc53a, r=.010, rim='gloss', rimcol=0x14161a, deep=.036, flutes=.0056 if S.LEVEL == 2 else .012, dome=.0040)


def lip(s):
    """A soft black lip along the lower edge."""
    T = face(s); splitter(s, T, .1360, out=.017, corner=.014, back=.10, at=.150, slot='trim', col=0x131418, thick=.0230)


def badge(s):
    T = face(s); M = T.frame(0, .5160, 0.0); roundel(M, .0200, 'wave', 0x23123e, ink=0x55e6dc, rim=0xb9bec7, ring_=None, size=.80)


def build(s, c): popup(s); slim(s); slot_cut(s); lip(s)


def middle(s, c):
    slot(s); badge(s)
    if S.LEVEL: T = face(s); lid(T, Shape([(-.470, .345), (-.405, .345), (-.405, .395), (-.470, .395)], .008)); H = hood(s, .90, 2.0, .60); [washer(spin(H.frame(x, .985, 0.0), rz=PI)) for x in (.27, -.27)]
