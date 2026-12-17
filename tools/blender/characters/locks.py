"""Thin closed strand cards. Fold UVs across both faces, preserve the wardrobe cut ranges."""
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

    def card(label, bone, index, rows, axis, along, count, ink, loose):
        part = model.parts[label]
        first, offset, loop = len(part.points), len(part.faces), len(part.loops)
        sections = []
        for slot,(east,height,front,wide,deep) in enumerate(rows):
            unit = slot/(len(rows)-1)
            shade = .70+.30*clamp(unit*4)+.21*unit**3
            sections.append((east,height,front,wide,deep,shade))
        model.sweep(label,bone,colors[index%5],HAIR,sections,count,axis=axis,along=along,ink=ink)
        strip = int(loose)*2 + index%2
        across = [sin(tau*step/count-pi) for step in range(count)]
        for face in part.faces[offset:]:
            for vertex in face:
                station, sample = divmod(vertex-first,count)
                unit = station/(len(rows)-1)
                width = .5+.49*across[sample]/max(across)
                if label=='Crown':
                    width,unit = .5+.21*across[sample],unit*.68
                part.loops[loop] = ((8+124*(strip+width))/1024,(521+493*unit)/1024)
                loop += 1

    def lock(label, bone, index, rows, *, axis=(1,0,0), along=None, sides=(8,5), steps=None, ink=.44):
        count = sides[int(low)] if isinstance(sides,tuple) else sides
        if steps:
            rows = list(curved(rows,steps[int(low)]))
        if label=='Crown':
            card(label,bone,index,rows,axis,along,count,ink,False)
            return
        if bone=='head':
            joint = 'hair_side_'+('left' if rows[-1][0]>0 else 'right')+'_2'
            if label in ('Crest','Flyaways') and rows[-1][1]>1.484:
                joint = 'ahoge'
            def bend(point,progress):
                weight = progress**2*(.82 if label=='Flyaways' else .52)
                return {'head':1-weight,joint:weight}
            bone = bend
        loose = ink<.2
        split = {
            (8,14):(6,14,3,10), (8,8):(5,9,3,7), (7,13):(5,13,4,7),
            (7,16):(5,15,3,13), (6,12):(4,11,3,10), (6,11):(4,11,4,6),
            (6,9):(4,8,4,6), (5,8):(3,8,3,6), (5,10):(4,10,3,4),
        }.get((count,len(rows)))
        main = rows
        if label=='Sideburns' and low:
            split = None
        if split and not loose:
            count,stations,edges,samples = split
            if stations!=len(rows):
                main = list(curved(rows,stations-1))
            lifted = []
            sign = 1 if index%2 else -1
            back = label in ('Tussled nape','Waves','Undercoat')
            for sample,(east,height,front,wide,deep) in enumerate(curved(rows,samples-1)):
                unit = sample/(samples-1)
                arc = sin(pi*unit)
                sweep = (.65*wide*arc+.017*unit*unit)*sign
                rise = (.007 if her else .011)*arc
                east += axis[0]*sweep + (.052*east*arc if back else 0)
                front += axis[2]*sweep + (-rise if back else rise)
                height += .007*arc - (.007+.005*sin(index*4))*unit**3
                if her and label in ('Waves','Sideburns'):
                    root = clamp((height-1.511)/.102)
                    east *= 1-.79*root
                    front *= 1-.88*root
                    height += (.004 if label=='Waves' else .009)*root
                lifted.append((east,height,front,wide*.31+.00012,deep*.094+.00006))
            card(label,bone,index+1,lifted,axis,along,edges,.07,True)
        depth = .25 if loose else (.42 if her else .48)
        shaped = [(east,height,front,wide*(1.15 if loose else 1.09),max(.00013,thickness*depth))
                  for east,height,front,wide,thickness in main]
        card(label,bone,index,shaped,axis,along,count,.51*ink,loose)

    lock('Crown','head',3,[(0,height,depth,width,thickness) if her else
         (0,1.451+.88*(height-1.451),depth,.86*width,.96*thickness) for height,depth,width,thickness in
         [(1.608,-.008,.009,.009),(1.598,-.01,.058,.06),(1.565,-.008,.099,.105),
          (1.525,-.009,.120,.123),(1.495,-.026,.123,.113),(1.46,-.045,.115,.092),
          (1.431,-.049,.087,.074),(1.403,-.047,.064,.05),(1.377,-.051,.013,.019)]],
         sides=(22,14),steps=(10,7),along=(0,-1,0))
    if her:
        fringe(model,lock)
        temples(model,lock)
        waves(model,lock)
        tresses(model,lock)
        beret(model)
        sprout = [(-.103,1.514,.055,.004,.003),(-.136,1.481,.05,.005,.003),
                  (-.148,1.426,.047,.003,.002),(-.135,1.388,.079,.0004,.0003)]
    else:
        short_cut(model,lock)
        sprout = [(-.014,1.562,.011,.008,.006),(-.039,1.586,.043,.009,.006),
                  (-.068,1.585,.042,.005,.003),(-.087,1.603,.024,.00035,.00025)]
    lock('Wisps','ahoge',2,sprout,axis=(0,0,1),steps=(10,6),sides=(6,4),ink=.24)
    level = model.guide['eyeLine']
    summit = max(point.y for label in set(model.parts)-base for point in model.parts[label].points
                 if model.parts[label].surface[0][0]==HAIR)
    slope = (model.guide['crown']-level-.039)/(summit-1.49)
    for label in set(model.parts)-base:
        for point in model.parts[label].points:
            if her:
                if label in ('Sideburns','Front lengths'):
                    tuck = clamp(1-abs(point.y-1.414)/.143)
                    point.z -= .044*tuck*tuck*(3-2*tuck)
                    point.x *= 1+.065*tuck
                point.x *= 1-.072*clamp((point.y-1.32)/.14)
            point.y = level+point.y-1.451+(slope-1)*max(0,point.y-1.49)
    total = sum(part.count for part in model.parts.values() if part.surface[0][0]==HAIR)
    print('HAIR',model.who,'low' if low else 'full',total,flush=True)
    assert total <= (4500 if low else 9000)
    assert total == ((8346,2500) if her else (8916,3476))[low], 'Wardrobe index ranges changed'


