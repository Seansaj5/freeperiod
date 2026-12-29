"""The Mango RS's body: a boxy three-door hot hatch of the late eighties, restored and tuned. A narrow upright box (flat glass, thick rear pillar,
nearly vertical tailgate) stands in a wider belt: blisters with flat tops over the wheels, whose edge drops in front and behind to become the ledge
of the deep bumpers. Unlike the other cars every row of the net is written down whole (TABLE), and the net's lines 6 to 8 mean something else:
6 the pressed line that runs level through the whole side, 7 the inner corner of the blister's shelf, 8 the blister's edge."""
from kit.body import *
from kit import parts

DARK, PLASTIC, LINE = 0x0b0c0e, 0x17181c, 0xd0202a      # gloss black, moulded plastic, the red pinstripe


def flank_(yc, y6, b=0.0, y8=.738, x5=.802, out=.905, low=.0, dy=.020):
    """The side at one place, lines 5 to 12. yc: its top edge, y6: the pressed line, b: how far the blister stands out (0 the door .. 1), y8: height of its edge, low: how much the foot is drawn in."""
    m = lambda a, c: a + (c - a) * b
    return [(x5, yc), (.846, y6), (m(.8475, .8500), m(.700, y8 + dy)), (m(.8480, out - .002), m(.655, y8)), (m(.8485, out + .002), m(.545, y8 - .165)), (m(.8465, out + .002), m(.400, .390)), (m(.8300, out - .001), m(.290, .260)), (m(.8280, out - .008), .188)]


#   name      z middle, z side, bow,  y0      (x1, y1)      (x2, y2)       (x4, y4)        the side
TABLE = [
    ('nose',    1.905, 1.785, 7.0, .772, (.36, .771), (.600, .766), (.722, .762), None),
    ('',        1.835, 1.712, 5.0, .798, (.35, .797), (.602, .786), (.730, .784), flank_(.770, .740, .92, .553, .792, .900)),
    ('',        1.735, 1.612, 3.6, .818, (.34, .818), (.606, .804), (.738, .804), flank_(.790, .757, 1, .662, .797, .904)),
    ('',        1.590, 1.490, 2.8, .838, (.33, .838), (.614, .822), (.748, .823), flank_(.809, .768, 1, .724, .800, .905)),
    ('axle',    1.330, 1.225, 2.4, .868, (.32, .868), (.632, .850), (.757, .855), flank_(.840, .782, 1, .735)),
    ('',        1.130, 0.980, 2.2, .889, (.31, .889), (.655, .873), (.763, .885), flank_(.870, .789, 1, .736)),
    ('cowl',    0.965, 0.800, 2.2, .907, (.35, .908), (.680, .908), (.768, .918), flank_(.902, .794, 1, .736)),
    ('door',    0.780, 0.700, 2.0, 1.062, (.34, 1.057), (.660, 1.036), (.772, .934), flank_(.917, .797)),
    ('',        0.560, 0.500, 2.0, 1.235, (.33, 1.230), (.638, 1.199), (.774, .941), flank_(.923, .801)),
    ('header',  0.330, 0.270, 2.0, 1.392, (.32, 1.387), (.616, 1.350), (.775, .945), flank_(.927, .804)),
    ('',        0.090, 0.050, 2.0, 1.431, (.32, 1.426), (.612, 1.385), (.775, .947), flank_(.929, .807)),
    ('',       -0.320, -.340, 2.0, 1.442, (.32, 1.437), (.612, 1.395), (.775, .950), flank_(.932, .811)),
    ('haunch', -0.780, -.790, 2.0, 1.437, (.32, 1.432), (.611, 1.390), (.774, .954), flank_(.936, .816)),
    ('haunch2', -.960, -.890, 2.0, 1.432, (.32, 1.427), (.610, 1.385), (.774, .955), flank_(.938, .818, 1, .744)),
    ('',       -1.180, -1.100, 2.0, 1.424, (.32, 1.419), (.609, 1.377), (.773, .957), flank_(.940, .820, 1, .746)),
    ('',       -1.430, -1.320, 2.4, 1.413, (.32, 1.408), (.607, 1.367), (.771, .959), flank_(.942, .822, 1, .746)),
    ('roofend', -1.650, -1.520, 3.4, 1.400, (.32, 1.396), (.604, 1.357), (.768, .961), flank_(.943, .823, 1, .722)),
    ('',       -1.752, -1.615, 4.0, 1.185, (.33, 1.181), (.644, 1.160), (.763, .962), flank_(.943, .822, 1, .660, .800, .904)),
    ('deck',   -1.852, -1.705, 5.0, .972, (.34, .972), (.684, .972), (.754, .960), flank_(.940, .818, .95, .566, .796, .899)),
    ('tail',   -1.893, -1.775, 6.0, .925, (.34, .925), (.684, .922), (.742, .920), None)]

