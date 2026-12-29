"""Vela LM: track hypercar, 3.8 L twin turbo V8. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Vela LM', 0x91f344

# ---- outside
L, W, H, CLEAR = 4.771, 2.047, 1.145, 0.081          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.398, -1.374, 0.362                  # axles (z) and the wheels' radius
XWF, XWR = 0.85, 0.858                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.265, 0.345, 0.268               # tyre widths, and the radius of the rim's edge
ARCH = 0.396                                       # radius of the wheel arch openings
EXHAUSTS = [[0.330, 0.588, -2.350]]  # where today's pipes end, left side (x, y, z); flames start here. The new ones may move a little: set them here

# ---- glass, along the middle of today's car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.894, -0.52, 0.21, 1.06
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.437, 0.646, 0.729   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.394, 1.201, -0.119)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.151, -0.669, 0.266
SCREEN_Z, SCREEN_Y = 1.160, 0.812                 # the foot of the windscreen, seen from inside (the real one is lower still: the dashboard hides it)
XIN, BELT = 0.669, 0.765                            # inner face of the door, and its top edge
HEADER = (0.21, 1.386)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.394, 0.881, 0.354), .30     # steering wheel: hub and lean

THIN = .8                                            # the smallest version keeps this share of its skin: the three bodies are narrow and curved
DRIVER = dict(helmet=0xf2f4f6, stripe=0x91f344, suit=0x20242b)
