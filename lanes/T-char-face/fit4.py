"""Headless S7 fitting in T's scratch directory, never export into the body worktree."""
import json
import shutil
import sys
from pathlib import Path

sys.dont_write_bytecode = True
mode, body, *options = sys.argv[sys.argv.index('--')+1:]
assert mode in ('draft', 'final', 'low')
sys.path.insert(0, str(Path(body)/'tools/blender/characters'))
from build import Tailor
from rig import face_height

sys.path.insert(0, 'tools/blender/characters')
from face import portraits

scratch = portraits.RAW/'fit4'
portraits.PUBLIC = scratch
for who in ('her', 'him'):
    low = mode == 'low'
    directory = scratch/who
    directory.mkdir(parents=True, exist_ok=True)
    source = Path(body)/'public/characters'/who
    model = who+('_lod1' if low else '')+'.glb'
    shutil.copyfile(source/'skeleton.json', directory/'skeleton.json')
    shutil.copyfile(source/model, directory/model)
    shutil.copyfile(Path('public/characters')/who/'face_sdf.webp', directory/'face_sdf.webp')
    guide = json.loads((directory/'skeleton.json').read_text())['faceGuide']
    assert guide == Tailor(who, low).guide
    result = portraits.create(who, low)
    level, objects, material, texture = result
    mesh = objects[0].data
    for vertices in [mesh.vertices, *(key.data for key in mesh.shape_keys.key_blocks)]:
        for vertex in vertices:
            vertex.co.z = face_height(guide, vertex.co.z-level)
    mesh.update()
    if mode != 'draft':
        portraits.export(who, low)
    if '--no-render' not in options:
        portraits.shoot(who, result, mode)
