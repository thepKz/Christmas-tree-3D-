"""blender -b --factory-startup --python-exit-code 1 -P tools/blender/audit.py"""
import csv
import json
import struct
import sys
from collections import Counter
from pathlib import Path
from unittest.mock import patch

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
LANE = ROOT / 'lanes/MO-model'
RAW = ROOT / 'assets-src/MO-model'
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / 'tools/blender' / folder) for folder in ('characters', 'wardrobe')] + [str(LANE)]

from couture import HANDS, outfit
from check_motion import PARTS, pose_trees, surfaces
from face.winter_face import WinterFace
from locks import style
from motion import pose, rotation, smooth
from rig import SIDES, face_height
from tailor import Tailor, mix
from winter import coat, dress, scarf, sleeve


def base(who, low):
    model = Tailor(who, low)
    dress(model)
    style(model)
    face = WinterFace(who, low)
    for label, part in [('Face', face.head), ('eye_over', face.overlay)]:
        part.points = [Vector((east*.001, face_height(model.guide, height*.001), depth*.001))
                       for east, height, depth in part.points]
        model.parts[label] = part
    return model


def sources(who):
    for level in (0, 1):
        yield f'lod{level}', base(who, bool(level))
    for path in sorted((ROOT / 'public/wardrobe').glob(f'{who}-*.glb')):
        name = path.stem.split('-', 1)[1]
        yield name, outfit(who, name)


ZONES = {'UpperArm': 'shoulder', 'LowerArm': 'elbow', 'LowerLeg': 'knee', 'neck': 'neck', 'jaw': 'jaw'}
POSES = [('Arms', 0), ('Squat', 0), ('Sit_Idle', .15), ('Hug', .5), ('Kiss', .42)]
CHECKS = ('holes', 'bad_edges', 'bad_verts', 'doubles', 'zero_area', 'bad_weights', 'nonquads', 'unapplied')
FORMAL = ('lantern', 'snow', 'star')
CAPE = ('Starfall', 'Cape edges', 'Northern star', 'Northern light', 'Moon braid')
PENDANT = ('Lamp', 'Finial', 'Silk tassel', 'Silk thread')
LAMP = ('Lantern hanger', *PENDANT)
SKIRT = ('Coat', 'Placket', 'Fly braid', 'Bound vents', 'Pocket welts', 'Pocket piping', 'Pocket stud',
         'Panel seams', 'Brocade binding', 'Hem piping', 'Stellaria')


def frame(model, clip, time, costume='base'):
    root, bones, morph = pose(model, 'Idle_01' if clip == 'Kiss' else clip, time)
    if clip == 'Kiss':
        bones['spine'] = rotation(6 if model.her else 11)
        bones['head'] = rotation(-17 if model.her else 6, 5, -9 if model.her else 9)
    if costume in FORMAL:
        for side, sign in SIDES:
            joint = side+'UpperArm'
            arm = bones[joint] @ Vector((sign*.5, -.8660254, 0))
            amount = smooth((-arm.y-.6)/.23)
            bones[joint] = rotation(0,0,sign*7*amount) @ bones[joint]
    return root, bones, morph


def contact_sheet(model, stage, costume='base'):
    with patch.dict(PARTS, cape=CAPE, lamp=LAMP, pendant=PENDANT):
        groups = surfaces(model)
    pairs = [(part+'L', part+'R') for part in ('hand', 'cuff', 'boot', 'leg')]
    pairs.extend((limb+side, other) for side in 'LR' for limb in ('hand', 'cuff', 'sleeve')
                 for other in ('coat', 'legL', 'legR', 'head', 'scarf', 'train', 'waves', 'locks', 'fur', 'front')
                 if other in groups)
    pairs.extend((hair, other) for hair in ('waves', 'front', 'locks') if hair in groups
                 for other in ('coat', 'scarf', 'train') if other in groups)
    if costume in FORMAL:
        assert groups['coat'][1] and all(groups['leg'+side][1] for side in 'LR')
        if costume != 'snow':
            assert groups['cape' if costume=='star' else 'lamp'][1]
        if costume == 'lantern':
            pairs.append(('pendant','coat'))
        pairs.extend(('coat', 'leg'+side) for side in 'LR')
        pairs.extend((detail, limb+side) for detail in ('cape', 'lamp') if detail in groups
                     for limb in ('hand', 'cuff', 'sleeve', 'leg', 'boot') for side in 'LR')
    for clip, time in POSES:
        root, bones, morph = frame(model, clip, time, costume if stage == 'after' else 'base')
        trees = pose_trees(model, groups, root, bones, morph)
        hits = {(first, second): len(trees[first].overlap(trees[second])) for first, second in pairs}
        yield dict(stage=stage, who=model.who, lod=int(model.low), costume=costume, pose=clip, pairs=len(pairs),
                   contacts=sum(hits.values()), details=' '.join(f'{left}/{right}:{amount}'
                   for (left, right), amount in hits.items() if amount))


