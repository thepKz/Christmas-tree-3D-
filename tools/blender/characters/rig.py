"""Body and face interchange. Model space = glTF: right handed, Y up, +Z front."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
PUBLIC = ROOT / 'public/characters'
SOURCE = ROOT / 'assets-src/characters'
RENDERS = ROOT / 'lanes/S-char-body/renders'
SIDES = (('left', 1), ('right', -1))


def skeleton(who):
    her = who == 'her'
    height = 1.70 if her else 1.80
    chin = round(height-height/7.5, 7)
    level = chin+.100
    eye = level+(.008835 if her else .016065)
    hip, knee = (.919, .489) if her else (.974, .517)
    shoulder, span = (1.356, .168) if her else (1.435, .211)
    lift = shoulder-1.247
    elbow, forearm = (.291, .251) if her else (.31, .267)
    wrist = elbow+forearm
    bones = {}

    def clean(values):
        return [round(value, 7) for value in values]

    def matrix(point):
        return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, *clean(point), 1]

    def add(name, parent, head, tail):
        pivot = bones[parent]['head'] if parent else (0, 0, 0)
        bones[name] = dict(parent=parent, head=clean(head), tail=clean(tail),
                           matrixWorld=matrix(head), matrixLocal=matrix([a-b for a, b in zip(head, pivot)]))

    chain = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head']
    heights = [hip, hip+.113, shoulder-.172, shoulder-.067, shoulder+.032, chin+.011, height-.012]
    for index, name in enumerate(chain):
        add(name, chain[index-1] if index else None, (0, heights[index], 0), (0, heights[index+1], 0))
    add('jaw', 'head', (0, chin+.059, .022), (0, chin+.010, .083))
    for side, sign in SIDES:
        pupil = sign*(.0406152 if her else .0413749)
        add(side+'Eye', 'head', (pupil, eye, .081), (pupil, eye, .111))
        leg = sign*(.083 if her else .094)
        add(side+'UpperLeg', 'hips', (leg, hip, 0), (leg, knee, .014))
        add(side+'LowerLeg', side+'UpperLeg', (leg, knee, .014), (leg, .084, 0))
        add(side+'Foot', side+'LowerLeg', (leg, .084, 0), (leg, .035, .132))
        add(side+'Toes', side+'Foot', (leg, .035, .132), (leg, .034, .193))

        def arm(length, depth=0, offset=0):
            return (sign*(span+.5*length+.8660254*offset), shoulder-.8660254*length+.5*offset, depth)

        add(side+'Shoulder', 'upperChest', (sign*.037, shoulder-.018, 0), arm(0))
        add(side+'UpperArm', side+'Shoulder', arm(0), arm(elbow))
        add(side+'LowerArm', side+'UpperArm', arm(elbow), arm(wrist))
        add(side+'Hand', side+'LowerArm', arm(wrist), arm(wrist+.082))
        for digit, depth, length in [('Thumb', .044, .059), ('Index', .029, .072),
                                     ('Middle', .009, .08), ('Ring', -.011, .072), ('Little', -.03, .056)]:
            thumb = digit == 'Thumb'
            def finger(at):
                return arm(wrist+(.034 if thumb else .082)+length*at,
                           depth+(.023*at if thumb else 0), -.012*at*at)
            parent = side+'Hand'
            for part, start, end in [('Proximal', 0, .46), ('Intermediate', .46, .77), ('Distal', .77, 1)]:
                bone = side+digit+part
                add(bone, parent, finger(start), finger(end))
                parent = bone

    def spring(prefix, parent, points):
        for index, (start, end) in enumerate(zip(points, points[1:])):
            bone = f'{prefix}_{index+1}'
            add(bone, parent, start, end)
            parent = bone

    for side, sign in SIDES:
        spring('hair_'+side, 'head', [(sign*.088, level+rise, depth) for rise, depth in
               ([(.029,-.07),(-.161,-.163),(-.345,-.165),(-.530,-.19)] if her else
                [(.061,-.08),(-.001,-.117),(-.067,-.102)])])
        spring('coat_tail_'+side, 'hips', [(sign*.114, hip, -.012), (sign*.137, hip-.13, -.124),
                                             (sign*.147, hip-(.238 if her else .171), -.13)])
    if her:
        spring('braid_right', 'head', [(-.105,level+.013,.05),(-.132,level-.121,.126),
                                        (-.12,level-.259,.173),(-.119,level-.41,.17)])
    spring('scarf_back', 'upperChest', [(.083, 1.295+lift, -.12), (.161, 1.14+lift, -.19), (.215, .978+lift, -.21)])
    add('ahoge', 'head', (-.103,level+.05,.055) if her else (-.026,height-.028,.018),
        (-.135,level-.063,.079) if her else (-.12,height-.014,.016))
    for side, sign in SIDES:
        positions = ([(.052,.064),(-.054,.084),(-.345,.166)] if her else
                     [(.06,.058),(.024,.057),(-.034,.044)])
        spring('hair_side_'+side, 'head', [(sign*.11,level+rise,depth) for rise,depth in positions])
    return dict(character=who, units='metres', space='glTF +Y up +Z front; left = +X; A pose 30 degrees from vertical',
                matrices='column major, identity rest rotations; matrixWorld in model space, matrixLocal relative to parent',
                blender='point (x,y,z) -> (x,-z,y); use head/tail, roll=0. Match joints by name, keep own inverse binds.',
                faceGuide=dict(chin=chin, crown=height, halfWidth=.087965 if her else .08917,
                               frontZ=.119 if her else .121, backZ=-.111, eyeLine=round(level,7), earX=.09,
                               neckRadius=.043, neckBottom=round(shoulder+.023,7),
                               seam='WinterFace origin is eyeLine. Use eye bones for pupils. Crown includes hair, not headwear.'),
                bones=bones)


def face_height(guide, offset):
    level = guide['eyeLine']
    if offset < -.1:
        return guide['chin']+(offset+.1)*(guide['chin']-guide['neckBottom'])/.066
    if offset > .039:
        scalp = guide['crown']-(.01 if guide['crown'] < 1.75 else .024)
        return level+.039+(offset-.039)*(scalp-level-.039)/.106
    return level+offset


if __name__ == '__main__':
    for character in ('her', 'him'):
        path = PUBLIC / character / 'skeleton.json'
        path.parent.mkdir(parents=True, exist_ok=True)
        contract = skeleton(character)
        entries = ',\n'.join(f'    "{name}": {json.dumps(data)}' for name, data in contract.pop('bones').items())
        path.write_text(json.dumps(contract, indent=2)[:-2]+',\n  "bones": {\n'+entries+'\n  }\n}\n', encoding='utf8', newline='\n')
        print(path.name, character, len(json.loads(path.read_text())['bones']), 'joints')
