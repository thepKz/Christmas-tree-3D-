"""A winter chalet seen from the clearing. Front of the porch faces glTF +Z."""
from math import atan, cos, pi, sin, tau
from random import Random

from mathutils import Matrix, Vector

from model import Batch, WHITE, material, rect, tint

SNOW = (.78,.865,.97)
CREAM = (1.,.76,.46)
DARK = (.152,.083,.047)
BARK = (.35,.25,.20)
BRASS = (.75,.39,.089)
IRON = (.049,.043,.034)
CEDAR = rect(.01,.53,.99,.94)
BOARD = rect(.02,.59,.94,.72)
VERTICAL = BOARD[1:] + BOARD[:1]
MASONRY = rect(.502,.099,.996,.49)
PANE = rect(.01,.01,.99,.99)


def walls(wood, rng):
    wood.block((0,0,.16),(5.95,4.28,.32), BARK, MASONRY)
    wood.block((0,0,1.55),(5.66,4.02,2.59), DARK, CEDAR)
    for tier in range(24):
        height = .405 + tier * .205
        half = 3.074 + rng.uniform(-.045,.045) if tier < 14 else (5.37 - height) / .82
        if half <= 0:
            break
        for sign in (-1,1):
            shade = tint(CREAM, rng.uniform(.64,.95))
            if tier > 13:
                shade = tint(shade,.76)
            wood.beam((-half,sign*2.02,height), (half,sign*2.02,height), .126, shade, 10,
                      wood=rng.uniform(.51,.756))
            if tier < 13:
                wood.beam((2.84*sign,-2.29,height+.102), (2.84*sign,2.29,height+.102), .123,
                          shade, 10, wood=rng.uniform(.51,.749))


def window(wood, glow, center, angle, width, height, shutters=False):
    wood.frame = glow.frame = Matrix.Translation(center) @ Matrix.Rotation(angle,4,'Z')
    half, high = width*.5, height*.5
    wood.block((0,0,0), (width+.24,.19,height+.24), DARK, CEDAR)
    glow.block((0,-.108,0), (width,.033,height), WHITE, PANE)
    for sign in (-1,1):
        wood.block((sign*(half+.03),-.14,0), (.089,.137,height+.15), CREAM, VERTICAL)
        wood.block((0,-.15,sign*(high+.045)), (width+.23,.155,.095), CREAM, BOARD)
        wood.block((0,-.153,sign*high*.4), (width,.045,.036), DARK)
        if shutters:
            for panel in range(3):
                wood.block((sign*(half+.164+panel*.089),-.071,0), (.082,.085,height+.08),
                           (.082,.23,.165), VERTICAL)
            for level in (-.32,.32):
                wood.block((sign*(half+.24),-.127,height*level), (.29,.047,.047), DARK)
    wood.block((0,-.143,0),(.051,.051,height), DARK)
    wood.block((0,-.202,-high-.086), (width+.31,.32,.096), CREAM, BOARD)
    wood.block((0,-.297,-high-.025), (width+.23,.112,.048), SNOW)
    wood.frame = glow.frame = Matrix.Identity(4)


def doorway(wood, glow):
    wood.block((0,-2.132,1.347),(1.266,.18,2.127),BARK,VERTICAL)
    for sign in (-1,1):
        wood.block((sign*.573,-2.237,1.34),(.14,.15,2.13),CREAM,VERTICAL)
        wood.block((0,-2.258,1.348+sign*1.003),(1.29,.13,.145),CREAM,BOARD)
    for index in range(8):
        wood.block(((index-3.5)*.125,-2.244,1.324),(.12,.08,1.87),(.46,.088,.051),VERTICAL)
    for high in (.63, 1.91):
        wood.block((0,-2.30,high),(.98,.043,.069),DARK)
    wood.beam((.381,-2.26,1.26),(.381,-2.378,1.26),.045,BRASS)
    for step in range(24):
        angle = tau * step / 24
        center = Vector((.278*cos(angle),-2.36,1.56+.278*sin(angle)))
        tangent = Vector((-sin(angle),0,cos(angle)))
        wood.beam(center-.059*tangent,center+.074*tangent,.089,
                  (.028,.139,.072) if step%2 else (.016,.082,.047),6,.045)
        if step%3 == 0:
            wood.beam(center+(Vector((0,-.075,0))),center+Vector((0,-.1,.013)),.032,(.64,.025,.038),5)
    for sign in (-1,1):
        wood.beam((0,-2.45,1.3),(.132*sign,-2.453,1.368),.034,(.72,.019,.025),6,.067)
    window(wood,glow,(0,-2.09,3.678),0,.9,1.05)
    for sign in (-1,1):
        window(wood,glow,(sign*1.698,-2.104,1.56),0,1.128,1.29,True)
        window(wood,glow,(sign*1.49,2.106,1.58),pi,1.02,1.18)
        for position in (-.99,.99):
            window(wood,glow,(2.926*sign,position,1.57),pi*.5*sign,1.04,1.2,True)


