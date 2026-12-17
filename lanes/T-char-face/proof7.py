"""Read the shipped portrait GLBs back into Blender, no custom rig or pose correction."""
import json
import sys
from math import radians, sin, cos
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT/'assets-src/T-char-face/t7'


def surface(obj, data):
    material = obj.data.materials[0]
    tree = material.node_tree
    shader = tree.nodes.get('Principled BSDF')
    pigment = next(node for node in tree.nodes if node.type == 'TEX_IMAGE')
    tree.links.new(pigment.outputs[0], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .4
    if obj.name != 'Face':
        shader.inputs['Specular IOR Level'].default_value = .13
        return
    shader.inputs['Subsurface Weight'].default_value = .09
    shader.inputs['Subsurface Scale'].default_value = .0016
    shader.inputs['Specular IOR Level'].default_value = .26
    field = tree.nodes.new('ShaderNodeTexImage')
    field.image = bpy.data.images.load(str(data/'face_sdf.webp'))
    field.image.colorspace_settings.name = 'Non-Color'
    separate = tree.nodes.new('ShaderNodeSeparateColor')
    tree.links.new(field.outputs[0], separate.inputs[0])
    gloss = tree.nodes.new('ShaderNodeMapRange')
    for slot, value in enumerate([32/255, 60/255, .58, .2], 1):
        gloss.inputs[slot].default_value = value
    tree.links.new(separate.outputs[2], gloss.inputs[0])
    tree.links.new(gloss.outputs[0], shader.inputs['Roughness'])


def render(who, base, label, mode):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    data = ROOT/base/who
    bpy.ops.import_scene.gltf(filepath=str(data/'face.glb'))
    scene = bpy.context.scene
    parts = [obj for obj in scene.objects if obj.type == 'MESH' and obj.data.materials[:]]
    assert sorted(obj.name for obj in parts) == ['Face', 'eye_over']
    for obj in parts:
        surface(obj, data)
    guide = json.loads((ROOT/'public/characters'/who/'skeleton.json').read_text())['faceGuide']
    if mode == 'look':
        sys.path.insert(0, str(ROOT/'tools/blender/characters'))
        from face.portraits import costume
        costume(who, next(obj for obj in scene.objects if obj.type == 'ARMATURE'), False)
    target = Vector((0, -.037, guide['eyeLine']+.018)) if mode == 'look' else Vector((0, -.045, guide['eyeLine']-.014))
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 8 if mode == 'draft' else 24
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 640 if mode == 'draft' else 1024
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'Khronos PBR Neutral'
    scene.world = bpy.data.worlds.new('Blue hour')
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.042, .059, .104, 1)
    camera = bpy.data.objects.new('Lens', bpy.data.cameras.new('Lens'))
    scene.collection.objects.link(camera)
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = .295 if mode == 'look' else .227
    scene.camera = camera
    for name, offset, power, width, tint in [
        ('Window', (-.48, -.7, .48), 17, .68, (1, .89, .82)),
        ('Fill', (.54, -.6, .13), 8, .74, (.87, .92, 1)),
        ('Edge', (.47, .23, .37), 17, .44, (1, .73, .58)),
        ('Bounce', (.02, -.44, -.37), 1, .45, (1, .71, .72))]:
        light = bpy.data.lights.new(name, 'AREA')
        light.energy, light.size, light.color = power, width, tint
        obj = bpy.data.objects.new(name, light)
        scene.collection.objects.link(obj)
        obj.location = target+Vector(offset)
        obj.rotation_euler = (target-obj.location).to_track_quat('-Z', 'Y').to_euler()
    states = [(angle, 'rest') for angle in (0, 30, 60, 90)]
    if mode == 'poses':
        states = [(0, pose) for pose in ('smile', 'shy', 'blink', 'laugh', 'A', 'I', 'U', 'E', 'O', 'surprised')]
    for turn, pose in states:
        camera.location = target+Vector((sin(radians(turn)), -cos(radians(turn)), 0))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
        for obj in parts:
            for key in obj.data.shape_keys.key_blocks[1:]:
                key.value = float(key.name.startswith('blink') if pose == 'blink' else key.name == pose)
        scene.render.filepath = str(OUT/f'{label}-{who}-{turn}-{pose}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    directory, name, mode = sys.argv[sys.argv.index('--')+1:]
    OUT.mkdir(parents=True, exist_ok=True)
    for character in ('her', 'him'):
        render(character, directory, name, mode)