def fringe(model, lock):
    cuts = [(-.098,1.404,-.027,.028),(-.073,1.446,-.019,.029),(-.048,1.451,-.008,.026),
            (-.024,1.454,-.001,.024),(.003,1.455,.008,.024),(.023,1.466,.014,.019),
            (.106,1.418,.015,.033)]
    for index,(tip,end,bow,size) in enumerate(cuts):
        rows = []
        steps = 7 if model.low else 13
        for sample in range(steps+1):
            unit = 1-(1-sample/steps)**1.48
            arc = sin(unit*pi)
            east = tip*unit+.022*(1-unit)+bow*arc
            level = 1.57*(1-unit)+end*unit+.016*arc
            front = .121-.086*(1-unit)**3+.012*arc-3.9*east**2+.003*sin(index*4)*arc
            if 0<index<6:
                wide = size*(.61+.39*arc)*(1-unit**14)**.73+.0004
            else:
                wide = size*(.37*(1-unit)+.86*arc**.86)*(1-.28*unit**2)+.0004
            rows.append((east,level,front,wide,.36*wide))
        axis = (1,0,-6*tip)
        lock('Fringe','head',index,rows,axis=axis)
        if not model.low and 0<index<6:
            lock('Flyaways','head',index,[(east+.013-.022*slot/7,level-.004,front+.011,
                 wide*.12,wide*.07) for slot,(east,level,front,wide,deep) in enumerate(rows[::2]+rows[-1:])],
                 axis=axis,sides=(4,4),ink=.12)


