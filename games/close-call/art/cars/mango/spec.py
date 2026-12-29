"""Mango RS: hot hatch, 1.8 L turbo four. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Mango RS', 0xffc317

# ---- outside
L, W, H, CLEAR = 3.94, 1.82, 1.442, 0.135          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.225, -1.32, 0.318                  # axles (z) and the wheels' radius
XWF, XWR = 0.772, 0.78                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.215, 0.215, 0.226               # tyre widths, and the radius of the rim's edge
ARCH = 0.352                                       # radius of the wheel arch openings
EXHAUSTS = [[0.062, 0.262, -1.999]]  # left side (x, y, z); rear.GAME has the measured ones

# ---- glass, along the middle of the new body, body.py (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.852, -1.650, 0.330, 0.965
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.772, 0.907, 0.925   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.35, 1.272, -0.124)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.205, -0.674, 0.04
SCREEN_Z, SCREEN_Y = 0.955, 0.907                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.715, 0.946                            # inner face of the door, and its top edge
HEADER = (0.300, 1.457)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.35, 0.952, 0.349), .30     # steering wheel: hub and lean
DRIVER = dict(helmet=0xf1f2ef, stripe=0xffc317, suit=0x23252b)       # white helmet with a yellow stripe
THIN = .58                                            # share of the body's surface that the light version keeps
