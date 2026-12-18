"""Combed almond bevels. Guides in millimetres relative to the eye line."""
from math import sin, cos, pi, tau, asin, atan2
import bpy
from mathutils import Vector, Quaternion
from tailor import HAIR, GOLD, KNIT, LEATHER, ROSE, PLUM, BRASS, blend, clamp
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


def curve(label, coordinates, flat=False):
    data = bpy.data.curves.new(label, 'CURVE')
    data.dimensions = '2D' if flat else '3D'
    spline = data.splines.new('POLY')
    spline.points.add(len(coordinates)-1)
    for point, coordinate in zip(spline.points, coordinates):
        point.co = (*coordinate, 1)
    obj = bpy.data.objects.new(label, data)
    bpy.context.collection.objects.link(obj)
    return obj


def bevel(label, rows, sides, aspect, normal):
    centers = [Vector(row[:3]) for row in rows]
    offsets = [(center-previous).length for previous, center in zip(centers, centers[1:])]
    lengths = [sum(offsets[:index]) for index in range(len(rows))]
    angles = [tau*index/sides for index in range(sides)]
    minimum = min(map(cos,angles))
    lens = curve('Almond', [(cos(angle), aspect*sin(angle)*(1-.28*cos(angle)**2), 0)
                            for angle in angles], True)
    lens.data.splines[0].use_cyclic_u = True
    taper = curve('Taper', [(index, max(.21, row[3]), 0) for index,row in enumerate(rows)], True)
    guide = curve(label, centers)
    guide.data.bevel_mode = 'OBJECT'
    guide.data.bevel_object = lens
    guide.data.taper_object = taper
    evaluated = guide.evaluated_get(bpy.context.evaluated_depsgraph_get())
    try:
        mesh = evaluated.to_mesh()
        assert len(mesh.vertices)==len(rows)*sides
        for index, center in enumerate(centers):
            ring = [mesh.vertices[index*sides+step].co-center for step in range(sides)]
            axis = ring[0].normalized()
            tangent = ring[1].cross(axis).normalized()
            outward = Vector(normal(center))
            width = outward.cross(tangent).normalized()
            tilt = Quaternion(tangent, atan2(tangent.dot(axis.cross(width)),axis.dot(width)))
            across = width.cross(tangent)
            for angle, offset in zip(angles, ring):
                shade = (width*cos(angle)*.52+across*sin(angle)).normalized()
                if rows[-1][1]<-230 and label in ('Sideburns','Waves','Silk strands'):
                    shade = shade.lerp(outward.normalized(),.79).normalized()
                yield center+tilt@offset, shade, ((cos(angle)-minimum)/(1-minimum),lengths[index]/lengths[-1])
    finally:
        evaluated.to_mesh_clear()
        for obj in (guide, taper, lens):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.curves.remove(data)


def weight(label, sign, height, along, long):
    side = 'left' if sign>0 else 'right'
    fringe = 'hair_side_'+side
    back = 'hair_'+side
    if label=='Wisps':
        return blend(along, [(0,'head'),(1,'ahoge')])
    if label=='Fringe':
        return blend(.26*along**2, [(0,'head'),(1,fringe+'_1')])
    if label=='Sideburns':
        if long and sign<0:
            return blend(height,[(-331,'braid_right_3'),(-212,'braid_right_2'),(-116,'braid_right_1'),
                                 (-54,fringe+'_2'),(4,fringe+'_1'),(75,'head')])
        levels = (-221,-35,64) if long else (-31,22,72)
        return blend(height, list(zip(levels, (fringe+'_2',fringe+'_1','head'))))
    if long:
        return blend(height,[(-445,back+'_3'),(-251,back+'_2'),(-90,back+'_1'),(9,'head')])
    return blend(height,[(-65,back+'_2'),(0,back+'_1'),(75,'head')])


