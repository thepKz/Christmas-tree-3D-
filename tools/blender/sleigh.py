"""Moon transit. Staggered hoof beats and negative space between the four antler crowns."""
from math import sin, pi
from mathutils import Matrix, Vector

from model import Batch, material, rect, tint
from workshop import GOLD, cord, lathe, oval, pose, star


NIGHT = (.009,.006,.016)
PITCH = (.026,.009,.014)
OXBLOOD = (.164,.006,.012)
BRASS = tint(GOLD,.18)
FUR = (.19,.138,.118)


def reindeer(body, index):
    animal = body.frame
    oval(body, (0,0,0), (.395,.147,.175), PITCH, 8, 5)
    oval(body, (-.272,0,.009), (.184,.148,.172), PITCH, 7, 4)
    cord(body, [(.218,0,-.023),(.326,0,.066),(.372,0,.209),(.433,0,.328)],
         [.127,.151,.104,.089], PITCH, 7)
    cord(body, [(-.353,0,.062),(-.472,0,.115),(-.542,0,.204)], [.069,.061,.005], FUR, 6)
    cord(body, [(.341,0,.114),(.357,0,.17)], .136, OXBLOOD, 10)
    oval(body, (.47,0,.085), (.036,.036,.051), BRASS, 6, 4)
    oval(body, (.474,0,.341), (.141,.109,.111), PITCH, 8, 5)
    body.beam((.514,0,.339),(.656,0,.308), .086, PITCH, 8, .057)
    oval(body, (.663,0,.313), (.036,.066,.046), OXBLOOD if index == 3 else NIGHT, 7, 4)
    for side in (-1,1):
        body.beam((.409,.056*side,.362),(.266,.167*side,.45), .058, PITCH, 7, .007)
        oval(body, (.519,.095*side,.368), (.017,.013,.02), BRASS, 6, 4)
        body.frame = animal @ pose((.439,.061*side,.412), side*.25, 'Z')
        crown = [(0,0,0),(-.044,side*.068,.095),(-.165,side*.108,.152),
                 (-.268,side*.127,.231),(-.345,side*.122,.354)]
        cord(body, crown, [.031,.025,.02,.015,.004], PITCH, 5)
        for point in range(1,4):
            root = Vector(crown[point])
            cord(body, [root,root+Vector((.006,side*.031,.087)),
                        root+Vector((.084,side*.066,.163-.012*point))], [.021,.014,.003], PITCH, 4)
        body.frame = animal
        reach = side * (1 if index%2 else -1)
        front = [(.255,0),(.32,-.104),(.488,-.15),(.63,-.102),(.7,-.145)] if reach == 1 else [
                 (.21,0),(.255,-.125),(.369,-.235),(.31,-.398),(.352,-.468)]
        back = [(-.26,0),(-.317,-.114),(-.5,-.236),(-.677,-.22),(-.742,-.272)] if reach < 0 else [
                (-.247,0),(-.191,-.126),(-.331,-.28),(-.44,-.39),(-.499,-.414)]
        for points in (front, back):
            joints = [(offset,side*(.067+step*.016),level) for step,(offset,level) in enumerate(points)]
            cord(body, joints, [.089,.072,.039,.022,.031], PITCH, 5)
            body.beam(joints[-2],joints[-1],.025,NIGHT,5,.042)


def runners(body):
    body.block((-.034,0,.295),(1.55,.765,.12),NIGHT)
    outline = [(-.96,.934),(-.787,.858),(-.587,.669),(-.368,.602),(.277,.599),
               (.433,.614),(.563,.785),(.756,.805),(.878,.731),(.834,.572),(.688,.307),
               (.53,.266),(-.583,.263),(-.714,.334),(-.816,.632)]
    for side in [-1,1]:
        edges = []
        for depth in [.355,.406]:
            edges.append([body.point((offset,depth*side,level)) for offset,level in outline])
        for index, vertex in enumerate(edges[0]):
            body.face([edges[0][index-1],vertex,edges[1][index],edges[1][index-1]][::side], OXBLOOD)
        for layer, ring in enumerate(edges):
            order = side if layer else -side
            uv = [(.024+.51*(offset+.96),.503+.48*(level-.27)/.65) for offset,level in outline]
            body.face(ring[::order], tint(OXBLOOD,2.), uv[::order])
        depth = side*.396
        cord(body, [(offset,depth,level) for offset,level in outline[:11]], .038, BRASS, 8)
        runner = [(-1.03,.151),(-.98,.065),(-.824,.023),(.712,.023),(.919,.046),(1.053,.129),
                  (1.101,.244),(1.071,.333),(.991,.382),(.914,.352),(.908,.286),(.951,.26)]
        cord(body, [(offset,depth,level) for offset,level in runner], .029, BRASS, 8)
        for offset in [-.526,.473]:
            cord(body, [(offset-.123,depth,.05),(offset,depth,.086),(offset+.066,depth,.237),
                        (offset+.126,depth,.277)], .034, BRASS, 6)
            star(body, (offset,.409*side,.468), .118, BRASS)
        for offset in [-.264,0,.234]:
            star(body, (offset,.41*side,.46), .071, BRASS)
    body.block((-.69,0,.48),(.104,.73,.35), OXBLOOD)
    body.block((.685,0,.524),(.112,.72,.459), OXBLOOD)
    body.beam((.685,-.413,.783),(.685,.413,.783),.043,BRASS)
    body.beam((-.898,-.413,.884),(-.898,.413,.884),.039,BRASS)


