"""Tempo 88: a wedge coupe of 1981 in bare brushed steel, V6 behind the rear axle, gull-wing doors. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Tempo 88', 0xb4b8bb

# ---- outside
L, W, H, CLEAR = 4.267, 1.857, 1.140, 0.142          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.183, -1.230, 0.322                  # axles (z) and the wheels' radius
XWF, XWR = 0.795, 0.778                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.195, 0.235, 0.205               # tyre widths, and the radius of the rim's edge
ARCH = 0.356                                       # radius of the wheel arch openings
EXHAUSTS = [[0.420, 0.285, -2.100]]  # where the pipes end, left side (x, y, z); flames start here (rear.py says it more exactly)

# ---- glass, along the middle of the car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.90, -0.60, 0.00, 0.80
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.700, 0.870, 0.885   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.355, 1.150, -0.215)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.185, -0.790, 0.215
SCREEN_Z, SCREEN_Y = 0.800, 0.870                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.710, 0.880                            # inner face of the door, and its top edge
HEADER = (0.080, 1.335)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.355, 0.806, 0.250), .32     # steering wheel: hub and lean
GREY = 0x8f9294                                   # the leather
