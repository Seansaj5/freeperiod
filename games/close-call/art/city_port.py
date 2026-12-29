"""Models for Port Everglades: ships, cranes and tanks, 17th Street, the airport, the bridges and the inlet.
    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python art/city_port.py -- art/city-port.bin.gz [--only a,b]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import city_port_kit as kit
from mapkit import export
import importlib
for part in ('ships', 'works', 'street', 'air', 'inlet'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'city_port_{part}.py')): importlib.import_module('city_port_' + part)

if __name__ == '__main__':
    export(kit.MODELS, leaves={n for n, f in kit.MODELS.items() if f.leaf}, reach={n: f.opt.get('reach', 1.3) for n, f in kit.MODELS.items()}, samples=32)