def temples(model,lock):
    for side,sign in SIDES:
        def silk(point,progress):
            prefix = 'hair_side_'+side
            return blend(point.y,[(1.23,prefix+'_2'),(1.416,prefix+'_1'),(1.515,'head')])
        for index in range(2 if model.low else 3):
            offset = (.0,.026,-.017)[index]
            scale = (1.,.85,.19)[index]
            rows = [(.033,1.597,.026,.014),(.083+offset*.29,1.562,.07-offset,.028),
                    (.106+offset*.42,1.521,.079-offset,.033),
                    (.112+offset*.51,1.459,.077-offset,.027),(.105+offset*.91,1.384,.108-offset,.03),
                    (.09+offset,1.324,.145-offset*.37,.026),(.084+offset,1.254,.171-offset*.28,.023),
                    (.083+offset*1.21,1.147,.165,.02),(.087+offset*1.28,1.084+.017*sign+.55*offset,.16,.009),
                    (.103+offset*1.52,1.039+.021*sign+.72*offset,.156,.00035)]
            lock('Sideburns',silk,index,[(east*sign,height,front,radius*scale,.59*radius*scale)
                 for east,height,front,radius in rows],axis=(.9,0,-sign),sides=(5,4) if index==2 else (7,5),
                 steps=(15,9),ink=.17 if index==2 else .33)
        for index in range(2 if model.low else 6):
            high = 1.491-.019*index+.013*sign
            if index in (0,2,3):
                reach = .198+.025*sign+.021*sin(index*2.37)
                rows = [(.087+.003*index,1.535,.068),(.116,high,.074),(.143,high-.039,.064),
                        (.095+reach*.4,high-.064-.008*index,.032),(reach,high-.059-.011*index,-.008)]
            else:
                sway = .017*sin(index*4.2)+.017*sign
                rows = [(.112,1.489,.078+sway*.2),(.125,1.373,.108+sway*.3),(.114+sway*.4,1.283,.164),
                        (.107+sway,1.162,.171),(.106+sway*1.64,1.05+.042*cos(index),.154)]
            lock('Sideburns',silk,index,[(sign*east,level,front,wide,.57*wide)
                 for (east,level,front),wide in zip(rows,(.0018,.002,.0017,.001,.00022))],
                 axis=(0,0,1),sides=(4,3),steps=(9,6),ink=.08)


def back_weights(model,sign):
    prefix = 'hair_'+('left' if sign>0 else 'right')
    keys = [(.991,prefix+'_3'),(1.209,prefix+'_2'),(1.36,prefix+'_1'),(1.465,'head')] if model.her else [
            (1.405,prefix+'_2'),(1.46,prefix+'_1'),(1.509,'head')]
    return lambda point,progress: blend(point.y,keys)