#            top edge             under it            over the ledge       the ledge's edge     the bumper                                                     its foot
FRONT = dict(corner=[(.782, .750, 1.785), (.826, .724, 1.782), (.844, .531, 1.778), (.886, .506, 1.782), (.893, .420, 1.785), (.895, .320, 1.786), (.893, .225, 1.782), (.884, .170, 1.772), (.836, .134, 1.730)],
             middle=[(.772, 1.905), (.744, 1.921), (.531, 1.916), (.506, 1.962), (.420, 1.970), (.320, 1.970), (.225, 1.962), (.160, 1.945), (.126, 1.890)], bow=7.0)
REAR = dict(corner=[(.788, .905, -1.775), (.828, .850, -1.783), (.844, .531, -1.790), (.886, .506, -1.798), (.892, .420, -1.806), (.893, .325, -1.808), (.889, .238, -1.804), (.879, .184, -1.790), (.832, .146, -1.750)],
            middle=[(.925, -1.893), (.860, -1.904), (.531, -1.912), (.506, -1.958), (.420, -1.970), (.325, -1.970), (.238, -1.962), (.178, -1.944), (.140, -1.890)], bow=6.0)

CREASES = [
    ('line', 1, [(1.84, 0), (1.70, .55), (1.05, .6), (.93, 0)]),
    ('line', 2, [(1.84, .1), (1.70, .5), (1.0, .6), (.80, .5), (.4, .45), (.2, .6), (-1.55, .6), (-1.72, .5), (-1.9, .4)]),
    ('line', 4, [(1.4, 0), (1.0, .4), (.80, 1), (-1.60, 1), (-1.72, .4), (-1.85, 0)]),
    ('line', 5, [(1.75, .35), (1.4, .55), (-1.6, .6), (-1.75, .5)]),
    ('line', 6, [(1.75, .5), (1.60, .88), (-1.70, .88), (-1.80, .6)]),
    ('line', 7, [(1.75, .92), (.84, .92), (.78, .4), (.72, 0), (-.78, 0), (-.84, .4), (-.90, .92), (-1.80, .92)]),
    ('line', 8, [(1.75, .98), (.84, .98), (.78, .6), (.72, 0), (-.78, 0), (-.84, .6), (-.90, .98), (-1.80, .98)]),
    ('line', 10, [(.80, 0), (.70, .75), (-.79, .75), (-.89, 0)]), ('line', 12, .5),
    ('row', 'cowl', (.95, .95, .8, .2, 0)), ('row', 'roofend', (.9, .9, .6, 0, 0)), ('row', 'deck', (.7, .7, .5, 0, 0)), ('row', 'nose', (.88, .88, .88, .88, .7)), ('row', 'tail', (.55, .55, .55, .5, .4)),
    ('side', 'cowl', (7, 12, .86)), ('side', 'door', (7, 12, .80)), ('side', 'haunch', (7, 12, .80)), ('side', 'haunch2', (7, 12, .86)),
    ('front', 2, .72), ('front', 3, .93), ('front', 7, .5), ('rear', 2, .72), ('rear', 3, .93), ('rear', 7, .5)]


