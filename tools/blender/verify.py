"""Measure delivered glTF primitives; import their decoded buffers for Eevee review."""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from model import LIMITS, ROOT, WORK


def read_glb(path):
    with path.open('rb') as stream:
        assert stream.read(4) == b'glTF'
        stream.seek(12)
        size = int.from_bytes(stream.read(4), 'little')
        assert stream.read(4) == b'JSON'
        return json.loads(stream.read(size))


def topology(document):
    """Resolve accessor IDs since decompressing may reorder the accessors."""
    for mesh in document['meshes']:
        for prim in mesh['primitives']:
            assert prim.get('mode', 4) == 4
            counts = {key: document['accessors'][number]['count']
                      for key, number in prim['attributes'].items()}
            yield prim['material'], document['accessors'][prim['indices']]['count'], counts


def check_train():
    for label in ('engine', 'wagon_1', 'wagon_2', 'track'):
        pivot = bpy.data.objects[label]
        assert pivot.type == 'EMPTY' and len(pivot.children) == 1
        body = pivot.children[0]
        vertices = [body.matrix_local @ vertex.co for vertex in body.data.vertices]
        spans = list(zip(*vertices))
        assert abs(min(spans[2])) < .0002
        assert all(abs(min(span)+max(span)) < .0002 for span in spans[:2])
        if label == 'track':
            head = [point.xy.length for point in vertices if abs(point.z-.029) < .0002]
            assert len(head) == 512 and abs(sum(head)/len(head) - 1.15) < .0002
            print('RAILS', len(head), 'points; mean radius', round(sum(head)/len(head), 5))
        else:
            assert abs(pivot.location.xy.length - 1.15) < .0002 and abs(pivot.location.z-.029) < .0002
            forward = pivot.matrix_world.to_3x3() @ Vector((1,0,0))
            assert forward.cross(pivot.location).z < -1.149
        print('PIVOT', label, 'base', round(min(spans[2]), 6), 'tri', len(body.data.loop_triangles))


