"""Vorsa RS3: hyper hatch, 2.5 L turbo five. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Vorsa RS3', 0x6fae2c

# ---- outside
L, W, H, CLEAR = 4.39, 1.87, 1.436, 0.118          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.295, -1.335, 0.334                  # axles (z) and the wheels' radius
XWF, XWR = 0.773, 0.773                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.265, 0.245, 0.247               # tyre widths, and the radius of the rim's edge
ARCH = 0.368                                       # radius of the wheel arch openings
EXHAUSTS = [[0.589, 0.301, -2.200]]  # where the pipes end, left side (x, y, z); flames start here

# ---- glass, along the middle of the car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.985, -1.660, 0.130, 0.870
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.700, 0.938, 0.986   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.36, 1.266, -0.117)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.188, -0.667, 0.04
SCREEN_Z, SCREEN_Y = 0.855, 0.935                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.798, 0.963                            # inner face of the door, and its top edge
HEADER = (0.140, 1.432)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.36, 0.946, 0.356), .30     # steering wheel: hub and lean

THIN = .35                                           # the smallest version keeps this share of the body's skin: at the usual 9,000 triangles the doors looked dented and torn beside the rear arch