def undress(model):
    cutting = Tailor(model.who, model.low)
    coat(cutting)
    scarf(cutting)
    for side, sign in SIDES:
        sleeve(cutting, side, sign)
    replaced = set(cutting.parts) - HANDS
    return {name:piece for name,piece in model.parts.items() if name not in replaced}


def dress_rehearsal(model, stage, garments):
    remaining = undress(model)
    for costume, garment in garments.items():
        dressed = Tailor(model.who, model.low)
        dressed.parts = {**remaining, **garment.parts}
        for alternate, normal in [('Gauntlet','Cuffs'), ('Ruff','Ermine'), ('Collar','Cable scarf')]:
            if alternate in dressed.parts and normal not in dressed.parts:
                dressed.parts[normal] = dressed.parts[alternate]
        yield from contact_sheet(dressed, stage, costume)


def zones_for(weights, face):
    joints = set.union(*(weights[index] for index in face))
    if len(joints) < 2:
        return []
    return [zone for suffix, zone in ZONES.items() if any(name.endswith(suffix) for name in joints)]


def retopology(part):
    """Pair lip-fan wedges, split even caps and attach odd sleeve tips rigidly to their support."""
    uv = part.corners if hasattr(part, 'corners') else part.loops
    weights = [{key for key, value in row.items() if value > 0} for row in part.weights]
    faces, corners = [], []
    offset = 0
    for face in part.faces:
        size = len(face)
        coords = uv[offset:offset+size]
        offset += size
        if size == 3 and faces and len(faces[-1]) == 3 and faces[-1][1:] == face[::2] and (
                zones_for(weights, face) or zones_for(weights, faces[-1])):
            faces[-1].insert(2, face[1])
            corners.insert(-1, coords[1])
        elif size > 4 and zones_for(weights, face) and size % 2 == 0:
            for start in range(1, size-1, 2):
                faces.append([face[0], *face[start:start+3]])
                corners.extend([coords[0], *coords[start:start+3]])
        else:
            if size > 4 and size % 2 and zones_for(weights, face):
                support = Counter()
                for index in face:
                    support.update(part.weights[index])
                for index in face:
                    part.weights[index] = {support.most_common(1)[0][0]: 1.}
            faces.append(list(face))
            corners.extend(coords)
    assert offset == len(uv)
    part.faces[:] = faces
    uv[:] = corners


def drape(model, costume, label, point, weights):
    def follow(joint, amount):
        return mix('hips', joint, round(255*amount)/255)

    side = 'left' if point.x >= 0 else 'right'
    drop = model.hip-point.y
    leg = side+'UpperLeg'
    tail = 'coat_tail_'+side+'_2'
    if label in CAPE:
        if model.her:
            edge = smooth((abs(point.x)-.15)/.07)*smooth((drop+.32)/.14)*smooth((.05-drop)/.12)
            point.z -= .037*edge
        if drop > 0:
            return follow(tail, .5*smooth(drop/.19))
    elif label in LAMP:
        if label != 'Lantern hanger' or drop > -.07:
            return mix(leg, side+'LowerLeg', .2)
    elif label in SKIRT and (not model.her or costume == 'snow'):
        if -.085 < drop < .102 and point.z > -.04:
            return follow(leg, smooth((drop+.085)/.155))
        if model.her and drop > .23 and point.z < -.05:
            return follow(tail, 1-.34*smooth((drop-.23)/.17)*smooth((-point.z-.05)/.1))
    return weights


def fit(model, costume='base'):
    changes = []
    for label, part in model.parts.items():
        before = [(point.copy(), row.copy()) for point, row in zip(part.points, part.weights)]
        if costume in FORMAL:
            for index, (point, weights) in enumerate(zip(part.points, part.weights)):
                part.weights[index] = drape(model, costume, label, point, weights)
        retopology(part)
        for index, (point, weights) in enumerate(zip(part.points, part.weights)):
            if not model.her and label == 'Fingers':
                for joint in list(weights):
                    if joint.endswith(('MiddleDistal', 'RingDistal', 'LittleDistal')):
                        parent = model.bones[joint]['parent']
                        weights[parent] = weights.get(parent, 0) + weights.pop(joint)
            if model.her and label == 'Sideburns':
                point.z += .028*smooth((1.59-point.y)/.19)
            if model.her and label in ('Waves', 'Silk strands'):
                drop = smooth((1.56-point.y)/.19)
                train = smooth((point.x+.06)/.14)*smooth((1.51-point.y)/.23)
                point.z -= drop*(.037+.095*train+.042*smooth((abs(point.x)-.08)/.095))
                hold = drop*(.97-.19*smooth((1.18-point.y)/.27))
                if hold > 0:
                    part.weights[index] = {max(weights, key=weights.get): 1-hold, 'upperChest': hold}
            original, influences = before[index]
            if point != original or influences != part.weights[index]:
                changes.append([list(original), list(point), part.weights[index]])
    return changes


