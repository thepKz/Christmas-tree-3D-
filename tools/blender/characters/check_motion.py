"""Headless Blender regression check for unintended contact during baked clips."""
import sys
from collections import defaultdict
from pathlib import Path
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).parent))
sys.dont_write_bytecode = True
from face.winter_face import WinterFace
from locks import style
from rig import face_height
from motion import DURATION, KEYS, corrective, sample
from tailor import Tailor
from winter import dress

PARTS = {
    'hand': ('Gloves','Fingers','Thumb','Glove embroidery'),
    'cuff': ('Cuffs','Cuff braid','Cuff stud','Cuff belt'),
    'sleeve': ('Sleeves',), 'leg': ('Tights','Trousers'), 'boot': ('Boots','Stacked soles','Boot collars'),
    'coat': ('Coat','Binding','Hem braid','Buds','Scallops','Welt pockets','Pocket fasteners','Welt piping'),
    'fur': ('Ermine','Tufts'), 'scarf': ('Cable scarf',), 'train': ('Scarf train','Tassels'),
    'front': ('Front lengths',), 'locks': ('Sideburns',), 'waves': ('Waves','Silk strands'),
}


def surfaces(model):
    groups = defaultdict(lambda: ([],[]))
    for group,labels in PARTS.items():
        bilateral = group in ('hand','cuff','sleeve','leg','boot')
        for label in labels:
            if label not in model.parts:
                continue
            part = model.parts[label]
            for sign,suffix in ([(1,'L'),(-1,'R')] if bilateral else [(0,'')]):
                points,faces = groups[group+suffix]
                index = {}
                for number,(point,weights) in enumerate(zip(part.points,part.weights)):
                    if point.x*sign < 0:
                        continue
                    if group=='sleeve' and point.y > model.bones['leftLowerArm']['head'][1]:
                        continue
                    index[number] = len(points)
                    deltas = [corrective(label,point,key,model) for key in KEYS]
                    offsets = [(slot,delta) for slot,delta in enumerate(deltas) if delta.length]
                    points.append((point,list(weights.items()),offsets))
                faces.extend(tuple(index[key] for key in face) for face in part.faces if all(key in index for key in face))
    head = WinterFace(model.who,model.low).head
    groups['head'] = ([(Vector((east*.001,face_height(model.guide,level*.001),depth*.001)),list(weights.items()),[])
                       for (east,level,depth),weights in zip(head.points,head.weights)],head.faces)
    return groups


def pose_trees(model,groups,root,bones,morph):
    matrices = {None:Matrix.Translation(root-Vector((0,model.hip,0)))}
    for joint,data in model.bones.items():
        matrix = matrices[data['parent']]
        if joint in bones:
            pivot = Vector(data['head'])
            matrix = matrix @ Matrix.Translation(pivot) @ bones[joint].to_matrix().to_4x4() @ Matrix.Translation(-pivot)
        matrices[joint] = matrix

    def deform(point,weights,offsets):
        for slot,delta in offsets:
            point = point+delta*morph[slot]
        first,amount = weights[0]
        start = matrices[first] @ point
        if len(weights)==1:
            return start
        return start.lerp(matrices[weights[1][0]] @ point,1-amount)

    return {key:BVHTree.FromPolygons([deform(*point) for point in points],faces)
            for key,(points,faces) in groups.items()}


def check(who,low):
    model = Tailor(who,low)
    dress(model)
    style(model)
    groups = surfaces(model)
    pairs = [(part+'L',part+'R') for part in ('hand','boot','leg','cuff')]
    pairs.extend((part+side,other) for side in 'LR' for part in ('hand','cuff','sleeve')
                 for other in ('coat','legL','legR','head','scarf','train','waves','locks','fur','front') if other in groups)
    frames = 0
    assert len(pairs)==(64 if model.her else 46)
    for clip in DURATION:
        for frame,pose in enumerate(sample(model,clip)):
            frames += 1
            trees = pose_trees(model,groups,*pose)
            for first,second in pairs:
                assert not trees[first].overlap(trees[second]), (who,low,clip,frame,first,second)
    print(who,'LOD1' if low else 'full',len(DURATION),'clips',frames,'samples x',len(pairs),'pairs: clear',flush=True)


if __name__=='__main__':
    for character in ('her','him'):
        for lod in (False,True):
            check(character,lod)
