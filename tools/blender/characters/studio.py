"""Eevee preview and assembly jig for the separate winter portrait and costume."""
from math import sin, cos, radians
import bpy
from mathutils import Vector
from rig import RENDERS, SOURCE, face_height
from motion import pose, SHEET


def toon():
    group = bpy.data.node_groups.new('Solstice | diffuse steps, velvet rim and foil','ShaderNodeTree')
    for name in ('Paint','Normal','Surface'):
        group.interface.new_socket(name=name,in_out='INPUT',socket_type='NodeSocketVector')
    group.interface.new_socket(name='Radiance',in_out='OUTPUT',socket_type='NodeSocketColor')
    def node(kind, east, height):
        item = group.nodes.new('ShaderNode'+kind)
        item.location = (east,height)
        return item
    start = group.nodes.new('NodeGroupInput')
    start.location = (-900,80)
    finish = group.nodes.new('NodeGroupOutput')
    finish.location = (960,80)
    link = group.links.new
    dot = node('VectorMath',-680,10)
    dot.operation = 'DOT_PRODUCT'
    link(start.outputs['Normal'],dot.inputs[0])
    dot.inputs[1].default_value = (-.48,-.64,.6)
    ramp = node('ValToRGB',-444,80)
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
    for index,(at,color) in enumerate([(0,(.55,.45,.62)),(.048,(.78,.69,.81)),(.48,(.89,.83,.91)),(.56,(1.09,1.04,.96))]):
        stop = ramp.color_ramp.elements.new(at) if index else ramp.color_ramp.elements[0]
        stop.color = (*color,1)
    link(dot.outputs['Value'],ramp.inputs[0])
    base = node('VectorMath',-103,180)
    base.operation = 'MULTIPLY'
    link(start.outputs['Paint'],base.inputs[0])
    link(ramp.outputs[0],base.inputs[1])
    fresnel = node('LayerWeight',-280,-330)
    fresnel.inputs[0].default_value = .28
    edge = node('VectorMath',-48,-180)
    edge.operation = 'SCALE'
    edge.inputs[0].default_value = (.093,.138,.207)
    rim = node('Math',-130,-420)
    rim.operation = 'MULTIPLY'
    link(fresnel.outputs[1],rim.inputs[0])
    link(rim.outputs[0],edge.inputs['Scale'])
    result = node('VectorMath',164,120)
    result.operation = 'ADD'
    link(base.outputs[0],result.inputs[0])
    link(edge.outputs[0],result.inputs[1])
    parts = node('SeparateXYZ',125,-470)
    link(start.outputs['Surface'],parts.inputs[0])
    link(parts.outputs[2],rim.inputs[1])
    spec = node('Math',375,-256)
    spec.operation = 'MULTIPLY'
    link(parts.outputs[0],spec.inputs[0])
    link(dot.outputs['Value'],spec.inputs[1])
    sheen = node('Math',570,-182)
    sheen.operation = 'MAXIMUM'
    link(parts.outputs[1],sheen.inputs[0])
    link(spec.outputs[0],sheen.inputs[1])
    add = node('MixRGB',735,150)
    add.blend_type = 'ADD'
    add.inputs[2].default_value = (1,.71,.36,1)
    link(sheen.outputs[0],add.inputs[0])
    link(result.outputs[0],add.inputs[1])
    link(add.outputs[0],finish.inputs[0])
    return group


