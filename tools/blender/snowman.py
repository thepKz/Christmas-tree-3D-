"""A slightly tipsy top hat and a visitor on a hazel twig."""
from math import cos, pi, sin, sqrt, tau
from random import Random

from mathutils import Matrix, Vector

from model import Batch, WHITE, material, rect, tint
from workshop import CREAM, GOLD, INK, JADE, SCARLET, cord, lathe, oval, pose, star


CINNAMON = (.172, .063, .027)
CARROT = (1., .207, .017)


def snowballs(snow):
    rng = Random(24)
    for level, width, height, sides, rows in [(.334,.405,.395,30,14), (.805,.317,.34,28,13),
                                              (1.231,.277,.266,36,18)]:
        start = len(snow.points)
        oval(snow, (0,0,level), (width,width,height), WHITE, sides, rows, (0,0,2.,1.))
        for point in snow.points[start:]:
            normal = (point-Vector((0,0,level))).normalized()
            point += normal * (rng.uniform(-.002,.002)+.003*sin(point.x*17+point.y*10))
            point.z = max(0, point.z)
    for index in range(14):
        angle = tau*index/14
        radius = rng.uniform(.047,.092)
        oval(snow, (.238*cos(angle),.238*sin(angle),.039), (radius,radius,.044), WHITE, 6, 4)


def face(trim):
    coal = (.007,.005,.012)
    for side in (-1,1):
        trim.frame = pose((0,0,1.231), side*.355)
        oval(trim, (0,-.267,.048), (.033,.024,.04), coal, 12, 7)
        oval(trim, (-.009,-.289,.061), (.007,.005,.008), WHITE, 6, 4)
        trim.frame = pose((0,0,1.231), side*.62)
        oval(trim, (0,-.271,-.022), (.045,.013,.025), (1.,.38,.306), 12, 5)
    trim.frame = Matrix.Identity(4)
    for index in range(-3,4):
        offset, level = index*.041, -.096+index**2*.0055
        depth = sqrt(.277**2-offset**2-level**2)
        oval(trim, (offset,-depth,1.231+level), (.012,.012,.014), coal, 8, 5)
    trim.frame = pose((0,-.253,1.234), -.217) @ Matrix.Rotation(pi/2+.064,4,'X')
    lathe(trim, (0,0,0), [(0,.041),(.024,.048),(.058,.044),(.125,.023),(.177,.014),(.199,.004)], CARROT, 14)
    for level, radius in [(.036,.0465),(.077,.039),(.118,.026),(.139,.021)]:
        trim.beam((0,0,level), (0,0,level+.004), radius, tint(CARROT,.68), 13, radius-.001)
    trim.frame = Matrix.Identity(4)
    for depth, level in [(.282,.937),(.315,.798),(.29,.666),(.374,.487)]:
        oval(trim, (0,-depth,level), (.035,.024,.036), INK, 9, 6)
        for side in [-1,1]:
            oval(trim, (.01*side,-depth-.022,level), (.004,.003,.006), GOLD, 6, 4)


def scarf(yarn):
    yarn.frame = pose((0,0,1.058), -.058, 'Y')
    lathe(yarn, (0,0,0), [(-.077,.232),(-.07,.254),(-.055,.263),(0,.265),(.043,.256),
                           (.059,.24),(.062,.193)], WHITE, 48, uv=(0,.51,3.,.996))
    for level, radius in [(-.066,.255), (.045,.253)]:
        lathe(yarn, (0,0,level), [(0,radius),(.005,radius+.005),(.01,radius)], (.302,.009,.024), 48, closed=True)
    yarn.frame = Matrix.Identity(4)
    for side in (-1,1):
        rows = [(.144,-.196,1.09), (.16,-.201,1.03), (.187,-.22,.96), (.209,-.244,.851),
                (.259,-.202,.74), (.331,-.197,.658), (.407,-.213,.625)]
        if side == 1:
            rows = [(.139,-.209,1.1), (.151,-.248,1.03), (.141,-.273,.957), (.124,-.318,.86),
                    (.105,-.321,.785), (.096,-.289,.694), (.117,-.317,.613), (.169,-.354,.528)]
        rings = []
        for index, center in enumerate(rows):
            across = Vector((.057,.018+.015*cos(index*.52),.011*sin(index*.9)))
            border = [(-1,0),(-.95,.011),(0,.016),(.95,.011),(1,0),(.92,-.012),(0,-.016),(-.92,-.012)]
            rings.append([yarn.point(Vector(center) + across*width + Vector((0,back,0))) for width,back in border])
        yarn.face(rings[0][::-1], SCARLET)
        yarn.face(rings[-1], SCARLET)
        for index, (first,last) in enumerate(zip(rings,rings[1:])):
            for edge in range(8):
                nxt = (edge+1)%8
                left = .09 * edge
                top = .994 - .48*index/(len(rows)-1)
                patch = rect(left, top-.48/(len(rows)-1), left+.09, top)
                yarn.face([first[edge], first[nxt], last[nxt], last[edge]], WHITE, patch[::-1], True)
        for index in range(9):
            start = Vector(rows[-1])+across*(index/4-1)
            end = start + Vector((.023,.008*sin(index),-.052-.014*cos(index*3.)))
            shade = CREAM if index in (1,7) else SCARLET
            cord(yarn, [start, start.lerp(end,.25)+Vector((0,-.004,0)), end], [.005,.008,.003], shade, 6)
    oval(yarn, (.148,-.223,1.043), (.078,.076,.068), WHITE, 14, 8, (.09,.56,.41,.937))


