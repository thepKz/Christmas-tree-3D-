"""Blender -b --factory-startup -P tools/blender/characters/face/portraits.py -- draft|before|low|final|export"""
import json
from math import copysign, cos, radians, sin
from pathlib import Path
import subprocess
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from winter_face import EXPRESSIONS, WinterFace
from face_build import PUBLIC, ROOT, armature, base_material, build_part, ink, portrait, toon
from sources import RAW as SOURCE

RAW = ROOT/SOURCE


def transfer(obj, rest):
    """Blend back to the proxy at the temples, preserving relief in the portrait plane."""
    mesh = obj.data
    directions = [value.vector.copy() for value in mesh.attributes['_OUTLINE'].data]
    colours = mesh.color_attributes.new(name='Ink', type='FLOAT_COLOR', domain='POINT')
    normals = []
    for index, vertex in enumerate(mesh.vertices):
        line = directions[index]
        width = line.length
        if width:
            east, up, front = line/sum(map(abs, line))
            if front < 0:
                east, up = copysign(1-abs(up), east), copysign(1-abs(east), up)
            colours.data[index].color = (.5+.5*east, .5+.5*up, width, 1)
        else:
            colours.data[index].color = (.5, .5, 0, 1)
        across, height, depth = rest.head.points[index]
        normal = vertex.normal.copy()
        if index < rest.neck_start or rest.neck_end <= index < rest.ear_start and rest.head.uv[index][1] < 648:
            plane = max(0., min(1., (depth-20)/54))
            plane = plane*plane*(3-2*plane)
            proxy = Vector((across*(1-.23*plane)/(rest.width*.5)**2,
                            -depth/110**2, (height-18)*(1-.2*plane)/122**2)).normalized()
            jaw = max(0., min(1., (-height-68)/28))
            relief = plane*max(0., min(1., (64-abs(across))/24, (62-height)/26))
            focus = max(0., min(1., (42-abs(across))/17, (height+83)/15))
            normal = normal.lerp(proxy, (1-.12*jaw)*(1-(.07+.035*focus)*relief)).normalized()
        normals.append(normal)
    mesh.color_attributes.active_color = colours
    mesh.normals_split_custom_set_from_vertices(normals)


def create(who, low):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    guide = json.loads((PUBLIC/who/'skeleton.json').read_text())
    level = guide['faceGuide']['eyeLine']
    rig = armature(guide)
    material, texture = base_material(SOURCE.name+'/'+who+('_lod1' if low else ''))
    detail = material.copy()
    detail.name = 'eye_over'
    rest = WinterFace(who, low)
    targets = {name: WinterFace(who, low, name) for name in EXPRESSIONS}
    face = build_part('Face', rest.head, {name: target.head for name, target in targets.items()}, rig, level, material)
    eyes = build_part('eye_over', rest.overlay, {name: target.overlay for name, target in targets.items()}, rig, level, detail)
    transfer(face, rest)
    del eyes['lightMap']
    eyes['throughHair'], eyes['renderOrder'] = True, 3
    eyes['eyeLine'] = level+.001*rest.eye
    glint = eyes.data.attributes.new('_GLINT', 'FLOAT', 'POINT')
    mask = eyes.data.attributes.new('_FRINGE_INK', 'FLOAT', 'POINT')
    for index, uv in enumerate(rest.overlay.uv):
        mask.data[index].value = float(index in rest.fringe_ink)
        glint.data[index].value = float(abs(uv[0]-452) < 28 and abs(uv[1]-784) < 38)
    return level, [face, eyes], material, texture


def export(who, low):
    path = PUBLIC/who/('face_lod1.glb' if low else 'face.glb')
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_animations=False,
                              export_yup=True, export_attributes=True, export_extras=True,
                              export_image_format='WEBP', export_image_quality=96, export_vertex_color='ACTIVE',
                              export_skins=True, export_morph=True, export_morph_normal=False,
                              export_try_sparse_sk=True, export_try_omit_sparse_sk=True)
    print('GLB', who, path.name, path.stat().st_size, flush=True)


def costume(who, rig, low):
    from build import Tailor, assemble, dress, style, textile, toon as wool
    source = Path('assets-src/characters')/who/'paint.png'
    paint = next(folder/source for folder in (ROOT, ROOT.parent/'S-char-body') if (folder/source).exists())
    model = Tailor(who, low)
    dress(model)
    style(model)
    before = set(bpy.context.scene.objects)
    assemble(model, rig, textile(wool(), paint))
    return list(set(bpy.context.scene.objects)-before)


