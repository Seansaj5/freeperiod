"""Current GT: sport wagon, Dual motor EV. The numbers every part of it is built round (see carspec.py for the frame)."""
NAME, PAINT = 'Current GT', 0xf2efff

# ---- outside
L, W, H, CLEAR = 4.812, 1.971, 1.408, 0.134          # W is the widest point of the body, without the mirrors
HL, HW = L / 2, W / 2
AXF, AXR, WR = 1.511, -1.578, 0.362                  # axles (z) and the wheels' radius
XWF, XWR = 0.837, 0.845                          # middle of the tyre, front and rear (x)
TYREF, TYRER, RIM = 0.255, 0.285, 0.272               # tyre widths, and the radius of the rim's edge
ARCH = 0.396                                       # radius of the wheel arch openings
EXHAUSTS = []  # where today's pipes end, left side (x, y, z); flames start here. The new ones may move a little: set them here

# ---- glass, along the middle of today's car (z, and the heights that matter for the view)
REAR_FOOT, ROOF_REAR, ROOF_FRONT, FRONT_FOOT = -2.242, -1.4, 0.25, 1.27
HOOD_Y, SCREEN_FOOT_Y, TAIL_Y = 0.599, 0.886, 0.854   # top of the nose, foot of the windscreen, top of the tail

# ---- cabin (the roof is lifted by LIFT for the driver's head: the eye sits higher than a real one would)
EYE = (0.379, 1.238, -0.13)
EYE_BOX = [(EYE[0] + a, EYE[1] + b, EYE[2] + c) for a, b, c in ((0, 0, 0), (.06, .02, .05), (-.06, -.02, .05), (.05, 0, -.06), (-.05, .02, -.06), (-.2, .02, -.18), (-.18, .1, -.05), (-.39, .06, -.32), (.02, .04, .1), (-.1, .02, 0), (0, -.05, .08))]
FLOOR, REAR, LIFT = 0.204, -0.68, 0.04
SCREEN_Z, SCREEN_Y = 1.255, 0.886                 # the foot of the windscreen, seen from inside
XIN, BELT = 0.752, 0.928                            # inner face of the door, and its top edge
HEADER = (0.25, 1.423)                          # front edge of the cabin's roof (z, y)
WHEEL, RAKE = (0.379, 0.918, 0.343), .30     # steering wheel: hub and lean
THIN = .54                                           # the smallest version keeps this share of the body's skin: at the usual 9,000 triangles a hole opened between the rear door and the wheel arch


# ---- only the cabin (dash.py and trim.py): black over limestone beige, and where the console meets the dashboard's arms
COAL, SOOT, BEIGE, SEWN, SAND, SATIN = 0x514f4d, 0x413f3e, 0xaea08e, 0x918d86, 0x98886f, 0x97938c      # black leather, black plastic, beige leather, the thread in each, and satin metal
DECK, SEAM, WAIST, WELL = .545, .035, .130, .088                                       # height of the console, where its lid begins (z), half width outside and inside the beige flanks
