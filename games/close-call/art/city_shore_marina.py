"""The marina behind the hotels: docks on concrete piles, big yachts, the harbour house. Boats: bow at +z, water line at y = 0. Docks: y = 0 is the sea."""
from city_shore_kit import *
from city_beach_shore import cabin, bowrail, HULLW, TEAK, SMOKE


@make(reach=1.6)
def dock(lv):
    """A pier 56 metres out from the sea wall towards -z with three fingers on each side, posts, lamps and power for the boats. Deck at 1.3."""
    y = 1.3; L = 56
    def deckb(x0, x1, z0, z1, k=''): bx(x0, x1, y - .22, y, z0, z1, 'deck', 0xb9a78c, 'b' + k if lv < 2 else k); lv and bx(x0 + .1, x1 - .1, y - .5, y - .22, z0 + .1, z1 - .1, 'concrete', 0xb8b4aa, 't')
    deckb(-1.4, 1.4, -L, 0, 'f'); F = [(s, z) for z in (-14, -33, -52) for s in (-1, 1)]
    for s, z in F: deckb(*sorted((s * 1.4, s * 17)), z - .6, z + .6, 'l' if s > 0 else 'r')
    P = [(s * 1.6, z) for s in (-1, 1) for z in np.arange(-4, -L, -9.5)] + [(s * x, z + .75) for s, z in F for x in (6, 11.5, 17.2)] + [(s * 17.2, z + 9.5) for s, z in F]
    for x, z in (P if lv else P[::3]): cyl(x, z, -2.5, 2.9, .17, 'concrete', 0xc9c4b8, n=by(8, 5, 3)); lv == 2 and cyl(x, z, 2.9, 3.1, .19, 'paint', SNOW, .02, n=8)
    if lv:
        for s, z in F:
            for x in (4.5, 12): cx, cz = s * x, z - .42; bx(cx - .11, cx + .11, y, y + .95, cz - .11, cz + .11, 'metal', SNOW, 'b'); bx(cx - .12, cx + .12, y + .95, y + 1.1, cz - .12, cz + .12, 'lamp', 0xffe2b4, 'b')
            bx(*sorted((s * 1.7, s * 3.0)), y, y + .55, z - .5, z + .1, 'paint', SNOW, 'b')
        for z in (-8, -24, -42): rod((-1.2, y, z), (-1.2, y + 3.2, z), .05, 'metal', SNOW, n=5); rod((-1.2, y + 3.2, z), (-.4, y + 3.35, z), .04, 'metal', SNOW, n=4); bx(-.7, -.2, y + 3.28, y + 3.36, z - .12, z + .12, 'lamp', 0xffe2b4, '')


