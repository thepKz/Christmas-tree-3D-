"""In-place choreography; root travel, gravity and facing stay with the controller."""
from math import cos, sin, pi, tau, radians
from mathutils import Quaternion, Vector
from rig import SIDES
from tailor import clamp

DURATION = {'Idle_01':3.5, 'Idle_Cold':3, 'Walk_Forward':1, 'Run_Forward':.66,
            'Jump_Start':.35, 'Jump_Air':.72, 'Jump_Land':.46, 'Turn_L':.82, 'Turn_R':.82,
            'Wave':2.4, 'Hug':2.9, 'Hold_Hands_Walk':1.1, 'Sit':1.45, 'Sit_Idle':3.5,
            'Dance_Waltz':3, 'Throw_Snowball':1.4, 'Photo_Pose':2.8}
KEYS = ('Shoulder.L','Shoulder.R','Knee.L','Knee.R')
SHEET = [('Arms',0),('Squat',0),('Run_Forward',.21),('Sit_Idle',.15),('Hug',.5)]


def smooth(value):
    value = clamp(value)
    return value*value*(3-2*value)


def corrective(label,point,key,model):
    sign = 1 if key.endswith('L') else -1
    across = point.x*sign
    if key.startswith('Shoulder') and label in ('Sleeves','Coat'):
        amount = clamp(1-abs(point.y-1.247-model.lift)/.103)*clamp(1-abs(across-model.span)/.079)
        return Vector((sign*.008,.009,point.z*.13))*amount
    if key.startswith('Knee') and across>0 and label in ('Tights','Trousers'):
        height = model.bones['leftLowerLeg']['head'][1]
        amount = clamp(1-abs(point.y-height)/.094)*clamp((point.z+.012)/.065)
        return Vector((0,.006,.021))*amount
    return Vector()


def rotation(pitch=0,yaw=0,roll=0):
    return (Quaternion((0,1,0),radians(yaw)) @ Quaternion((1,0,0),radians(pitch)) @
            Quaternion((0,0,1),radians(roll)))


