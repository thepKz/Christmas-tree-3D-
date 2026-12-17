from math import radians,sin,cos
from pathlib import Path
import sys
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0,str(root/'tools/blender/wardrobe'))
from atelier import bake, photograph, catalogue

output = root/'assets-src/S-char-body'/next((key for key in ('r11','r10') if key in sys.argv),'r9')
output.mkdir(parents=True,exist_ok=True)
selected = set(sys.argv).intersection(catalogue)
for name in catalogue:
    if '-' not in name or selected and name not in selected:
        continue
    bake(name)
    photograph(name,False)
    scene = bpy.context.scene
    camera = scene.camera
    center = camera.location-Vector((.34,-2.5,.23))
    for angle in (0,45,180):
        camera.location = center + Vector((sin(radians(angle))*2.5,-cos(radians(angle))*2.5,.077))
        camera.rotation_euler = (center-camera.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath = str(output/f'{name}-{angle}.png')
        bpy.ops.render.render(write_still=True)
