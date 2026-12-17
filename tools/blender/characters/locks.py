"""Layered crown, pointed bangs, waving lengths and three-strand plait."""
from math import sin, cos, pi, tau
from tailor import HAIR, GOLD, KNIT, LEATHER, ROSE, PLUM, BRASS, blend, clamp
from rig import SIDES


def curved(rows, steps):
    for sample in range(steps):
        position = sample*(len(rows)-1)/steps
        slot = int(position)
        unit = position-slot
        left, right = rows[slot:slot+2]
        previous, following = rows[max(0,slot-1)], rows[min(len(rows)-1,slot+2)]
        yield tuple(start+(end-start)*unit**2*(3-2*unit)+unit*(1-unit)*
                    ((end-before)*(1-unit)-(after-start)*unit)*.5
                    for before,start,end,after in zip(previous,left,right,following))
    yield rows[-1]


def style(model):
    her, low = model.her, model.low
    base = set(model.parts)
    colors = ['24202b','1f1d29','323043','16151e','211f2a'] if her else ['36323f','383542','484357','211e2b','302c38']

    def lock(label, bone, index, rows, *, axis=(1,0,0), along=None, sides=(8,5), steps=None,
             ring=True, ink=.44):
        if steps:
            rows = list(curved(rows,steps[int(low)]))
        sections = []
        for slot,(east,height,front,wide,deep) in enumerate(rows):
            unit = slot/(len(rows)-1)
            shade = .74+.26*clamp(unit*4)+.26*unit**3
            sections.append((east,height,front,wide,deep,shade))
        start = .071*(index%9)
        part = model.parts[label]
        face_start, loop = len(part.faces),len(part.loops)
        model.sweep(label,bone,colors[index%5],HAIR,sections,sides,axis=axis,along=along,
                    uv=(start,0 if ring else .49,.41,1 if ring else .49),ink=ink)
        if ring:
            center = (1.522 if her else 1.525)+.0016*sin(4*index)
            for face in part.faces[face_start:]:
                for vertex in face:
                    point = part.points[vertex]
                    distance = center-point.y-.97*point.x**2
                    level = .32+distance/(.34+max(0,abs(distance)-.04)*1.52)
                    part.loops[loop] = (part.loops[loop][0],.51+.48*clamp(level))
                    loop += 1

    lock('Crown','head',3,[(0,height,depth,width,thickness) for height,depth,width,thickness in
         [(1.608,-.008,.009,.009),(1.598,-.01,.058,.06),(1.565,-.008,.099,.105),
          (1.525,-.009,.120,.123),(1.495,-.026,.123,.113),(1.46,-.045,.115,.092),
          (1.431,-.049,.087,.074),(1.403,-.047,.064,.05),(1.377,-.051,.013,.019)]],
         sides=(22,14),steps=(10,7),along=(0,-1,0))
    fringe(model,lock)
    temples(model,lock)
    if her:
        waves(model,lock)
        tresses(model,lock)
        beret(model)
        sprout = [(-.103,1.514,.055,.004,.003),(-.136,1.481,.05,.005,.003),
                  (-.148,1.426,.047,.003,.002),(-.135,1.388,.079,.0004,.0003)]
    else:
        nape(model,lock)
        sprout = [(-.035,1.602,.018,.01,.008),(-.064,1.621,.025,.009,.007),
                  (-.102,1.619,.028,.006,.004),(-.129,1.592,.016,.0004,.0003)]
    lock('Wisps','ahoge',2,sprout,axis=(0,0,1),steps=(10,6),sides=(6,4),ring=False,ink=.24)
    level = model.guide['eyeLine']
    summit = max(point.y for label in set(model.parts)-base for point in model.parts[label].points
                 if model.parts[label].surface[0][0]==HAIR)
    slope = (model.guide['crown']-level-.039)/(summit-1.49)
    for label in set(model.parts)-base:
        for point in model.parts[label].points:
            taper = .072 if her else .13+.085*clamp((point.y-1.52)/.077)
            point.x *= 1-taper*clamp((point.y-1.32)/.14)
            point.y = level+point.y-1.451+(slope-1)*max(0,point.y-1.49)
    total = sum(part.count for part in model.parts.values() if part.surface[0][0]==HAIR)
    print('HAIR',model.who,'low' if low else 'full',total,flush=True)
    assert total <= (4500 if low else 9000)


