"""Zuffen GT2 RS: rear-engined track coupe, 3.8 L twin turbo flat six (after the 2018 car with the track package). The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Zuffen GT2 RS', 0xd81e24

# ---- outside
L, W, H, CLEAR = 4.549, 1.880, 1.297, 0.112          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.270, -1.183, 0.355                  # axles (z) and the wheels' radius
XWF, XWR = 0.792, 0.7745                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.265, 0.325, 0.268               # tyre widths, and the radius of the rim's edge
ARCH = 0.378                                       # radius of the wheel arch openings
EXHAUSTS = [[0.550, 0.352, -2.262]]  # where the pipes end, left side (x, y, z); flames start here

# ---- glass, along the middle of the car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.600, -0.900, 0.260, 0.900
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.585, 0.850, 0.885   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.368, 1.158, -0.230)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.172, -0.760, 0.080
SCREEN_Z, SCREEN_Y = 0.880, 0.850                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.706, 0.862                            # inner face of the door, and its top edge
HEADER = (0.215, 1.330)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.368, 0.838, 0.262), .32     # steering wheel: hub and lean
DRIVER = dict(helmet=0xe8e9ea, stripe=0xd81e24, suit=0x2b2729)