def cutter(model):
    serial = 0
    def lock(label, rows, full, low, aspect, normal):
        nonlocal serial
        serial += 1
        if model.low and not low:
            return
        sides, stations = low if model.low else full
        part = model.parts[label]
        first = len(part.points)
        samples = [sample_curve(rows,index/(stations-1)) for index in range(stations)]
        if model.her and label in ('Sideburns','Waves','Silk strands'):
            clearance = 27 if label=='Sideburns' else -12
            samples = [(east,level,depth+clearance*shoulder_drop(level),radius)
                       for east,level,depth,radius in samples]
        sign = 1 if rows[-1][0]>0 else -1
        identity = ((serial*149+31)%255+1)/255
        frame = float(label in ('Fringe','Sideburns'))
        coords = {}
        for point, shade, coord in bevel(label,samples,sides,aspect,normal):
            along = coord[1]
            coords[len(part.points)] = coord
            part.weights.append(weight(label,sign,point.y,along,model.her))
            part.points.append(point*.001+Vector((0,model.guide['eyeLine'],0)))
            part.tint.append((identity,frame,1-.91*along**3))
            part.surface.append((HAIR, .09 if label=='Wisps' else .28))
            part.hair_normals.append(shade)
        def polygon(indices):
            part.faces.append(tuple(indices))
            part.loops.extend(coords[index] for index in part.faces[-1])
        for level in range(stations-1):
            for step in range(sides):
                start = first+level*sides+step
                end = first+level*sides+(step+1)%sides
                polygon((start,start+sides,end+sides,end))
        polygon(range(first,first+sides))
        polygon(reversed(range(len(part.points)-sides,len(part.points))))
    return lock


def scalp(model):
    crown = 1000*(model.guide['crown']-model.guide['eyeLine'])
    profile = [(crown, -8, 7, 9), (crown-8, -9, 42, 52), (96, -8, 74, 88),
               (71, -5, 95 if model.her else 89, 112), (53, -3, 99 if model.her else 95, 118), (28, -25, 95, 93),
               (-1, -40, 94, 77), (-27,-46,81,66), (-61,-49,50,48), (-72,-51,19,20)]
    rows = [(0,model.guide['eyeLine']+height*.001,depth*.001,width*.001,radius*.001)
            for height,depth,width,radius in (sample_curve(profile,index/(7 if model.low else 10))
                                               for index in range(8 if model.low else 11))]
    model.sweep('Crown','head','000000',HAIR,rows,(22,14),along=(0,-1,0),ink=.2)
    base_channels(model.parts['Crown'])


def base_channels(part):
    part.tint = [(0.,0.,.7)]*len(part.points)
    part.loops = [(clamp((east-.01)/.48),clamp((down-.51)/.48)) for east,down in part.loops]


def forehead(point):
    return (point.x*.012, max(0,point.y-36)*.012, 1)


def temple(point):
    return (point.x*.009, max(0,point.y-44)*.01, max(.1,point.z*.009))


def bangs(lock, long):
    if long:
        sections = [(-35,-73,-91,-18,16,-3), (-22,-57,-83,1,18,-2), (-8,-39,-70,8,18,2),
                    (4,-20,-54,12,16,5), (14,1,-37,15,18,2), (22,15,-19,9,13,7),
                    (30,29,6,19,15,5), (40,53,72,17,15,1), (48,72,90,-9,16,2)]
    else:
        sections = [(-39,-72,-85,-16,14,-4), (-35,-59,-73,3,15,6), (-31,-47,-48,18,12,-2),
                    (-21,-20,12,-7,14,9), (-16,0,34,16,18,2), (-13,19,61,26,14,12),
                    (-8,34,69,8,15,4), (1,48,86,19,16,10), (11,72,88,-11,15,0)]
    for root, arc, end, height, width, lift in sections:
        def front(east):
            return 124-.005*east**2
        hinge = root*.43+arc*.57
        turn = arc*.63+end*.37
        if long:
            rows = [(root,105,55,6), (hinge,83,front(hinge)-17+lift,width*.81),
                    (arc,59,front(arc)+lift,width), (turn,36,front(turn)+lift+4,width*.7),
                    (turn*.58+end*.42,height+11,front(end)+lift+4,width*.30),
                    (end,height,front(end)+lift,0)]
            lock('Fringe',rows,(8,11),(4,7),.34,forehead)
        else:
            swing = -1 if end<0 else 1
            drift = arc*.85+end*.15-2*swing
            rows = [(root,135,29,6), (hinge,122+lift*.45,front(hinge)-45,width*.75),
                    (arc,91+lift*.53,front(arc)-9+lift,width), (drift,65,front(drift)+lift+3,width*.96),
                    (turn,43,front(turn)+lift+5,width*.70),
                    (end*.36+turn*.64,height+min(19,(43-height)*.56),front(turn)+lift+4,width*.28),
                    (end,height,front(end)+lift+2,0)]
            lock('Fringe',rows,(8,13),(6,7),.34,forehead)


