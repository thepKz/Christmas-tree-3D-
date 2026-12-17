"""Đèn ông sao. Twin pentagonal hoops pulled together at the five tips."""
from math import cos, sin, tau
from mathutils import Vector

from model import Batch, WHITE, material, tint
from workshop import GOLD, SCARLET, lathe, oval, star


CENTER = .89
RADIUS = .349
BAMBOO = (.644,.349,.083)


def radial(index, radius, depth):
    angle = tau*index/5
    return Vector((-radius*sin(angle),depth,CENTER+radius*cos(angle)))


def paper(sheet, points, side, value):
    vertices = [sheet.point(point) for point in points]
    uv = [(.5+point.x/(2*RADIUS),.5+(point.z-CENTER)/(2*RADIUS)) for point in points]
    sheet.face(vertices[::-side],tint(WHITE, value),uv[::-side])


def tassel(trim, point):
    pin = point+Vector((0,0,-.033))
    trim.beam(point,pin,.003,GOLD,6)
    oval(trim, pin, (.014,.014,.017), GOLD, 8, 4)
    for thread in range(7):
        angle = tau*thread/7
        tail = pin+Vector((.02*cos(angle),.02*sin(angle),-.091-.011*cos(angle*4)))
        trim.beam(pin,tail,.0045,SCARLET,5,.006)
    trim.beam(pin+Vector((0,0,-.02)),pin,.009,GOLD,8)


def build():
    trim = Batch(material('bamboo_and_leaf_gold', rough=.314, metal=.48))
    sheet = Batch(material('star_glow','paper', .57, emission=2.68))
    for side in [-1,1]:
        center = Vector((0,.083*side,CENTER))
        for index in range(5):
            tip = radial(index,RADIUS,0)
            first, last = [radial(index+offset,.143,.058*side) for offset in (-.5,.5)]
            spine = first.lerp(last,.5)
            spine.y = .078*side
            paper(sheet,[first,tip,spine],side,.91)
            paper(sheet,[spine,tip,last],side,.72)
            paper(sheet,[center,first,spine],side,.95)
            paper(sheet,[center,spine,last],side,1.)
            paper(sheet,[tip,radial(index+.5,.143,0),last],side,.52)
            paper(sheet,[radial(index-.5,.143,0),tip,first],side,.52)
            for edge in [first,last]:
                trim.beam(tip,edge,.0049,GOLD,6)
                trim.beam(edge,spine,.004,GOLD,6)
            trim.beam(spine,tip,.0022,GOLD,5)
            if side == -1:
                oval(trim,tip,(.011,.011,.011),GOLD,8,5)
                trim.beam(last,radial(index+.5,.143,.058),.005,BAMBOO,6)
                oval(trim,last,(.008,.008,.008),GOLD,6,4)
        star(trim, center+Vector((0,.003*side,0)),.042,GOLD)
        oval(sheet, center+Vector((0,.012*side,0)),(.013,.009,.013),WHITE,8,5,(.48,.48,.52,.52))
    for index in [2,3]:
        tassel(trim,radial(index,RADIUS,0))
    lathe(trim,(0,0,0),[(0,.013),(.022,.015),(.366,.012),(.704,.014),(.764,.012)],BAMBOO,12)
    for level in [.016,.178,.362,.537,.694,.736]:
        trim.beam((0,0,level),(0,0,level+.009),.016,GOLD if level>.68 else (.35,.166,.05),10)
    for index in range(5):
        trim.beam((0,0,.702+index*.007),(0,0,.709+index*.007),.017+index*.0005,SCARLET,8)
    return [trim.finish(),sheet.finish()]
