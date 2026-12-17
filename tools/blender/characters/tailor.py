"""Closed quad sweeps, garment patterns and skinning in interchange space."""
from math import pi, sin, cos, tau, dist
from collections import defaultdict
from mathutils import Vector
from rig import skeleton

CLOTH, LEATHER, GOLD, SKIN, HAIR, FACE, GEM, KNIT = range(8)
BRASS = 'f8c772'
HONEY = 'af643d'
PEARL = 'ffefd1'
ROSE = '9f2547'
PLUM = '501832'
INK = '19172a'
SEA = '47ded2'
RIGHT = (1,0,0)
UP = (0,1,0)
FRONT = (0,0,1)


def clamp(value):
    return min(1., max(0., value))


def mix(first, second, factor):
    if factor <= 0 or first == second:
        return {first: 1.}
    if factor >= 1:
        return {second: 1.}
    return {first: 1.-factor, second: factor}


def blend(at, keys):
    for (start, first), (end, second) in zip(keys, keys[1:]):
        if at < end:
            return mix(first, second, (at-start)/(end-start))
    return {keys[-1][1]: 1.}


def linear(hexcode):
    return tuple(((int(hexcode[index:index+2],16)/255+.055)/1.055)**2.4 for index in (0,2,4))


class Piece:
    def __init__(self):
        self.points, self.faces, self.loops = [], [], []
        self.weights, self.tint, self.surface = [], [], []
        self.hair_normals = []

    @property
    def count(self):
        return sum(len(face)-2 for face in self.faces)


