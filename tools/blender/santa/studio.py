from pathlib import Path
from mathutils import Vector
import bpy
import sys

root = Path('public/models/santa').resolve()
raw = Path('assets-src/Y-santa').resolve()
review = '--draft' in sys.argv
destination = raw if review else Path('lanes/Y-santa/renders').resolve()
destination.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 3 if review else 10
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_percentage = 50 if review else 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 93
scene.world = bpy.data.worlds.new('Night')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.009,.024,.093,1)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
atlas = bpy.data.images.load(str(raw / 'noel.png'))


def finish(obj, lead):
    material = bpy.data.materials.new('Noel')
    material.use_nodes = True
    graph = material.node_tree
    shader = graph.nodes.get('Principled BSDF')
    paint = graph.nodes.new('ShaderNodeTexImage')
    paint.image = atlas
    tint = graph.nodes.new('ShaderNodeVertexColor')
    tint.layer_name = obj.data.color_attributes[0].name
    mix = graph.nodes.new('ShaderNodeMixRGB')
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    connect = graph.links.new
    connect(paint.outputs[0],mix.inputs[1])
    connect(tint.outputs[0],mix.inputs[2])
    connect(mix.outputs[0],shader.inputs['Base Color'])
    bump = graph.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .35
    bump.inputs['Distance'].default_value = .0016
    connect(paint.outputs[0],bump.inputs['Height'])
    connect(bump.outputs[0],shader.inputs['Normal'])
    attributes = obj.data.color_attributes.new(name='Finish',type='FLOAT_COLOR',domain='CORNER')
    uv = obj.data.uv_layers.active.data
    for loop in obj.data.loops:
        east,up = uv[loop.index].uv
        gilded = east > .75 and .25 < up < .5
        position = obj.data.vertices[loop.vertex_index].co
        led = lead and position.y < -.93 and abs(position.x) < .076 and 1.135 < position.z < 1.277
        attributes.data[loop.index].color = (.79 if gilded else .025,.23 if gilded else .52,1 if led else 0,1)
    mask = graph.nodes.new('ShaderNodeVertexColor')
    mask.layer_name = 'Finish'
    split = graph.nodes.new('ShaderNodeSeparateColor')
    connect(mask.outputs[0],split.inputs[0])
    connect(split.outputs[0],shader.inputs['Metallic'])
    connect(split.outputs[1],shader.inputs['Roughness'])
    shader.inputs['Emission Color'].default_value = (3.5,.018,.02,1)
    connect(split.outputs[2],shader.inputs['Emission Strength'])
    obj.data.materials.clear()
    obj.data.materials.append(material)


def asset(name, clip=None, frame=0, lead=False):
    before = set(scene.objects)
    previous_actions = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=str(root / (name+'.glb')),import_pack_images=False)
    added = set(scene.objects)-before
    mesh = next(obj for obj in added if obj.type=='MESH' and obj.data.color_attributes)
    finish(mesh,lead)
    pivot = bpy.data.objects.new(name+'Stage',None)
    scene.collection.objects.link(pivot)
    for obj in added:
        if not obj.parent:
            obj.parent = pivot
        if obj.type == 'ARMATURE':
            data = obj.animation_data
            for track in data.nla_tracks:
                track.mute = True
            action = next(action for action in set(bpy.data.actions)-previous_actions if action.name.startswith(clip))
            data.action = action
            scene.frame_set(frame)
    return pivot


def aim(obj, position, target):
    obj.location = position
    obj.rotation_euler = (Vector(target)-Vector(position)).to_track_quat('-Z','Y').to_euler()


def light(position, energy, colour, size):
    bpy.ops.object.light_add(type='AREA')
    lamp = bpy.context.object
    lamp.data.energy, lamp.data.color, lamp.data.size = energy,colour,size
    aim(lamp,position,(0,0,1.18))


def shot(name, position, target, lens=64, width=1024, height=1024):
    aim(camera,position,target)
    camera.data.lens = lens
    scene.render.resolution_x,scene.render.resolution_y = width,height
    scene.render.filepath = str(destination / (name+'.jpg'))
    bpy.ops.render.render(write_still=True)


def park(pivot):
    for child in pivot.children_recursive:
        child.hide_render = True


bpy.ops.object.camera_add()
camera = scene.camera = bpy.context.object
bpy.ops.mesh.primitive_plane_add(size=120,location=(0,0,-.002))
floor = bpy.context.object
midnight = bpy.data.materials.new('Blue ice')
midnight.use_nodes = True
midnight.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.009,.024,.056,1)
midnight.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .31
floor.data.materials.append(midnight)
light((-2.1,-3.25,3.7),295,(1,.72,.48),2.5)
light((3,-2,2),145,(.46,.69,1),2.7)
light((1.4,1.5,3.1),530,(.31,.7,1),1.9)
light((-2.6,1.3,2.8),340,(1,.32,.12),1.4)
star = asset('santa','Idle',6)
shot('front',(0,-4.04,1.21),(0,0,.94))
shot('close',(.49,-1.94,1.53),(0,-.14,1.454),72)
shot('three-quarter',(-2.35,-3.48,1.49),(0,0,.95))
if not review:
    shot('back',(1.87,3.57,1.54),(0,0,.95))
    shot('side',(4.13,0,1.34),(0,0,.95))
park(star)
lead = asset('deer','Idle',8,True)
shot('deer',(3.52,-3.13,1.56),(0,-.23,.945),68)
park(lead)
coach = asset('sleigh')
shot('coach',(-5.42,-3.12,2.62),(0,0,.84),60,1440,1024)
park(coach)
if not review:
    wave = asset('santa','Wave',22)
    shot('wave',(-1.17,-4.01,1.33),(0,0,.95))
    park(wave)
    give = asset('santa','Give_Gift',23)
    gift = asset('present')
    hand = next(obj for obj in give.children_recursive if obj.type=='ARMATURE')
    bpy.context.view_layer.update()
    gift.location = hand.matrix_world @ hand.pose.bones['rightHand'].head + Vector((0,-.06,.14))
    shot('give',(-1.35,-3.01,1.54),(0,-.2,1.13),60)
