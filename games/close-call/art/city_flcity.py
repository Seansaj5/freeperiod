"""Downtown Fort Lauderdale: the towers, the New River and everything that floats on it, and I-95 past the city.
    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python art/city_flcity.py -- art/city-flcity.bin.gz [--only a,b]

The towers (city_flcity_towers.py) use downtown's building set, the rest (city_flcity_river.py, city_flcity_road.py) the western one.
Each set shades its corners in its own way, so every model brings the baking it was made for."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
import mapkit
soft = mapkit.bake
import city_west_kit as west
import city_downtown_kit as down
from city_flcity_towers import TOWERS

HERE, MODELS, REACH = os.path.dirname(os.path.abspath(__file__)), {}, {}


def using(bake, fn):
    def run(level): mapkit.bake = bake; return fn(level)
    return run


for name, fn in TOWERS.items(): MODELS[name] = using(down.bake, fn); REACH[name] = 5.0
west.MODELS.clear()
for part in ('river', 'road'):
    if os.path.exists(os.path.join(HERE, f'city_flcity_{part}.py')): importlib.import_module('city_flcity_' + part)
for name, fn in west.MODELS.items(): MODELS[name] = using(soft, fn); REACH[name] = fn.opt.get('reach', 1.3)

if __name__ == '__main__': mapkit.export(MODELS, leaves=set(TOWERS) | {n for n, f in west.MODELS.items() if f.leaf}, reach=REACH, samples=32)
