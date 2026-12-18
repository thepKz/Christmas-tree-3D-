"""Headless Blender authoring. Emit loop-split buffers for the one-draw glTF packer."""
import sys
import json
from pathlib import Path
from math import pi, sqrt, sin, cos
import bpy
import bmesh
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).parent))
sys.dont_write_bytecode = True
from rig import SOURCE
from motion import KEYS, DURATION, sample, corrective
from tailor import Tailor, GOLD, GEM, HAIR, clamp
from winter import dress
from locks import style
from studio import camera_setup, shoot, textile, toon, portrait


def local(point):
    return Vector((point[0],-point[2],point[1]))


def rel(point):
    return (point.x,point.z,-point.y)


def armature(model):
    rig = bpy.data.objects.new(model.who,bpy.data.armatures.new('Humanoid'))
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name,bone in model.bones.items():
        item = rig.data.edit_bones.new(name)
        item.head,item.tail = local(bone['head']),local(bone['tail'])
        if bone['parent']:
            item.parent = rig.data.edit_bones[bone['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    return rig


def apply_pose(rig,frame):
    root,bones,morph = frame
    convert = Quaternion((1,0,0),pi/2)
    for bone in rig.pose.bones:
        bind = bone.bone.matrix_local.to_quaternion()
        bone.rotation_quaternion = bind.inverted() @ convert @ bones.get(bone.name,Quaternion()) @ convert.inverted() @ bind
        if bone.name=='hips':
            bone.location = bind.inverted() @ (local(root)-bone.bone.head_local)
    for obj in bpy.context.scene.objects:
        if obj.type=='MESH' and obj.data.shape_keys:
            for key,amount in zip(KEYS,morph):
                if key in obj.data.shape_keys.key_blocks:
                    obj.data.shape_keys.key_blocks[key].value = amount
    bpy.context.view_layer.update()


def visibility(model):
    vertices,faces = [],[]
    for part in model.parts.values():
        start = len(vertices)
        vertices.extend(local(point) for point in part.points)
        faces.extend([start+index for index in face] for face in part.faces)
    tree = BVHTree.FromPolygons(vertices,faces)
    def ao(point,normal):
        basis = normal.to_track_quat('Z','Y')
        origin = point+.0007*normal
        illumination = 1.
        for step in range(12):
            radius = sqrt((step+.5)/12)
            direction = basis @ Vector((radius*cos(step*2.4),radius*sin(step*2.4),sqrt(1-radius**2)))
            distance = tree.ray_cast(origin,direction,.045)[3]
            if distance is not None:
                illumination -= .039*(1-distance/.045)
        return illumination
    return ao


def hair_normal(vertex, model, name, part, progress):
    original = vertex.normal.copy()
    if part.hair_normals:
        proxy = local(part.hair_normals[vertex.index])
    else:
        east, height, front = rel(vertex.co)
        proxy = Vector((east,-front-.012,(height-model.guide['eyeLine']-.030)*.92)).normalized()
    if original.dot(proxy)<-.45:
        proxy.negate()
    amount = {'Fringe':.65,'Sideburns':.60,'Waves':.80,'Silk strands':.80,
              'Details':.60,'Wisps':.60}.get(name,.85)
    amount += (.4-amount)*clamp((progress-.79)/.21)
    return original.lerp(proxy,amount).normalized()


def assemble(model,rig,material):
    attributes = {name:[] for name in ['POSITION','NORMAL','COLOR_0','TEXCOORD_0','TEXCOORD_1','JOINTS_0','WEIGHTS_0','_SURFACE','_OUTLINE','_AO']}
    targets = {key:[] for key in KEYS}
    indices = []
    joints = list(model.bones)
    ao = visibility(model)
    for name,part in model.parts.items():
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([local(point) for point in part.points],[],part.faces)
        mesh.update()
        assert not mesh.validate(), name
        check = bmesh.new()
        check.from_mesh(mesh)
        assert all(edge.is_manifold and edge.is_contiguous for edge in check.edges), name
        assert len(set(tuple(vert.co) for vert in check.verts))==len(check.verts), name
        check.free()
        mesh.materials.append(material)
        uv = mesh.uv_layers.new(name='Winter')
        along = [0.]*len(part.points)
        for index,(across,down) in enumerate(part.loops):
            along[mesh.loops[index].vertex_index] = down
            if part.surface[0][0]==HAIR:
                across,down = .01+.48*across,.51+.48*down
            uv.data[index].uv = across,1-down
        for poly in mesh.polygons:
            poly.use_smooth = True
        obj = bpy.data.objects.new(name,mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.modifiers.new('Humanoid','ARMATURE').object = rig
        mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        mesh.attributes.new('Finish','FLOAT_VECTOR','POINT')
        if part.surface[0][0]==HAIR:
            mesh.attributes.new('SilkArc','FLOAT','POINT')
        outline = mesh.attributes.new('Outline','FLOAT_VECTOR','POINT')
        color = mesh.color_attributes['Color']
        finish = mesh.attributes['Finish']
        exposure = []
        normals = []
        for index,vertex in enumerate(mesh.vertices):
            kind = part.surface[index][0]
            normal = hair_normal(vertex,model,name,part,along[index]) if kind==HAIR else vertex.normal.copy()
            ambient = ao(vertex.co,normal)
            exposure.append(max(.84,ambient) if kind==HAIR else ambient)
            preview = (.022,.019,.035) if kind==HAIR else part.tint[index]
            color.data[index].color = tuple(channel*exposure[-1] for channel in preview)+(1.,)
            normals.append(normal)
            finish.data[index].vector = (.63 if kind==GOLD else 0,.39 if kind==GEM else 0,.18 if kind==HAIR else 1.)
            if kind==HAIR:
                point = part.points[index]
                band = model.guide['eyeLine']+(.045 if model.her else .064)
                mesh.attributes['SilkArc'].data[index].value = clamp(.5+(band-point.y-.85*point.x**2)/.14)
            outline.data[index].vector = vertex.normal
            for joint,weight in part.weights[index].items():
                group = obj.vertex_groups.get(joint) or obj.vertex_groups.new(name=joint)
                group.add([index],weight,'REPLACE')
        shapes = {key:[corrective(name,point,key,model) for point in part.points] for key in KEYS}
        for key,deltas in shapes.items():
            if any(delta.length for delta in deltas):
                if not mesh.shape_keys:
                    obj.shape_key_add(name='Basis')
                shape = obj.shape_key_add(name=key,from_mix=False)
                for index,delta in enumerate(deltas):
                    shape.data[index].co += local(delta)
        if part.surface[0][0]==HAIR:
            mesh.normals_split_custom_set_from_vertices(normals)
        mesh.calc_loop_triangles()
        cache = {}
        for tri in mesh.loop_triangles:
            for index,loop in zip(tri.vertices,tri.loops):
                coord = part.loops[loop]
                if (index,coord) not in cache:
                    cache[index,coord] = len(attributes['POSITION'])
                    vertex = mesh.vertices[index]
                    weights = list(part.weights[index].items())
                    assert 1<=len(weights)<=2 and abs(sum(part.weights[index].values())-1)<1e-6
                    weights += [('hips',0.)]*(4-len(weights))
                    attributes['POSITION'].append(tuple(part.points[index]))
                    attributes['NORMAL'].append(rel(normals[index]))
                    attributes['_OUTLINE'].append(rel(mesh.attributes['Outline'].data[index].vector))
                    attributes['_SURFACE'].append(part.surface[index])
                    attributes['_AO'].append(exposure[index])
                    attributes['COLOR_0'].append(part.tint[index] if part.surface[index][0]==HAIR else
                                                 [value*exposure[index] for value in part.tint[index]])
                    attributes['TEXCOORD_0'].append(coord)
                    arc = mesh.attributes.get('SilkArc')
                    attributes['TEXCOORD_1'].append((coord[0],arc.data[index].value) if arc else (0,0))
                    attributes['JOINTS_0'].append([joints.index(joint) for joint,weight in weights])
                    attributes['WEIGHTS_0'].append([weight for joint,weight in weights])
                    for key in KEYS:
                        targets[key].append(tuple(shapes[key][index]))
                indices.append(cache[index,coord])
    print('GEOMETRY',model.who,model.low,len(model.parts),'parts, closed and unique per part,',len(indices)//3,'tris',flush=True)
    return dict(attributes=attributes,indices=indices,targets=targets)


def clips(model):
    output = {}
    for name,duration in DURATION.items():
        frames = list(sample(model,name))
        rotations = {}
        for joint in frames[0][1]:
            values = [tuple(bones[joint]) for root,bones,weights in frames]
            rotations[joint] = [value[1:]+value[:1] for value in values]
        output[name] = dict(duration=duration,rotations=rotations,root=[tuple(frame[0]) for frame in frames],
                            weights=[frame[2] for frame in frames])
    return output


def build(who,low,options):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    model = Tailor(who,low)
    dress(model)
    style(model)
    if 'faces' in options:
        portrait(model,export=True)
        bpy.ops.wm.read_factory_settings(use_empty=True)
    camera_setup()
    rig = armature(model)
    group = toon()
    folder = SOURCE/who
    name = who+('_lod1' if low else '')
    mesh = assemble(model,rig,textile(group,folder/'paint.png'))
    if 'draft' not in options:
        mesh['animations'] = clips(model)
        (folder/f'{name}.json').write_text(json.dumps(mesh,separators=(',',':')),encoding='utf8')
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/f'{name}.blend'),compress=True)
    if not low and ('draft' in options or 'render' in options):
        rig = portrait(model)
        camera_setup()
        group = toon()
        assemble(model,rig,textile(group,folder/'paint.png'))
        shoot(model,rig,group,apply_pose,'draft' in options)


if __name__=='__main__':
    options = sys.argv[sys.argv.index('--')+1:]
    for who in ('her','him'):
        if who in options:
            build(who,False,options)
            if 'draft' not in options:
                build(who,True,options)
