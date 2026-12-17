"""Thin closed strand cards. Fold UVs across both faces, preserve the wardrobe cut ranges."""
from math import sin, cos, pi, tau
from mathutils import Vector
from tailor import HAIR, GOLD, KNIT, LEATHER, ROSE, PLUM, BRASS, blend, clamp, linear
from rig import SIDES


def sample_curve(rows, unit):
    position = unit*(len(rows)-1)
    slot = min(int(position),len(rows)-2)
    unit = position-slot
    left, right = rows[slot:slot+2]
    previous, following = rows[max(0,slot-1)], rows[min(len(rows)-1,slot+2)]
    return tuple(start+(end-start)*unit**2*(3-2*unit)+unit*(1-unit)*
                 ((end-before)*(1-unit)-(after-start)*unit)*.5
                 for before,start,end,after in zip(previous,left,right,following))


def curved(rows, steps):
    return (sample_curve(rows,index/steps) for index in range(steps+1))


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
        strip = 0 if label=='Crown' else 3 if loose else 1+index%2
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
        if split and not loose:
            count,stations,edges,samples = split
            if stations!=len(rows):
                main = list(curved(rows,stations-1))
            lifted = []
            sign = 1 if index%2 else -1
            back = label in ('Tussled nape','Undercoat')
            for sample,(east,height,front,wide,deep) in enumerate(curved(rows,samples-1)):
                unit = sample/(samples-1)
                arc = sin(pi*unit)
                sweep = (.65*wide*arc+.017*unit*unit)*sign
                rise = (.007 if her else .011)*arc
                east += axis[0]*sweep + (.052*east*arc if back else 0)
                front += axis[2]*sweep + (-rise if back else rise)
                height += .007*arc - (.007+.005*sin(index*4))*unit**3
                lifted.append((east,height,front,wide*.31+.00012,deep*.094+.00006))
            card(label,bone,index+1,lifted,axis,along,edges,.07,True)
        depth = .21 if loose else .36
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
        fringe(model)
        temples(model)
        waves(model)
        beret(model)
        sprout = [(-.103,1.514,.055,.004,.003),(-.136,1.481,.05,.005,.003),
                  (-.148,1.426,.047,.003,.002),(-.135,1.388,.079,.0004,.0003)]
    else:
        short_cut(model,lock)
        sprout = [(-.014,1.562,.011,.008,.006),(-.039,1.586,.043,.009,.006),
                  (-.068,1.585,.042,.005,.003),(-.087,1.603,.024,.00035,.00025)]
    lock('Wisps','ahoge',2,sprout,axis=(0,0,1),steps=(10,6),sides=(5 if her else 6,4),ink=.24)
    level = model.guide['eyeLine']
    summit = max(point.y for label in set(model.parts)-base for point in model.parts[label].points
                 if model.parts[label].surface[0][0]==HAIR)
    slope = (model.guide['crown']-level-.039)/(summit-1.49)
    for label in set(model.parts)-base:
        for point in model.parts[label].points:
            if her:
                point.x *= 1-.072*clamp((point.y-1.32)/.14)
            point.y = level+point.y-1.451+(slope-1)*max(0,point.y-1.49)
    total = sum(part.count for part in model.parts.values() if part.surface[0][0]==HAIR)
    print('HAIR',model.who,'low' if low else 'full',total,flush=True)
    assert total <= (4500 if low else 9000)
    assert total == ((8346,2500) if her else (8916,3476))[low], 'Wardrobe index ranges changed'


