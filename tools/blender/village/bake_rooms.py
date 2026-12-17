"""Headless Blender entry. Bake the architectural diffuse pass, not the moving player's light."""
from math import ceil
from pathlib import Path
import sys

import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from craft import bake
from rooms import Room, layout
from sources import WORK
from room_tiles import BASE, BULB

RESOLUTION = 2048


def link_object(name, data, pos, parent=None):
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = pos
    return obj


def lighting(scene, bulbs):
    scene.world = bpy.data.worlds.new('Night')
    scene.world.color = (.018, .042, .118)
    for point, power, size, colour in bulbs:
        light = bpy.data.lights.new('Bounce', 'POINT')
        light.color, light.energy, light.shadow_soft_size = colour, power, size
        link_object('Bounce', light, point)


def texture(graph, image, uv):
    node = graph.nodes.new('ShaderNodeTexImage')
    node.image = image
    uv_node = graph.nodes.new('ShaderNodeUVMap')
    uv_node.uv_map = uv
    graph.links.new(uv_node.outputs[0], node.inputs[0])
    return node


def material(name, atlas):
    surface = bpy.data.materials.new(name)
    surface.use_nodes = True
    surface.use_backface_culling = True
    graph = surface.node_tree
    shader = graph.nodes['Principled BSDF']
    shader.inputs['Roughness'].default_value = {'brass': .34, 'porcelain': .23}.get(name, .77)
    if name=='brass':
        shader.inputs['Metallic'].default_value = .54
    if name in ('glass_emissive', 'lamp_emissive'):
        image = bpy.data.images.load(str(WORK/atlas), check_existing=True)
        graph.links.new(texture(graph, image, 'UVMap').outputs[0], shader.inputs['Emission Color'])
        shader.inputs['Base Color'].default_value = (.005, .009, .028, 1.)
        shader.inputs['Emission Strength'].default_value = 2.2 if name=='glass_emissive' else 3.4
    elif name.endswith('_emissive'):
        shader.inputs['Emission Color'].default_value = (1., .142, .015, 1.)
        shader.inputs['Emission Strength'].default_value = 6.4
        shader.inputs['Base Color'].default_value = (1., .44, .104, 1.)
    else:
        image = bpy.data.images.load(str(WORK/atlas), check_existing=True)
        pattern = texture(graph, image, 'UVMap')
        colour = graph.nodes.new('ShaderNodeVertexColor')
        colour.layer_name = 'Color'
        tint = graph.nodes.new('ShaderNodeMixRGB')
        tint.blend_type = 'MULTIPLY'
        tint.inputs[0].default_value = 1.
        graph.links.new(pattern.outputs[0], tint.inputs[1])
        graph.links.new(colour.outputs[0], tint.inputs[2])
        graph.links.new(tint.outputs[0], shader.inputs['Base Color'])
    return surface


def charts(mesh):
    """Pack oriented planar faces in shelves with independent gutters at every edge."""
    faces = []
    for face in mesh.polygons:
        coords = [mesh.vertices[index].co.copy() for index in face.vertices]
        axis = max((point-coords[index-1] for index, point in enumerate(coords)), key=lambda delta: delta.length)
        axis.normalize()
        other = face.normal.cross(axis)
        points = [(point.dot(axis), point.dot(other)) for point in coords]
        left, bottom = map(min, zip(*points))
        right, top = map(max, zip(*points))
        faces.append((top-bottom, right-left, face.index, [(hor-left, ver-bottom) for hor, ver in points]))
    faces.sort(reverse=True)
    gutter = 6
    for density in range(161, 40, -4):
        start = bottom = shelf = 0
        result = []
        for height, width, index, points in faces:
            across = ceil(width*density)+2*gutter
            tall = ceil(height*density)+2*gutter
            if start+across > RESOLUTION:
                bottom += shelf
                shelf = start = 0
            if bottom+tall > RESOLUTION:
                break
            shelf = max(shelf, tall)
            result.append((index, [((start+gutter+hor*density)/RESOLUTION, (bottom+gutter+ver*density)/RESOLUTION)
                                   for hor, ver in points]))
            start += across
        else:
            layer = mesh.uv_layers.new(name='UV2')
            layer.data.foreach_set('uv', [value for _, island in sorted(result) for point in island for value in point])
            mesh.uv_layers.active_index = 1
            mesh.uv_layers[0].active_render = True
            print('CHARTS', len(result), density, 'px/m', flush=True)
            return
    raise ValueError('Lightmap atlas overflow')


