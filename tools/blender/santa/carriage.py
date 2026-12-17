from math import sin, cos, pi
from form import gold, bronze, oak, red, dark, holly, ice, snow, ruby, tiles, wrap


def box(model, finish, center, measures, bevel=.08):
    east, height, front = center
    width, rise, depth = [value * .5 for value in measures]
    corner = bevel * min(width, rise, depth)
    outline = [(-1,-1,0,1),(-1,-1,1,0),(1,-1,-1,0),(1,-1,0,1),
               (1,1,0,-1),(1,1,-1,0),(-1,1,1,0),(-1,1,0,-1)]
    profile = [(-rise,corner),(-rise+corner,0),(rise-corner,0),(rise,corner)]
    if not bevel or model.low:
        outline = outline[::2]
        profile = [(-rise,0),(rise,0)]
    start = len(model.uvs)
    first_face = len(model.faces)
    model.skin([[(east + side*(width-shrink) + across*corner, height+lift,
                  front + end*(depth-shrink) + along*corner) for side,end,across,along in outline]
                for lift,shrink in profile],finish, flat=True)
    if finish == wrap:
        left, top, length = tiles[8]
        mapped = []
        for face, _ in model.faces[first_face:]:
            points = [model.vertices[index] for index in face]
            normal = (points[1]-points[0]).cross(points[2]-points[0])
            axis = max(range(3), key=lambda index: abs(normal[index]))
            for point in points:
                across = point.y * 100 + front if axis == 0 else point.x * 100 - east
                down = point.y * 100 + front if axis == 2 else height - point.z * 100
                mapped.append((left + length * (.5 + .46*across/width), 1 - top - length * (.5 + .46*down/width)))
        model.uvs[start:] = mapped


def present(model, center=(0,0,0), size=25, paper=wrap, ribbon=gold):
    east, height, depth = center
    point = lambda across,up,along: (east+size*across,height+size*up,depth+size*along)
    box(model,paper,center,(size,size*.85,size))
    box(model,paper,point(0,.37,0),(size*1.06,size*.18,size*1.06))
    for span in [(1.072,.16),(.16,1.072)]:
        box(model,ribbon,point(0,.02,0),(size*span[0],size*.898,size*span[1]),0)
    for sign in (-1,1):
        loop = [(0,.5,0),(.16,.63,.015),(.33,.67,.04),(.38,.59,.03),(.32,.51,.026),(.18,.48,.01),(.02,.47,0)]
        model.cord(ribbon,[point(sign*offset,rise,sign*along) for offset,rise,along in loop],
                   size*.034,4,squash=2.2,flat=True)
    model.oval(ribbon,point(0,.53,0),(size*.09,size*.08,size*.08),7,4)


