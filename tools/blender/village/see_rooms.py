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

arguments = sys.argv[sys.argv.index('--')+1:]
mobile = '--mobile' in arguments
PROOF = WORK/'r7'/'after' if mobile else ROOT/'lanes/L-village-blender/renders/r6'
VIEWS = {
    '08': [('nave', (0, -3.473), (0, 3.93, 2.934), 15),
           ('rose', (-.378, 1.504), (0, 5.391, 3.673), 16),
           ('choir', (.616, 1.869), (0, -4.714, 3.082), 16)],
    '06': [('moon', (-.059, -2.473), (.12, 1.865, 2.199), 15),
           ('score', (-.516, .932), (.025, 2.505, 1.034), 23),
           ('memories', (1.356, -1.405), (3.778, .246, 1.535), 18)],
    '05': [('kitchen', (.19, -2.354), (-.306, 1.736, 1.157), 16),
           ('icing', (.58, -.839), (-.069, .44, 1.233), 29),
           ('ovens', (-1.64, .914), (-.332, 2.512, 1.127), 18)],
    '03': [('atelier', (.085, -2.478), (.016, .859, 1.167), 16),
           ('pony', (-.504, -1.033), (-.02, .582, 1.095), 27),
           ('engine', (-1.079, -.457), (-2.406, -.178, 1.29), 19)],
    '02': [('library', (.328, -2.291), (-.346, 2.657, 1.237), 15),
           ('nook', (-1.021, -1.106), (-3.026, -2.396, .912), 17),
           ('bindings', (1.258, 1.703), (1.9, 2.931, 1.417), 27)],
    '01': [('home', (.76, -2.13), (-.64, 1.21, 1.19), 16),
           ('cocoa', (-.46, -.68), (-1.194, -.362, .638), 37),
           ('door', (1.31, .11), (-.598, -2.89, 1.18), 19)],
    '04': [('cafe', (-.303, -2.156), (-.943, 1.39, 1.19), 15),
           ('pastry', (-1.339, -.391), (.025, .874, 1.269), 26)],
    '07': [('couple', (.729, -1.444), (-.421, 1.998, 1.246), 17),
           ('fire', (-.358, .584), (-2.118, 1.105, 1.189), 18),
           ('kitchen', (.77, -.142), (-1.699, -2.056, 1.155), 18)]
}


DETAIL = {
    '01': ('lantern', (.332, 1.01), (.061, 2.185, 1.26), 27),
    '02': ('reader', (-2.225, -.073), (-3.378, -.147, .709), 28),
    '03': ('bear', (1.103, -.321), (2.254, -.237, 1.079), 33),
    '04': ('tea', (-.431, -.267), (.102, .807, 1.799), 24),
    '05': ('recipes', (1.289, .989), (2.476, 2.236, 1.342), 21),
    '06': ('music', (-1.03, 1.862), (-1.256, 2.738, 1.35), 36),
    '07': ('pair', (-.872, .443), (-1.934, 1.138, 1.46), 31),
    '08': ('vespers', (-1.217, -1.506), (-1.949, -2.477, .749), 23),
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
    assert (1024, 1024) in pictures, pictures
    assert bpy.data.images[name+'_lightmap'].size[:] in ((1024, 1024), (2048, 2048))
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
    scene.render.resolution_x, scene.render.resolution_y = (667, 375) if mobile else (1280, 810)
    scene.render.image_settings.file_format = 'PNG' if mobile else 'JPEG'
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
    views = [VIEWS[label][0], DETAIL[label]]
    if not mobile:
        views.append(WINDOWS[label])
    for view, eye, target, lens in views:
        camera.data.lens = lens
        camera.location = room.frame @ Vector((*eye, 1.6))
        camera.rotation_euler = (room.frame @ Vector(target)-camera.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(PROOF/(label+'-'+view+('.png' if mobile else '.jpg')))
        bpy.ops.render.render(write_still=True)


WINDOWS = {
    '01': ('street', (-1.132, -1.019), (-2.091, -2.911, 1.194), 22),
    '02': ('street', (1.773, .655), (3.837, 1.527, 1.461), 25),
    '03': ('street', (-.813, -1.331), (-1.824, -3.17, 1.246), 24),
    '04': ('street', (1.475, -.538), (2.623, -2.612, 1.266), 24),
    '05': ('street', (1.372, 1.178), (3.377, 1.981, 1.432), 25),
    '06': ('street', (-1.86, -.899), (-3.864, -1.868, 1.468), 24),
    '07': ('street', (-.308, -1.682), (-1.673, -3.62, 1.218), 24),
    '08': ('street', (-.539, -3.464), (-2.338, -5.584, 1.677), 22),
}

PROOF.mkdir(exist_ok=True, parents=True)
for label in [arg for arg in arguments if arg != '--mobile'] or VIEWS:
    load(label)
