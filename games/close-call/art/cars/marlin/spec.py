"""Marlin S6: street coupe, 3.2 L turbo six. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Marlin S6', 0x12d2c5

# ---- outside
L, W, H, CLEAR = 4.48, 1.94, 1.306, 0.102          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.299, -1.389, 0.345                  # axles (z) and the wheels' radius
XWF, XWR = 0.813, 0.821                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.255, 0.285, 0.256               # tyre widths, and the radius of the rim's edge
ARCH = 0.379                                       # radius of the wheel arch openings
EXHAUSTS = [[0.631, 0.267, -2.328]]  # where today's pipes end, left side (x, y, z); flames start here. The new ones may move a little: set them here

# ---- glass, along the middle of today's car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.702, -0.618, 0.148, 0.811
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.572, 0.848, 0.821   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.373, 1.178, -0.197)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.172, -0.747, 0.082
SCREEN_Z, SCREEN_Y = 0.796, 0.848                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.706, 0.871                            # inner face of the door, and its top edge
HEADER = (0.148, 1.363)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.373, 0.858, 0.276), .30     # steering wheel: hub and lean