@make(reach=2.2)
def superyacht(lv):
    """Fifty four metres, five decks, white with a dark band of glass on every one."""
    L, W, H, dr = 54, 4.9, 5.4, 1.6
    with at(0, -dr): hull(L, W, H, HULLW, None, rows=sides(26, 13, 6), sheer=.22, deck=('deck', TEAK))
    y = H - dr; D = [(9.0, 33, 10.5, 2.75), (8.2, 25, 7.0, 2.6), (7.0, 17, 3.2, 2.5), (5.2, 9, -.8, 2.2)]; Y = y
    for i, (w, l, z, h) in enumerate(D):
        Q = Wall(rect(w, l, (w * .42, w * .42, .5, .5), z=z), seed=.2 + i * .2); Q.strip(0, Q.len, Y - .1, Y + .75, 0, 'paint', HULLW); Q.strip(0, Q.len, Y + .75, Y + h - .35, -.12, 'room', 0x10181c, (0, i, max(6, l), i + 1), seed=.3 + i * .1); Q.strip(0, Q.len, Y + h - .35, Y + h, 0, 'paint', HULLW)
        E = Wall(rect(w + .5, l + 5.2, (w * .46, w * .46, 1.2, 1.2), z=z + .9)); E.strip(0, E.len, Y + h - .1, Y + h + .22, 0, 'paint', HULLW); E.roof(Y + h + .22, 'deck' if i < 3 else 'paint', TEAK if i < 3 else HULLW); lv and E.roof(Y + h - .1, 'paint', HULLW, up=False)
        if lv: E.rail(E.find(-(w + .5) / 2, z - 2), E.find((w + .5) / 2, z - 2), Y + h + .22, -.1, 'glass') if False else None; R = Wall([((w + .3) / 2, z - 3), ((w + .3) / 2, z - l - 4.2), (-(w + .3) / 2, z - l - 4.2), (-(w + .3) / 2, z - 3)], False); i < 3 and R.rail(0, R.len, Y + h + .22, 0, 'glass'); lit([(-(w + .5) / 2 - .02, Y + h - .02, z - l * .9), (-(w + .5) / 2 - .02, Y + h - .02, z - 3)], .06, 0x7fe8ff, n=(-1, 0, 0)); lit([((w + .5) / 2 + .02, Y + h - .02, z - l * .9), ((w + .5) / 2 + .02, Y + h - .02, z - 3)], .06, 0x7fe8ff, n=(1, 0, 0))
        Y += h + .12
    bx(-1.7, 1.7, Y, Y + 1.0, -9, -4.5, 'paint', HULLW, 'b'); [bar((s * 1.6, Y, -8), (s * 1.0, Y + 3.2, -8.8), .3, 1.0, 'paint', HULLW) for s in (-1, 1)]; bx(-1.5, 1.5, Y + 3.0, Y + 3.3, -9.8, -7.8, 'paint', HULLW, '')
    if lv: ball(0, Y + 3.9, -8.8, .7, 'paint', HULLW); ball(-1.4, Y + 3.7, -8.8, .4, 'paint', HULLW); ball(1.4, Y + 3.7, -8.8, .4, 'paint', HULLW); rod((0, Y + 4.4, -8.8), (0, Y + 7, -9), .05, 'metal', 0xe8eaea); ball(0, Y + 7.1, -9, .12, 'lamp', WHITE); bowrail(L, W, H, -L / 2, -dr); bx(-3.6, 3.6, .3, .5, -L / 2 - 2.4, -L / 2 + .1, 'deck', TEAK, ''); [bx(s * W * .97 - .03, s * W * .97 + .03, 1.7, 2.3, z - .7, z + .7, 'glass', SMOKE, 'tbkf') for s in (-1, 1) for z in np.arange(-20, 6, 3.2)]; bx(-1.6, 1.6, y + 2.9, y + 3.5, -23.6, -20.8, 'pool', 0x37c3cf, 'b')


@make(reach=1.8)
def flybridge(lv):
    """A cruiser of twenty metres with a deck on its roof. Takes a tint on its hull."""
    L, W, H, dr = 20, 2.6, 2.9, .8; m = len(BAG.get('paint', {}).get('V', []))
    with at(0, -dr): hull(L, W, H, WALL, None, rows=sides(16, 9, 5), deck=('deck', TEAK))
    if 'paint' in BAG: BAG['paint']['T'][m:] = [1.0 if c == L_(WALL) else 0.0 for c in BAG['paint']['C'][m:]]
    y = H - dr; cabin(4.5, 9.4, 4.0, y, 2.15, r=1.8, lean=.5, seed=.4); y2 = y + 2.27; bx(-2.3, 2.3, y2 - .1, y2, -8.8, -4, 'paint', HULLW, '')
    bx(-1.8, 1.8, y2, y2 + .6, -4.6, 1.6, 'paint', HULLW, 'b'); [bar((s * 1.7, y2 + .5, -3.6), (s * 1.5, y2 + 2.3, -2.6), .1, .4, 'paint', HULLW) for s in (-1, 1)]; bx(-1.9, 1.9, y2 + 2.3, y2 + 2.42, -4.6, .4, 'paint', HULLW, '')
    if lv: face([(-1.7, y2 + .6, 1.6), (1.7, y2 + .6, 1.6), (1.4, y2 + 1.15, 1.1), (-1.4, y2 + 1.15, 1.1)], 'glass', SMOKE); ball(0, y2 + 2.75, -2.6, .34, 'paint', HULLW, .8); rod((.7, y2 + 2.4, -3), (.7, y2 + 5, -3.6), .02, 'metal', 0xf0f0f0); [column(s * 2.1, -8.4, y, y2 - .1, .05, 0xe4e8ea) for s in (-1, 1)]; bx(-2, 2, y, y + .45, -9.2, -8.5, 'fabric', 0xeee8da, 'b'); bowrail(L, W, H, -L / 2, -dr); bx(-2.3, 2.3, .22, .36, -L / 2 - 1.4, -L / 2 + .1, 'deck', TEAK, ''); [bx(s * W * .98 - .02, s * W * .98 + .02, 1.15, 1.45, z - .4, z + .4, 'glass', SMOKE, 'tbkf') for s in (-1, 1) for z in (-6, -4.2, -2.4, -.6)]