def fringe(model, lock):
    her = model.her
    cuts = [(-.098,1.404,-.027,.028),(-.073,1.448,-.019,.029),(-.048,1.451,-.008,.026),
            (-.024,1.452,-.001,.024),(.003,1.454,.008,.025),(.021,1.46,.014,.019),
            (.106,1.418,.015,.033)] if her else [
            (-.112,1.426,-.033,.03),(-.087,1.447,-.026,.027),(-.059,1.466,-.008,.021),
            (-.017,1.453,-.018,.023),(.014,1.443,-.015,.027),(.035,1.461,-.001,.019),
            (.084,1.45,.017,.027),(.113,1.42,.047,.03)]
    for index,(tip,end,bow,size) in enumerate(cuts):
        rows = []
        steps = 7 if model.low else 13
        for sample in range(steps+1):
            unit = 1-(1-sample/steps)**1.48 if her else sample/steps
            arc = sin(unit*pi)
            east = tip*unit+(.022 if her else -.032)*(1-unit)+bow*arc
            level = (1.57 if her else 1.604)*(1-unit)+end*unit+.016*arc
            front = .124-(.078 if her else .116)*(1-unit)**3+.014*arc-3.9*east**2+.003*sin(index*4)*arc
            if her and 0<index<6:
                wide = size*(.61+.39*arc)*(1-unit**28)**.6+.0004
            else:
                wide = size*(.37*(1-unit)+.86*arc**.86)*(1-.28*unit**2)+.0004
            rows.append((east,level,front,wide,(.36 if her else .48)*wide))
        axis = (1,0,-6*tip)
        lock('Fringe','head',index,rows,axis=axis)
        if not model.low and 0<index<6:
            lock('Flyaways','head',index,[(east+.013-.022*slot/7,level-.004,front+.011,
                 wide*.12,wide*.07) for slot,(east,level,front,wide,deep) in enumerate(rows[::2]+rows[-1:])],
                 axis=axis,sides=(4,4),ink=.12)
    if not her:
        for index in range(5):
            spread = index*.5-1
            lock('Crest','head',index+1,[(-.04,1.59,-.021+.006*spread,.011,.009),
                 (-.025+.035*spread,1.614-.018*spread**2+.004*sin(index*4),.029,.032,.015),
                 (.008+.07*spread,1.592-.014*spread**2,.098-.022*spread**2,.033,.015),
                 (.027+.09*spread,1.554-.012*spread**2,.137-.038*spread**2-.034*spread,.026,.011),
                 (.072+.096*spread,1.5+.025*sin(index*4.3),.143-.055*spread**2-.047*spread,.0004,.0003)],
                 axis=(1,0,-.2-.83*spread),steps=(13,8),sides=(8,6))
        for side,sign in SIDES:
            for index in range(2 if model.low else 4):
                high = 1.564-.036*index+.009*sign
                front = .044-.023*index
                lock('Flyaways','head',index,[(.076*sign,high+.026,front,.007,.005),
                     (.115*sign,high+.014,front+.006,.014,.008),(.142*sign,high-.012,front,.008,.005),
                     ((.161+.009*sin(index*5))*sign,high+.004-.019*(index%2),front-.01,.0004,.0003)],
                     axis=(0,1,0),steps=(7,5),sides=(5,4),ink=.23)


