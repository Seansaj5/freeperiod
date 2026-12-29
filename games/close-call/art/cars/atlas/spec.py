"""Atlas XR: sport suv, 4.4 L turbo V8. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Atlas XR', 0x507af7

# ---- outside
L, W, H, CLEAR = 4.918, 2.011, 1.709, 0.194          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.5, -1.525, 0.397                  # axles (z) and the wheels' radius
XWF, XWR = 0.837, 0.845                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.285, 0.315, 0.292               # tyre widths, and the radius of the rim's edge
ARCH = 0.431                                       # radius of the wheel arch openings
EXHAUSTS = [[0.631, 0.341, -2.547]]  # where today's pipes end, left side (x, y, z); flames start here. The new ones may move a little: set them here

# ---- glass, along the middle of the new body (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -2.285, -2.030, 0.490, 1.140
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 1.030, 1.116, 1.126   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.387, 1.465, 0.009)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.264, -0.541, 0
SCREEN_Z, SCREEN_Y = 1.139, 1.116                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.818, 1.105                            # inner face of the door, and its top edge
HEADER = (0.395, 1.682)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.387, 1.145, 0.482), .30     # steering wheel: hub and lean
DRIVER = dict(helmet=0xe9e4d8, stripe=0xffa21f, suit=0x2a2c31)          # the driver seen through the windows: cream helmet, amber stripe, dark grey suit
THIN = .44                                          # the smallest version keeps this share of the body's skin