def table(T, front, rear, **kw):
    """The arguments of Net from a table of whole rows."""
    lines, sec = {k: [] for k in ('y0', 'x1', 'y1', 'x2', 'y2', 'x4', 'y4')}, {}
    for i, (name, zc, zs, bow, y0, p1, p2, p4, side_) in enumerate(T):
        x5 = side_[0][0] if side_ else (front if i == 0 else rear)['corner'][0][0]; at = lambda x: zc + (zs - zc) * (x / x5) ** bow; mark = (1,) if name in ('cowl', 'deck', 'roofend') else ()
        lines['y0'].append((zc, y0) + mark); lines['x1'].append((zc, p1[0])); lines['y1'].append((at(p1[0]), p1[1]) + mark)
        for k, p in ((2, p2), (4, p4)): lines['x%d' % k].append((at(p[0]), p[0])); lines['y%d' % k].append((at(p[0]), p[1]) + (mark if k == 2 else ()))
        if side_: sec[zs] = side_
    return dict(rows=[(r[0], r[1], r[2], r[3]) for r in T], lines=lines, sections=sec, front=front, rear=rear, **kw)


NET = Net(**table(TABLE, FRONT, REAR, creases=CREASES, lean={'cowl': -.10, 'door': -.10, 'haunch': -.05, 'haunch2': -.05}, ramp=True, fair=3e-5, bulge=.010))


def skin(level): return NET.skin(level)
def canopy(level): return NET.canopy(level)


DOOR = [(.664, .900), (.663, .78), (.655, .62), (.642, .44), (.636, .33)], [(-.604, .945), (-.602, .80), (-.596, .62), (-.580, .44), (-.570, .33)]   # its front and rear edge (z, y), from the top
STRIP = .462                                                                                                                       # height of the black moulding with the red line that runs round the whole car
GATE_X, GATE_Y = .664, .562                                                                                                       # the tailgate: half its width below the window, height of its lower edge
SHELLP = dict(slot='paint', col=P, group='shell')


def hatch(k, g, line=2.0):
    """The tailgate's shut line: across the roof's end, down outside the window, straight down between the lamps and across over the bumper."""
    n = NET; top = n.names['roofend'] - .10; v = Board((0, -.55, .83)); A = [n.at(top, j) for j in np.linspace(0, line, 10)]; A[0] = Vector((-.05, A[0].y, A[0].z)); z0 = max(p.z for p in A) + .02
    shut(g, flat(v, A), v, facing=.02, group='shell', where=lambda q: q.z < z0); d = n.deck; L2 = lambda i: line + (.35 if i >= d else .0)
    seam(g, n.path([(top, line), ((top + d) / 2, line + .02), (d, line + .04)], 12), group='shell')
    t = n.at(d, line + .04); down = [t] + [q for q in (s_hit(k.skin, GATE_X + (t.x - GATE_X) * (1 - u) ** 2, t.y - .016 - (t.y - .016 - .80) * u) for u in np.linspace(0, 1, 7)) if q is not None]
    seam(k, down, bend_=24); G_ = [t + Vector((.0, .001, .004)), t, *[q for q in (s_hit(k.skin, t.x + (down[1].x - t.x) * f, t.y - .022 * f) for f in (.3, .65, 1.0)) if q is not None]]   # (the seam stops short of the fold between the two skins)
    tube([(p - k.skin.normal(p) * .0004)[:] for p in map(Vector, G_)], .0013, 'trim', INK, n=S.pick(4, 5, 8), name='seam'); low = fillet([[(down[-1].x, down[-1].y), (GATE_X, GATE_Y)], [(GATE_X, GATE_Y), (-.05, GATE_Y - .004)]], .035); shut(k, [RV.uv(Vector((x, y, -2))) for x, y in low], RV, facing=.05)


def s_hit(s, x, y): return s.hit((x, y, -4), (0, 0, 1))


