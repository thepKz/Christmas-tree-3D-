import base64
import json
import math
import struct
from pathlib import Path
import bpy


lane = Path(__file__).resolve().parent
repo = lane.parents[1]
work = repo / 'assets-src/AN-anim'
work.mkdir(parents=True, exist_ok=True)
roles = ('her', 'him')
arms = ('UpperArm', 'LowerArm', 'Hand')
legs = ('UpperLeg', 'LowerLeg', 'Foot')
joints = ['hips', 'spine', 'chest', 'neck', 'head'] + [
    side + part for side in ('left', 'right') for part in arms + legs]


def armature(role):
    contract = json.loads((repo / f'public/characters/{role}/skeleton.json').read_text())
    data = bpy.data.armatures.new(role)
    actor = bpy.data.objects.new(role, data)
    scene.collection.objects.link(actor)
    bpy.context.view_layer.objects.active = actor
    actor.rotation_euler.x = math.pi / 2
    actor.location.x = -.5 if role == 'him' else .5
    bpy.ops.object.mode_set(mode='EDIT')
    for name, rest in contract['bones'].items():
        bone = data.edit_bones.new(name)
        bone.head = rest['head']
        bone.tail = bone.head.copy()
        bone.tail.y += math.dist(rest['head'], rest['tail'])
        if rest['parent']:
            bone.parent = data.edit_bones[rest['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    for bone in actor.pose.bones:
        bone.rotation_mode = 'ZYX'
    return actor


def key(actor, frame, shift=(0, 0, 0), pelvis=(0, 0, 0), lean=(0, 0, 0),
        eyes=(0, 0, 0), left=(5, 9, -14), right=(5, 9, -14),
        step=(0, 0, 0), other=(0, 0, 0)):
    def rotate(name, angles):
        bone = actor.pose.bones[name]
        bone.rotation_euler = tuple(map(math.radians, angles))
        bone.keyframe_insert(data_path='rotation_euler', frame=frame, group=name)

    hips = actor.pose.bones['hips']
    hips.location = tuple(mm / 1000 for mm in shift)
    hips.keyframe_insert(data_path='location', frame=frame, group='hips')
    rotate('hips', pelvis)
    for name, share, angles in [('spine', .67, lean), ('chest', .33, lean),
                                ('neck', .31, eyes), ('head', .69, eyes)]:
        rotate(name, [value * share for value in angles])
    for side, sign, sleeve, trouser in [('left', 1, left, step), ('right', -1, right, other)]:
        pitch, spread, bend, *extra = sleeve
        curl, wrist = (extra + [0, 0])[:2]
        rotate(side+'UpperArm', (pitch, 0, sign * (spread - 30)))
        rotate(side+'LowerArm', (bend, 0, sign * curl))
        rotate(side+'Hand', (wrist, 0, -sign * 4))
        for name, angle in zip(legs, trouser):
            rotate(side + name, (angle, 0, 0))


def blocking(actor, take):
    girl = actor.name == 'her'
    sign = 1 if girl else -1
    if take in ('idle', 'cold'):
        cold = take == 'cold'
        for frame, transfer, glance, lift in [(0, 0, 0, 0), (20, .38, 12, 0), (41, 1, 18, .9),
                                              (57, .94, 11, 1), (76, .81, 9, .97), (98, .45, -3, .21), (122, 0, 0, 0)]:
            hold = lift if cold else 0
            sleeve = (6-42*hold, 9+6*hold, -16-104*hold, -42*hold, 6*hold)
            key(actor, frame, (sign*23*transfer, -7-6*transfer, 2*transfer), (0, -4*transfer, 2*sign*transfer),
                (2+7*hold, 7*transfer, -sign*4*transfer), (13*hold-3*transfer, sign*glance*(1-hold), 4*sign*transfer),
                sleeve if cold else (4, 10, -13-glance*.55), sleeve)
    elif take in strides:
        pitch, swing, flex, drive, drop = strides[take]
        for frame, beat, weight, recoil, front, rear in [
                (0, 1, 0, 0, (-26, 9, 9), (13, 25, -18)),
                (3, .88, .68, 1, (-21, 30, -9), (14, 53, -26)),
                (8, -.06, 1, -.3, (0, 11, -11), (-23, 60, -14)),
                (12, -.77, .52, -.18, (15, 9, -24), (-34, 39, 0)),
                (15, -1, 0, 0, (13, 25, -18), (-26, 9, 9)),
                (18, -.88, -.68, 1, (14, 53, -26), (-21, 30, -9)),
                (23, .06, -1, -.3, (-23, 60, -14), (0, 11, -11)),
                (27, .77, -.52, -.18, (-34, 39, 0), (15, 9, -24)),
                (30, 1, 0, 0, (-26, 9, 9), (13, 25, -18))]:
            def sleeve(direction):
                return (flex*.43+direction*swing*beat, 10+drive*.07, -flex+direction*drive*beat, -3, 4*beat*direction)
            key(actor, frame, (weight*(15 if girl else 12), -drop*(.64+.48*recoil), 0), (0, -6*beat, -2*weight),
                (pitch+recoil*1.7, (11+drive*.27)*beat, weight*4), (-pitch*.76, -6*beat, -weight),
                sleeve(1), sleeve(-1), front, rear)
    elif take in ('turn90', 'turn180', 'pivot', 'turnSmile'):
        amount = .62 if take == 'turn90' else 1
        pivot = take == 'pivot'
        for frame, glance, twist, weight, sink, toe in [(0,0,0,0,0,0), (3,31,10,5,10,0), (7,38,18,-24,47,32),
                (12,4,7,-10,20,6), (17,-13,-10,24,33,-27), (22,-5,-6,14,16,0), (28,0,0,0,0,0)]:
            key(actor, frame, (weight, -8-sink*(1.8 if pivot else 1), 0), (0, twist*.27, 0),
                (sink*(.39 if pivot else .12), twist*amount, -weight*.29),
                (-glance*.13, glance*amount, weight*.08), (5+twist, 10+sink*.34, -17-sink),
                (4-twist*1.7, 10+sink*.21, -16-sink*.4), (-max(toe,0), abs(toe), 0), (min(toe,0), abs(toe), 0))
    elif take in ('start', 'stop', 'jump', 'air', 'soft', 'hard'):
        for frame, drop, lean, pump, knee, fold in transitions[take]:
            key(actor, frame, (0, -drop, 0), lean=(lean, pump*.15, pump*.06), eyes=(-lean*.61, -pump*.1, 0),
                left=(6+pump, 9+abs(pump)*.54, -14-abs(pump)*.8),
                right=(6-pump if take in ('start','stop') else 6+pump, 10+abs(pump)*.47, -19-abs(pump)*.8),
                step=(-knee, 1.48*knee, -knee*.48+fold), other=(-knee*.44, knee, -knee*.56+fold))
    elif take == 'wave':
        for frame, pitch, spread, bend, curl, wrist in [(0,6,9,-14,0,0), (5,18,20,-42,8,0), (12,-31,61,-30,82,8),
                (18,-16,70,-13,111,24), (25,-17,69,-13,86,-15), (31,-18,70,-16,109,15), (39,-17,64,-21,77,-9),
                (48,-22,38,-47,28,5), (56,6,9,-14,0,0)]:
            key(actor, frame, lean=(0, -spread*.08, spread*.05), eyes=(-3, 5, -curl*.04), right=(pitch,spread,bend,curl,wrist))
    elif take == 'hands':
        for frame, beat in [(0,1), (8,-.16), (15,-1), (23,.16), (30,1)]:
            key(actor, frame, eyes=(-4*sign, sign*(16+beat*3), 3*beat), lean=(4,4*beat,2*sign),
                left=(4+22*beat,11,-21), right=(4-22*beat,11,-21))
    else:
        for frame, touch, sway, anticipation in [(0,0,0,0), (10,.06,0,-1), (24,.62,.28,.2), (38,1,.9,0),
                (56,1,-.86,0), (74,1,.6,0), (92,.97,-.29,0), (109,.24,-.1,0), (120,0,0,0)]:
            bow, nod, glance, tilt, lift = contacts[take][int(not girl)]
            weight = touch * (1 if girl else .99)
            drop = (math.sin((frame-38)/54*math.pi)*35 if take == 'liftSpin' and not girl and 38<=frame<=92 else 0)
            spread = 9+29*weight
            key(actor, frame, (sway*11*sign, -7+lift*weight+anticipation*12-drop, 0), (0,0,1.1*sway*sign),
                (weight*bow+anticipation*3, -2*sway, 1.9*sway*sign),
                (nod*weight+anticipation*5, glance*weight, tilt*weight-sway*1.2),
                (6-70*weight, spread, -16-26*weight), (5-63*weight, spread, -13-32*weight),
                (-18*weight, 52*weight, 12*weight) if take=='liftSpin' and girl else (0,0,0))


strides = {'walk': (4, 22, 25, 8, 27), 'jog': (8, 31, 55, 11, 47), 'run': (14, 44, 73, 16, 59),
           'sprint': (21, 56, 82, 20, 67), 'stairs': (12, 27, 39, 12, 42), 'slope': (10, 26, 34, 9, 42)}
transitions = {
    'start': [(0,6,1,0,0,0),(2,35,11,8,17,0),(5,46,18,21,34,7),(9,20,8,27,14,4)],
    'stop': [(0,25,11,22,21,0),(3,58,-9,-8,25,0),(6,38,-5,-18,19,0),(11,9,3,2,4,0),(14,6,1,0,0,0)],
    'jump': [(0,6,2,0,6,0),(2,135,26,39,48,0),(4,60,14,-9,22,8),(6,0,3,-58,8,24)],
    'air': [(0,0,3,-58,8,24),(6,18,8,-26,55,28),(12,6,6,13,35,22),(17,2,4,23,12,7)],
    'soft': [(0,5,3,14,11,0),(3,97,15,26,33,0),(7,44,12,19,18,0),(12,5,1,0,0,0)],
    'hard': [(0,5,4,18,12,0),(3,205,31,49,58,0),(7,154,36,35,45,0),(13,28,12,-9,11,0),(19,6,2,0,0,0)]}
contacts = {
    'hug': ((14, 3, 56, 19, -9), (10, 9, -29, -9, 0)),
    'cheek': ((6, -14, 55, 6, 42), (13, -5, -7, -10, -8)),
    'forehead': ((5, 12, 4, 1, 0), (15, 2, -2, 3, 0)),
    'backHug': ((5, -12, 32, 9, 0), (7, 6, -21, -17, -16)),
    'liftSpin': ((9, 13, 28, -4, 0), (6, -16, 6, -4, -5))}
takes = ('idle', 'cold', *strides, *transitions, 'turn90', 'turn180', 'pivot', 'wave', 'hands', 'turnSmile', *contacts)


def simplify(values, threshold):
    keep = {0, len(values)-1}
    spans = [(0, len(values)-1)]
    while spans:
        start, end = spans.pop()
        if end - start < 2:
            continue
        rate = (values[end]-values[start]) / (end-start)
        error, worst = max((abs(values[frame]-values[start]-rate*(frame-start)), frame)
                           for frame in range(start+1, end))
        if error > threshold:
            keep.add(worst)
            spans.extend(((start, worst), (worst, end)))
    return sorted(keep)


def bake(actor, take):
    actor.animation_data_clear()
    blocking(actor, take)
    action = actor.animation_data.action
    action.name = f'{actor.name}_{take}'
    action.use_fake_user = True
    frames = int(action.frame_range.y)
    curves = action.layers[0].strips[0].channelbag(actor.animation_data.action_slot).fcurves
    data = bytearray([frames])
    for curve in curves:
        name = curve.data_path.split('"')[1]
        location = curve.data_path.endswith('location')
        index = curve.array_index + (0 if location else 3 + 3*joints.index(name))
        values = [curve.evaluate(frame) for frame in range(frames+1)]
        if max(map(abs, values)) < 1e-6:
            continue
        keep = simplify(values, .00055 if location else .005)
        if min(values) == max(values):
            keep = [0]
        data.extend([index,len(keep)])
        for frame in keep:
            data.extend(struct.pack('<Bh', frame, round(values[frame]*(100000 if location else 10000))))
    return bytes(data), (frames+1) * len(curves)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
encoded = {}
samples = 0
for role in roles:
    rig = armature(role)
    encoded[role] = {}
    for name in takes:
        raw, count = bake(rig, name)
        samples += count
        encoded[role][name] = base64.b64encode(raw).decode()
bpy.ops.wm.save_as_mainfile(filepath=str(work/'winter.blend'), compress=True)
bank = {}
catalog = {}
for role, clips in encoded.items():
    catalog[role] = {name: bank.setdefault(blob, len(bank)) for name, blob in clips.items()}
source = (f'export const joints = {json.dumps(joints)} as const;\n'
          f'export const catalog = {json.dumps(catalog, indent=2)} as const;\n'
          f'export const bank = {json.dumps(list(bank), indent=2)};\n')
(repo/'src/character/reel.ts').write_text(source, encoding='utf-8', newline='\n')
print('actions', len(bpy.data.actions), 'unique', len(bank), 'dense samples', samples,
      'bytes', sum(len(base64.b64decode(blob)) for blob in bank), 'TS', len(source))
