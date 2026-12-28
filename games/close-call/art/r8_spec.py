"""The numbers every part of the R8 is built round (r8_body, r8_front, r8_rear, r8_engine, r8_wheels, r8_dash, r8_trim).

Metres. x to the car's LEFT, y up, z FORWARD; the origin is on the road under the middle of the car. The game's own car
has these measurements too (js/cars.js), so they cannot be changed here alone.
"""
LEVEL = 1  # 0 light (slow computers, other players), 1 for driving, 2 for the garage and the top graphics setting


def pick(low, high, best):
    """How finely to make something, for the version being built."""
    return (low, high, best)[LEVEL]


# ---- outside
L, W, H, CLEAR = 4.43, 1.99, 1.236, .095          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.276, -1.373, .35                 # axles (z) and the wheels' radius
XWF, XWR = .810, .814                             # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = .245, .285, .262              # tyre widths, and the radius of the rim's edge (20 inch, low profile)
ARCH = .384                                       # radius of the wheel arch openings

# Outlines seen from the front (x, y), left half; from today's car, so that lamps and vents meet the same corners. They may
# be refined by whoever makes the part, as long as neighbours (see BRIEF) still fit.
GRILLE = [(0, .565), (.42, .565), (.56, .466), (.532, .372), (.44, .212), (0, .212)]
HEADLAMP = [(.572, .502), (.868, .548), (.888, .642), (.53, .588)]
INTAKE = [(.585, .212), (.858, .238), (.876, .452), (.63, .40)]
SLIT_Y, SLITS = .598, [(0, .09), (.115, .225), (.25, .35)]
# seen from behind
TAILLAMP = [(.50, .656), (.898, .65), (.912, .76), (.53, .77)]
GRILLE_REAR = [(.32, .492), (.875, .505), (.89, .622), (.44, .628)]
PIPE = (.615, .29, .088, .058)                    # oval tail pipe: middle x, y, half width, half height
PLATE_Y, DIFFUSER_Y = .552, .40
# seen from the side (z, y)
DOOR = (-.284, 1.054)                             # the door's rear and front edge at the sill
BLADE = (-.727, -.381)                            # the side blade behind the door, in carbon

# the engine bay: an opening in the deck under glass, x half width, z from .. to, and the height of its floor
BAY_X, BAY_Z, BAY_FLOOR = .46, (-1.52, -.56), .42

# ---- cabin (the roof is lifted for the driver's head: the eye sits higher than a real one would)
EYE = (.362, 1.168, -.053)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08), (0, .1, -.1))]
FLOOR, REAR, LIFT = .165, -.603, .142
SCREEN_Z, SCREEN_Y = 1.19, .838                   # the foot of the windscreen
XIN, BELT = .742, .815                            # inner face of the door, and its top edge
HEADER = (.266, 1.353)                            # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (EYE[0], .848, .420), .30           # steering wheel: hub and lean
RIM_R, RIM_TUBE, RIM_SQ, RIM_FLAT = .174, .0168, 2.5, .77
DIALS, DIALS_W, DIALS_H, DIALS_RAKE = (EYE[0], .896, .527), .292, .118, .34   # the wide screen in its own housing
CLIMATE = [(-.030 + i * .082, .742, .500) for i in (-1, 0, 1)]                # three climate dials (each has a round display)
CLIMATE_R, CLIMATE_RAKE, CLIMATE_YAW = .0180, .34, -.10                       # radius of the display, lean, turn to the driver

# ---- colours
BLACK, INK, PIANO, STEEL, TITAN = 0x0d0e12, 0x07080a, 0x0b0b0e, 0xc3c8d0, 0x565a64
ALU, RED, CARB, HIDE, SUEDE = 0xaab0b9, 0xd01822, 0x9a9da6, 0x17181c, 0x202127
