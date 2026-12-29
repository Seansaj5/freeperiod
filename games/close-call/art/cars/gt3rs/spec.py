"""Zuffen GT3 RS: track weapon, 4.0 L flat six behind the rear axle. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Zuffen GT3 RS', 0xf4f5f6

# ---- outside
L, W, H, CLEAR = 4.572, 1.900, 1.322, 0.095          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.266, -1.191, 0.358                  # axles (z) and the wheels' radius
XWF, XWR = 0.802, 0.772                              # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.275, 0.335, 0.278              # tyre widths, and the radius of the rim's edge
ARCH = 0.392                                         # radius of the wheel arch openings
EXHAUSTS = [[0.074, 0.178, -2.262]]                  # the pipe left of the middle (x, y, z); flames start here

# ---- glass, along the middle of the car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.560, -0.800, 0.130, 0.800
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.560, 0.893, 0.850   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.365, 1.172, -0.225)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.170, -0.780, 0.075
SCREEN_Z, SCREEN_Y = 0.785, 0.893                    # the foot of the windscreen, seen from inside
XIN, BELT = 0.715, 0.880                             # inner face of the door, and its top edge
HEADER = (0.130, 1.355)                              # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.365, 0.850, 0.250), .30             # steering wheel: hub and lean
DRIVER = dict(helmet=0xf4f5f6, stripe=0xd01822, suit=0x2a2b2e)
