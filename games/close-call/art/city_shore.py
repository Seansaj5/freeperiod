"""Fort Lauderdale Beach: hotels, motels and bars along A1A, the wave wall, the sand, the marina. Made with Blender:
  tools: Blender --background --factory-startup --python art/city_shore.py -- art/city-shore.bin.gz [--only a,b] [--blend out.blend]
js/kits/fl-shore.js stands them along the road."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
import city_shore_kit as kit
from mapkit import export
for part in ('towers', 'podiums', 'low', 'sand', 'marina'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'city_shore_{part}.py')): importlib.import_module('city_shore_' + part)

if __name__ == '__main__': export(kit.MODELS, leaves=kit.LEAVES, reach=kit.REACH, samples=40)