def ribbon(model, label, shape, weights, columns, rows, strip, tint, ink, *, reverse=False):
    part = model.parts[label]
    width, length = columns[model.low], rows[model.low]
    start = len(part.points)
    stride = width*2
    color = linear(tint)
    coords = []
    def sample(along, across, outside):
        return Vector(shape(clamp(along),max(-1,min(1,across)),outside))
    for row in range(length):
        along = row/(length-1)
        shade = .71+.29*clamp(along*3.6)+.18*along**3
        for index in range(stride):
            outside = (index<width)==reverse
            across = abs(index-width+.5)-.5
            unit = across/(width-1)
            across = unit*2-1
            point = sample(along,across,outside)
            down = sample(along+.005,across,True)-sample(along-.005,across,True)
            cross = sample(along,across+.005,True)-sample(along,across-.005,True)
            normal = down.cross(cross).normalized()
            part.hair_normals.append(normal if outside!=reverse else -normal)
            part.points.append(point)
            part.weights.append(weights(point,along))
            part.tint.append(tuple(value*shade for value in color))
            part.surface.append((HAIR,ink))
            coords.append(((8+124*(strip+.012+.976*unit))/1024,(521+493*along)/1024))

    def quad(*corners):
        part.faces.append(tuple(start+corner for corner in corners))
        part.loops.extend(coords[corner] for corner in corners)

    for row in range(length-1):
        for index in range(stride):
            first = row*stride+index
            after = row*stride+(index+1)%stride
            quad(first,first+stride,after+stride,after)
    top = length*stride
    for index in range(width-1):
        quad(index,index+1,stride-2-index,stride-1-index)
        quad(top-1-index,top-2-index,top-stride+index+1,top-stride+index)


def fringe(model):
    def bend(point,along):
        return blend(along**2*.22,[(0,'head'),(1,'hair_side_right_1')])

    def veil(along,across,outside):
        tip = clamp((across+.28)/1.28)
        end = 1.439+.021*tip**2+.016*tip**9-.033*max(0,-across)**7
        level = 1.582+(end-1.582)*along+.011*sin(pi*along)
        east = .013-.048*along+(.043+.031*sin(pi*along*.71))*across
        east -= .014*sin(pi*along)*max(0,-across)
        front = .128-.068*(1-along)**3+.006*sin(pi*along)-3.48*east**2
        front += .015*clamp((.025-east)/.053)*clamp((.104+east)/.04)*sin(.7*pi*along)**2
        return east,level,front-(0 if outside else .009)

    ribbon(model,'Fringe',veil,bend,(13,6),(11,6),0,'211f2b',.09)
    for row,count in enumerate((4,3)):
        for index in range(count):
            center = (2*index+1-count)/4
            def panel(along,across,outside):
                span = .422-.29*along**6
                east,level,front = veil(along,center+across*span+.042*sin(pi*along+index),True)
                level -= (.006+.005*cos(4*index+row)+.004*across)*along**5
                lift = .0027+row*.0034+.0016*(1-across**2)+.001*sin(pi*along+index)
                return east,level,front+lift-(0 if outside else .0011)
            ribbon(model,'Fringe',panel,bend,(3,2),(9,6),1+(index+row)%3,'282636',.025)


def temples(model):
    for side,sign in SIDES:
        prefix = 'hair_side_'+side
        def fall(point,along):
            if sign>0:
                return blend(point.y,[(1.23,prefix+'_2'),(1.416,prefix+'_1'),(1.515,'head')])
            return blend(point.y,[(1.12,'braid_right_3'),(1.239,'braid_right_2'),(1.335,'braid_right_1'),
                                  (1.397,prefix+'_2'),(1.455,prefix+'_1'),(1.526,'head')])

        guide = [(.027,1.588,.03,.022),(.088,1.542,.078,.034),(.112,1.451,.071,.037),
                 (.111,1.377,.096,.034),(.106,1.302,.158,.032),(.095,1.219,.183,.029),
                 (.099,1.127,.173,.021),(.115,1.054+.022*sign,.153,.006)]
        def curtain(along,across,outside):
            east,level,front,radius = sample_curve(guide,along)
            turn = .93-.7*along**2
            offset = radius*across
            depth = .005*(1-across**2)-(0 if outside else .012)
            return (sign*(east+depth*turn)+offset*cos(turn),level+.019*sign*across*along**3,
                    front-sign*offset*sin(turn)+depth)

        ribbon(model,'Sideburns',curtain,fall,(5,3),(14,8),0,'252331',.08)
        for index in range(2):
            def panel(along,across,outside):
                shift = (index-.5)*.78+.16*sin(along*4+index)
                east,level,front = curtain(along,shift+across*(.75-.14*along**4),True)
                lift = .003+.003*index+.002*sin(pi*along)-(0 if outside else .0013)
                east += sign*(.015*index-.016)*along**4
                return east+sign*lift,level+(.014-.043*index-.018*across)*along**5,front+lift
            ribbon(model,'Sideburns',panel,fall,(3,2),(14,8),1+index,'2d2938',.04)