def scarf_clearance(east,level):
    shoulder = clamp((-level-40)/202)
    train = clamp((east+46)/158)
    return shoulder**2*(3-2*shoulder)*(19+107*train**2*(3-2*train))


def mantle(model):
    eye = model.guide['eyeLine']
    profile = [(42,100,-9,112,1.72), (9,104,-13,114,1.73), (-25,108,-22,115,1.68),
               (-69,111,-47,107,1.59), (-115,113,-93,83,1.49), (-164,117,-129,57,1.37),
               (-226,125,-148,39,1.28), (-297,128,-148,37,1.22), (-356,125,-148,42,1.18),
               (-399,119,-153,44,1.16), (-457,110,-162,42,1.14)]
    if model.low:
        profile = [profile[index] for index in (0,2,3,4,6,8,10)]
    sides = 14 if model.low else 22
    rows = [(0,eye+level*.001,center*.001,radius*.001,depth*.001)
            for level,radius,center,depth,wrap in profile]

    base = model.parts['Waves']

    def crescent(point,theta,progress,index):
        level,radius,center,depth,wrap = profile[index]
        span = asin(sin(theta))/(pi*.5-pi/sides)
        angle = span*wrap
        shell = 8*cos(theta)
        point.x = .001*((radius-shell)*sin(angle)+4*sin(6*progress))
        point.z = .001*(center-(depth-shell)*cos(angle)-scarf_clearance(point.x*1000,level)-12*shoulder_drop(level))
        point.y += .093*abs(span)**1.6*clamp((-level-280)/177)
        normal = Vector((sin(angle),.01*max(0,level),-cos(angle))).normalized()
        base.hair_normals.append(normal if shell<0 else -normal)
        return point

    def bind(point,progress):
        return weight('Waves',point.x,1000*(point.y-eye),progress,True)

    model.sweep('Waves',bind,'000000',HAIR,rows,sides,along=(0,-1,0),shape=crescent,ink=.2)
    base_channels(base)