def blanket(wood, span, depth, thick, across, back, rng):
    """Sculpt raised lips with a wind-rippled surface, scalloped at the eaves."""
    grid = []
    for row in range(back + 1):
        line = []
        for col in range(across + 1):
            left, front = span * (col / across - .5), depth * (row / back - .5)
            drift = .083*sin(left*4 + front*.94) + .07*cos(3*front-left*1.12)
            level = thick * (1 + drift + rng.uniform(-.077, .077))
            if row in (0,back) or col in (0,across):
                level *= rng.uniform(.71,.91)
                left *= rng.uniform(.994,1.018)
                front *= rng.uniform(.994,1.017)
            line.append(wood.point((left,front,level)))
        grid.append(line)
        if row > 0:
            for col in range(across):
                wood.face([grid[-2][col],grid[-2][col+1],line[col+1],line[col]],SNOW,smooth=True)
    border = grid[0][:-1] + [line[-1] for line in grid[:-1]] + grid[-1][:0:-1] + [line[0] for line in grid[:0:-1]]
    inverse = wood.frame.inverted()
    edge, root = [], []
    for point in border:
        pos = inverse @ wood.points[point]
        edge.append(wood.point((pos.x*1.014,pos.y*1.014,thick*rng.uniform(.14,.43))))
        root.append(wood.point((pos.x*.984,pos.y*.984,-thick*rng.uniform(.09,.58))))
    for index in range(len(edge)):
        for lower, upper, tinting in [(root,edge,.71),(edge,border,.975)]:
            wood.face([lower[index-1],lower[index],upper[index],upper[index-1]],tint(SNOW,tinting),smooth=True)


def roof(wood, glow, rng):
    slope = atan(.82)
    span = 3.545 / cos(slope)
    for sign in (-1,1):
        wood.frame = Matrix.Translation((sign*1.745,0,5.44-1.745*.82)) @ Matrix.Rotation(sign*slope,4,'Y')
        wood.block((0,0,-.084),(span,5.55,.2),BARK,CEDAR)
        for front in (-2.742,2.742):
            wood.block((0,front,-.172),(span+.07,.195,.253),CREAM,BOARD)
            wood.block((0,front*1.039,-.127),(span+.067,.046,.068),(.94,.76,.52))
            wood.block((0,front*1.038,-.27),(span+.067,.044,.038),(.82,.182,.062))
        for index in range(11):
            wood.block((0,(index-5)*.499,-.226),(span-.05,.124,.119),BARK,BOARD)
        blanket(wood, span+.17, 5.83, .256, 15, 21, rng)
        wood.frame = Matrix.Identity(4)
        for index in range(32):
            left = (.081+index*.107) * sign
            high = 5.46-.82*abs(left)
            if rng.random() > .51:
                wood.beam((left,-2.911,high+.027),(left,-2.927,high-rng.uniform(.09,.437)),
                          rng.uniform(.018,.045),(.56,.77,.93),5,.004)
            if index % 2 == 1:
                glow.beam((left,-2.867,high-.279),(left,-2.878,high-.38),.032,WHITE,6,.046)
    wood.beam((0,-2.917,5.637),(0,2.917,5.637),.136,SNOW,12)
    for level in range(2):
        wood.block((1.58,.783,4.1+1.208*level),(.718,.723,1.208),
                   (.84,.741,.653),rect(.515,.102,.805,.493))
    for high, size, thick, color in [(5.55,.793,.108,BARK),(5.945,.925,.174,CREAM)]:
        wood.block((1.58,.783,high),(size,size,thick),color,rect(.51,.16,.98,.212))
    wood.frame = Matrix.Translation((1.58,.783,6.03))
    blanket(wood,.94,.94,.103,5,5,rng)
    wood.block((0,0,.119),(.423,.423,.051),IRON)
    wood.frame = Matrix.Identity(4)