def curtains():
    """Two narrow black arcs over each tyre, one behind the arch's edge and one inboard of the tyre. In the best version the pipeline takes away what sees
    nothing but the road, and with it parts of the wheel house's ceiling: these look outwards, stay, and close the view."""
    for z, x in ((S.AXF, S.XWF - S.TYREF / 2 - .012), (S.AXR, S.XWR - S.TYRER / 2 - .012)):
        for x_, r0 in ((.835, .3205), (x, .300)):
            turn = np.linspace(math.radians(22), math.radians(158), 25); g = grid(np.array([[(x_, S.WR + r * math.sin(a), z + r * math.cos(a)) for a in turn] for r in (r0, (r0 + .374) / 2, .374)]), 'trim', 0x050506, name='curtain')
            parts.turn_out(g, (0, S.WR, z))


def build(s, c):
    k, g = Cuts(s), Cuts(c); b = S.BELT; n = NET
    arches(k); hood(k, 2.55, front=.16, r=.040); hatch(k, g)
    door(k, *DOOR, bottom=.262, r=(.030, .035), over=[(.862, .664), (.835, .664), (.812, .664), (.795, .668), (.780, .690), (.772, .715)], kc=g)
    fuel_flap(s, -1.400, .884, .049, 'round')
    k.fold(edges=[('cowl', 2.5, dict(r=.0035, d=.020, wall='paint', wallcol=P, name='hoodedge'))])
    for z in (S.AXF, S.AXR): arch_band(s, z, 'flat'); arch_feet(s, z)
    lv = S.LEVEL; S.LEVEL = min(1, lv)                     # the finest liner is made of pieces so small that the pipeline loses more of them in the slit over the tyre
    for z in (S.AXF, S.AXR): liner(s, z)
    S.LEVEL = lv
    if lv == 2: curtains()
    under(s)
    # ---- the glasshouse
    L, v = screen_outline(n, 'front', gap=.045, pillar=.046, top=.030, r=(.030, .040)); pane(c, g, L, v); scuttle(c, g, .045)
    L, v = screen_outline(n, 'rear', gap=.050, pillar=.070, top=.075, head='roofend', view=Board((0, -.35, .94)), r=(.045, .040)); pane(c, g, L, v, name='rearwindow', heater=10)
    W = dlo(n, [(.700, b), (.225, 1.325)], [(-1.170, b + .014), (-1.070, 1.34)], sill=.016, rail=.040, r=(.010, .030, .040, .030))
    sidewindows(c, g, W, [('sail', (.560, .0)), ('glass', (-.570, .02)), ('post', (-.632, .02)), ('fixed', None)], frame=(.020, 'trim', PLASTIC)); g.fold()
    for p in Part.all: p.group = 'shell' if p.name in ('scuttle', 'scuttleedge') else p.group   # what the pipeline leaves of the tray's edge would stand as teeth in the driver's view
    drip_rail(c, n.names['header'] + .1, n.names['roofend'] - .15, 2.12, .010, 'ditch')
    mirror(s, c, (.955, 1.005, .530), 'hatch', cap=('trim', 0x2c2e33), lamp=None, foot=tuple(c.near((.760, .978, .636))))
    handle(s, -.470, .866, 'pull', w=.150, h=.036, slot='trim', col=0x1b1c20)
    for a, e in ((.640, -.590), (-.612, -.775)): rub_strip(s, [(a, STRIP), (e, STRIP)], h=.050, out=.013, col=PLASTIC, line=('gloss', LINE))
    skirt(s, 'gt', 'trim', PLASTIC, z0=-.782, z1=.704); pillarvent(c)


def pillarvent(c):
    """A small black grille with upright-ended slats low in the thick rear pillar, where the cabin's air leaves."""
    T = parts.flank(c, -1.52, -1.10, .985, 1.33); L = parts.Shape([(-1.415, 1.020), (-1.245, 1.020), (-1.215, 1.160), (-1.385, 1.160)], .012); parts.louvres(c, T, L, 6, rise=.0050, deep=.020, thick=.0050, lean=.012, slot='trim', col=0x33363c, frame_=dict(w=.008, h=.0030, slot='trim', col=0x17181c), dark=-.034, mesh=S.LEVEL == 2)


def middle(s, c):
    fuel_flap_fit(s, screws=0); wipers(c, 'single'); rear_wiper(c, 1.035, .30); antenna(c, .235, 'whip', h=.18)


def finish(s, c): finish_parts(s, c)