def driver(body):
    oval(body, (-.56,0,.837), (.391,.358,.438), (.062,.018,.014), 12, 8)
    lathe(body, (-.56,0,0), [(1.19,.135),(1.266,.073),(1.352,.165)], PITCH, 9)
    body.beam((-.56,0,1.234),(-.56,0,1.275),.094,BRASS,10)
    for offset, level in [(-.78,1.185),(-.317,1.238)]:
        body.frame = pose((offset,.02,level), .17 if offset > -.5 else -.29, 'Y')
        body.block((0,0,0),(.213,.225,.246), (.18,.17,.21), rect(.503,.05,.677,.399))
        body.block((0,0,0),(.219,.05,.251), BRASS)
        body.block((0,0,0),(.034,.236,.253), BRASS)
        for side in [-1,1]:
            cord(body, [(0,0,.126),(.073*side,0,.197),(.09*side,0,.143),(0,0,.13)], .012, BRASS, 5)
        body.frame = Matrix.Identity(4)
    oval(body, (.129,0,.845),(.339,.318,.41),OXBLOOD,14,8)
    lathe(body, (.127,0,0), [(.754,.328),(.836,.345)], NIGHT)
    oval(body, (.159,0,1.314), (.201,.206,.204), (.124,.062,.04))
    oval(body, (.353,0,1.309), (.068,.067,.058), OXBLOOD, 8, 5)
    cord(body, [(.282,0,1.263),(.329,0,1.156),(.374,0,1.094),(.495,0,1.117)],
         [.137,.152,.094,.014], FUR, 9)
    for side in [-1,1]:
        oval(body, (.297,.154*side,1.352), (.021,.019,.026),NIGHT,6,4)
        cord(body, [(.07,.181*side,1.061),(.244,.32*side,.924),(.496,.302*side,1.024)],
             [.127,.12,.084], OXBLOOD, 9)
        body.beam((.44,.31*side,1.),(.492,.306*side,1.024),.097,FUR,9)
        oval(body, (.545,.299*side,1.046), (.084,.072,.079), NIGHT, 8, 5)
    cord(body, [(.115,0,1.43),(.107,0,1.527),(.043,0,1.648),(-.096,0,1.68),(-.209,0,1.581)],
         [.218,.185,.132,.076,.012],OXBLOOD,12)
    oval(body, (-.21,0,1.563), (.072,.069,.08),FUR,8,5)
    lathe(body, (.123,0,0), [(1.387,.218),(1.408,.234),(1.465,.229),(1.485,.203)],FUR,16)


def build():
    body = Batch(material('midnight_carving', 'carols', .426, .13))
    runners(body)
    driver(body)
    lead = [(.55,.298,1.046)]
    for index, (offset,level,tilt) in enumerate([(1.965,.889,-.083),(3.602,1.108,-.16),
                                               (5.29,1.168,.056),(6.927,1.359,-.128)]):
        body.frame = pose((offset,0,level), tilt, 'Y')
        reindeer(body, index)
        lead.append(body.frame @ Vector((.346,.143,.134)))
    body.frame = Matrix.Identity(4)
    for side in (-1,1):
        path = []
        for first,last in zip(lead,lead[1:]):
            for step in range(6):
                point = Vector(first).lerp(last, step/6)
                point.z -= .165*sin(pi*step/6)
                point.y *= side
                path.append(point)
        end = lead[-1]
        cord(body, path+[(end.x,end.y*side,end.z)], .012, NIGHT, 4)
    return [body.finish()]