def short_cut(model,lock):
    """Guide curves in mm relative to eye line: east, height, front, half width."""
    def tuft(name,index,guide,axis,steps,sides,*,bone='head',thickness=.5,ink=.34):
        rows = [(east*.001,1.451+height*.001,front*.001,width*.001,width*thickness*.001)
                for east,height,front,width in guide]
        lock(name,bone,index,rows,axis=axis,steps=steps,sides=sides,ink=ink)

    bangs = [
        [(-37,102,34,12),(-74,79,63,25),(-93,38,64,21),(-89,-7,60,13),(-84,-22,58,6),(-69,-34,62,.32)],
        [(-25,111,45,11),(-55,89,86,25),(-74,49,94,22),(-76,9,88,12),(-70,-9,89,6),(-57,-22,94,.28)],
        [(-20,105,51,10),(-30,87,94,18),(-36,53,112,9),(-35,23,114,3),(-30,3,112,.23)],
        [(-15,112,39,11),(-22,96,90,19),(-21,59,121,18),(-16,20,121,8),(-6,-6,118,.25)],
        [(-18,116,45,10),(-13,97,96,22),(-8,57,129,19),(-1,20,130,15),(9,-2,125,9),(25,-13,119,.29)],
        [(-12,109,49,10),(9,90,96,23),(13,53,121,13),(18,24,119,6),(28,6,113,.28)],
        [(-7,113,36,12),(28,93,85,23),(41,62,109,21),(49,34,106,10),(61,8,99,.32)],
        [(4,108,36,10),(51,85,82,26),(75,45,92,25),(83,10,84,14),(78,-10,82,7),(65,-24,82,.28)]]
    for index,guide in enumerate(bangs):
        axis = (1,0,-.009*guide[-1][0])
        tuft('Fringe',index,guide,axis,(13,7),(8,5),thickness=.41)
        if not model.low and 2<=index<=6:
            offset = (-19,8,-24,11,-10)[index-2]
            split = [(east+offset*slot/(len(guide)-1),height-slot,front+3+.26*wide,wide*.13+.12)
                     for slot,(east,height,front,wide) in enumerate(guide)]
            tuft('Flyaways',index,split,axis,(7,7),4,ink=.12)

    crests = [
        [(-6,109,10,9),(-57,121,34,22),(-90,94,37,20),(-108,66,25,11),(-135,64,18,.32)],
        [(-8,114,16,10),(-34,125,55,22),(-62,96,90,22),(-85,64,98,13),(-112,51,85,.29)],
        [(-17,111,31,8),(-10,125,72,19),(4,100,112,18),(19,65,133,12),(49,41,120,.25)],
        [(-24,104,23,10),(-4,132,49,20),(31,110,95,26),(70,77,106,18),(106,73,83,.26)],
        [(-18,106,9,11),(26,126,37,24),(77,101,63,23),(107,71,57,13),(134,64,24,.29)]]
    for index,guide in enumerate(crests):
        tuft('Crest',index+1,guide,(-.6 if index<2 else .6,1,-.6),(13,8),(8,6),thickness=.43)

    for side,sign in SIDES:
        prefix = 'hair_side_'+side
        def temple(point,progress):
            return blend(point.y,[(1.417,prefix+'_2'),(1.475,prefix+'_1'),(1.511,'head')])
        layers = [
            [(51,97,22,12),(89,64,56,27),(95,10,57,27),(87,-21,56,20),(87,-34,52,11),(85,-51,48,.32)],
            [(46,100,14,13),(94,71,20,30),(107,12,22,31),(96,-34,19,27),(83,-54,14,16),(75,-65,16,6),(72,-74,23,.31)],
            [(62,83,-13,11),(93,56,-23,34),(107,5,-25,33),(94,-39,-17,22),(80,-59,-9,16),(64,-81,-18,.26)]]
        for index,guide in enumerate(layers):
            rows = [(sign*east,height+sign*(2-index),front,wide) for east,height,front,wide in guide]
            tuft('Sideburns',index+3,rows,(.32*sign,0,-1),(10,6),(6,4),bone=temple,thickness=.46)
    nape(model,lock)
    wind(model,tuft)


def wind(model,tuft):
    lifted = [
        [(-14,112,5,6),(11,140,-18,12),(58,148,-43,6),(106,128,-63,.26)],
        [(-31,104,16,7),(-72,119,46,13),(-108,109,49,8),(-132,122,34,.28)],
        [(17,99,23,9),(66,128,54,15),(108,107,39,9),(145,113,14,.3)],
        [(-66,77,48,7),(-100,58,74,12),(-126,38,60,8),(-152,37,33,.27)],
        [(71,75,55,8),(105,45,71,12),(128,25,51,7),(150,21,26,.25)],
        [(-78,53,27,9),(-110,25,56,14),(-122,-9,55,7),(-119,-37,41,.22)],
        [(84,43,31,8),(117,13,52,13),(119,-8,48,8),(133,-21,29,.27)],
        [(-67,95,-16,7),(-114,93,-39,14),(-138,73,-52,8),(-151,44,-76,.25)],
        [(72,91,-7,8),(114,88,-32,12),(140,62,-60,8),(144,39,-86,.29)],
        [(-42,74,-73,8),(-72,85,-110,12),(-91,77,-130,9),(-102,88,-147,.23)],
        [(39,68,-70,7),(58,35,-121,14),(65,9,-140,7),(88,4,-154,.24)]]
    for index,guide in enumerate(lifted):
        tuft('Flyaways',index,guide,(0,1,.5) if index<5 else (0,0,1) if index<9 else (1,0,0),
             (10,5),4,ink=.19)
    if not model.low:
        for index in range(7):
            guide = [(east*(1.04 if index<5 else .92),height+8-7*slot,front+14,.23*wide+.11)
                     for slot,(east,height,front,wide) in enumerate(lifted[index])]
            tuft('Flyaways',index+1,guide,(0,0,1),(7,7),4,ink=.09)


