import bpy
from math import sin, pi, tau, radians
from mathutils import Vector, Euler
from form import axis


def skeleton(human):
    if human:
        joints = [('hips',None,(0,62,0)),('spine','hips',(0,81,1)),('neck','spine',(0,122,0)),
                  ('head','neck',(0,130,3)), ('jaw','head',(0,136,19)),('beard','head',(0,133,19)),
                  ('pompom','head',(32,163,0))]
        for sign, side in [(-1,'right'),(1,'left')]:
            joints.extend([(side+'Eye','head',(8*sign,151,22)), (side+'UpperArm','spine',(29*sign,116,0)),
                           (side+'LowerArm',side+'UpperArm',(44*sign,89,3)),
                           (side+'Hand',side+'LowerArm',(51*sign,64,16)),
                           (side+'UpperLeg','hips',(16*sign,61,0)), (side+'LowerLeg',side+'UpperLeg',(17*sign,34,0)),
                           (side+'Foot',side+'LowerLeg',(17*sign,10,0))])
    else:
        joints = [('hips',None,(0,82,0)), ('neck','hips',(0,82,32)), ('head','neck',(0,122,68)),
                  ('tail','hips',(0,91,-51))]
        for sign, side in [(-1,'right'),(1,'left')]:
            for end, depth in [('Fore',32),('Hind',-36)]:
                prefix = side + end
                joints.extend([(prefix+'Leg','hips',(13*sign,78,depth)),
                               (prefix+'Knee',prefix+'Leg',(13*sign,38,depth-(1 if end=='Fore' else 10))),
                               (prefix+'Hoof',prefix+'Knee',(13*sign,10,depth))])
    return joints


def santa_pose(clip, phase):
    cycle = tau * phase
    arc = sin(pi * phase)**2
    breath = sin(cycle)
    pose = {'spine':(1.35*breath,0,0),'head':(-1.8*breath,4*breath,2*breath),
            'beard':(2*breath,0,0), 'pompom':(0,0,8*sin(cycle+.6))}
    lift, gape, blink = 0, 0, max(0,1-abs(phase-.5)*24)
    if clip == 'Wave':
        lift = 1 - (1 - arc)**4
        pose.update(rightUpperArm=(-9*lift,-4*lift,-81*lift), rightLowerArm=(0,0,(-70+17*sin(3*cycle))*lift),
                    rightHand=(0,0,21*sin(3*cycle+.6)*lift), head=(0,-10*arc,8*arc),spine=(0,0,-4*arc))
    elif clip == 'Laugh':
        pulse = sin(3*pi*phase)**2
        gape, blink = pulse, .78 * arc
        pose.update(spine=(-6*pulse,0,2*breath), head=(-12*pulse,0,0), beard=(-11*pulse,0,0),
                    pompom=(0,0,23*sin(cycle*3)),rightLowerArm=(-39*arc,28*arc,0),leftLowerArm=(-39*arc,-28*arc,0))
    elif clip == 'Give_Gift':
        reach = 1 - (1-arc)**3
        pose.update(spine=(8*arc,0,0),head=(4*arc,-8*arc,6*arc),rightUpperArm=(-52*reach,16*reach,-4*reach),
                    rightLowerArm=(-32*reach,9*reach,3*reach),rightHand=(26*reach,0,0),leftUpperArm=(-23*reach,0,0))
    elif clip == 'Walk':
        for side, sign in [('left',1),('right',-1)]:
            stride = sign * breath
            pose[side+'UpperLeg'] = (27*stride,0,0)
            pose[side+'LowerLeg'] = (25*max(0,stride),0,0)
            pose[side+'UpperArm'] = (-23*stride,0,0)
        pose.update(hips=(0,0,3*breath),spine=(2,8*breath,-2*breath))
    elif clip == 'Ride':
        for side, sign in [('left',1),('right',-1)]:
            pose[side+'UpperLeg'] = (-73,sign*12,0)
            pose[side+'LowerLeg'] = (75,0,0)
            pose[side+'UpperArm'] = (-39,0,0)
            pose[side+'LowerArm'] = (-25,0,sign*5)
    return pose, gape, blink


def deer_pose(clip, phase):
    cycle = tau * phase
    lean = sin(pi*phase)**2
    beat = sin(cycle)
    pose = {'neck':(2*beat,0,0),'head':(1,6*beat,3*beat),'tail':(5*beat,15*sin(2*cycle),0)}
    if clip == 'Graze':
        down = 1 - (1-lean)**3
        pose.update(neck=((108+2*sin(4*cycle))*down,0,0), head=(-29*down,8*beat,0))
    elif clip == 'Head_Shake':
        shake = sin(3*cycle)*lean
        pose.update(neck=(-6*lean,8*shake,0),head=(3*beat,22*shake,9*shake))
    elif clip in ('Trot','Fly'):
        fly = clip == 'Fly'
        pose.update(neck=(6*beat+(-4 if fly else 2),0,0),head=(-6*beat,0,0))
        for index,side in enumerate(('left','right')):
            for end in ('Fore','Hind'):
                front = end == 'Fore'
                step = sin(cycle + (index*.94 if fly else index*pi) + (0 if front else pi))
                prefix = side + end
                pose[prefix+'Leg'] = ((-55 if front else 41)+22*step if fly else 29*step,0,0)
                pose[prefix+'Knee'] = ((1 if front else -1)*(35 if fly else 26)*max(0,step),0,0)
                pose[prefix+'Hoof'] = (19*step,0,0)
    return pose, 0, 0


def rig(obj, human):
    data = bpy.data.armatures.new(obj.name+'Rig')
    root = bpy.data.objects.new(data.name,data)
    bpy.context.collection.objects.link(root)
    bpy.context.view_layer.objects.active = root
    bpy.ops.object.mode_set(mode='EDIT')
    for name, parent, position in skeleton(human):
        joint = data.edit_bones.new(name)
        joint.head = axis(position)
        joint.tail = joint.head + Vector((0,0,.066))
        if parent:
            joint.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.parent = root
    obj.modifiers.new('Skin','ARMATURE').object = root
    animation = root.animation_data_create()
    clips = {'Idle':96,'Wave':48,'Laugh':36,'Give_Gift':48,'Walk':24,'Ride':48} if human else {
        'Idle':96,'Graze':96,'Head_Shake':48,'Trot':20,'Fly':30}
    for clip, duration in clips.items():
        action = bpy.data.actions.new(clip)
        animation.action = action
        for frame in range(0,duration+1,2):
            angles, gape, blink = (santa_pose if human else deer_pose)(clip,frame/duration)
            for bone in root.pose.bones:
                bone.rotation_quaternion = Euler(tuple(map(radians,angles.get(bone.name,(0,0,0))))).to_quaternion()
                bone.keyframe_insert('rotation_quaternion',frame=frame)
                if bone.name == 'jaw':
                    bone.location.y = -.025*gape
                    bone.scale.y = 1+.46*gape
                    bone.keyframe_insert('location',frame=frame)
                    bone.keyframe_insert('scale',frame=frame)
                if bone.name.endswith('Eye'):
                    bone.scale.y = 1-.92*blink
                    bone.keyframe_insert('scale',frame=frame)
        animation.action = None
        track = animation.nla_tracks.new()
        track.name = clip
        track.strips.new(clip,0,action)
        track.mute = True
    for bone in root.pose.bones:
        bone.matrix_basis.identity()
    return root