def temples(model,lock):
    for side,sign in SIDES:
        def silk(point,progress):
            prefix = 'hair_side_'+side
            tip = 1.23 if model.her else 1.433
            return blend(point.y,[(tip,prefix+'_2'),(1.416 if model.her else 1.475,prefix+'_1'),(1.515,'head')])
        for index in range(2 if model.low else 3):
            accent = index==2
            offset = (.0,.026,-.017)[index]
            rows = [(.065,1.569,.025,.011),(.101+offset*.42,1.515,.079-offset,.028),
                    (.111+offset*.51,1.459,.079-offset,.024)]
            if model.her:
                rows.extend([(.099+offset*.91,1.384,.109-offset,.029),(.09+offset,1.324,.145-offset*.37,.026),
                             (.084+offset,1.254,.171-offset*.28,.023),(.083+offset*1.21,1.147,.165,.021),
                             (.093+offset,1.039+.021*sign+.72*offset,.156,.0004)])
            else:
                rows = [(.037,1.598,.012,.012),(.083,1.563,.065-offset,.024),
                        (.115+offset*.44,1.508,.071-offset,.028),(.115+offset*.45,1.465,.066-offset,.018),
                        (.099+offset*.42,1.409+offset*.72,.04-offset,.0005)]
            scale = .19 if accent else .85 if model.her and index==1 else 1.
            lock('Sideburns',silk,2 if accent else index,[(east*sign,height,front,radius*scale,.59*radius*scale)
                 for east,height,front,radius in rows],axis=(.9,0,-sign),sides=(5,4) if accent else (7,5),
                 steps=(15,9) if model.her else (12,7),ink=.17 if accent else .33)
        if model.her:
            for index in range(2 if model.low else 6):
                high = 1.508-.028*index
                end = .19+.018*sin(index*2.37)
                if index<3:
                    rows = [(.087,1.535,.068),(.124,high,.074),(.158,high-.049,.056),
                            (end,high-.045-.015*index,.018)]
                else:
                    rows = [(.113,1.488,.082),(.118,1.38,.098),(.116+.009*sin(index),1.281,.146),
                            (.128-.022*(index-3),1.155+.045*sin(index*4),.175)]
                lock('Sideburns',silk,index,[(sign*east,level,front,wide,.57*wide)
                     for (east,level,front),wide in zip(rows,(.002,.0023,.00155,.00032))],
                     axis=(0,0,1),sides=(4,3),steps=(9,6),ink=.09,ring=False)


def back_weights(model,sign):
    prefix = 'hair_'+('left' if sign>0 else 'right')
    keys = [(.991,prefix+'_3'),(1.209,prefix+'_2'),(1.36,prefix+'_1'),(1.465,'head')] if model.her else [
            (1.405,prefix+'_2'),(1.46,prefix+'_1'),(1.509,'head')]
    return lambda point,progress: blend(point.y,keys)


def nape(model,lock):
    for layer,count in enumerate((11,5) if model.low else (12,7)):
        for index in range(count):
            angle = (2*index/(count-1)-1)*(1.63+.24*layer)
            phase = index*4.14+layer*2.2
            finish = 1.366+.009*sin(phase)+.021*angle**2+.053*layer
            rows = []
            steps = 8 if model.low else 11
            for slot in range(steps+1):
                unit = slot/steps
                turn = angle+.32*(1-unit)+.1*unit**4+.055*sin(phase)*sin(pi*unit)+.22*layer*sin(pi*unit)
                level = finish+(1.604+.011*layer-finish)*(1-unit**1.55)
                radial = .017+(.113+.019*layer)*sin((2.2-.2*layer)*unit)+.003*sin(phase+unit*3)
                radial -= (.013+.009*sin(phase))*unit**4
                width = (.039-.004*layer)*(.24*(1-unit)+.88*sin(pi*unit)**.78)+.0005
                rows.append((radial*sin(turn)-.023*(1-unit)**3,level,-.014-radial*cos(turn),width,.47*width))
            lock('Tussled nape',back_weights(model,angle),index+layer,rows,
                 axis=(-cos(angle),0,-sin(angle)),sides=(7,5),ink=.39)
    for index in range(5):
        angle = (index-2)*.47
        rows = [(radius*sin(angle+turn),level,-.02-radius*cos(angle+turn),wide,.6*wide)
                for radius,level,turn,wide in [(.09,1.488,-.07,.016),(.113,1.441,.04,.042),
                (.095,1.392,.16,.032),(.057,1.353+.009*cos(5*angle),.04,.0004)]]
        lock('Undercoat',back_weights(model,angle),3,rows,axis=(-cos(angle),0,-sin(angle)),
             sides=(6,4),steps=(7,5),ink=.31,ring=False)