def bake_gi(scene, obj, name):
    charts(obj.data)
    graph = obj.active_material.node_tree
    image = bpy.data.images.new(name+'_lightmap', RESOLUTION, RESOLUTION, alpha=False)
    node = texture(graph, image, 'UV2')
    graph.nodes.active = node
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.sample_clamp_indirect = 2.5
    scene.cycles.use_denoising = True
    result = bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'},
                                 margin=5, margin_type='EXTEND', uv_layer='UV2')
    assert 'FINISHED' in result
    pixels = np.empty(RESOLUTION*RESOLUTION*4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape((RESOLUTION, RESOLUTION, 4))
    for axis in (0, 1):
        pixels = sum(np.roll(pixels, step, axis)*weight for step, weight in
                     zip(range(-2, 3), (1, 3, 4, 3, 1)))/12
    image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw = str(WORK/(image.name+'.png'))
    image.file_format = 'PNG'
    image.save()
    shader = graph.nodes['Principled BSDF']
    graph.links.new(node.outputs[0], shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = .84
    obj.data.uv_layers.active_index = 0
    obj.active_material['lightmap'] = 'Cycles diffuse RGB, TEXCOORD_1'


def markers(room, root):
    for name, point in room.anchors.items():
        link_object(name, None, point, root)['mount'] = name.split('_')[0]
    for name, (pos, rotation, width, height) in room.mounts.items():
        anchor = link_object(name, None, pos, root)
        anchor.rotation_mode = 'QUATERNION'
        anchor.rotation_quaternion = rotation
        anchor['width'], anchor['height'] = width, height
    bpy.ops.mesh.primitive_cube_add(size=1)
    template = bpy.context.object
    surface = bpy.data.materials.new('trigger_only')
    surface.use_nodes = True
    surface.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0
    surface.surface_render_method = 'BLENDED'
    template.data.materials.append(surface)
    for key, (centre, size) in room.colliders.items():
        collider = link_object('col_'+key, template.data, centre, root)
        collider.scale = size
        collider['collider'] = True
    bpy.data.objects.remove(template, do_unlink=True)


def export(index):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    room = Room(index, lambda name: material(name, room.atlas))
    layout(room)
    lighting(scene, room.bulbs)
    root = link_object(room.name, None, (0, 0, 0))
    furniture = []
    for name, batch in room.parts.items():
        if name == 'lamp_emissive':
            warm = (BULB[0]/BASE, BULB[1]/BASE)
            batch.uvs = [warm if uv[1] <= 1 else uv for uv in batch.uvs]
        part = batch.finish()
        part.parent = root
        if name == 'ember_emissive':
            part.data.uv_layers.remove(part.data.uv_layers[0])
        else:
            for corner in part.data.uv_layers[0].data:
                corner.uv *= BASE/1024
        if name=='room_gi':
            shell = part
        elif not name.endswith('_emissive'):
            furniture.append(part)
    bake_gi(scene, shell, room.name)
    bpy.ops.object.select_all(action='DESELECT')
    for part in furniture:
        part.select_set(True)
        shader = part.active_material.node_tree.nodes['Principled BSDF']
        atlas = next(node for node in part.active_material.node_tree.nodes if node.type=='TEX_IMAGE')
        part.active_material.node_tree.links.new(atlas.outputs[0], shader.inputs['Base Color'])
    bpy.context.view_layer.objects.active = furniture[0]
    bpy.ops.object.join()
    bake(furniture[0].data, room.lights)
    graph = shell.active_material.node_tree
    atlas = next(node for node in graph.nodes if node.type=='TEX_IMAGE' and node.image.name==room.atlas)
    graph.links.new(atlas.outputs[0], graph.nodes['Principled BSDF'].inputs['Base Color'])
    markers(room, root)
    result = bpy.ops.export_scene.gltf(filepath=str(WORK/(room.name+'.glb')), export_format='GLB',
                                       export_yup=True, export_apply=False, export_vertex_color='ACTIVE',
                                       export_animations=False, export_cameras=False, export_lights=False,
                                       export_extras=True)
    assert 'FINISHED' in result
    print('EXPORTED', room.name, len(room.colliders), 'colliders', flush=True)


if __name__ == '__main__':
    for label in sys.argv[sys.argv.index('--')+1:] or ['01', '04', '07']:
        export(int(label))
