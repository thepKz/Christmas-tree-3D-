import json
from pathlib import Path
import bpy
import numpy as np


folder = Path(__file__).resolve().parents[2] / 'assets-src/AN-anim/frames'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 2
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
camera = bpy.data.objects.new('Gate', bpy.data.cameras.new('Gate'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = 'ORTHO'
camera.location = (0, 0, 10)
scene.render.resolution_percentage = 100


def material(name):
    shader = bpy.data.materials.new(name)
    shader.use_nodes = True
    nodes = shader.node_tree.nodes
    links = shader.node_tree.links
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = bpy.data.images.load(str(folder / (name+'.webp')))
    paint = nodes.new('ShaderNodeVertexColor')
    paint.layer_name = 'tint'
    surface = nodes.new('ShaderNodeMixRGB')
    surface.blend_type = 'MULTIPLY'
    surface.inputs[0].default_value = 1
    links.new(texture.outputs[0],surface.inputs[1])
    links.new(paint.outputs[0],surface.inputs[2])
    light = nodes.new('ShaderNodeVectorMath')
    light.operation = 'DOT_PRODUCT'
    light.inputs[1].default_value = (.47,.68,.53)
    links.new(nodes.new('ShaderNodeNewGeometry').outputs['Normal'],light.inputs[0])
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (.54,.61,.87,1)
    ramp.color_ramp.elements[1].position = .42
    ramp.color_ramp.elements[1].color = (1.25,1.08,.99,1)
    links.new(light.outputs['Value'],ramp.inputs[0])
    shade = nodes.new('ShaderNodeMixRGB')
    shade.blend_type = 'MULTIPLY'
    shade.inputs[0].default_value = 1
    links.new(surface.outputs[0],shade.inputs[1])
    links.new(ramp.outputs[0],shade.inputs[2])
    rim = nodes.new('ShaderNodeMixRGB')
    rim.blend_type = 'ADD'
    rim.inputs[2].default_value = (.15,.25,.48,1)
    links.new(nodes.new('ShaderNodeFresnel').outputs[0],rim.inputs[0])
    links.new(shade.outputs[0],rim.inputs[1])
    emission = nodes.new('ShaderNodeEmission')
    links.new(rim.outputs[0],emission.inputs[0])
    links.new(emission.outputs[0],nodes.get('Material Output').inputs[0])
    return shader


def model(name):
    atlas = np.fromfile(folder/(name+'.uv'),np.float32).reshape(-1,5)
    faces = np.fromfile(folder/(name+'.tri'),np.uint32).reshape(-1,3)
    count = len(atlas)
    indices = np.concatenate([faces+count*frame for frame in range(8)])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0,0,0)]*(count*8),[],indices.tolist())
    mesh.polygons.foreach_set('use_smooth',np.ones(len(indices),dtype=bool))
    data = atlas[indices.ravel()%count]
    mesh.uv_layers.new().data.foreach_set('uv',data[:,:2].ravel())
    colour = mesh.color_attributes.new(name='tint',type='FLOAT_COLOR',domain='CORNER')
    colour.data.foreach_set('color',np.column_stack([data[:,2:],np.ones(len(data),np.float32)]).ravel())
    mesh.materials.append(material(name))
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    return mesh,count


takes = json.loads((folder/'takes.json').read_text())
models = [model(name) for name in next(iter(takes.values()))['meshes']]
for take in takes:
    positions = np.fromfile(folder/(take+'.xyz'),np.float32).reshape(8,-1,3)
    close = take in ('hug','cheek','forehead','backHug')
    wide = close or take in ('turnSmile','hands','liftSpin')
    lens = take.startswith('cam-')
    width, height = (1112,626) if lens else (1000,562) if wide else (504,504)
    scale = 2.228 if lens else 1.115 if close else 2.4 if take=='liftSpin' else takes[take]['span']
    scene.render.resolution_x = width*4
    rows = 4 if close else 2
    scene.render.resolution_y = height*rows
    camera.data.ortho_scale = scale*4*width/height
    start = 0
    for mesh, count in models:
        segment = positions[:,start:start+count,:].copy()
        for frame in range(8):
            segment[frame,:,0] += (frame%4-1.5)*scale*width/height
            center = 0 if lens else 1.4 if close else .96 if take!='liftSpin' else 1.09
            segment[frame,:,1] += (.5-frame//4)*scale*rows/2-center
        mesh.vertices.foreach_set('co',segment.ravel())
        mesh.update()
        start += count
    scene.render.filepath = str(folder/(take+'.png'))
    bpy.ops.render.render(write_still=True)
    print('Plate',take,flush=True)