def textile(group, image, face=False):
    material = bpy.data.materials.new('Fitting | face' if face else 'Solstice | winter')
    material.use_nodes = True
    tree = material.node_tree
    tree.nodes.clear()
    def node(kind,east,height):
        item = tree.nodes.new('ShaderNode'+kind)
        item.location = (east,height)
        return item
    texture = node('TexImage',-730,140)
    texture.image = bpy.data.images.load(str(image))
    texture.image.pack()
    output = node('OutputMaterial',562,100)
    cel = node('Group',77,100)
    cel.node_tree = group
    link = tree.links.new
    if face:
        link(texture.outputs[0],cel.inputs['Paint'])
    else:
        color = node('Attribute',-680,-207)
        color.attribute_name = 'Color'
        surface = node('Attribute',-300,-290)
        surface.attribute_name = 'Finish'
        multiply = node('VectorMath',-302,140)
        multiply.operation = 'MULTIPLY'
        link(texture.outputs[0],multiply.inputs[0])
        link(color.outputs[0],multiply.inputs[1])
        link(multiply.outputs[0],cel.inputs['Paint'])
        link(surface.outputs['Vector'],cel.inputs['Surface'])
    geo = node('NewGeometry',-156,-150)
    link(geo.outputs['Normal'],cel.inputs['Normal'])
    unlit = node('Emission',337,100)
    if face:
        soft = node('MixRGB',239,-203)
        soft.inputs[0].default_value = .12
        link(texture.outputs[0],soft.inputs[1])
        link(cel.outputs[0],soft.inputs[2])
        link(soft.outputs[0],unlit.inputs[0])
    else:
        arc = node('Attribute',-672,510)
        arc.attribute_name = 'SilkArc'
        band = node('ValToRGB',-432,526)
        band.color_ramp.interpolation = 'EASE'
        band.color_ramp.elements[1].color = (0,0,0,1)
        for position, tint in [(.25,(0,0,0)),(.398,(.036,.023,.057)),(.465,(.018,.014,.028)),
                               (.536,(.084,.095,.126)),(.676,(0,0,0))]:
            band.color_ramp.elements.new(position).color = (*tint,1)
        link(arc.outputs['Fac'],band.inputs[0])
        gloss = node('VectorMath',26,450)
        gloss.operation = 'MULTIPLY_ADD'
        link(band.outputs[0],gloss.inputs[0])
        link(texture.outputs[0],gloss.inputs[1])
        link(cel.outputs[0],gloss.inputs[2])
        link(gloss.outputs[0],unlit.inputs[0])
    if face:
        link(unlit.outputs[0],output.inputs[0])
    else:
        cut = node('Math',-250,312)
        cut.operation = 'GREATER_THAN'
        cut.inputs[1].default_value = .44
        link(texture.outputs['Alpha'],cut.inputs[0])
        clear = node('BsdfTransparent',248,390)
        layer = node('MixShader',466,263)
        link(cut.outputs[0],layer.inputs[0])
        link(clear.outputs[0],layer.inputs[1])
        link(unlit.outputs[0],layer.inputs[2])
        link(layer.outputs[0],output.inputs[0])
    return material


def portrait(model, export=False):
    from face import portraits
    level, (face, eyes), material, texture = portraits.create(model.who, model.low)
    assert abs(model.guide['eyeLine']-level) < 1e-6
    mesh = face.data
    for vertices in [mesh.vertices, *(key.data for key in mesh.shape_keys.key_blocks)]:
        for vertex in vertices:
            vertex.co.z = face_height(model.guide, vertex.co.z-level)
    mesh.update()
    from face_reshape import reshape
    reshape(model.who, [face, eyes], level)
    if export:
        portraits.export(model.who, model.low)
    else:
        control = portraits.light(model.who, material, texture, False)
        control.default_value = 36/180
        eyes.data.materials[0] = material
        hull = portraits.ink(face)
        for group in face.vertex_groups:
            target = hull.vertex_groups.new(name=group.name)
            for vertex in mesh.vertices:
                for weight in vertex.groups:
                    if weight.group == group.index:
                        target.add([vertex.index],weight.weight,'REPLACE')
        hull.modifiers.new('Skeleton','ARMATURE').object = face.parent
    return face.parent


def camera_setup():
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 16
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 1024
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 96
    scene.world = bpy.data.worlds.new('Blue hour')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.013,.027,.061,1)
    camera = bpy.data.objects.new('Portrait',bpy.data.cameras.new('Portrait'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    return camera


def shoot(model,rig,group,apply,draft):
    camera = bpy.context.scene.camera
    scene = bpy.context.scene
    directory = SOURCE/model.who if draft else RENDERS
    directory.mkdir(exist_ok=True, parents=True)
    def frame(label,angle,close=False):
        center = Vector((0,-.02,model.guide['eyeLine'] if close else model.guide['crown']*.5))
        if label.startswith('pose'):
            center.z += .117 if label=='pose0' else -.12 if label in ('pose1','pose3') else 0
        camera.location = center+Vector((sin(radians(angle))*5,-cos(radians(angle))*5,.2))
        camera.rotation_euler = (center-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale = .477 if close else 1.84+model.lift
        if label.startswith('pose'):
            camera.data.ortho_scale += .25
        target = SOURCE/model.who if label.startswith('pose') else directory
        scene.render.filepath = str(target/f'{model.who}-{label}.jpg')
        bpy.ops.render.render(write_still=True)
    if draft:
        scene.render.resolution_percentage = 65
        scene.eevee.taa_render_samples = 3
    apply(rig,pose(model,'Idle_01',.12))
    for label,angle in [('front',0),('quarter',-36),('side',90),('back',180),('close',12)]:
        if not draft or label in ('front','close','back'):
            frame(label,angle,label=='close')
    scene.render.resolution_x = 838
    for index,(clip,time) in enumerate(SHEET):
        apply(rig,pose(model,clip,time))
        frame(f'pose{index}',[0,58,-57,65,25][index])
