"""Vorsa RS7: super sedan, 4.0 L twin turbo V8. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Vorsa RS7', 0x7d1428

# ---- outside
L, W, H, CLEAR = 5.01, 1.99, 1.416, 0.114          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.558, -1.373, 0.372                  # axles (z) and the wheels' radius
XWF, XWR = 0.818, 0.82                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.285, 0.285, 0.281               # tyre widths, and the radius of the rim's edge
ARCH = 0.406                                       # radius of the wheel arch openings
EXHAUSTS = [[0.605, 0.29, -2.507]]  # where today's pipes end, left side (x, y, z); flames start here. The new ones may move a little: set them here

# ---- glass, along the middle of today's car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -2.144, -0.777, 0.276, 1.227
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.65, 0.927, 0.9   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.383, 1.257, -0.104)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.184, -0.654, 0.051
SCREEN_Z, SCREEN_Y = 1.212, 0.927                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.852, 0.971                            # inner face of the door, and its top edge
HEADER = (0.276, 1.442)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.383, 0.937, 0.369), .30     # steering wheel: hub and lean
THIN = .43                                           # the smallest version keeps this share of the body's skin: at the usual 9,000 triangles the flank looked dented
