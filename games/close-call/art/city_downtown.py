"""Downtown, Wynwood, the expressway, Brickell and the port: every building and machine. See mapkit.py for how to build the file.

The parts are in city_downtown_kit.py; the models are sorted by file: _towers, _low (shops, warehouses, blocks), _sights (landmarks, port), _lots (open ground), _far (the skyline from a kilometre away)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_downtown_kit import *
from city_downtown_towers import TOWERS
MODELS = dict(TOWERS)
for part in ('low', 'sights', 'lots'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'city_downtown_' + part + '.py')): MODELS.update(__import__('city_downtown_' + part).MODELS)
from city_downtown_far import far_of
MODELS.update({k + '_x': far_of(TOWERS[k]) for k in TOWERS if k not in ('wedge', 'prisma', 'site', 'needle')})
MODELS.update({k + '_x': far_of(MODELS[k], block=True) for k in ('homes0', 'homes1', 'low0', 'low1', 'mid0', 'mid1', 'high0')})  # the coarsest version, from about a kilometre

if __name__ == '__main__': export(MODELS, leaves=set(MODELS), reach={k: 5.0 for k in MODELS})