def long_hair(lock, model):
    bangs(lock,True)
    mantle(model)
    for side, sign in SIDES:
        for sweep, width, length in [(-1,17,304),(0,22,375),(1,19,336)]:
            finish = length-13*sign+5*sweep
            rows = [(55+7*sweep,83,80-11*sweep), (85+9*sweep,45,73-14*sweep),
                    (95+13*sweep,3,59-17*sweep), (93+15*sweep,-32,60-16*sweep),
                    (85+15*sweep,-69,84-12*sweep), (87+16*sweep,-110,128-10*sweep),
                    (98+17*sweep,-169,159-8*sweep), (101+17*sweep,-225,167-7*sweep),
                    (97+17*sweep,-finish+36,163-8*sweep), (83+21*sweep,-finish,148-6*sweep)]
            def frame(point):
                curl = clamp((point.y+126)/96)
                return (sign*(.24+.55*curl+.13*sweep),max(0,point.y-36)*.01,1)
            radii = (1,1,.99,1,1,1,1,.98,.52,0)
            lock('Sideburns',[(sign*east,level,depth,width*scale)
                              for (east,level,depth),scale in zip(rows,radii)],
                 (8,15),(4,12) if sweep>0 else (6,10) if sweep==0 else (6,9),.222,frame)

    def length(angle, end, overlay):
        sign = 1 if angle>0 else -1
        drift = 8*sin(6*angle)
        sweep = 14*sign if overlay else 0
        width = 16.5 if overlay else 21.5
        lift = 8 if overlay else 0
        fall = [(39,107,-8,50,.95,.89), (84,82,-9,94,1,.96), (109,34,-10,120,1,1),
                (115,-21,-21,122,1,1), (119,-73,-52,112,.92,1),
                (124,-121,-96,88,.86,1), (132,-181,-137,58,.79,1),
                (140,-260,-146,48,.72,.99), (134,-end+100,-148,50,.69,.98),
                (127,-end+42,-156,52,.68,.57), (133,-end,-169,54,.65,0)]
        rows = []
        for radius,level,center,depth,wrap,taper in fall:
            along = clamp((64-level)/(end+64))
            bend = angle*wrap+.046*sin(along*6+angle*3)
            east = (radius+lift)*sin(bend)+sweep*along**2+drift*along**3
            front = center-(depth+lift)*cos(bend)+4*sin(6*along+angle)-scarf_clearance(east,level)
            rows.append((east,level,front,width*taper))
        def normal(point):
            turn = angle*(1-.58*clamp(-point.y/200))
            return (sin(turn),max(0,point.y)*.01,-cos(turn))
        return rows,normal

    for index in range(12):
        angle = (index-5.5)*.316
        rows, normal = length(angle,534-55*abs(angle)+16*sin(index*4.12),False)
        lock('Waves',rows,(8,13),(4,8),.215,normal)
    for index in range(10):
        angle = (index-4.5)*.376
        rows, normal = length(angle,479-62*abs(angle)+16*cos(index*4.5),True)
        lock('Silk strands',rows,(6,11),(4,5) if index in (1,3,6,8) else None,.255,normal)
    for index in range(7):
        sign = 1 if index%2 else -1
        if index<5:
            flight = index//2
            rows = [(78,67,62+index,2), (109,19,49-36*flight+index,4), (122+6*flight,-42,36-31*flight,3.1),
                    (135+6*flight,-78,53-68*flight,1.6), (132+12*flight,-109-7*index,95-118*flight,0)]
            lock('Details',[(sign*east,level,depth,radius) for east,level,depth,radius in rows],
                 (4,11), (4,5+index) if index<2 else None,.43,temple)
        else:
            shift = (index-5)*24
            lock('Fringe',[(12+shift,87,91,3),(shift-6,58,132-.006*shift**2,4),
                           (shift-17,34,135-.005*(shift-17)**2,2.4),(shift-30,17+shift*.27,126-.005*(shift-30)**2,0)],
                 (4,11),None,.38,forehead)


