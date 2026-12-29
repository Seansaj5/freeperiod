"""Models for A1A between Miami Beach and Fort Lauderdale: Bal Harbour, Sunny Isles, Hollywood Beach, Dania.
    tools/bl.sh art/city_a1a.py art/city-a1a.bin.gz [--only a,b]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import city_a1a_kit as kit
from mapkit import export
import importlib
for part in ('towers', 'pods', 'bal', 'town', 'broadwalk', 'props'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'city_a1a_{part}.py')): importlib.import_module('city_a1a_' + part)

if __name__ == '__main__':
    export(kit.MODELS, leaves={n for n, f in kit.MODELS.items() if f.leaf}, reach={n: f.opt.get('reach', 1.3) for n, f in kit.MODELS.items()}, samples=32)
