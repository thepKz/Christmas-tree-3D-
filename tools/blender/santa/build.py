import sys
from pathlib import Path
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0,str(Path(__file__).parent))
from form import Form
from motion import rig
from tailor import santa
from team import deer
from carriage import sleigh, present


def export(build, detail, low, budget):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    name = build.__name__ + ('_lod1' if low else '')
    model = Form(low,detail)
    build(model)
    obj = model.make(name)
    assert len(obj.data.loop_triangles) <= budget, name
    animated = build in (santa,deer)
    if animated:
        rig(obj,build == santa)
    bpy.ops.export_scene.gltf(filepath=str(target / (name+'.glb')),export_format='GLB',
                              export_materials='NONE',export_vertex_color='ACTIVE',
                              export_animations=animated,export_animation_mode='NLA_TRACKS',
                              export_frame_step=2,export_optimize_animation_size=True)


target = Path('public/models/santa').resolve()
target.mkdir(parents=True, exist_ok=True)
for factory, factor, limit in [(santa,.94,20000),(deer,.86,8000),(sleigh,.9,10000),(present,1,320)]:
    export(factory,factor,False,limit)
    if factory != present:
        export(factory,factor,True,limit)