def light(who, material, texture, previous):
    toon(who, material, texture)
    graph = material.node_tree
    control = next(node for node in graph.nodes if node.type == 'GROUP')
    if previous:
        source = RAW/f'{who}-previous.webp'
        source.write_bytes(subprocess.check_output(['git', 'show', f'be675ab:public/characters/{who}/face_sdf.webp']))
        lookup = control.inputs[1].links[0].from_node
        lookup.image = bpy.data.images.load(str(source))
        lookup.image.colorspace_settings.name = 'Non-Color'
    else:
        for node in control.node_tree.nodes:
            if node.type == 'MIX_RGB' and node.blend_type == 'MIX':
                node.inputs[1].default_value = (.838, .508, .658, 1)
            if node.type == 'MIX_RGB' and node.blend_type == 'ADD':
                node.inputs[2].default_value = (.035, .044, .063, 1)
    return control.inputs[2]


def shoot(who, result, mode):
    level, objects, material, texture = result
    previous = mode == 'before'
    control = light(who, material, texture, previous)
    face, eyes = objects
    if not previous:
        eyes.data.materials[0] = material
        glint = eyes.shape_key_add(name='Preview parallax', from_mix=False)
        for index, value in enumerate(eyes.data.attributes['_GLINT'].data):
            glint.data[index].co.x += .0013*value.value
    objects.append(ink(face))
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 4 if mode == 'draft' else 12
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 1024
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 96
    scene.world = bpy.data.worlds.new('Blue hour')
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.012, .024, .061, 1)
    camera = bpy.data.objects.new('Portrait', bpy.data.cameras.new('Portrait'))
    scene.collection.objects.link(camera)
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = .302
    scene.camera = camera
    outfit = costume(who, face.parent, mode == 'low')
    directory = RAW/mode
    directory.mkdir(parents=True, exist_ok=True)

    def frame(turn, azimuth=36, pose='rest', dressed=True):
        control.default_value = azimuth/180
        target = Vector((0, -.019, level+.007))
        camera.location = target+Vector((sin(radians(turn)), -cos(radians(turn)), .012))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
        for piece in outfit:
            piece.hide_render = not dressed
        for obj in objects:
            for key in obj.data.shape_keys.key_blocks[1:]:
                if key.name == 'Preview parallax':
                    key.value = 0 if pose in ('blink', 'laugh', 'wink') else sin(radians(turn))
                elif pose in ('quarter', 'half', 'three', 'blink'):
                    key.value = {'quarter': .25, 'half': .5, 'three': .75, 'blink': 1}[pose] if key.name.startswith('blink') else 0
                elif pose == 'mixed':
                    key.value = {'blinkLeft': 1, 'blinkRight': 1, 'A': .48, 'smile': .58}.get(key.name, 0)
                else:
                    key.value = float(key.name == pose)
        tag = 'fit' if dressed else 'skin'
        scene.render.filepath = str(directory/f'{who}-{tag}-{turn}-{azimuth}-{pose}.jpg')
        bpy.ops.render.render(write_still=True)

    for turn in (0, 30, 60, 90):
        frame(turn)
        for azimuth in ([84] if mode == 'draft' else [36, 84, 132]):
            frame(turn, azimuth, dressed=False)
    if not previous:
        poses = ['smile', 'laugh', 'blink', 'surprised', 'shy', 'pout', 'half', 'mixed']
        if mode == 'final':
            poses.extend(['A', 'I', 'U', 'E', 'O', 'angry', 'sad', 'wink', 'blinkLeft', 'blinkRight', 'quarter', 'three'])
        if mode == 'low':
            poses = ['smile', 'laugh', 'half', 'mixed']
        for expression in poses:
            frame(0, pose=expression)
        if mode == 'final':
            frame(0)
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_as_mainfile(filepath=str(RAW/f'{who}.blend'), compress=True)


if __name__ == '__main__':
    command, *names = sys.argv[sys.argv.index('--')+1:]
    assert command in ('draft', 'before', 'final', 'export', 'low')
    for character in names or ('her', 'him'):
        if command == 'before':
            shoot(character, portrait(character, False), command)
            continue
        if command == 'low':
            shoot(character, create(character, True), command)
            continue
        full = create(character, False)
        if command != 'draft':
            export(character, False)
        if command != 'export':
            shoot(character, full, command)
        if command != 'draft':
            create(character, True)
            export(character, True)
