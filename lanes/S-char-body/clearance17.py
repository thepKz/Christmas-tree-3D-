"""Triangle contacts on unmodified in-game bodies and after MO-model fitting."""
import sys
from collections import defaultdict
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools/blender'))
from audit import POSES, base, fit, frame, surfaces, pose_trees
from motion import DURATION


clips = ('Idle_01','Walk_Forward','Run_Forward','Jump_Start','Jump_Air','Jump_Land','Hug')
poses = POSES+[(clip,phase*DURATION[clip]) for clip in clips for phase in (0,.25,.5,.75)]


def check(model):
    contacts = defaultdict(set)
    labels = ['Waves','Silk strands'] if model.her else ['Crest','Nape','Parting']
    face_locks = ['Fringe','Sideburns','Wisps','Details']
    if model.her:
        face_locks.append('Waves')
    labels += [name for name in face_locks if name not in labels]
    eye = model.guide['eyeLine']
    groups = surfaces(model)
    clothing = [name for name in ('scarf','train','coat','fur') if name in groups]
    test = {name:groups[name] for name in clothing+['head']}
    for label in labels:
        part = model.parts[label]
        test[label] = ([(point,list(weights.items()),[]) for point,weights in zip(part.points,part.weights)],part.faces)
    for clip,time in poses:
        trees = pose_trees(model,test,*frame(model,clip,time))
        for label in labels:
            part = model.parts[label]
            for name in clothing+(['head'] if label in face_locks else []):
                for contact,_ in trees[label].overlap(trees[name]):
                    face = part.faces[contact]
                    height = sum(part.points[index].y-eye for index in face)/len(face)
                    if name=='head' and height>.041:
                        continue
                    contacts[label,round(255*part.tint[face[0]][0]),name,clip].add(round(height*1000))
    return contacts


failures = 0
for role in ('her','him'):
    for low in (False,True):
        model = base(role,low)
        for stage in ('raw','fitted'):
            if stage=='fitted':
                fit(model)
            contacts = check(model)
            failures += len(contacts)
            print(role,'LOD'+str(int(low)),stage,len(poses),'poses:',len(contacts),'contact groups')
            for key,levels in contacts.items():
                print(*key,min(levels),max(levels),'mm relative to eye')
assert not failures, failures
