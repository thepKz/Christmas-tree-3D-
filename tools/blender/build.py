"""Blender --background --factory-startup --python-exit-code 1 -P tools/blender/build.py -- [asset ...]"""
import importlib
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from model import LIMITS, WORK


def merge(name, parts):
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = obj.data.name = name
    axis = list(zip(*[point.co for point in obj.data.vertices]))
    base = Vector([(min(span) + max(span)) / 2 for span in axis[:2]] + [min(axis[2])])
    obj.data.transform(Matrix.Translation(-base))
    obj.data.update()
    count = len(obj.data.loop_triangles)
    print('SOURCE', name, count, 'triangles, offset', tuple(round(value, 6) for value in base))
    return obj


def export(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = importlib.import_module(name).build()
    if name == 'train':
        for label, (pieces, placement) in parts.items():
            obj = merge(label + '_body', pieces)
            pivot = bpy.data.objects.new(label, None)
            bpy.context.collection.objects.link(pivot)
            pivot.matrix_world = placement
            obj.parent = pivot
    else:
        merge(name, parts)
    total = sum(len(obj.data.loop_triangles) for obj in bpy.context.scene.objects if obj.type == 'MESH')
    print('TOTAL', name, total, 'triangles')
    assert total <= LIMITS[name]
    bpy.ops.export_scene.gltf(filepath=str(WORK / f'{name}.glb'), export_format='GLB',
                              export_yup=True, export_apply=True, export_vertex_color='ACTIVE',
                              export_animations=False, export_cameras=False, export_lights=False)


for asset in sys.argv[sys.argv.index('--') + 1:] or ['gifts', 'cabin', 'pine']:
    export(asset)