@make(reach=1.6)
def sportfisher(lv):
    """Sixteen metres for the Gulf Stream: a high bow, a tower of tubes, long rods folded back."""
    L, W, H, dr = 16, 2.35, 2.5, .75
    with at(0, -dr): hull(L, W, H, HULLW, 0x3f8fb0, rows=sides(14, 8, 4), sheer=.75, deck=('deck', TEAK))
    y = H - dr - .2; cabin(3.8, 5.4, 2.6, y, 2.0, r=1.4, lean=.6, seed=.8); y2 = y + 2.1; bx(-1.6, 1.6, y2, y2 + .7, -2.6, .2, 'paint', HULLW, 'b'); bx(-1.8, 1.8, y2 + 2.1, y2 + 2.2, -2.8, .3, 'paint', HULLW, '')
    if lv:
        for sx in (-1, 1):
            for sz in (-2.6, 0): bar((sx * 1.6, y2, sz), (sx * .8, y2 + 5.2, -1.2 + sz * .1), .05, .05, 'chrome', 0xe4e8ea)
            rod((sx * 2.0, y + .8, -1.5), (sx * 3.4, y + 8.5, -6.5), .025, 'metal', 0xe8eaea, n=3)
        bx(-.9, .9, y2 + 5.1, y2 + 5.2, -1.9, -.6, 'paint', HULLW, ''); bx(-.35, .35, y, y + .7, -5.6, -4.9, 'paint', HULLW, 'b'); [rod((x, y + .6, -7.4), (x, y + 3.0, -8.4), .015, 'metal', 0x2b2f33, n=3) for x in (-1.2, -.4, .4, 1.2)]; bowrail(L, W, H, -L / 2, -dr)


@make(reach=2.4)
def harbour(lv):
    """The harbour house: two storeys of glass and white boards, decks to the water all round, a small tower with a light. 24 wide, 14 deep."""
    w, d = 24, 14; W = Wall(rect(w, d), seed=.26); F = lambda x: W.find(x, 0); h = 3.6
    for i in range(2):
        y = .4 + i * h; W.storey(y, y + h, [Win(F(x - 2.1), F(x + 2.1), .05, 2.8, 'shop', n=4, rows=2, frame=SNOW, metal='metal', bulk=.05) for x in (-9, -4, 4, 9)] + [Win(F(-1), F(1), .05, 2.8, 'door', n=2)] + [Win(W.find(s * w / 2, z) - 1.5, W.find(s * w / 2, z) + 1.5, .5, 2.8, n=2) for s in (-1, 1) for z in (-3.5, -7, -10.5)] + [Win(W.find(x, -d) - 1.6, W.find(x, -d) + 1.6, .3, 2.8, n=3) for x in (-9, -4.5, 4.5, 9)], 0xe8eef0, 'wood', 0, floor=i)
        if lv: W.band(*W.all, y - .22, y, 0, 2.2, 'deck', 0xb9a78c, 'otb'); W.rail(*W.all, y, 2.15, 'bars', step=.35 if lv == 2 else None)
    hip_ = tiled_metal(w + 3.6, d + 3.6, .4 + 2 * h, 2.6, .2, z=1.8, col=0x8fb0b8); bx(-1.8, 1.8, .4 + 2 * h, 14.5, -8.8, -5.2, 'wood', 0xe8eef0, 'b'); bx(-1.85, 1.85, 12.2, 13.8, -8.85, -5.15, 'lamp', 0xffe2b4, 'tb'); bx(-2.3, 2.3, 14.5, 14.75, -9.3, -4.7, 'wood', SNOW, ''); cyl(0, -7, 14.75, 16.4, 1.7, 'metal', 0x8fb0b8, .05, n=by(8, 6, 4)); lv and flag(0, 16.2, -7, 3, 0x1f6fb0)


@make(reach=1.4)
def pumps(lv):
    """The fuel dock: two pumps under a small roof."""
    [rod((x, 0, z), (x, 3.0, z), .08, 'metal', SNOW, n=by(6, 4, 3)) for x in (-2.6, 2.6) for z in (-1.1, 1.1)]; bx(-3.2, 3.2, 3.0, 3.4, -1.7, 1.7, 'plaster', SNOW, ''); lit([(-3.2, 3.2, 1.73), (3.2, 3.2, 1.73)], .08, 0x7fe8ff); [bx(x - .4, x + .4, 0, 1.6, -.3, .3, 'paint', 0x1f6fb0, 'b') for x in (-1.2, 1.2)]