def verify(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path = ROOT / 'public/models' / f'{name}.glb'
    document = read_glb(path)
    primitives = [prim for mesh in document['meshes'] for prim in mesh['primitives']]
    count = sum(document['accessors'][prim['indices']]['count'] for prim in primitives) // 3
    images = sum(document['bufferViews'][image['bufferView']]['byteLength'] for image in document['images'])
    materials = {mat['name']: mat for mat in document['materials']}
    expected = {'train': 'express_glow', 'lantern_star': 'star_glow', 'grotto': 'manger_glow'}
    if name in expected:
        glow = materials[expected[name]]
        assert glow['extensions']['KHR_materials_emissive_strength']['emissiveStrength'] > 1
    assert count <= LIMITS[name]
    assert path.stat().st_size <= 1500000
    assert {'EXT_meshopt_compression', 'EXT_texture_webp'} <= set(document['extensionsRequired'])
    if name == 'pine':
        assert set(materials) == {'pine_bark', 'pine_snow', 'pine_needles'}
        assert materials['pine_needles']['alphaMode'] == 'MASK' and materials['pine_needles']['doubleSided']
    if name == 'cabin':
        assert materials['window_emissive']['extensions']['KHR_materials_emissive_strength']['emissiveStrength'] > 1
    print('GLB', name, path.stat().st_size, 'bytes', images, 'image bytes', len(primitives), 'draws', list(materials))
    decoded = WORK / f'{name}-decoded.glb'
    if bpy.app.version[:2] <= (5, 1):
        assert decoded.stat().st_mtime_ns >= path.stat().st_mtime_ns
        expanded = read_glb(decoded)
        for key in ('materials', 'nodes'):
            assert expanded[key] == document[key], key
        assert list(topology(expanded)) == list(topology(document))
        print('Reading meshopt-decoded copy of', path.name)
        path = decoded
    result = bpy.ops.import_scene.gltf(filepath=str(path), import_webp_texture=True)
    assert 'FINISHED' in result
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
    assert {mat.name for obj in meshes for mat in obj.data.materials} == set(materials)
    points = [obj.matrix_world @ point.co for obj in meshes for point in obj.data.vertices]
    axes = list(zip(*[(point.x, point.z, -point.y) for point in points]))
    minimum, maximum = [[round(func(axis), 5) for axis in axes] for func in (min, max)]
    actual = sum(len(obj.data.loop_triangles) for obj in meshes)
    print('IMPORTED', name, actual, 'tris, Y-up min', minimum, 'max', maximum, flush=True)
    assert actual == count and abs(minimum[1]) < .001
    if name == 'train':
        check_train()
    else:
        assert all(abs(minimum[index] + maximum[index]) < .001 for index in (0, 2))
    images_used = {node.image for mat in bpy.data.materials if mat.node_tree
                   for node in mat.node_tree.nodes if node.type == 'TEX_IMAGE'}
    print('MAPS', [(im.name, tuple(im.size)) for im in images_used], flush=True)
    assert len(images_used) == len(document['images'])
    assert all(0 < min(im.size) <= max(im.size) <= 1024 and im.has_data for im in images_used)
    return maximum[1], images


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def stage(name, height):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 64
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = {
        'gifts': (1350, 920), 'pine': (850, 1150), 'cabin': (1350, 970),
        'train': (1560, 820), 'snowman': (1080, 1152), 'sleigh': (1700, 610),
        'lantern_star': (900, 1280), 'grotto': (1440, 1040)}[name]
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    if name in ('train', 'snowman', 'lantern_star', 'grotto'):
        scene.view_settings.exposure = -.74
    scene.world = bpy.data.worlds.new('Blue hour')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.005, .011, .035, 1.)
    bpy.ops.mesh.primitive_plane_add(size=550, location=(0, 0, -.0002))
    ground = bpy.data.materials.new('Snowfield')
    ground.use_nodes = True
    tree = ground.node_tree
    snow = tree.nodes['Principled BSDF']
    snow.inputs['Base Color'].default_value = (.173, .27, .45, 1)
    snow.inputs['Roughness'].default_value = .87
    texture = tree.nodes.new('ShaderNodeTexNoise')
    texture.inputs['Scale'].default_value = 155 / height
    coords = tree.nodes.new('ShaderNodeTexCoord')
    tree.links.new(coords.outputs['Object'], texture.inputs['Vector'])
    bump = tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .26
    bump.inputs['Distance'].default_value = .004 * height
    tree.links.new(texture.outputs['Fac'], bump.inputs['Height'])
    tree.links.new(bump.outputs[0], snow.inputs['Normal'])
    bpy.context.object.data.materials.append(ground)
    if name == 'sleigh':
        bpy.context.object.hide_render = True
        scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.62,.79,1.,1.)
    position, target, lens = {
        'gifts': ((.54,-1.98,1.12), (0,.015,.15), 52),
        'cabin': ((8.2,-15.4,5.45), (0,0,2.65), 48),
        'pine': ((4.,-10.,4.0), (0,0,height*.49), 47),
        'train': ((.54,-3.17,.87), (-.318,-1.033,.17), 58),
        'snowman': ((.9,-3.72,1.29), (0,0,.85), 65),
        'sleigh': ((.25,-15.,1.5), (0,0,height*.5), 55),
        'lantern_star': ((.68,-2.52,1.27), (0,0,height*.5), 65),
        'grotto': ((.45,-4.41,1.061), (0,0,height*.506), 60)
    }[name]
    bpy.ops.object.camera_add(location=position)
    scene.camera = camera = bpy.context.object
    camera.data.lens = lens
    camera.data.clip_start = .01
    aim(camera, target)
    unit = {'gifts': 1., 'train': 1.26}.get(name, height)

    def light(position, color, power, width, point=False):
        bpy.ops.object.light_add(type='POINT' if point else 'AREA', location=Vector(position)*unit)
        obj = bpy.context.object
        obj.data.color = color
        obj.data.energy = power * unit ** 2
        if point:
            obj.data.shadow_soft_size = width * unit
        else:
            obj.data.shape = 'DISK'
            obj.data.size = width * unit
            aim(obj, target)

    light((.63,1.2,1.81), (.29,.52,1.), {'cabin':34, 'sleigh':19}.get(name, 103), .64)
    light((1.2,-.8,.91), (.48,.66,1.), 24 if name != 'cabin' else 8, .83)
    light((-.94,-.85,1.35), (.38,.6,1.) if name in ('pine','cabin') else (1.,.69,.38),
          16 if name == 'cabin' else 62, .59)
    if name == 'train':
        light((-.18,-1.52,.78), (1.,.77,.58), 37, .53)
        light((.28,-.91,.15), (1.,.39,.062), .74, .08, True)
    if name == 'snowman':
        light((.03,-1.,.95), (1.,.75,.6), 30, .53)
    if name == 'pine':
        light((-.4,-.82,.35), (1.,.59,.28), 9., .67)
    if name == 'gifts':
        light((-.5,.54,.5), (1.,.46,.17), 24, .36)
        light((.4,-.46,.55), (1.,.84,.61), 4, .24)
    if name == 'cabin':
        for left in [-1.78, -.79, .79, 1.76]:
            light((left/unit,-2.62/unit,1.9/unit), (1.,.31,.055), 1.62, .055, True)
        light((3.2/unit,-.37/unit,1.81/unit), (1.,.37,.1), 1.4, .05, True)
        light((0,-2.18/unit,3.64/unit), (1.,.35,.073), 1.06, .079, True)
        light((0,-3.35/unit,.95/unit), (1.,.39,.092), 1.14, .07, True)
    if name == 'grotto':
        light((0,-.094,.303), (1.,.398,.071), 4.5, .089, True)
        for side in [-1,1]:
            light((side*.304,-.183,.193), (1.,.38,.059), 1.12, .054, True)
    if name in ('cabin', 'train', 'lantern_star', 'grotto'):
        post = bpy.data.node_groups.new('Lantern diffusion', 'CompositorNodeTree')
        scene.compositing_node_group = post
        post.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        output = post.nodes.new('NodeGroupOutput')
        layer = post.nodes.new('CompositorNodeRLayers')
        glare = post.nodes.new('CompositorNodeGlare')
        glare.inputs['Type'].default_value = 'Fog Glow'
        glare.inputs['Strength'].default_value = .72
        glare.inputs['Size'].default_value = .46
        post.links.new(layer.outputs['Image'], glare.inputs['Image'])
        post.links.new(glare.outputs['Image'], output.inputs['Image'])
    scene.render.filepath = str(ROOT / 'lanes/H-blender' / f'preview-{name}.png')
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    bpy.ops.render.render(write_still=True)


weight = 0
for asset in sys.argv[sys.argv.index('--') + 1:] or ['gifts', 'cabin', 'pine']:
    height, size = verify(asset)
    weight += size
    stage(asset, height)
assert weight <= 2500000
print('TOTAL image bytes:', weight)