def transforms(who, source):
    if source.startswith('lod'):
        suffix = '_lod1' if source == 'lod1' else ''
        files = {key: ROOT / f'public/characters/{who}/{key}{suffix}.glb' for key in (who, 'face')}
    else:
        files = {who: ROOT / f'public/wardrobe/{who}-{source}.glb'}
    defaults = dict(translation=[0,0,0], rotation=[0,0,0,1], scale=[1,1,1],
                    matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
    result = {}
    for key, path in files.items():
        with path.open('rb') as handle:
            handle.seek(12)
            size, kind = struct.unpack('<I4s', handle.read(8))
            assert kind == b'JSON'
            nodes = json.loads(handle.read(size))['nodes']
        meshes = [node for node in nodes if 'mesh' in node]
        assert meshes
        result[key] = sum(any(node.get(field, rest) != rest for field, rest in defaults.items()) for node in meshes)
    return result


def inspect(label, part, bones):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(part.points, [], part.faces)
    mesh.update()
    cage = bmesh.new()
    cage.from_mesh(mesh)
    if label in ('Face', 'eye_over'):
        bmesh.ops.recalc_face_normals(cage, faces=list(cage.faces))
    weights = [{name for name, value in row.items() if value > 0} for row in part.weights]
    zones, poles = Counter(), Counter()
    for polygon in cage.faces:
        for zone in zones_for(weights, [vertex.index for vertex in polygon.verts]):
            zones[zone] += 1
            if len(polygon.verts) != 4:
                poles[zone] += 1
    row = dict(part=label, vertices=len(cage.verts), tris=sum(len(face.verts)-2 for face in cage.faces),
               quads=sum(len(face.verts)==4 for face in cage.faces),
               holes=sum(edge.is_boundary for edge in cage.edges),
               bad_edges=sum(not edge.is_manifold or not edge.is_contiguous for edge in cage.edges),
               bad_verts=sum(not vertex.is_manifold for vertex in cage.verts),
               doubles=len(bmesh.ops.find_doubles(cage, verts=list(cage.verts), dist=1e-7)['targetmap']),
               zero_area=sum(polygon.calc_area() <= 1e-14 for polygon in cage.faces),
               bad_weights=sum(abs(sum(row.values())-1)>1e-5 or min(row.values(), default=-1)<0 or
                               not set(row).issubset(bones) or len(row)>4 for row in part.weights),
               joints=len(set.union(*weights)), max_weights=max(map(len, weights)),
               bends=' '.join(f'{key}:{count}' for key, count in sorted(zones.items())),
               nonquads=' '.join(f'{key}:{count}' for key, count in sorted(poles.items())))
    cage.free()
    bpy.data.meshes.remove(mesh)
    return row


def write_table(path, rows):
    with path.open('w', newline='', encoding='utf8') as handle:
        writer = csv.DictWriter(handle, fieldnames=rows[0], lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def audit():
    RAW.mkdir(parents=True, exist_ok=True)
    rows, contacts, changes = {'before': [], 'after': []}, [], {}
    for who in ('her', 'him'):
        models = dict(sources(who))
        garments = {name:model for name,model in models.items() if not name.startswith('lod')}
        for stage, report in rows.items():
            for name, model in models.items():
                if stage == 'after':
                    changes[f'{who}-{name}'] = fit(model, name)
                status = transforms(who, name)
                objects = [dict(who=who, source=name, unapplied=status['face' if label in ('Face','eye_over') else who],
                                **inspect(label, part, model.bones))
                           for label, part in model.parts.items()]
                report.extend(objects)
                if stage == 'after':
                    print(who, name, len(objects), 'objects', sum(item['tris'] for item in objects), 'tris', flush=True)
            for model in (models['lod0'], models['lod1']):
                contacts.extend(contact_sheet(model, stage))
                contacts.extend(dress_rehearsal(model, stage, garments))
    (RAW / 'fit.json').write_text(json.dumps(changes, separators=(',', ':')))
    write_table(LANE / 'contacts.csv', contacts)
    for stage, report in rows.items():
        write_table(LANE / f'{stage}.csv', report)
        failures = [row for row in report if any(row[key] for key in CHECKS)]
        print(stage, len(report), 'objects,', len(failures), 'failed,', sum(row['contacts'] for row in contacts
              if row['stage'] == stage), 'contacts', flush=True)
    assert not failures, failures[:2]
    assert not any(row['contacts'] for row in contacts if row['stage'] == 'after')


if __name__ == '__main__':
    audit()
