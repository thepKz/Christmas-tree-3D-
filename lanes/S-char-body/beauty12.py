from math import radians, sin, cos
from pathlib import Path
import sys
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root/'tools/blender/characters'))
sys.dont_write_bytecode = True
from build import Tailor, dress, style, assemble, toon, textile, portrait, camera_setup
from rig import SOURCE

round13 = 'r13' in sys.argv
output = root/'assets-src/S-char-body'/('r13' if round13 else 'r12')
if 'before' in sys.argv:
    output /= 'before'
output.mkdir(parents=True, exist_ok=True)


def frame(who, low):
    model = Tailor(who, low)
    dress(model)
    style(model)
    rig = portrait(model)
    camera = camera_setup()
    group = toon()
    assemble(model,rig,textile(group,SOURCE/who/'paint.png'))
    scene = bpy.context.scene
    scene.eevee.taa_render_samples = 4 if low else 12
    scene.render.resolution_percentage = 60 if low else 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.20,.23,.31,1)
    for key in ['Beret','Hat band','Beret stem','Hat piping']:
        if key in scene.objects:
            scene.objects[key].hide_render = True
    for angle in ([0,45,90,135,180,-45] if round13 else [0,30,60,90,180,-55]):
        target = Vector((0,-.006,model.guide['eyeLine']+.008))
        camera.location = target+Vector((sin(radians(angle))*4,-cos(radians(angle))*4,.035))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale = .408
        if round13 and who=='her' and angle in (135,180,-45):
            camera.location.z -= .206
            camera.data.ortho_scale = .795
        scene.render.filepath = str(output/f'{who}-{int(low)}-{angle}.png')
        bpy.ops.render.render(write_still=True)


for who in ['her','him']:
    frame(who,'low' in sys.argv)