def porch(wood, glow, rng):
    for index in range(7):
        wood.block((0,-2.196-index*.207,.305),(5.986,.202,.11),tint(CREAM,.78),BOARD)
    for index in range(3):
        wood.block((0,-3.55-index*.315,.232-.09*index),(2.05,.34,.112),BARK,BOARD)
        wood.block((0,-3.61-index*.315,.302-.09*index),(2.095,.25,.036),SNOW)
    for sign in (-1,1):
        wood.block((sign*2.,-2.78,.14),(1.97,1.419,.28),BARK,MASONRY)
        for left in (1.01,2.754):
            wood.beam((left*sign,-3.22,.27),(left*sign,-3.22,2.55),.095,CREAM,9,.083,.53)
            for high in (.45,2.236):
                wood.block((left*sign,-3.22,high),(.244,.152,.122),BARK,BOARD)
            for offset in (-.38,.38):
                wood.beam((left*sign,-3.219,1.898),(left*sign+offset,-3.219,2.31),.062,BARK,6)
        for high in (.53,1.034):
            wood.block((1.882*sign,-3.22,high),(1.75,.138,.09),CREAM,BOARD)
        wood.block((1.882*sign,-3.22,1.11),(1.722,.16,.079),SNOW)
        for index in range(8):
            wood.block(((1.215+index*.19)*sign,-3.22,.78),(.058,.071,.468),BARK,VERTICAL)
        for left in (.94,2.26):
            wood.block((left*sign,-2.68,2.39),(.102,1.28,.11),BARK,BOARD)
    wood.frame = Matrix.Translation((0,-2.784,2.735)) @ Matrix.Rotation(.33,4,'X')
    wood.block((0,0,-.066),(6.356,1.84,.149),BARK,CEDAR)
    wood.block((0,-.913,-.124),(6.393,.144,.165),CREAM,BOARD)
    blanket(wood, 6.482, 2., .164, 30, 7, rng)
    wood.frame = Matrix.Identity(4)
    for sign in (-1,1):
        left = .782*sign
        front = -3.218
        wood.beam((left,front,2.49),(left,front,2.13),.024,IRON,6)
        wood.beam((left,front,2.165),(left,front,2.044),.048,IRON,8,.189)
        wood.beam((left,front,1.736),(left,front,1.816),.10,BRASS,8,.159)
        glow.beam((left,front,1.79),(left,front,2.041),.118,WHITE,8,.142)
        for step in range(6):
            direction = Vector((cos(step*pi/3),sin(step*pi/3),0))
            wood.beam(Vector((left,front,1.76))+direction*.119,
                      Vector((left,front,2.046))+direction*.154,.013,IRON,5)
    for index in range(27):
        left = (index-13)*.236
        high = 2.306 - .068*cos(left*3)
        wood.beam((left,-3.673,2.36),(left,-3.673,high-.013),.009,IRON,4)
        glow.beam((left,-3.673,high),(left,-3.673,high-.069),.03,WHITE,5,.021)


def winter_details(wood, rng):
    for tier in range(4):
        for stack in range(7-tier):
            front = -.72 + .22*stack + tier*.11
            high = .123 + tier*.182
            size = rng.uniform(.091,.119)
            wood.beam((2.975,front,high),(rng.uniform(3.48,3.61),front,high+.007),
                      size,tint(CREAM,rng.uniform(.68,.91)),9,wood=rng.uniform(.51,.75))
    wood.frame = Matrix.Translation((3.243,-.062,.724))
    blanket(wood,.62,.986,.109,5,7,rng)
    wood.frame = Matrix.Identity(4)
    for left, front, width, depth, high in [
        (-1.97,-3.42,1.24,.418,.231),(2.08,-3.46,1.19,.39,.20),
        (-2.85,-2.67,.48,1.37,.27),(2.96,-2.68,.51,1.34,.249),
        (2.98,1.65,.47,.99,.26),(2.97,-1.41,.61,.73,.194),
        (1.19,-3.914,.39,.25,.143),(-1.11,-3.893,.389,.35,.149)
    ]:
        last = []
        for scale, lift in [(1.,.03),(.84,.54),(.51,.89)]:
            ring = []
            for index in range(13):
                angle = tau*index/13
                radius = scale*rng.uniform(.926,1.127)
                ring.append(wood.point((left+cos(angle)*width*radius,front+sin(angle)*depth*radius,
                                        high*lift*rng.uniform(.77,1.09))))
            if last:
                for index in range(13):
                    wood.face([last[index-1],last[index],ring[index],ring[index-1]],SNOW,smooth=True)
            last = ring
        wood.face(last,SNOW,smooth=True)


def build():
    rng = Random(1224)
    wood = Batch(material('winter_cedar', 'timber', .77))
    lights = Batch(material('window_emissive', 'hearth', .45, emission=5.8))
    walls(wood,rng)
    doorway(wood,lights)
    roof(wood,lights,rng)
    porch(wood,lights,rng)
    winter_details(wood,rng)
    return [wood.finish(), lights.finish()]
