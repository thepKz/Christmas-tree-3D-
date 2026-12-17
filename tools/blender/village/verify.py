"""Import the glTF Transform copies of the shipped models, including WebP."""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from sources import ROOT, WORK

PROOFS = ROOT / 'lanes/L-village-blender'
LIMIT = {'houses': 18000, 'church': 25000, 'market': 8000, 'plaza': 20000}
NAMES = {'houses': [f'house_{index:02d}' for index in range(1, 9)],
         'church': ['church'], 'plaza': ['plaza'],
         'market': [f'stall_{index:02d}' for index in range(1, 5)] + ['lamp_post', 'bench', 'fence', 'signpost', 'well']}


def read(path):
    with path.open('rb') as stream:
        assert stream.read(4) == b'glTF'
        stream.seek(12)
        count = int.from_bytes(stream.read(4), 'little')
        assert stream.read(4) == b'JSON'
        return json.loads(stream.read(count))


def topology(document):
    for mesh in document['meshes']:
        for section in mesh['primitives']:
            assert section.get('mode', 4) == 4
            attributes = {attr: document['accessors'][accessor]['count'] for attr, accessor in section['attributes'].items()}
            assert {'POSITION', 'NORMAL', 'COLOR_0', 'TEXCOORD_0'} <= set(attributes)
            yield section['material'], document['accessors'][section['indices']]['count']//3, attributes


