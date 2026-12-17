"""Folded blue paper rock, painted gold recess and a faceless carved Nativity."""
from math import cos, pi, sin, tau
from random import Random

from mathutils import Matrix, Vector

from model import Batch, WHITE, material, rect, tint
from workshop import GOLD, INK, JADE, SCARLET, cord, lathe, oval, pose, star

STONE = (.61,.68,.86)
FROST = (.74,.857,1.)
BARK = (.324,.118,.038)
WOOD = rect(.012,.024,.655,.225)


def crag(batch, rng, center, size, color=WHITE, snow=False, sides=9):
    width, depth, height = size
    rings = []
    for layer, (lift,scale) in enumerate([(-.8,.67),(-.21,1.),(.47,.81),(.87,.48)]):
        ring = []
        for index in range(sides):
            angle = tau*index/sides + .2*(layer%2) + rng.uniform(-.14,.14)
            distance = scale*rng.uniform(.75,1.19)
            point = Vector(center)+Vector((width*distance*cos(angle), depth*distance*sin(angle),
                                           height*(lift+rng.uniform(-.21,.2))))
            point.z = max(.009,point.z)
            ring.append(batch.point(point))
        rings.append(ring)
    batch.face(rings[0][::-1], (.089,.087,.118))
    batch.face(rings[-1], FROST if snow else color)
    for layer, (lower, upper) in enumerate(zip(rings,rings[1:])):
        for index in range(sides):
            left, low = rng.uniform(.01,.61), rng.uniform(.27,.63)
            patch = rect(left,low,left+.29,low+.32)
            shade = tint(color,rng.uniform(.72,1.))
            if snow and layer == 2:
                shade, patch = FROST, None
            batch.face([lower[index-1],lower[index],upper[index],upper[index-1]],shade,patch)


def vault(stone, glow, rng):
    lathe(stone, (0,0,0), [(0,.904,.469),(.048,.931,.482),(.114,.891,.455)],
          (.256,.14,.112), 32)
    lathe(stone, (0,0,0), [(.036,.932,.484),(.051,.932,.484)],GOLD,32)
    lathe(stone, (0,0,0), [(.1,.84,.458),(.124,.845,.45)],FROST,30)
    count = 31
    strips = []
    for width, height, depth in [(.571,.849,.313),(.607,.894,.043),(.651,.942,-.225),
                                 (.744,1.12,-.312),(.89,1.184,-.066),(.864,1.129,.307),
                                 (.726,.999,.422)]:
        row = []
        for index in range(count):
            angle = pi*index/(count-1)
            distance = rng.uniform(.947,1.066)
            point = (width*cos(angle)*distance, depth+rng.uniform(-.044,.042),
                     .084+height*sin(angle)*distance)
            row.append(stone.point(point))
        strips.append(row)
    for layer,(front,back) in enumerate(zip(strips,strips[1:])):
        for index in range(1,count):
            start = .25*(index%3)+.015
            patch = rect(start,.26,start+.22,.79)
            shade = (.94,.47,.23) if layer < 2 else WHITE
            stone.face([front[index-1],back[index-1],back[index],front[index]],shade,patch)
    for side in [0,-1]:
        stone.face([row[side] for row in strips][::1 if side == 0 else -1],STONE)
    stone.face(strips[-1][::-1],(.37,.39,.51))
    disk = [Vector((.78*cos(pi*index/24),.287,.085+1.047*sin(pi*index/24))) for index in range(25)]
    glow.face([glow.point(point) for point in disk],WHITE,
              [(.5+point.x*.612,.108+point.z*.78) for point in disk])
    for index in range(19):
        angle = (index+.5)*pi/19
        width = rng.uniform(.117,.171)
        center = (.748*cos(angle),-.246,.114+sin(angle)*1.01)
        crag(stone,rng,center,(width,.165,width*1.1),WHITE, index in (3,6,7,8,9,10,11,12,13,15))
    for side in (-1,1):
        for level in range(4):
            for depth in [-.193,.054,.265]:
                center = (side*(.882-level*.061),depth,.133+.15*level)
                crag(stone,rng,center,(.142,.17,.156),STONE, level%2==1,7)
        for index in range(8):
            center = (side*(.478+.056*index),-.346+rng.uniform(-.086,.05),.127)
            crag(stone,rng,center,(.082,.072,.083),WHITE,index%3==1,6)
    for index in range(29):
        angle = index*tau/29
        radius = rng.uniform(.008,.023)
        oval(stone, (.181*cos(angle),-.097+.129*sin(angle),.134),
             (radius,radius,radius*.51),GOLD,6,4)


def holly(body, center, slope):
    for branch in (-1,1):
        body.frame = pose(center, slope + branch*.49,'Y')
        for step in range(3):
            for side in (-1,1):
                start = (0,0,step*.026)
                tip = (.048*side,-.013,step*.026+.077)
                cord(body,[start,(.017*side,-.009,step*.026+.028),tip],[.004,.015,.001],JADE,4)
        body.beam((0,0,0),(0,0,.136),.006,(.244,.297,.039),5,.001)
    body.frame = pose(center)
    for offset,level in [(-.019,.006),(.008,.021),(.013,-.01)]:
        oval(body, (offset,-.019,level), (.016,.016,.017), SCARLET, 7, 4)
    body.frame = Matrix.Identity(4)


