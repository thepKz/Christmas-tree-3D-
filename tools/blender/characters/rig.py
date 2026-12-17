"""Body and face interchange. Model space = glTF: right handed, Y up, +Z front."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
PUBLIC = ROOT / 'public/characters'
SOURCE = ROOT / 'assets-src/characters'
RENDERS = ROOT / 'lanes/S-char-body/renders'
SIDES = (('left', 1), ('right', -1))


def skeleton(who, *, side_locks=False):
    her = who == 'her'
    lift = 0 if her else .15
    hip = .83 if her else .915
    shoulder = 1.247 + lift
    span = .165 if her else .196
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
    heights = [hip, hip+.113, 1.075+lift, 1.18+lift, 1.279+lift, 1.362+lift, 1.584+lift]
    for index, name in enumerate(chain):
        add(name, chain[index-1] if index else None, (0, heights[index], 0), (0, heights[index+1], 0))
    add('jaw', 'head', (0, 1.414+lift, .022), (0, 1.365+lift, .083))
    for side, sign in SIDES:
        add(side+'Eye', 'head', (sign*.045, 1.451+lift, .081), (sign*.045, 1.451+lift, .111))
        leg = sign*(.085 if her else .093)
        knee = .448 if her else .493
        add(side+'UpperLeg', 'hips', (leg, hip, 0), (leg, knee, .014))
        add(side+'LowerLeg', side+'UpperLeg', (leg, knee, .014), (leg, .084, 0))
        add(side+'Foot', side+'LowerLeg', (leg, .084, 0), (leg, .035, .132))
        add(side+'Toes', side+'Foot', (leg, .035, .132), (leg, .034, .193))

        def arm(length, depth=0, offset=0):
            return (sign*(span+.5*length+.8660254*offset), shoulder-.8660254*length+.5*offset, depth)

        elbow = .263 if her else .294
        wrist = elbow + (.224 if her else .255)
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
        spring('hair_'+side, 'head', [(sign*.088, height+lift, depth) for height, depth in
               ([(1.48,-.07),(1.29,-.163),(1.106,-.165),(.921,-.19)] if her else
                [(1.53,-.08),(1.45,-.117),(1.384,-.102)])])
        spring('coat_tail_'+side, 'hips', [(sign*.114, hip, -.09), (sign*.137, hip-.13, -.124),
                                             (sign*.147, hip-(.238 if her else .171), -.13)])
    if her:
        spring('braid_right', 'head', [(-.105,1.464,.05),(-.132,1.33,.126),(-.12,1.192,.173),(-.103,1.085,.17)])
    spring('scarf_back', 'upperChest', [(.083, 1.295+lift, -.12), (.161, 1.14+lift, -.19), (.215, .978+lift, -.21)])
    add('ahoge', 'head', (-.078, 1.545+lift, .082), (-.153, 1.597+lift, .073))
    if side_locks:
        for side, sign in SIDES:
            positions = ([(1.507,.064),(1.397,.084),(1.106,.166)] if her else
                         [(1.522,.058),(1.475,.057),(1.417,.044)])
            spring('hair_side_'+side, 'head', [(sign*.115,height+lift,depth) for height,depth in positions])
    return dict(character=who, units='metres', space='glTF +Y up +Z front; left = +X; A pose 30 degrees from vertical',
                matrices='column major, identity rest rotations; matrixWorld in model space, matrixLocal relative to parent',
                blender='point (x,y,z) -> (x,-z,y); use head/tail, roll=0. Match joints by name, keep own inverse binds.',
                faceGuide=dict(chin=round(1.355+lift, 4), crown=round(1.596+lift, 4), halfWidth=.111,
                               frontZ=.11, backZ=-.111, eyeLine=round(1.451+lift, 4), earX=.111,
                               neckRadius=.046, neckBottom=round(1.285+lift, 4),
                               seam='T supplies neck from neckBottom; S scarf covers to 1.323 (her) / 1.473 (him).'),
                bones=bones)


if __name__ == '__main__':
    for character in ('her', 'him'):
        path = PUBLIC / character / 'skeleton.json'
        path.parent.mkdir(parents=True, exist_ok=True)
        contract = skeleton(character)
        entries = ',\n'.join(f'    "{name}": {json.dumps(data)}' for name, data in contract.pop('bones').items())
        path.write_text(json.dumps(contract, indent=2)[:-2]+',\n  "bones": {\n'+entries+'\n  }\n}\n', encoding='utf8', newline='\n')
        print(path.name, character, len(json.loads(path.read_text())['bones']), 'joints')
