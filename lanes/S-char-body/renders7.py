from math import radians, sin, cos
from pathlib import Path
import sys
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root/'tools/blender/characters'))
sys.dont_write_bytecode = True
from build import Tailor, dress, style, assemble, apply_pose, toon, textile, portrait, camera_setup
from motion import pose
from rig import SOURCE

round8 = '--round8' in sys.argv
output = root/'assets-src/S-char-body'/('r8' if round8 else 'r7')
output.mkdir(parents=True, exist_ok=True)
preview = 'draft' in sys.argv


def take(who):
    model = Tailor(who, 'low' in sys.argv)
    dress(model)
    style(model)
    rig = portrait(model)
    camera = camera_setup()
    group = toon()
    assemble(model,rig,textile(group,SOURCE/who/'paint.png'))
    scene = bpy.context.scene
    scene.eevee.taa_render_samples = 3 if preview else 12
    scene.render.resolution_percentage = 50 if preview else 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.film_transparent = True

    def frame(label,angle,target,span,width,height):
        center = Vector((0,0 if round8 and abs(angle)==90 else -.013,target))
        camera.location = center+Vector((sin(radians(angle))*4,-cos(radians(angle))*4,0))
        camera.rotation_euler = (center-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale = span
        scene.render.resolution_x,scene.render.resolution_y = width,height
        prefix = 'low-' if round8 and model.low else ''
        scene.render.filepath = str(output/f'{prefix}{who}-{label}.png')
        bpy.ops.render.render(write_still=True)

    if 'heads' not in sys.argv:
        frame('front',0,.95,2,1600,2000)
        frame('side',90,.95,2,800,2000)
    for name in ['Beret','Hat band','Beret stem','Hat piping']:
        if name in scene.objects:
            scene.objects[name].hide_render = True
    if 'heads' not in sys.argv:
        frame('scale',0,.95,2,1600,2000)
    span = (.46 if model.her else .39) if round8 else .339
    for angle in ((0,30,90,-90,180) if round8 else (0,30,90)):
        frame(f'face{angle}',angle,model.guide['eyeLine']+.006,span,1024,1024)
    if round8 and model.her:
        for angle in (0,180):
            frame(f'ends{angle}',angle,1.315,.88,720,1160)
    if 'heads' in sys.argv:
        return
    for name in ['Beret','Hat band','Beret stem','Hat piping']:
        if name in scene.objects:
            scene.objects[name].hide_render = False
    for clip,time,angle in [('Idle_01',.12,0),('Walk_Forward',.25,70),('Run_Forward',.36,-56),('Jump_Air',.6,24),
                            ('Hug',.54,32),('Sit_Idle',.51,68),('Wave',.4,11),('Photo_Pose',.46,170)]:
        apply_pose(rig,pose(model,clip,time))
        frame(clip,angle,.95,2.15,1280,1720)


for character in [who for who in ('her','him') if who in sys.argv] or ('her','him'):
    take(character)