def family(body, glow):
    for side in [-1,1]:
        origin = (.271*side,.038,.12)
        body.frame = glow.frame = pose(origin)
        height = .434 if side < 0 else .526
        cloth = (.014,.079,.143) if side < 0 else (.166,.04,.018)
        lathe(body, (0,0,0), [(0,.148,.129),(.053,.145,.126),(.26,.097,.086),
                               (height-.074,.114,.092),(height-.029,.061,.06)],cloth,14)
        lathe(body, (0,0,0), [(.01,.15,.134),(.023,.151,.13)],GOLD,14)
        for index in range(6):
            angle = pi*index/5
            cord(body, [(.142*cos(angle),-.122*sin(angle),.035),(.109*cos(angle),-.095*sin(angle),.186),
                        (.081*cos(angle),-.077*sin(angle),height-.062)], [.014,.011,.006],tint(cloth,1.6),6)
        head = (-side*.058,-.023,height+.024)
        oval(body, head,(.086,.085,.099),(.137,.061,.025),14,8)
        veil = (.061,.184,.312) if side < 0 else INK
        oval(body, (-side*.031,.021,height+.048),(.113,.093,.118),veil,14,8)
        if side < 0:
            cord(body, [(.1,.017,height+.1),(.015,-.041,height+.129),(-.067,-.04,height+.046),
                        (-.074,-.064,height-.08),(-.104,-.075,.155)], [.046,.052,.043,.038,.017],veil,8)
        else:
            cord(body, [(.166,-.054,0),(.148,-.047,.639),(.131,-.047,.688),(.099,-.047,.703),
                        (.072,-.047,.678),(.077,-.047,.647)], .013,BARK,8)
            cord(body, [(.067,-.004,.427),(.126,-.079,.31),(.144,-.064,.388)], [.062,.039,.029],cloth,8)
        cord(body, [(-.044*side,-.045,height-.096),(-.071*side,-.096,height-.17),
                    (-.144*side,-.132,.264)], [.061,.056,.035],cloth,9)
        oval(body,(-.142*side,-.145,.257),(.031,.031,.043),(.235,.107,.041),9,6)
        halo = [(-.05*side+.15*cos(tau*step/32),.091,height+.03+.15*sin(tau*step/32)) for step in range(33)]
        cord(glow,halo,.006,WHITE,5)
    body.frame = glow.frame = Matrix.Identity(4)


def manger(body, glow, rng):
    for side in (-1,1):
        for slope in [-1,1]:
            body.beam((.129*slope,-.16+.082*side,.122),(-.107*slope,-.16+.082*side,.282),.016,BARK,6)
        body.block((0,-.16+.086*side,.288),(.342,.023,.079),WHITE,WOOD)
        body.block((.159*side,-.16,.288),(.023,.16,.079),WHITE,WOOD)
        body.block((0,-.16+.09*side,.326),(.357,.026,.009),GOLD)
    for index in range(39):
        offset, depth = rng.uniform(-.167,.167),rng.uniform(-.083,.083)
        body.beam((offset*.61,-.16+depth*.6,.291),(offset*1.25,-.16+depth*1.49,rng.uniform(.329,.375)),
                  .007,tint(GOLD,rng.uniform(.43,1.)),4,.002)
    oval(body,(.028,-.16,.352),(.106,.064,.048),(.957,.687,.37),12,6)
    oval(body,(-.083,-.157,.382),(.047,.049,.046),(.633,.293,.105),10,6)
    cord(glow,[(-.083+.074*cos(tau*step/24),-.118,.383+.074*sin(tau*step/24)) for step in range(25)],.006,WHITE,5)
    star(body,(0,-.263,.286),.029)
    for side in [-1,1]:
        for level, offset in [(.231,.477),(.182,.423),(.276,.542)]:
            depth = -.253 if offset < .51 else -.213
            body.beam((offset*side,depth,.121),(offset*side,depth,level), .022,(1.,.742,.452),10)
            lathe(glow,(offset*side,depth,level),[(0,.007),(.023,.014),(.053,.0015)],WHITE,7)


def guiding_star(body, glow):
    body.beam((0,-.179,1.096),(0,-.179,1.413),.01,GOLD,7)
    for index in range(8):
        angle = index*pi/4
        length = .248 if index==4 else .179 if index%2==0 else .115
        body.frame = glow.frame = pose((0,-.189,1.393),angle,'Y')
        body.beam((0,0,0),(0,0,length),.04,GOLD,4,.001)
        glow.beam((0,-.023,0),(0,-.015,length*.83),.027,WHITE,4,.001)
    body.frame = glow.frame = Matrix.Identity(4)
    oval(glow,(0,-.213,1.393),(.029,.031,.029),WHITE,12,7,(.11,.014,.153,.064))
    for index in range(3):
        trail = [(0,-.162,1.39)]
        for step in range(1,17):
            phase = step/16
            trail.append((.914*phase,-.194,1.39+(.269-.06*index)*sin(phase*pi)-.41*phase))
        cord(body,trail,[.007-.005*step/16 for step in range(17)],GOLD,5)
        for step in range(2,17,3):
            oval(glow,trail[step],(.013,.013,.013),WHITE,6,4)


def build():
    rng = Random(1225)
    stone = Batch(material('paper_slate', 'cavern', .847))
    body = Batch(material('carved_sanctuary','cavern', .49, .115))
    glow = Batch(material('manger_glow','bethlehem', .52, emission=4.5))
    vault(stone,glow,rng)
    family(body,glow)
    manger(body,glow,rng)
    guiding_star(body,glow)
    for side in [-1,1]:
        holly(body,(side*.658,-.425,.188),side*.42)
        holly(body,(side*.539,-.397,.876),side*.12)
    for offset,level in [(-.413,.398),(.398,.57),(-.308,.786),(-.093,.75),(.065,.824),(.116,.713)]:
        star(glow,(offset,.231,level),.019,WHITE,4,.246)
    return [stone.finish(),body.finish(),glow.finish()]