def side_panel(model, sign):
    outline = [(-130,95,132),(-126,82,133),(-113,53,130),(-100,40,123),(-83,33,115),(-61,31,105),
               (-40,31,97),(-24,31,87),(-8,31,75),(11,31,67),(30,31,67),(50,31,72),(67,33,84),
               (80,38,98),(96,49,111),(110,62,118),(120,79,117),(122,91,112)]
    east = sign*65
    rim = [(east,top,depth) for depth,bottom,top in outline]
    keel = [(east,bottom,depth) for depth,bottom,top in outline]
    model.skin([[(east+offset*sign, bottom+(top-bottom)*part, depth) for offset,part in [(-3,0),(-3,1),(3,1),(3,0)]]
                for depth,bottom,top in outline],oak,panel=True,flat=True)
    model.cord(gold,rim,3.95,9)
    model.cord(bronze,keel,3.7,8)
    for step in (.12,.87):
        model.cord(gold,[(sign*68.5,bottom+(top-bottom)*step,depth) for depth,bottom,top in outline],1.22,6)
    for depth,bottom,top in outline[2::2]:
        model.oval(gold, (sign*68.3,bottom+(top-bottom)*.12,depth),(1.74,2.26,2.26),7,4)
    for depth,rise,scale in [(-110,107,1), (104,94,-.8)]:
        spiral = []
        for index in range(20):
            angle, radius = index*.34, (1-index/23)*23
            spiral.append((70*sign,rise + radius*sin(angle),depth + radius*cos(angle)*scale))
        model.cord(gold,spiral,2.43,6)
        model.gem(ice,(sign*73,rise,depth),5,side=True)
    model.gem(gold,(69*sign,57,-23),21,8,side=True)
    model.gem(ice,(75*sign,57,-23),7.65,4,side=True)
    runner = [(-146,16),(-138,8),(-127,4),(-100,3.7),(-50,3.7),(0,3.7),(65,3.7),(100,4),(120,6),
              (137,13),(148,25),(153,40),(150,54),(142,65),(130,68),(120,63),(117,54),(120,47),(127,46)]
    model.cord(gold, [(sign*54,height,depth) for depth,height in runner], 3.7, 9)
    model.cord(bronze, [(sign*54,height+5,depth) for depth,height in runner[:13]], 2.14, 6)
    for depth in (-84,61):
        model.cord(oak,[(sign*54,6,depth-20), (sign*54,11,depth-9),(sign*54,19,depth),
                        (sign*54,27,depth+2), (sign*54,40,depth-5)], 6,8)
        model.cord(gold,[(sign*55,6,depth+30),(sign*55,11,depth+21),(sign*55,26,depth+8),
                         (sign*55,33,depth+18)], 2.9, 6)
    model.cord(gold,[(sign*54,6,-45), (sign*54,9,-35), (sign*54,23,-19), (sign*54,31,0),
                     (sign*54,24,14),(sign*54,11,32),(sign*54,7,46)], 2.51,7)
    model.gem(gold, (sign*55,19,0),10,side=True)


def sleigh(model):
    box(model,oak,(0,35,-8),(128,9,190))
    box(model,dark,(0,47,8),(117,21,56))
    box(model,red,(0,59,8),(116,9,60))
    box(model,red,(0,78,-24),(114,44,9))
    for sign in (-1,1):
        side_panel(model,sign)
    for path in [[(-94,36),(-101,53),(-113,87),(-130,131)],[(79,35),(94,49),(115,83),(122,111)]]:
        model.skin([[(-65,height,depth-3),(65,height,depth-3),(65,height,depth+3),(-65,height,depth+3)]
                    for depth,height in path],oak,span=(0,.346,1,.31),flat=True)
        depth, height = path[-1]
        model.cord(gold,[(-66,height,depth),(0,height+2,depth),(66,height,depth)],4.45,10)
    model.gem(gold,(0,91,121),19,8)
    model.gem(ice,(0,91,127),7,4)
    cargo = [(-31,65,-57,58,holly,gold), (28,68,-60,62,red,gold), (-32,111,-60,47,wrap,snow),
             (23,116,-62,51,holly,gold),(-21,143,-72,26,snow,ruby),(16,154,-66,34,wrap,gold),
             (38,119,-100,26,snow,gold),(-43,108,-100,32,oak,gold),(-5,109,-99,36,red,snow)]
    for east,height,depth,size,paper,ribbon in cargo:
        present(model,(east,height,depth),size,paper,ribbon)
    for sign in (-1,1):
        east = 58*sign
        model.cord(bronze,[(east,110,108),(east,141,108)],1.7,7)
        model.loft(gold,[(117,6,6,east,108), (119,8,8,east,108), (121,6,6,east,108),
                         (134,6,6,east,108),(136,9,9,east,108),(143,1,1,east,108)],8)
        model.oval(ice,(east,127.5,108),(7.8,8.3,7.8),10,7)
        for index in range(4):
            across,along = 7.61*cos(pi*index/2), 7.61*sin(pi*index/2)
            model.cord(bronze,[(east+across,rise,108+along) for rise in (120,135)], .83,4)
