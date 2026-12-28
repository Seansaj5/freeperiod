"""Models for the western districts: Calle Ocho, the airport, the suburbs, the Everglades and the farms.
    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python art/city_west.py -- art/city-west.bin.gz [--only a,b]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import city_west_kit as kit
from mapkit import export
import importlib
for part in ('shops', 'homes', 'air', 'wild', 'farm'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'city_west_{part}.py')): importlib.import_module('city_west_' + part)

if __name__ == '__main__':
    export(kit.MODELS, leaves={n for n, f in kit.MODELS.items() if f.leaf}, reach={n: f.opt.get('reach', 1.3) for n, f in kit.MODELS.items()}, samples=32)