def waves(model):
    guide = [(1.603,.033,-.01,.033,1.82),(1.576,.093,-.009,.098,1.99),
             (1.515,.13,-.01,.134,2.04),(1.444,.137,-.019,.141,2.04),
             (1.367,.141,-.057,.127,1.77),(1.29,.145,-.111,.094,1.52),
             (1.19,.149,-.13,.082,1.43),(1.074,.145,-.137,.068,1.38),
             (.931,.136,-.139,.065,1.33)]

    def bend(point,along):
        prefix = 'hair_'+('left' if point.x>0 else 'right')
        return blend(point.y,[(1.006,prefix+'_3'),(1.20,prefix+'_2'),(1.361,prefix+'_1'),(1.46,'head')])

    def curtain(along,across,outside):
        level,radius,center,depth,wrap = sample_curve(guide,along)
        angle = across*wrap
        fall = clamp((along-.18)*1.7)
        hem = .078*across**2+.011*sin(across*13)+.005*cos(across*27)
        offset = .003*fall*sin(9*across+4*along)-(0 if outside else .017+.011*sin(pi*along))
        east = (radius+offset)*sin(angle)+.007*sin(7*along)*fall+.011*along**6
        front = center-(depth+offset)*cos(angle)+.004*fall*sin(7*along+5*across)
        return east,level+hem*along**5,front

    ribbon(model,'Waves',curtain,bend,(25,11),(17,10),0,'242331',.08,reverse=True)
    count = 8 if model.low else 9
    for layer in range(2):
        for index in range(count-layer):
            center = (2*index+1+layer-count)/count
            phase = 3.71*index+1.94*layer
            def sweep(along,across,outside):
                travel = .198+.802*along
                width = (.113+.012*cos(phase))*(1.0+.37*sin(pi*along)-.66*along**6)
                path = center+width*across+.031*sin(6*along+phase)*sin(pi*along)
                east,level,front = curtain(travel,path,True)
                taper = clamp((along-.74)/.26)**2
                spine = curtain(travel,center,True)
                east += taper*(spine[0]+.007*across*cos(center)-east)
                front += taper*(spine[2]+.007*across*sin(center)-front)
                level += taper*(spine[1]-level)
                lift = .0035+.005*layer+.0025*(1-across**2)+.0018*sin(phase+5*along)
                lift -= .016*(1-clamp(along*5))**2+(0 if outside else .0014)
                angle = path*(2-.68*along)
                end = .045+.023*sin(phase)+.004*across+.012*cos(phase*2)
                return east+lift*sin(angle),level-end*along**5,front-lift*cos(angle)
            ribbon(model,'Waves',sweep,bend,(4,2),(12,7),1+(index+layer)%3,
                   ('272534','242231','2b2837')[index%3],.024,reverse=True)
    for index in range(3 if model.low else 5):
        sign = (-1)**index
        def flyaway(along,across,outside):
            path = sign*(.94-.102*index+.05*sin(5*along))
            east,level,front = curtain(.29+.71*along,path,True)
            wind = sin(pi*along)*(.013+.005*sin(7*along+index))
            return (east+wind*sign+.022*along**4+across*(.00075-.00052*along),
                    level-.043*along**5,front-wind-(.00035 if outside else 0))
        ribbon(model,'Silk strands',flyaway,bend,(2,2),(9 if index<2 else 10,6 if index<2 else 7),
               1+index%3,'353348',.02,reverse=True)


def back_weights(model,sign):
    prefix = 'hair_'+('left' if sign>0 else 'right')
    keys = [(1.405,prefix+'_2'),(1.46,prefix+'_1'),(1.509,'head')]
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
