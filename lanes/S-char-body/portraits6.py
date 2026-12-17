"""Blender headless: -- before|draft|after|low [her|him]. Same winter face throughout."""
from math import cos, radians, sin
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root/'tools/blender/characters/face'))
from portraits import create, ink, light
from build import Tailor, dress, style, assemble, textile, toon


def portrait(who, stage):
    low = stage == 'low'
    level, (face, eyes), material, texture = create(who, low)
    control = light(who, material, texture, False)
    eyes.data.materials[0] = material
    ink(face)
    model = Tailor(who, low)
    dress(model)
    style(model)
    group = toon()
    key = next(node for node in group.nodes if getattr(node, 'operation', None) == 'DOT_PRODUCT')
    assemble(model, face.parent, textile(group, root/'assets-src/characters'/who/'paint.png'))
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 4 if stage == 'draft' else 12
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 544 if stage == 'draft' else 1024
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 96
    scene.world = bpy.data.worlds.new('Blue hour')
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.012, .024, .061, 1)
    camera = bpy.data.objects.new('Portrait', bpy.data.cameras.new('Portrait'))
    scene.collection.objects.link(camera)
    camera.data.type = 'ORTHO'
    scene.camera = camera
    output = root/'assets-src/S-char-body/r6'/stage
    output.mkdir(parents=True, exist_ok=True)

    def frame(turn, angle, length=False):
        control.default_value = angle/180
        key.inputs[1].default_value = (-.8*sin(radians(angle)), -.8*cos(radians(angle)), .6)
        camera.data.ortho_scale = .88 if length else .412
        target = Vector((0, 0, level+(-.171 if length else .042)))
        camera.location = target+Vector((sin(radians(turn)), -cos(radians(turn)), .012))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z','Y').to_euler()
        label = 'length' if length else 'head'
        scene.render.filepath = str(output/f'{who}-{label}-{turn}-{angle}.jpg')
        bpy.ops.render.render(write_still=True)

    for angle in ((36,) if stage in ('draft','low') else (36,84,132)):
        for turn in (0,30,60,90,180):
            frame(turn, angle)
    if model.her:
        for turn in (0,90,180,-60):
            frame(turn,36,True)
    frame(-75,36)


stage, *names = sys.argv[sys.argv.index('--')+1:]
assert stage in ('before','draft','after','low')
for who in names or ['her','him']:
    portrait(who,stage)
