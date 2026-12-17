"""Blender -b --factory-startup -P tools/blender/characters/face_build.py -- [preview | final | export]."""
import json
import sys
from math import cos, radians, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from face_form import KEYS, Portrait


ROOT = Path(__file__).resolve().parents[3]
PUBLIC = ROOT/'public/characters'
RAW = ROOT/'assets-src/T-char-face'
RENDERS = ROOT/'lanes/T-char-face/renders'
GUIDES = PUBLIC if (PUBLIC/'her/skeleton.json').exists() else ROOT.parent/'S-char-body/public/characters'


def coordinates(point):
    return point[0], -point[2], point[1]


def armature(rig):
    data = bpy.data.armatures.new('Winter')
    obj = bpy.data.objects.new('Winter', data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    for name, bone in rig['bones'].items():
        element = data.edit_bones.new(name)
        element.head = coordinates(bone['head'])
        length = (Vector(bone['tail'])-Vector(bone['head'])).length
        element.tail = element.head+Vector((0, 0, length))
        if bone['parent']:
            element.parent = data.edit_bones[bone['parent']]
        element.roll = 0
    bpy.ops.object.mode_set(mode='OBJECT')
    return obj


def build_part(name, part, shapes, rig, level, material):
    def local(point):
        return point[0]*.001, -point[2]*.001, level+point[1]*.001

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([local(point) for point in part.points], [], part.faces)
    mesh.update()
    assert not mesh.validate(verbose=True)
    layer = mesh.uv_layers.new(name='Paint')
    for index, uv in enumerate(part.corners):
        layer.data[index].uv = (uv[0]/1024, 1-uv[1]/1024)
    cage = bmesh.new()
    cage.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(cage, faces=list(cage.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in cage.edges), name
    assert all(vertex.is_manifold for vertex in cage.verts), name
    assert not bmesh.ops.find_doubles(cage, verts=list(cage.verts), dist=1e-7)['targetmap']
    cage.to_mesh(mesh)
    cage.free()
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = rig
    obj.modifiers.new('Skeleton', 'ARMATURE').object = rig
    mesh.materials.append(material)
    if name == 'FaceBrows':
        obj['throughHair'] = True
        obj['renderOrder'] = 3
    else:
        obj['lightMap'] = 'face_sdf.webp'
    for bone in ('head', 'jaw', 'neck', 'leftEye', 'rightEye'):
        group = obj.vertex_groups.new(name=bone)
        for index, weights in enumerate(part.weights):
            if weights.get(bone, 0) > 0:
                group.add([index], weights[bone], 'REPLACE')
    if any(part.ink):
        outline = mesh.attributes.new('_OUTLINE', 'FLOAT_VECTOR', 'POINT')
        for index, vertex in enumerate(mesh.vertices):
            normal = vertex.normal*part.ink[index]
            outline.data[index].vector = (normal.x, normal.z, -normal.y)
    obj.shape_key_add(name='Basis', from_mix=False)
    for key, shape in shapes.items():
        assert shape.faces == part.faces
        if shape.points == part.points:
            continue
        target = obj.shape_key_add(name=key, from_mix=False)
        target.value = 0.
        for index, point in enumerate(shape.points):
            target.data[index].co = local(point)
    print(name, len(mesh.vertices), 'vertices', len(mesh.loop_triangles), 'triangles',
          len(mesh.shape_keys.key_blocks)-1, 'morphs, closed', flush=True)
    return obj


def base_material(who):
    material = bpy.data.materials.new('FacePaint')
    material.use_backface_culling = True
    tree = material.node_tree
    texture = tree.nodes.new('ShaderNodeTexImage')
    texture.image = bpy.data.images.load(str(RAW/f'{who}.png'))
    texture.location = (-650, 150)
    shader = tree.nodes.get('Principled BSDF')
    tree.links.new(texture.outputs[0], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .86
    return material, texture


def portrait(who, low):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    data = json.loads((GUIDES/who/'skeleton.json').read_text())
    guide = data['faceGuide']
    level = guide['eyeLine']
    assert guide['halfWidth'] == .111 and round(level-guide['neckBottom'], 4) == .166
    assert round(level-guide['chin'], 4) == .096 and round(guide['crown']-level, 4) == .145
    rig = armature(data)
    material, texture = base_material(who)
    rest = Portrait(who, low)
    targets = {key: Portrait(who, low, key) for key in KEYS}
    print(who, 'lod' if low else 'full', 'joints', len(rig.data.bones), flush=True)
    objects = [build_part(name, getattr(rest, part), {key: getattr(shape, part) for key, shape in targets.items()},
                          rig, level, material) for name, part in [('Face', 'head'), ('FaceBrows', 'brows')]]
    return level, objects, material, texture


def export(who, low):
    path = PUBLIC/who/('face_lod1.glb' if low else 'face.glb')
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_animations=False,
                              export_yup=True, export_attributes=True, export_extras=True,
                              export_image_format='WEBP', export_image_quality=96,
                              export_skins=True, export_morph=True, export_morph_normal=False,
                              export_try_sparse_sk=True, export_try_omit_sparse_sk=True)
    print('GLB', path, path.stat().st_size, flush=True)


def toon(who, material, texture):
    group = bpy.data.node_groups.new('Moonlight | SDF portrait', 'ShaderNodeTree')
    for label in ('Paint', 'SDF'):
        group.interface.new_socket(name=label, in_out='INPUT', socket_type='NodeSocketColor')
    angle = group.interface.new_socket(name='Azimuth / pi', in_out='INPUT', socket_type='NodeSocketFloat')
    angle.default_value = .36
    group.interface.new_socket(name='Light', in_out='OUTPUT', socket_type='NodeSocketShader')

    def node(kind, location, *inputs):
        item = group.nodes.new(kind)
        item.location = location
        for index, value in enumerate(inputs):
            if isinstance(value, bpy.types.NodeSocket):
                group.links.new(value, item.inputs[index])
            else:
                item.inputs[index].default_value = value
        return item

    entry = node('NodeGroupInput', (-1050, 50))
    field = node('ShaderNodeSeparateColor', (-865, 0), entry.outputs[1])
    threshold = node('ShaderNodeMath', (-660, 10), field.outputs[0], entry.outputs[2])
    threshold.operation = 'SUBTRACT'
    band = node('ShaderNodeMapRange', (-475, 0), threshold.outputs[0], -.016, .016)
    band.interpolation_type = 'SMOOTHSTEP'
    shadow = node('ShaderNodeMixRGB', (-250, 0), band.outputs[0], (1, .625, .59, 1), (1, .99, .985, 1))
    paint = node('ShaderNodeMixRGB', (-40, 150), 1, entry.outputs[0], shadow.outputs[0])
    paint.blend_type = 'MULTIPLY'
    facing = node('ShaderNodeLayerWeight', (-235, -215), .26)
    edge = node('ShaderNodeMixRGB', (176, 92), facing.outputs[1], paint.outputs[0], (.065, .102, .145, 1))
    edge.blend_type = 'ADD'
    emitting = node('ShaderNodeEmission', (395, 110), edge.outputs[0])
    node('NodeGroupOutput', (600, 110), emitting.outputs[0])
    graph = material.node_tree
    lookup = graph.nodes.new('ShaderNodeTexImage')
    lookup.image = bpy.data.images.load(str(PUBLIC/who/'face_sdf.webp'))
    lookup.image.colorspace_settings.name = 'Non-Color'
    lookup.location = (-650, -175)
    shader = graph.nodes.new('ShaderNodeGroup')
    shader.node_tree = group
    graph.nodes.remove(graph.nodes.get('Principled BSDF'))
    graph.links.new(texture.outputs[0], shader.inputs[0])
    graph.links.new(lookup.outputs[0], shader.inputs[1])
    graph.links.new(shader.outputs[0], graph.nodes.get('Material Output').inputs[0])


def ink(obj):
    border = bpy.data.materials.new('Winter ink')
    border.use_backface_culling = True
    line = border.node_tree.nodes.new('ShaderNodeEmission')
    line.inputs[0].default_value = (.104, .033, .051, 1.)
    border.node_tree.links.new(line.outputs[0], border.node_tree.nodes.get('Material Output').inputs[0])
    offsets = [Vector(coordinates(value.vector))*.00088 for value in obj.data.attributes['_OUTLINE'].data]
    shell = bpy.data.meshes.new('Inverted hull')
    shell.from_pydata([vertex.co+offset for vertex, offset in zip(obj.data.vertices, offsets)], [],
                      [list(reversed(face.vertices)) for face in obj.data.polygons if any(offsets[index].length for index in face.vertices)])
    shell.materials.append(border)
    hull = bpy.data.objects.new('Preview ink', shell)
    bpy.context.collection.objects.link(hull)
    for key in obj.data.shape_keys.key_blocks:
        shape = hull.shape_key_add(name=key.name, from_mix=False)
        shape.value = 0.
        for point, source, offset in zip(shape.data, key.data, offsets):
            point.co = source.co+offset
    return hull


def fitting(who, rig):
    """Optional S fitting, only after the GLB export. No writes to S."""
    location = GUIDES.parents[1]
    paint = location/'assets-src/characters'/who/'paint.png'
    if not paint.exists():
        return []
    sys.path.insert(0, str(location/'tools/blender/characters'))
    from build import Tailor, assemble, dress, style, textile, toon as textile_group
    model = Tailor(who, False)
    dress(model)
    style(model)
    before = set(bpy.context.scene.objects)
    assemble(model, rig, textile(textile_group(), paint))
    return list(set(bpy.context.scene.objects)-before)


def brow_overlay(brows):
    """Preview a translucent, camera-parallel brow pass above the bangs."""
    overlay = brows.copy()
    overlay.name = 'Preview brow veil'
    bpy.context.collection.objects.link(overlay)
    overlay.material_slots[0].link = 'OBJECT'
    material = brows.active_material.copy()
    overlay.material_slots[0].material = material
    material.surface_render_method = 'BLENDED'
    graph = material.node_tree
    mixer = graph.nodes.new('ShaderNodeMixShader')
    mixer.inputs[0].default_value = .54
    graph.links.new(graph.nodes.new('ShaderNodeBsdfTransparent').outputs[0], mixer.inputs[1])
    graph.links.new(next(node for node in graph.nodes if node.type == 'GROUP').outputs[0], mixer.inputs[2])
    graph.links.new(mixer.outputs[0], graph.nodes.get('Material Output').inputs[0])
    return overlay


def shoot(who, result, final):
    level, objects, material, texture = result
    toon(who, material, texture)
    objects.append(ink(objects[0]))
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 12 if final else 4
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 1024
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 96
    world = bpy.data.worlds.new('Advent')
    world.node_tree.nodes['Background'].inputs[0].default_value = (.017, .037, .071, 1)
    scene.world = world
    camera = bpy.data.objects.new('Portrait', bpy.data.cameras.new('Portrait'))
    scene.collection.objects.link(camera)
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = .327
    scene.camera = camera
    directory = RENDERS if final else RAW/'fitting'
    directory.mkdir(parents=True, exist_ok=True)
    costume = fitting(who, objects[0].parent)
    veil = brow_overlay(objects[1])
    expressions = ['neutral', 'smile', 'blink', 'surprised', 'shy']
    for view, turn in [('front', 0), ('three', 40), ('profile', 90), ('back', 180)]:
        target = Vector((0, -.012 if turn < 150 else 0, level+.007))
        camera.location = target + Vector((sin(radians(turn)), -cos(radians(turn)), .02))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
        veil.location = (camera.location-target)*.064
        veil.hide_render = turn >= 90
        for piece in costume:
            piece.hide_render = turn == 90 and piece.name in ('Sideburns', 'Plait', 'Fringe', 'Flyaways', 'Chains', 'Drops')
        if final and turn == 0:
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_as_mainfile(filepath=str(RAW/f'{who}.blend'), compress=True)
        poses = expressions if turn != 180 else expressions[:1]
        if turn == 0 and final:
            poses = poses+['A', 'I', 'U', 'E', 'O', 'angry', 'sad', 'wink']
        for pose in poses:
            for obj in objects:
                for key in obj.data.shape_keys.key_blocks[1:]:
                    key.value = float(key.name == pose or pose == 'blink' and key.name.startswith('blink'))
            scene.render.filepath = str(directory/f'{who}-{view}-{pose}.jpg')
            bpy.ops.render.render(write_still=True)
        if final and turn == 40:
            for piece in costume:
                piece.hide_render = True
            veil.hide_render = True
            for obj in objects:
                for key in obj.data.shape_keys.key_blocks[1:]:
                    key.value = 0
            control = next(node for node in material.node_tree.nodes if node.type == 'GROUP').inputs[2]
            for angle in (.19, .46, .7):
                control.default_value = angle
                scene.render.filepath = str(directory/f'{who}-light-{int(angle*180)}.jpg')
                bpy.ops.render.render(write_still=True)
            control.default_value = .36


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    operation = args[0]
    for character in args[1:] or ('her', 'him'):
        full = portrait(character, False)
        if operation != 'preview':
            export(character, False)
        if operation != 'export':
            shoot(character, full, operation == 'final')
        if operation != 'preview':
            portrait(character, True)
            export(character, True)
