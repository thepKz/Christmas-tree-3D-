"""Blender --background --factory-startup --python-exit-code 1 -P tools/blender/build.py -- [asset ...]"""
import importlib
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from model import WORK


def export(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = importlib.import_module(name).build()
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = obj.data.name = name
    axis = list(zip(*[point.co for point in obj.data.vertices]))
    base = Vector([(min(span) + max(span)) / 2 for span in axis[:2]] + [min(axis[2])])
    obj.data.transform(Matrix.Translation(-base))
    obj.data.update()
    count = len(obj.data.loop_triangles)
    print('SOURCE', name, count, 'triangles, offset', tuple(round(value, 6) for value in base))
    assert count <= {'gifts': 30000, 'cabin': 15000, 'pine': 4000}[name]
    bpy.ops.export_scene.gltf(filepath=str(WORK / f'{name}.glb'), export_format='GLB',
                              export_yup=True, export_apply=True, export_vertex_color='ACTIVE',
                              export_animations=False, export_cameras=False, export_lights=False)


for asset in sys.argv[sys.argv.index('--') + 1:] or ['gifts', 'cabin', 'pine']:
    export(asset)
