"""The measurements and colours of the car being built. Everything in art/kit and art/cars does `import carspec as S`; whoever starts a
build calls S.use('marlin') first, which fills this module from art/cars/marlin/spec.py.

Metres. x to the car's LEFT, y up, z FORWARD; the origin is on the road under the middle of the car. L, W, WR, AXF, AXR and EYE are
also in the game (js/cars.js, js/cockpit.js), so they cannot be changed here alone.
"""
import importlib

CAR = None
LEVEL = 1  # 0 light (slow computers, other players), 1 for driving, 2 for the garage and the two top graphics settings


def pick(low, high, best):
    """How finely to make something, for the version being built."""
    return (low, high, best)[LEVEL]


def use(car):
    """Take on the numbers of a car."""
    global CAR
    CAR = car
    spec = importlib.import_module('cars.%s.spec' % car)
    globals().update({k: v for k, v in vars(spec).items() if not k.startswith('_')})
    return spec


def piece(name, car=None):
    """A module of the car in use, for example piece('body')."""
    return importlib.import_module('cars.%s.%s' % (car or CAR, name))


# ---- colours most cars share; a car's spec may set its own
BLACK, INK, PIANO, STEEL, TITAN = 0x0d0e12, 0x07080a, 0x0b0b0e, 0xc3c8d0, 0x565a64
ALU, RED, CARB, HIDE, SUEDE = 0xaab0b9, 0xd01822, 0x9a9da6, 0x17181c, 0x202127
