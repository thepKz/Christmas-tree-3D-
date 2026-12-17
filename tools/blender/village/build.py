"""Blender headless: -P tools/blender/village/build.py -- [houses church market plaza]."""
import importlib
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from sources import WORK


def export(asset):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for piece in importlib.import_module(asset).build():
        piece.finish()
    result = bpy.ops.export_scene.gltf(filepath=str(WORK / f'{asset}.glb'), export_format='GLB',
                                       export_yup=True, export_apply=True, export_vertex_color='ACTIVE',
                                       export_animations=False, export_cameras=False, export_lights=False,
                                       export_extras=True)
    assert 'FINISHED' in result


for name in sys.argv[sys.argv.index('--')+1:] or ['houses', 'church', 'market', 'plaza']:
    export(name)
