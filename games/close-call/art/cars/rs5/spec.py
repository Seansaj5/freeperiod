"""Vorsa RS5: grand coupe, 2.9 L twin turbo V6. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Vorsa RS5', 0x1c5fd6

# ---- outside
L, W, H, CLEAR = 4.72, 1.91, 1.352, 0.112          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.463, -1.293, 0.347                  # axles (z) and the wheels' radius
XWF, XWR = 0.784, 0.786                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.275, 0.275, 0.262               # tyre widths, and the radius of the rim's edge
ARCH = 0.381                                       # radius of the wheel arch openings
EXHAUSTS = [[0.622, 0.262, -2.325]]  # where today's pipes end, left side (x, y, z); flames start here. The new ones may move a little: set them here

# ---- glass, along the middle of today's car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.700, -0.780, 0.180, 1.050
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.684, 0.891, 0.92   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.368, 1.226, -0.168)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.182, -0.718, 0.084
SCREEN_Z, SCREEN_Y = 1.046, 0.891                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.812, 0.943                            # inner face of the door, and its top edge
HEADER = (0.212, 1.411)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.368, 0.906, 0.305), .30     # steering wheel: hub and lean
THIN = .50                                           # the smallest version keeps this share of the body's skin: at the usual 9,000 triangles the flank looked dented
DRIVER = dict(helmet=0xf1f2f4, stripe=0x1c5fd6, suit=0x1c2433)       # white helmet with a blue stripe