def waves(model,lock):
    count = 10 if model.low else 13
    for index in range(count):
        ratio = 2*index/(count-1)-1
        angle = ratio*1.42
        phase = 4.2*index
        finish = .917+.067*ratio**2+.032*sin(phase)
        rows = []
        for level,width,depth,radius in [(1.566,.086,-.09,.021),(1.49,.128,-.14,.042),
                (1.41,.145,-.16,.043),(1.325,.152,-.181,.04),(1.245,.147,-.205,.039),
                (1.16,.155,-.191,.036),(1.083,.15,-.183,.032),(finish+.041,.147,-.185,.018),
                (finish,.147,-.177,.0005)]:
            wave = clamp((1.53-level)*3.5)
            east = width*sin(angle)+wave*.005*sin(10*level+phase*.16)+.005*sin(phase)*wave
            front = depth+abs(depth)*(.98-.65*wave)*(1-cos(angle))+.01*cos(phase+wave*2)
            front += wave*.004*cos(10*level+phase*.22)
            rows.append((east,level,front,radius,.53*radius))
        axis = (-cos(angle*.81),0,-sin(angle*.81))
        back = back_weights(model,ratio)
        lock('Waves',back,index,rows,axis=axis,steps=(12,8),sides=(7,5))
        if not model.low and index%3==0:
            lock('Silk strands',back,2,[(east+.011*sin(level*12),level,front-.018,wide*.12,deep*.14)
                 for east,level,front,wide,deep in rows],axis=axis,steps=(10,8),sides=(4,4),ink=.11)


def tresses(model,lock):
    def fall(point,progress):
        return blend(point.y,[(1.12,'braid_right_3'),(1.239,'braid_right_2'),(1.358,'braid_right_1'),(1.475,'head')])
    for index in range(3 if model.low else 5):
        strand = (index+1)//2*(-1 if index%2 else 1)
        offset = strand*.009
        tip = 1.016+.031*abs(strand)+.018*sin(3.5*strand)
        rows = [(-.095+offset*.35,1.488,.064,.009,.006),(-.113+offset*.42,1.419,.082,.015,.008),
                (-.126+offset*.72,1.349,.138,.014,.008),(-.128+offset,1.288,.177,.013,.007),
                (-.129+offset,1.215,.184-.002*strand,.012,.006),
                (-.128+offset*1.1,tip+.061,.18,.008,.004),(-.127+offset*1.3,tip+.017,.173,.004,.002),
                (-.119+offset*1.52,tip,.169+.004*strand,.0004,.0003)]
        lock('Front lengths',fall,index,rows,along=(0,-1,0),sides=(6,4),steps=(17,12),ring=False,ink=.19)


def beret(model):
    def tilt(point,angle,progress,index):
        point.y += .142*point.x+.005*sin(4*angle)
        return point
    model.sweep('Beret','head','fff8f6',KNIT,[(east,height,-.013,wide,deep,shade) for east,height,wide,deep,shade in
                [(-.032,1.664,.025,.027,1),(-.031,1.658,.076,.082,1),(-.029,1.635,.136,.122,1),
                 (-.022,1.607,.169,.168,.99),(-.012,1.577,.169,.169,.85),(-.006,1.552,.152,.161,.72),
                 (0,1.543,.131,.136,.64)]],(48,24),along=(0,-1,0),shape=tilt,uv=(0,.09,1,.62))
    for label,shade,height,radius,half in [('Hat band',PLUM,1.547,.146,.011),('Hat piping',BRASS,1.541,.148,.002)]:
        model.sweep(label,'head',shade,LEATHER if label=='Hat band' else GOLD,
                    [(0,height+sign*half,-.009,radius,radius+.006) for sign in [1,-1]],(42,20),along=(0,-1,0),shape=tilt)
    model.stud('Beret stem','head',ROSE,(-.034,1.664,-.013),.015,LEATHER)
    model.sweep('Rose clip','head','ffc9d6',LEATHER,[(.085+.8*offset,1.49+.22*offset,.113-.56*offset,
                .0068*width,.0031*width) for offset,width in [(-.029,.28),(-.027,.8),(-.023,1),
                (.022,1),(.027,.76),(.029,.23)]],(10,6),axis=(0,1,0),ink=.23)
    for index in range(6):
        offset = (index-2.5)*.0086
        center = (.086+.8*offset,1.49+.22*offset+.002*(-1)**index,.115-.56*offset)
        model.sweep('Rose spots','head','a85570',LEATHER,[(center[0]+.56*step,center[1],center[2]+.8*step,
                    radius,radius*.8) for step,radius in [(0,.0031),(.0011,.003),(.0016,.0018)]],
                    (7,4),axis=(0,1,0),ink=.07)