def topper(trim):
    trim.frame = pose((0,0,1.418), .145, 'Y') @ Matrix.Rotation(-.046,4,'X')
    lathe(trim, (0,0,0), [(-.023,.3),(-.019,.329),(-.003,.333),(.006,.302)], INK, 40)
    lathe(trim, (0,0,0), [(.001,.21),(.055,.204),(.179,.219),(.24,.233),(.247,.225)], INK, 36)
    lathe(trim, (0,0,0), [(.007,.214),(.046,.21),(.084,.213)], WHITE, 40, uv=(0,.075,.56,.448))
    for level, radius in [(.006,.216),(.082,.216),(.235,.234),(-.011,.334)]:
        lathe(trim, (0,0,level), [(0,radius-.004),(.003,radius),(.007,radius-.002)], GOLD, 28, closed=True)
    root = Vector((-.118,-.182,.053))
    for angle in [-1.06,-.45,.28]:
        axis = Vector((sin(angle),-.22,cos(angle)))
        edge = Vector((cos(angle),.02,-sin(angle)))
        tip = root+axis*.143
        cord(trim, [root,tip], [.004,.001], (.51,.49,.064), 5)
        for side in (-1,1):
            outline = [root] + [root+axis*(.016*step)+edge*(.024-.011*cos(pi*step))*side
                                for step in range(1,8)] + [tip]
            center = trim.point(root+axis*.064+edge*.01*side+Vector((0,-.014,0)))
            back = trim.point(root+axis*.064+edge*.01*side+Vector((0,.005,0)))
            rim = [trim.point(point) for point in outline]
            for index, point in enumerate(rim):
                edge_pair = [point, rim[index-1]][::side]
                trim.face([center]+edge_pair, JADE)
                trim.face([back]+edge_pair[::-1], JADE)
    for offset, lift in [(-.021,.002),(.009,.034),(.024,-.006)]:
        oval(trim, root+Vector((offset,-.018,lift)), (.026,.025,.026), SCARLET, 10, 6)
    star(trim, (.044,-.213,.046), .034)
    trim.frame = Matrix.Identity(4)


def branches(trim):
    for side in [-1,1]:
        trim.frame = pose((0,0,0), .09 if side > 0 else pi-.07)
        lift = .135 if side > 0 else 0
        wrist = (.561,.006,1+lift)
        cord(trim, [(.23,0,.809),(.35,-.006,.872),(.413,.004,.919),(.484,.01,.92+lift*.41),wrist,
                    (.698,.018,1.014+lift*1.34)], [.034,.031,.026,.021,.016,.008], CINNAMON, 8)
        cord(trim, [wrist,(.582,.006,1.09+lift),(.621,.008,1.135+lift)], [.016,.012,.006], CINNAMON, 7)
        cord(trim, [wrist,(.624,-.013,.952+lift),(.661,-.027,.938+lift)], [.012,.01,.006], CINNAMON, 7)
        for offset, height in [(.35,.873),(.409,.917)]:
            oval(trim, (offset,0,height), (.029,.029,.031), (.24,.11,.051), 8, 5)
    trim.frame = Matrix.Identity(4)
    trim.beam((-.49,.026,.924), (-.49,.026,1.01), .006, INK, 6)
    trim.beam((-.443,.026,.925), (-.443,.026,1.01), .006, INK, 6)
    oval(trim, (-.47,.028,1.033), (.082,.057,.07), CINNAMON, 12, 7)
    oval(trim, (-.441,-.002,1.028), (.067,.041,.06), (.868,.105,.024), 12, 7)
    oval(trim, (-.428,.017,1.09), (.052,.047,.052), CINNAMON, 12, 7)
    oval(trim, (-.405,-.022,1.095), (.011,.01,.011), INK, 8, 5)
    oval(trim, (-.507,-.019,1.044), (.047,.017,.03), (.052,.027,.019), 10, 5)
    trim.beam((-.389,.017,1.083), (-.344,.009,1.076), .017, GOLD, 7,.002)
    trim.beam((-.517,.03,1.034), (-.59,.03,1.081), .024, INK, 7,.007)


def build():
    snow = Batch(material('sugar_snow', 'ice', .78))
    trim = Batch(material('holly_and_coal', 'stitches', .42, .1))
    yarn = Batch(material('cranberry_knit', 'stitches', .94))
    snowballs(snow)
    face(trim)
    scarf(yarn)
    topper(trim)
    branches(trim)
    return [snow.finish(), trim.finish(), yarn.finish()]
