"""Re-import the decoded shipping meshes and inspect them from standing eye height."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake_rooms import lighting
from rooms import Room, layout
from sources import ROOT, WORK

PROOF = ROOT/'lanes/L-village-blender/renders'
VIEWS = {
    '01': [('home', (.76, -2.13), (-.64, 1.21, 1.19), 16),
           ('cocoa', (-.46, -.68), (-1.194, -.362, .638), 37),
           ('door', (1.31, .11), (-.598, -2.89, 1.18), 19)],
    '04': [('cafe', (-.303, -2.156), (-.943, 1.39, 1.19), 15),
           ('pastry', (-1.339, -.391), (.025, .874, 1.269), 26)],
    '07': [('couple', (.729, -1.444), (-.421, 1.998, 1.246), 17),
           ('fire', (-.358, .584), (-2.118, 1.105, 1.189), 18),
           ('kitchen', (.77, -.142), (-1.699, -2.056, 1.155), 18)]
}


def load(label):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    name = 'interior_'+label
    result = bpy.ops.import_scene.gltf(filepath=str(WORK/(name+'-decoded.glb')))
    assert 'FINISHED' in result
    room = Room(int(label), bpy.data.materials.new)
    layout(room)
    objects = scene.objects
    boxes = []
    for key, point in room.anchors.items():
        assert (objects[key].matrix_world.translation-point).length<.001
    for key, (point, rotation, width, height) in room.mounts.items():
        anchor = objects[key]
        assert (anchor.matrix_world.translation-point).length<.001
        assert abs(anchor['width']-width)<.0001 and abs(anchor['height']-height)<.0001
        assert abs(anchor.matrix_world.to_quaternion().dot(rotation))>.9999
    for key, (centre, size) in room.colliders.items():
        obj = objects['col_'+key]
        assert obj.type=='MESH' and obj['collider'] and len(obj.data.loop_triangles)==12
        assert (obj.matrix_world.translation-centre).length<.002 and (obj.dimensions-Vector(size)).length<.002
        obj.hide_render = True
        boxes.append((centre, size))
    spawn, exit_point = room.anchors['spawn_in'], room.anchors['exit_door']
    for step in range(13):
        point = spawn.lerp(exit_point, step/17)
        for centre, size in boxes:
            distance = sum(max(0, abs(point[axis]-centre[axis])-size[axis]/2)**2 for axis in (0, 1))**.5
            assert distance>.276, (label, centre, distance)
    meshes = [obj.data for obj in objects if obj.type=='MESH' and not obj.hide_render]
    triangles = sum(len(mesh.loop_triangles) for mesh in meshes)
    assert triangles<=60_000
    shell = next(mesh for mesh in meshes if mesh.materials[0].name=='room_gi')
    assert len(shell.uv_layers)==2
    pictures = [tuple(image.size) for image in bpy.data.images if image.type=='IMAGE' and image.source=='FILE']
    assert (2048, 2048) in pictures and (1024, 1024) in pictures, pictures
    print('RELOAD', name, triangles, 'tris', len(boxes), 'boxes', pictures, 'spawn -> exit clear', flush=True)
    lighting(scene, room.bulbs)
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.012, .047, .139, 1.)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 6
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.71
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = 1280, 810
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 94
    post = bpy.data.node_groups.new('Lamplight', 'CompositorNodeTree')
    scene.compositing_node_group = post
    post.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    glare = post.nodes.new('CompositorNodeGlare')
    glare.inputs['Type'].default_value = 'Fog Glow'
    glare.inputs['Size'].default_value = .466
    glare.inputs['Strength'].default_value = .63
    post.links.new(post.nodes.new('CompositorNodeRLayers').outputs['Image'], glare.inputs['Image'])
    post.links.new(glare.outputs['Image'], post.nodes.new('NodeGroupOutput').inputs['Image'])
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    for view, eye, target, lens in VIEWS[label]:
        camera.data.lens = lens
        camera.location = room.frame @ Vector((*eye, 1.6))
        camera.rotation_euler = (room.frame @ Vector(target)-camera.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(PROOF/(label+'-'+view+'.jpg'))
        bpy.ops.render.render(write_still=True)


PROOF.mkdir(exist_ok=True)
for label in sys.argv[sys.argv.index('--')+1:] or VIEWS:
    load(label)