def pose(model, clip, time):
    phase = time*tau
    sway, breath = sin(phase), cos(phase)
    enter = smooth(time*5)*smooth((1-time)*5)
    run = clip=='Run_Forward'
    walk = clip in ('Walk_Forward','Hold_Hands_Walk')
    turning = clip in ('Turn_L','Turn_R')
    waltz = clip=='Dance_Waltz'
    idle = clip=='Idle_01'
    support = (1 if model.her else -1) if idle else 0
    tilt = 1.4*support
    shift = .029*support
    cold = clip=='Idle_Cold'
    hug = clip=='Hug'
    wave = clip=='Wave'
    photo = clip=='Photo_Pose'
    throw = clip=='Throw_Snowball'
    sit = smooth(time) if clip=='Sit' else float(clip=='Sit_Idle')
    squat = float(clip=='Squat')
    if clip=='Jump_Start':
        squat = .61*sin(pi*time)**2
    elif clip=='Jump_Land':
        squat = .83*sin(pi*time**.67)**2
    air = (.83+.16*breath) if clip=='Jump_Air' else 0
    stride = (1. if run else .68 if walk else .24 if turning else .25 if waltz else 0)
    twist = (1 if clip=='Turn_L' else -1)*24*enter if turning else 0
    lean = 11*run+3*walk+20*squat+2*sit+3*enter*(cold+hug)
    head = (-7*wave+6*cold+3*hug-4*photo)*enter
    turn = -sway*stride*8+twist+15*sway*waltz
    bones = {'hips':rotation(0,turn,tilt), 'spine':rotation(lean*.68, -turn*.55, -1.5*sway-2.6*tilt),
             'chest':rotation(lean*.32+.95*breath, -turn*.77),
             'head':rotation(-lean*.72+head+1.8*breath, 3*sway+twist*.47+8*enter*photo,
                             1.3*breath+enter*(7*wave+11*photo))}
    if throw:
        bones['chest'] = rotation(-12*sway,31*sway)
    morph = [0.,0.,0.,0.]
    level = 0
    for index,(side,sign) in enumerate(SIDES):
        pump, step = sign*sway, sign*breath
        thigh = 88*sit+55*squat+air*(38+sign*16)
        knee = 91*sit+91*squat+air*(54-sign*12)
        if run or walk or turning or waltz:
            thigh += stride*(39*pump+11+15*max(0,step))
            knee += stride*(8+(65 if run else 46)*max(0,step)**1.5)
        free = idle and sign!=support
        if free:
            thigh, knee = 2.8,11.8
        ankle = thigh-knee+air*18
        roll = sign*(1+6*squat+6*waltz*max(0,step))-tilt-72*shift
        bones[side+'UpperLeg'] = rotation(-thigh,sign*(4+6*squat+6*free),roll)
        bones[side+'LowerLeg'] = rotation(knee)
        bones[side+'Foot'] = rotation(ankle,0,-roll-tilt if idle else 0)
        upper,lower = [model.bones[side+name] for name in ('UpperLeg','LowerLeg')]
        leg = bones[side+'UpperLeg']
        shin = leg @ bones[side+'LowerLeg']
        ankle_pos = leg @ (Vector(upper['tail'])-Vector(upper['head'])) + shin @ (Vector(lower['tail'])-Vector(lower['head']))
        pivot = Vector(upper['head'])-Vector(model.bones['hips']['head'])
        ankle_pos = bones['hips'] @ (pivot+ankle_pos)
        sole = (bones['hips'] @ shin @ bones[side+'Foot']).to_matrix()[1]
        depth = model.bones[side+'Foot']['head'][1]*sole.y-.068*sole.z
        support_depth = depth+((.063*sole.x)**2+(.135*sole.z)**2)**.5
        level = max(level,support_depth-ankle_pos.y)
        morph[index+2] = clamp(knee/87)
        reach = 1-33*pump*stride+58*squat+22*sit+air*sign*44
        spread = (14.2 if model.her else 12.4) + .85*breath + 2.7*turning + 5*sit
        if model.her:
            spread += 10*clamp(-reach/23)+2.7*sit
        bend = 8+48*run+13*walk+35*sit+air*17
        cross = 0
        if idle:
            spread = (14.6 if model.her else 12.6) + sign*(1.6*tilt+1.5*sway) + .35*breath
            reach, bend = -4+3*sign*support, 12+2*sign*support
            cross = -1.6
        if clip=='Arms':
            spread, bend = 153,12
        if cold:
            reach = 1+37*enter+sign*5*sin(phase*4)*enter
            bend = 8+70*enter
            spread -= 9*enter
            cross = -38*enter
        if hug:
            reach += 70*enter
            spread += 13*enter
            bend += 14*enter
            cross = -56*enter
        if (wave or photo) and sign<0:
            spread += (73 if wave else 54)*enter
            reach += 19*enter
            bend -= 6*enter
            cross = enter*(74+19*sin(phase*3) if wave else 63)
        if clip=='Hold_Hands_Walk' and sign==(1 if model.her else -1):
            reach,spread,bend = 6,29,6
        if waltz:
            reach,spread,bend = 46+sign*7*breath,52+10*sign*sway,28+15*sign
        if throw and sign<0:
            windup = smooth(time*4)*smooth((.61-time)*6)
            release = smooth((time-.4)*5)*smooth((1-time)*3)
            spread += 72*windup
            reach += 103*release
            cross = 82*windup
            bend -= 8*enter
        bones[side+'UpperArm'] = rotation(-reach,0,sign*(spread-30))
        bones[side+'LowerArm'] = rotation(-bend,0,sign*cross)
        bones[side+'Hand'] = rotation(-2,sign*25 if idle else 0,sign*(9*sin(phase*3)*wave*enter-4*idle))
        morph[index] = clamp((max(spread,reach)-33)/70)
        bones['coat_tail_'+side+'_1'] = rotation(-86*sit-43*squat+5*stride*max(0,-pump))
        bones['coat_tail_'+side+'_2'] = rotation(4*stride*(1-step)-3*sit-9*squat)
        bones['hair_'+side+'_1'] = rotation(-head*.42+stride*7+3*sway+7*air,0,2*breath)
        bones['hair_'+side+'_2'] = rotation(2*breath+stride*6,0,2*sway)
        tuck = enter*cold if model.her else 0
        bones['hair_side_'+side+'_1'] = rotation(breath-2*stride-4*tuck,0,sign*(sway-14*tuck))
        bones['hair_side_'+side+'_2'] = rotation(2*sway-3*air,0,1.5*breath)
    bones['scarf_back_1'] = rotation(14*stride+3*breath,0,4*sway)
    bones['scarf_back_2'] = rotation(17*stride+2*sway,0,5*breath)
    bones['ahoge'] = rotation(4*breath,0,5*sway)
    if model.her:
        bones['braid_right_1'] = rotation(-1-2*stride-5*enter*cold,0,2*breath+17*enter*cold)
    offset = shift+.053*sway*waltz+.016*sway*stride
    root = Vector((offset,level if not air else model.hip, -.1*squat-.11*sit))
    return root,bones,morph


def sample(model,clip):
    count = round(24*DURATION[clip])
    for frame in range(count+1):
        yield pose(model,clip,frame/count)