class Tailor:
    def __init__(self, who, low):
        self.parts = defaultdict(Piece)
        self.who, self.low = who, low
        contract = skeleton(who)
        self.bones = contract['bones']
        self.guide = contract['faceGuide']
        self.her = who == 'her'
        self.lift = self.bones['leftUpperArm']['head'][1]-1.247
        self.hip = self.bones['hips']['head'][1]
        self.span = self.bones['leftUpperArm']['head'][0]
        self.elbow = dist(self.bones['leftUpperArm']['head'], self.bones['leftLowerArm']['head'])
        self.wrist = self.elbow + dist(self.bones['leftLowerArm']['head'], self.bones['leftHand']['head'])
        self.jacket = 'fff0d9' if self.her else '293f63'
        self.trim = PLUM if self.her else '192338'
        self.boot = '74233e' if self.her else '653627'

    def sweep(self, label, bone, tint, kind, rows, sides, *, axis=RIGHT, along=None,
              shape=None, uv=(0,0,1,1), tile=None, ink=1.):
        part = self.parts[label]
        count = sides[int(self.low)] if isinstance(sides, tuple) else sides
        first = len(part.points)
        centers = [Vector(row[:3]) for row in rows]
        distances = [0.]
        for previous, current in zip(centers, centers[1:]):
            distances.append(distances[-1]+(current-previous).length)
        tile = {CLOTH:0, KNIT:1, HAIR:2}.get(kind,3) if tile is None else tile
        color = linear(tint)
        def mapped(horizontal, vertical):
            return ((tile%2)*.5+(.01+.48*(uv[0]+uv[2]*horizontal)),
                    (tile//2)*.5+(.01+.48*(uv[1]+uv[3]*vertical)))
        for index, row in enumerate(rows):
            center = centers[index]
            tangent = Vector(along) if along else centers[min(index+1,len(rows)-1)]-centers[max(0,index-1)]
            tangent.normalize()
            depth = tangent.cross(Vector(axis)).normalized()
            width = depth.cross(tangent)
            assert width.length > .9, (label, row, axis)
            progress = distances[index]/distances[-1]
            for step in range(count):
                theta = tau*step/count-pi
                offset = width*(row[3]*sin(theta))+depth*(row[4]*cos(theta))
                point = center+offset
                if shape:
                    point = Vector(shape(point, theta, progress, index))
                if bone in (self.torso, self.skirt):
                    if self.her:
                        cinch = clamp(1-abs(point.y-self.hip-.13)/.137)
                        point.x *= 1-.105*cinch
                        point.z *= 1-.055*cinch
                    else:
                        point.x *= 1+.062*clamp((point.y-self.hip-.17)/.221)
                weights = bone(point,progress) if callable(bone) else {bone:1.}
                shade = row[5] if len(row)>5 else 1.
                part.points.append(point)
                part.tint.append(tuple(min(1.,value*shade) for value in color))
                part.surface.append((kind,ink))
                part.weights.append(weights)
        for index in range(len(rows)-1):
            vertical, after = distances[index]/distances[-1], distances[index+1]/distances[-1]
            for step in range(count):
                start = first+index*count+step
                end = first+index*count+(step+1)%count
                part.faces.append((start,start+count,end+count,end))
                part.loops.extend((mapped(step/count,vertical),mapped(step/count,after),
                                   mapped((step+1)/count,after),mapped((step+1)/count,vertical)))
        for level in (0, len(rows)-1):
            order = list(range(count)) if not level else list(reversed(range(count)))
            part.faces.append(tuple(first+level*count+step for step in order))
            part.loops.extend(mapped(.5+.21*sin(tau*step/count),.4+.21*cos(tau*step/count)) for step in order)

    def cord(self, label, bone, tint, points, radius, sides=(6,4), kind=GOLD, **options):
        tangent = (Vector(points[1])-Vector(points[0])).normalized()
        axis = min((RIGHT,UP,FRONT),key=lambda direction:abs(tangent.dot(Vector(direction))))
        self.sweep(label,bone,tint,kind,[(*point,radius,radius) for point in points],sides,axis=axis,ink=.34,**options)

    def stud(self, label, bone, tint, point, radius, kind=GOLD, sides=(10,6), depth=None, **options):
        east, height, front = point
        deep = depth or radius*.63
        bands = [(-.6,.72),(.32,1.),(1.,.52)] if self.low else [(-.6,.72),(-.16,1.),(.45,.98),(.89,.69),(1.,.41)]
        self.sweep(label,bone,tint,kind,[(east,height,front+deep*level,radius*scale,radius*scale) for level,scale in bands],
                   sides,ink=.45,**options)

    def star(self, label, bone, point, radius, tint=BRASS, kind=GOLD):
        def facets(current,theta,progress,index):
            factor = .38 if round(theta*5/pi)%2 else 1.
            return Vector(point)+(current-Vector(point))*factor
        self.stud(label,bone,tint,point,radius,kind,10,depth=.22*radius,shape=facets)

    def torso(self, point, progress):
        return blend(point.y, [(self.hip,'hips'),(self.hip+.113,'spine'),(1.11+self.lift,'chest'),
                               (1.225+self.lift,'upperChest')])

    def skirt(self, point, progress):
        if point.y>=self.hip:
            return self.torso(point,progress)
        side = 'left' if point.x>=0 else 'right'
        drop = self.hip-point.y
        if drop>.105 and -.14 < point.z < .024 and abs(point.x)>.07:
            return mix('coat_tail_'+side+'_1',side+'UpperLeg',(point.z+.14)/.164)
        if point.z<-.075:
            return blend(self.hip-point.y, [(0,'hips'),(.09,'coat_tail_'+side+'_1'),(.19,'coat_tail_'+side+'_2')])
        spread = clamp(abs(point.x)/.07)
        follow = clamp((self.hip-point.y)/.1)
        if spread < 1 and follow >= 1:
            return mix('rightUpperLeg','leftUpperLeg',.5+point.x/.14)
        return mix('hips',side+'UpperLeg',follow)

    def arm(self, sign, length, depth=0, offset=0):
        return (sign*(self.span+.5*length+.8660254*offset), 1.247+self.lift-.8660254*length+.5*offset,depth)
