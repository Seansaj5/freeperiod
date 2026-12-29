"""Cove 92: retro coupe, 2.0 L turbo four. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Cove 92', 0xff4676

# ---- outside
L, W, H, CLEAR = 4.32, 1.829, 1.274, 0.113          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.24, -1.378, 0.316                  # axles (z) and the wheels' radius
XWF, XWR = 0.775, 0.783                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.215, 0.235, 0.221               # tyre widths, and the radius of the rim's edge
ARCH = 0.35                                       # radius of the wheel arch openings
EXHAUSTS = [[0.500, 0.195, -2.140]]  # where the pipes end, left side (x, y, z); flames start here (rear.py says it more exactly)

# ---- glass, along the middle of the car (z, and the heights that matter for the view), as drawn in body.py
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -1.46, -0.50, 0.10, 0.93
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.556, 0.828, 0.904   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.352, 1.152, -0.257)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.183, -0.807, 0.088
SCREEN_Z, SCREEN_Y = 0.930, 0.828                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.71, 0.89                            # inner face of the door, and its top edge
HEADER = (0.112, 1.337)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.352, 0.832, 0.216), .30     # steering wheel: hub and lean