def verify(asset):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    public = ROOT / 'public/models/village' / f'{asset}.glb'
    copy = WORK / f'{asset}-decoded.glb'
    assert copy.stat().st_mtime_ns >= public.stat().st_mtime_ns
    doc, expanded = read(public), read(copy)
    assert {'EXT_texture_webp', 'EXT_meshopt_compression'} <= set(doc['extensionsRequired'])
    assert [node.get('name') for node in doc['nodes']] == [node.get('name') for node in expanded['nodes']]
    assert [material['name'] for material in doc['materials']] == [material['name'] for material in expanded['materials']]
    layout = list(topology(doc))
    assert layout == list(topology(expanded))
    assert public.stat().st_size <= 1_500_000
    image_bytes = sum(doc['bufferViews'][image['bufferView']]['byteLength'] if 'bufferView' in image
                      else (public.parent / image['uri']).stat().st_size for image in doc['images'])
    assert all(image['mimeType'] == 'image/webp' for image in doc['images'])
    if asset != 'plaza':
        glass = next(mat for mat in doc['materials'] if mat['name'] == 'window_emissive')
        assert glass['extensions']['KHR_materials_emissive_strength']['emissiveStrength'] > 1
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(copy), import_webp_texture=True)
    roots = {obj.name: obj for obj in bpy.context.scene.objects if not obj.parent}
    assert set(roots) == set(NAMES[asset]), roots.keys()
    total, calls = 0, 0
    for name in NAMES[asset]:
        root = roots[name]
        children = [obj for obj in root.children_recursive if obj.type == 'MESH']
        assert children and root.location.length < .001
        anchors = [obj.name for obj in root.children if obj.type == 'EMPTY']
        if asset == 'houses':
            assert sum(key.startswith('lights_') for key in anchors) >= 6
            assert any(key.startswith('smoke_') for key in anchors)
        if name == 'stall_03':
            assert 'steam_03' in anchors
        points = [child.matrix_world @ point.co for child in children for point in child.data.vertices]
        axes = list(zip(*[(point.x, point.z, -point.y) for point in points]))
        low, high = [[round(func(axis), 4) for axis in axes] for func in (min, max)]
        assert abs(low[1]) < .003 and abs(low[0]+high[0]) < .005 and abs(low[2]+high[2]) < .005
        if asset == 'houses':
            assert all(6 <= high[axis]-low[axis] <= 10 for axis in (0, 2)), (name, low, high)
        if asset == 'plaza':
            assert abs(high[0]-14) < .004 and abs(high[2]-14) < .004
        count = sum(len(child.data.loop_triangles) for child in children)
        assert 0 < count <= LIMIT[asset]
        total += count
        draws = sum(len(child.data.materials) for child in children)
        calls += draws
        print('MEASURE', name, count, draws, len(anchors), low, high, flush=True)
    placed = [primitive for node in doc['nodes'] if 'mesh' in node
              for primitive in doc['meshes'][node['mesh']]['primitives']]
    assert total == sum(doc['accessors'][prim['indices']]['count']//3 for prim in placed)
    assert calls == len(placed)
    images = [image for image in bpy.data.images if image.type == 'IMAGE' and image.users]
    assert len(images) == len(doc['images'])
    assert all(0 < min(image.size) <= max(image.size) <= 1024 and image.has_data for image in images), [
        (image.name, tuple(image.size), image.has_data) for image in images]
    print('VERIFIED', asset, public.stat().st_size, 'bytes', image_bytes, 'texture bytes', total, 'triangles',
          calls, 'draws', [(image.name, image.size[0]) for image in images], flush=True)
    return roots, image_bytes


def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z', 'Y').to_euler()


def studio():
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 28
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Advent')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.006, .012, .038, 1.)
    bpy.ops.mesh.primitive_plane_add(size=700, location=(0, 0, -.004))
    ground = bpy.data.materials.new('Winter')
    ground.use_nodes = True
    graph = ground.node_tree
    shader = graph.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (.138, .206, .34, 1.)
    shader.inputs['Roughness'].default_value = .79
    noise = graph.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 4
    coords = graph.nodes.new('ShaderNodeTexCoord')
    graph.links.new(coords.outputs['Object'], noise.inputs['Vector'])
    bump = graph.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .33
    bump.inputs['Distance'].default_value = .039
    graph.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    graph.links.new(bump.outputs[0], shader.inputs['Normal'])
    bpy.context.object.data.materials.append(ground)
    post = bpy.data.node_groups.new('Diffusion', 'CompositorNodeTree')
    scene.compositing_node_group = post
    post.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    output = post.nodes.new('NodeGroupOutput')
    layer = post.nodes.new('CompositorNodeRLayers')
    glare = post.nodes.new('CompositorNodeGlare')
    glare.inputs['Type'].default_value = 'Fog Glow'
    glare.inputs['Strength'].default_value = 1.09
    glare.inputs['Size'].default_value = .51
    post.links.new(layer.outputs['Image'], glare.inputs['Image'])
    post.links.new(glare.outputs['Image'], output.inputs['Image'])
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    return scene


def key(scale):
    for position, colour, power, size in [((.62, 1., 1.58), (.26, .48, 1.), 59, .9),
                                          ((-.9, -.94, 1.18), (.42, .62, 1.), 27, .78),
                                          ((1.02, -.85, .51), (1., .67, .49), 9, .83)]:
        bpy.ops.object.light_add(type='AREA', location=Vector(position)*scale)
        obj = bpy.context.object
        obj.data.energy = power*scale**2
        obj.data.shape = 'DISK'
        obj.data.size = size*scale
        obj.data.color = colour
        aim(obj, (0, 0, 0))


def pool(position, power):
    bpy.ops.object.light_add(type='POINT', location=position)
    lamp = bpy.context.object
    lamp.data.energy = power
    lamp.data.color = (1., .333, .061)
    lamp.data.shadow_soft_size = .42
    return lamp


def capture(scene, path, size, position, target, lens):
    scene.render.filepath = str(path)
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.camera.location = position
    scene.camera.data.lens = lens
    aim(scene.camera, target)
    bpy.ops.render.render(write_still=True)


def render(asset, roots):
    scene = studio()
    output = PROOFS / f'preview-{asset}.png'
    if asset == 'houses':
        key(10.)
        lamps = [pool((0, 0, 0), 133) for _ in range(4)]
        for name in NAMES[asset]:
            for key_name, root in roots.items():
                for child in root.children_recursive:
                    child.hide_render = key_name != name
            front = min(obj.location.y for obj in roots[name].children if obj.name.startswith('lights_'))
            tall = name in ('house_03', 'house_07')
            for lamp, offset in zip(lamps, [(-1.83, -.48, 1.49), (1.84, -.62, 1.6), (0, -1.09, 1.073), (0, -.978, 4.678)]):
                lamp.location = Vector(offset)+Vector((0, front, 0))
            distance = 24.35 if tall else 20.72
            capture(scene, WORK / f'{name}.png', (580, 616), (distance*.345, -distance, 6.8),
                    (0, -.46, 5.121 if tall else 4.13), 55)
    elif asset == 'church':
        key(14.)
        for position in [(-1.43, -6.63, 5.8), (-2.8, -6.291, 1.82), (.1, -6.4, 1.7), (3.6, -5.14, 9.117)]:
            pool(position, 257)
        capture(scene, output, (1152, 1350), (-11.7, -33.6, 9.97), (0, -.34, 8.076), 51)
    elif asset == 'plaza':
        key(26.)
        pool((0, 0, 2.75), 1557)
        for sign in (-1, 1):
            for depth in (-10, 10):
                pool((sign*6.67, depth, 1.951), 556)
        capture(scene, output, (1480, 1030), (9, -28, 26), (0, -2.7, 0), 40)
    else:
        key(9.)
        props = {'lamp_post': (-2.993, .017, 0), 'bench': (-1.61, -.35, 0),
                 'signpost': (.276, .11, 0), 'fence': (-.54, 1.717, 0), 'well': (2.202, .5, 0)}
        for prop, pos in props.items():
            roots[prop].location = pos
            roots[prop].rotation_euler.z = .22 if prop == 'bench' else -.216 if prop == 'well' else 0.
        for name in NAMES['market'][:4]:
            for child in roots[name].children_recursive:
                child.hide_render = True
        lamp = pool((-2.69, -.511, 2.75), 174)
        capture(scene, PROOFS / 'preview-street.png', (1400, 768), (2.79, -11.979, 4.72),
                (.1, 0, 1.475), 54)
        lamp.hide_render = True
        for prop in props:
            for child in roots[prop].children_recursive:
                child.hide_render = True
        pool((-1.027, -1.1, 1.812), 54)
        pool((.97, -1.03, 1.733), 42)
        pool((0, -.32, 2.179), 36)
        for index, name in enumerate(NAMES['market'][:4]):
            for other in NAMES['market'][:4]:
                for child in roots[other].children_recursive:
                    child.hide_render = name != other
            capture(scene, WORK / f'{name}.png', (950, 642), (2.58*(-1)**index, -8.07, 2.312),
                    (0, -.08, 1.427), 52)


arguments = sys.argv[sys.argv.index('--')+1:]
weight = 0
for name in [arg for arg in arguments if arg in LIMIT] or LIMIT:
    objects, size = verify(name)
    weight += size
    if '--measure' not in arguments:
        render(name, objects)
print('TEXTURES', weight, 'bytes')
assert weight <= 2_500_000