def short_hair(lock):
    bangs(lock,False)
    for side, sign in SIDES:
        for index in range(2):
            rows = [(39,102,59,10), (74,75,68,18), (87,47,61,16), (92,15,53,13),
                    (91,-5,46,8), (87,-23-5*sign,49,0)] if not index else [
                    (44,102,44,9), (79,78,44,16), (91,46,37,17), (95,26,21,14),
                    (96,15,10,8),(96,6,7,0)]
            lock('Sideburns',[(sign*east,level,depth,radius) for east,level,depth,radius in rows],
                 (8,11),(6,6),.28,temple)

    def layer(angle, outer, finish):
        side = abs(angle)/1.88
        fall = 1-side**3
        scale = .69 if outer else 1
        twist = .058 if angle>0 else -.068
        crest = 7 if outer else 0
        rows = []
        for radius,level,depth,bend,width in [
            (26,123,35,-1,13), (51,116+crest,71,-.47,20), (78,94+crest,100,.05,24),
            (90,62+crest,116,.59,23), (93,34,120,1.1,21), (92,14-29*fall,114,1.82,19),
            (87,5-58*fall,94,1.54,14), (74,finish,50,.15,0)]:
            turn = angle+bend*twist
            drop = clamp((38-level)/70)
            east = (radius+.45*crest)*sin(turn)+(-18+14*drop)*clamp((level-75)/52)
            east *= 1-.21*drop**2*fall
            front = -8-(depth+crest)*cos(turn)-11*drop+6*drop**2*fall
            rows.append((east,level,front,width*scale))
        def normal(point):
            return (sin(angle),max(0,point.y)*.009,-cos(angle))
        return rows,normal

    for index in range(12):
        angle = (index-5.5)*.328
        rows, normal = layer(angle,False,-92+89*(abs(angle)/1.83)**2+9*sin(index*3.73))
        lock('Nape',rows,(8,13),(6,8),.35,normal)
    for index in range(14):
        angle = (index-6.5)*.281
        rows, normal = layer(angle,True,-74+72*(abs(angle)/1.84)**2+8*cos(index*4))
        lock('Crest',rows,(8,10),(6,6) if index not in (4,9) else None,.33,normal)
    for index in range(8):
        sign = 1 if index>=3 else -1
        flow = (index-3)/5 if sign>0 else (2-index)/3
        rows = [(-26+sign*5,127,33-57*flow,6),(-19+sign*31,134-11*flow,69-90*flow,13),
                (sign*(45+15*flow),113,101-109*flow,16), (sign*(62+25*flow),87,99-110*flow,13),
                (sign*(76+18*flow),66,86-110*flow,7), (sign*(81+16*flow),51+7*flow,61-109*flow,0)]
        if index in (0,3):
            rows = [(-31,128,37,4),(-47,123,82,9),(-60,94,111,10),(-67,63,119,7),
                    (-77,39,110,4),(-82,17,95,0)] if index==0 else [
                    (-19,130,44,4),(-9,126,86,9),(-3,102,125,12),(4,70,144,10),
                    (20,47,142,6),(41,31,134,0)]
        lock('Parting', rows,(6,11),(4,7) if index in (0,2,3,5,7) else None,.32,
             forehead if index in (0,3) else temple)
    for index in range(2):
        sign = 1 if index else -1
        rows = [(-28,117,19,3),(-25+sign*13,131,22,4),(-22+sign*27,138-2*index,31,3),
                (-15+sign*48,133-4*index,37,1.6),(-10+sign*65,112-5*index,49,0)]
        lock('Wisps',rows,(6,11),None if index else (4,11),.4,forehead)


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
    model.sweep('Rose clip','head','ffc9d6',LEATHER,[(.085+.8*offset,1.49+.22*offset,.112-.56*offset,
                .0068*width,.0031*width) for offset,width in [(-.029,.28),(-.027,.8),(-.023,1),
                (.022,1),(.027,.76),(.029,.23)]],(10,6),axis=(0,1,0),ink=.23)
    for index in range(6):
        offset = (index-2.5)*.0086
        center = (.086+.8*offset,1.49+.22*offset+.002*(-1)**index,.114-.56*offset)
        model.sweep('Rose spots','head','a85570',LEATHER,[(center[0]+.56*step,center[1],center[2]+.8*step,
                    radius,radius*.8) for step,radius in [(0,.0031),(.0011,.003),(.0016,.0018)]],
                    (7,4),axis=(0,1,0),ink=.07)
    for label in ('Beret','Hat band','Hat piping','Beret stem','Rose clip','Rose spots'):
        for point in model.parts[label].points:
            if label.startswith('Rose'):
                point.x *= .89
            else:
                point.x *= .93-.10*clamp((1.59-point.y)/.038)
                point.z *= 1.031+.027*clamp(point.z/.12)
            point.y = model.guide['eyeLine']+point.y-1.451-.315*max(0,point.y-1.49)


def shoulder_drop(level):
    drop = clamp((-level-29)/153)
    return drop*drop*(3-2*drop)


def shoulder_fit(model):
    for label in ('Sideburns','Waves','Silk strands'):
        part = model.parts[label]
        for point,weights in zip(part.points,part.weights):
            level = (model.guide['eyeLine']-point.y)*1000
            if level<=0:
                continue
            spring = max(weights,key=weights.get)
            if label=='Sideburns':
                anchor = blend(level,[(40,'head'),(130,spring)]) if level<130 else None
                hold = .46*clamp((level-130)/65)
            else:
                anchor = None
                hold = .46*shoulder_drop(-level)
            if anchor or hold>0:
                weights.clear()
                weights.update(anchor or {spring:1-hold, 'upperChest':hold})


def style(model):
    scalp(model)
    lock = cutter(model)
    if model.her:
        long_hair(lock,model)
        shoulder_fit(model)
        beret(model)
        lock('Wisps',[(-68,73,59,3),(-101,42,65,4),(-118,-3,53,3),
                      (-122,-43,44,2),(-114,-85,75,0)],(5,11),(4,7),.4,temple)
    else:
        short_hair(lock)
    total = sum(part.count for part in model.parts.values() if part.surface[0][0]==HAIR)
    print('HAIR',model.who,'low' if model.low else 'full',total,flush=True)
    assert total == ((8346,2500) if model.her else (8916,3476))[model.low], 'Wardrobe index ranges changed'
