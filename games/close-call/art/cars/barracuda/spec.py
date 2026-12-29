"""Barracuda 8: muscle, 6.4 L V8. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Barracuda 8', 0xe42041

# ---- outside
L, W, H, CLEAR = 4.872, 1.992, 1.359, 0.125          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.457, -1.52, 0.358                  # axles (z) and the wheels' radius
XWF, XWR = 0.834, 0.842                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.265, 0.305, 0.255               # tyre widths, and the radius of the rim's edge
ARCH = 0.392                                       # radius of the wheel arch openings
EXHAUSTS = [[0.537, 0.308, -2.416], [0.643, 0.308, -2.416]]  # where the pipes end, left side (x, y, z); rear.py has the exact numbers

# ---- glass, along the middle of today's car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.830, -1.020, 0.030, 0.600
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.776, 0.920, 0.97   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.383, 1.249, -0.395)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.195, -0.945, 0.1
SCREEN_Z, SCREEN_Y = 0.585, 0.920                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.726, 0.924                            # inner face of the door, and its top edge
HEADER = (-0.015, 1.434)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.383, 0.929, 0.078), .30     # steering wheel: hub and lean
THIN = .54                                          # the smallest version keeps this share of the body's skin: at the usual 9,000 triangles the door's reflections crumpled