def nape(model,lock):
    for layer,count in enumerate((10,5) if model.low else (12,7)):
        for index in range(count):
            angle = (2*index/(count-1)-1)*(1.59+.21*layer)
            phase = index*4.14+layer*2.2
            drift = sin(phase)
            finish = 1.384+.014*drift+.009*angle**2+.046*layer
            scale = 1-.154*sin(angle)**2
            flick = (1-layer)*.054*sin(angle)**6
            profile = [(.021,1.573,.19,.01),(.071,1.564+.008*layer+.006*drift,.12,.032),
                       (.112+.009*layer,1.514+.015*layer,-.042,.038),(.119+.016*layer,1.464+.033*layer,.018,.03),
                       (.098+.043*layer+.26*flick,finish+.034,.044*drift,.016),
                       (.086+.056*layer+.59*flick,finish+.013,.115*drift,.007),
                       (.088+.068*layer+.011*drift+flick,finish,.21*drift,.0003)]
            rows = [(radius*scale*sin(angle+turn),height,-.01-radius*cos(angle+turn),wide,.47*wide)
                    for radius,height,turn,wide in profile]
            lock('Tussled nape',back_weights(model,angle),index+layer,rows,axis=(-cos(angle),0,-sin(angle)),
                 sides=(6,5-layer),steps=(11-layer,7),ink=.31)
    for index in range(5):
        angle = (index-2)*.58
        rows = [(radius*sin(angle+turn),level,-.021-radius*cos(angle+turn),wide,.51*wide)
                for radius,level,turn,wide in [(.085,1.483,-.07,.013),(.095,1.427,.04,.034),
                (.072,1.396,.12,.021),(.061,1.38,.1,.008),(.068+.007*cos(6*angle),1.362+.009*sin(4*angle),.19*sin(3*angle),.00033)]]
        lock('Undercoat',back_weights(model,angle),3,rows,axis=(-cos(angle),0,-sin(angle)),
             sides=(6,4),steps=(7,5),ink=.26)


def waves(model,lock):
    count = 10 if model.low else 13
    for index in range(count):
        ratio = 2*index/(count-1)-1
        angle = ratio*1.42
        phase = 4.2*index
        finish = .898+.073*ratio**2+.026*sin(phase)
        rows = []
        for level,width,depth,radius in [(1.607,.014,-.024,.015),(1.587,.067,-.078,.028),(1.535,.116,-.132,.041),
                (1.463,.132,-.148,.043),(1.39,.141,-.164,.045),(1.282,.148,-.191,.041),
                (1.16,.155,-.191,.036),(1.083,.15,-.183,.032),(finish+.062,.147,-.185,.021),
                (finish+.027,.149,-.188,.01),(finish,.154,-.184,.00036)]:
            wave = clamp((1.53-level)*3.5)
            wind = clamp((1.16-level)/.23)**2
            east = width*sin(angle)+wave*.005*sin(10*level+phase*.16)+.005*sin(phase)*wave
            east += wind*(.013+.013*sin(phase))
            front = depth+abs(depth)*(.98-.65*wave)*(1-cos(angle))+.01*cos(phase+wave*2)
            front += wave*.004*cos(10*level+phase*.22)
            temple = ratio**2*clamp((level-1.277)/.14)*clamp((1.609-level)/.12)
            front += .061*temple
            radius += .016*temple
            rows.append((east,level,front,radius,.53*radius))
        axis = (-cos(angle*.81),0,-sin(angle*.81))
        back = back_weights(model,ratio)
        lock('Waves',back,index,rows,axis=axis,steps=(12,7),sides=(7,5))
        if index in (0,count-1) or (not model.low and index%3==0):
            strand = []
            for east,level,front,wide,deep in rows[3:]:
                drift = clamp((1.34-level)/.44)
                strand.append((east+.029*ratio*sin(pi*drift)+.037*drift**3,level-.025*drift,
                               front-.023*sin(pi*drift),wide*.085+.00015,deep*.092+.00011))
            lock('Silk strands',back,2,strand,axis=axis,steps=(10,8),sides=(4,3),ink=.09)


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
        lock('Front lengths',fall,index,rows,along=(0,-1,0),sides=(6,4),steps=(17,12),ink=.21)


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
