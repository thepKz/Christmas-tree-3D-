"""Swept locks. Guide coordinates, full width and thickness in mm about the eye line."""
from math import sin, cos, pi, asin, radians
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


LONG = ((0,.60),(.15,.95),(.35,1.),(.60,.98),(.80,.85),(.92,.55),(1,.04))
BANG = ((0,.45),(.15,.90),(.35,1.),(.60,.85),(.80,.55),(.92,.25),(1,.03))
LAYER = ((0,.45),(.15,.95),(.35,1.),(.60,.80),(.80,.48),(.92,.19),(1,.04))
COMMA = ((0,.62),(.12,.87),(.30,1.),(.52,.93),(.70,.73),(.84,.45),(.94,.19),(1,.025))
PROFILES = {
    3: ((-.5,-.33),(0,.67),(.5,-.33)),
    4: ((-.5,0),(-.06,.55),(.5,0),(.06,-.45)),
    6: ((-.5,0),(-.25,.41),(.09,.54),(.5,0),(.25,-.31),(-.07,-.46)),
    8: ((-.5,0),(-.30,.36),(0,.50),(.32,.30),(.5,0),(.26,-.32),(0,-.50),(-.28,-.30)),
}


def taper(table, progress):
    for (start, left), (end, right) in zip(table, table[1:]):
        if progress <= end:
            return left+(right-left)*(progress-start)/(end-start)
    return table[-1][1]


def sweep_frames(rows, rings, outward, roll):
    centers = [Vector(sample_curve(rows, index/rings)) for index in range(rings+1)]
    distances = [0.]
    for before, after in zip(centers, centers[1:]):
        distances.append(distances[-1]+(after-before).length)
    previous = None
    for index, center in enumerate(centers):
        tangent = (centers[min(index+1,rings)]-centers[max(0,index-1)]).normalized()
        progress = distances[index]/distances[-1]
        proxy = Vector(outward(center)).normalized()
        comb = proxy.cross(tangent).normalized()
        if previous is None:
            width = comb
        else:
            assert previous.dot(tangent)>-.5, 'Reversed hair guide'
            width = previous.rotation_difference(tangent) @ width
            width -= tangent * width.dot(tangent)
            if width.dot(comb)<0:
                comb.negate()
            if width.dot(comb) > .1:
                width = width.lerp(comb, .27)
        assert width.length_squared>1e-8, 'Degenerate hair sweep'
        width.normalize()
        previous = tangent
        across = Quaternion(tangent, radians(roll)*(progress-.25)) @ width
        yield center, across, tangent.cross(across), proxy, progress


def weight(label, sign, height, along, long):
    side = 'left' if sign>0 else 'right'
    fringe = 'hair_side_'+side
    back = 'hair_'+side
    if label=='Details' and not long:
        return blend(.22*along**2,[(0,'head'),(1,back+'_1')])
    if label=='Wisps':
        return blend(along, [(0,'head'),(1,'ahoge')])
    if label=='Fringe':
        return blend(.26*along**2, [(0,'head'),(1,fringe+'_1')])
    if label=='Sideburns':
        if long and sign<0:
            return blend(height,[(-162,'braid_right_3'),(-128,'braid_right_2'),(-88,'braid_right_1'),
                                 (-44,fringe+'_2'),(4,fringe+'_1'),(75,'head')])
        levels = (-221,-35,64) if long else (-31,22,72)
        return blend(height, list(zip(levels, (fringe+'_2',fringe+'_1','head'))))
    if long:
        return blend(height,[(-445,back+'_3'),(-251,back+'_2'),(-90,back+'_1'),(9,'head')])
    return blend(height,[(-65,back+'_2'),(0,back+'_1'),(75,'head')])


def cutter(model):
    serial = 0

    def lock(label, rows, span, thickness, full, low, normal, table, roll=0, chisel=False):
        nonlocal serial
        serial += 1
        if model.low and not low:
            return
        sides, rings = low if model.low else full
        part = model.parts[label]
        sign = 1 if rows[-1][0]>0 else -1
        identity = ((serial*149+31)%255+1)/255
        frame = float(label in ('Fringe','Sideburns'))
        coords = {}

        def polygon(indices):
            face = tuple(dict.fromkeys(indices))
            part.faces.append(face)
            part.loops.extend(coords[index] for index in face)

        previous = None
        for center, across, depth, proxy, progress in sweep_frames(rows,rings,normal,roll):
            width = taper(table,progress)*span
            end = progress==1
            if end:
                profile = ((-.5,0),(.5,0)) if chisel else ((0,0),)
            else:
                profile = PROFILES[sides]
            ring = []
            for lateral, rise in profile:
                slot = len(part.points)
                ring.append(slot)
                point = center+across*(width*lateral)+depth*(rise*width*thickness/span)
                coords[slot] = (lateral+.5,progress)
                part.weights.append(weight(label,sign,point.y,progress,model.her))
                part.points.append(point*.001+Vector((0,model.guide['eyeLine'],0)))
                part.tint.append((identity,frame,1-.91*progress**3))
                part.surface.append((HAIR, .09 if span<8 else .28))
                part.hair_normals.append(proxy)
            if end:
                ring = [ring[-1] if lateral>0 else ring[0] for lateral,rise in PROFILES[sides]]
            if not previous:
                polygon(ring)
            else:
                for step in range(sides):
                    polygon((previous[step-1],ring[step-1],ring[step],previous[step]))
            previous = ring
    return lock


def scalp(model):
    crown = 1000*(model.guide['crown']-model.guide['eyeLine'])
    profile = [(crown, -8, 7, 9), (crown-8, -9, 42, 52), (96, -8, 74, 88),
               (71, -5, 95 if model.her else 89, 112), (53, -3, 99 if model.her else 95, 118), (28, -25, 95, 93),
               (-1, -40, 94, 77), (-27,-46,81,66), (-61,-49,50,48), (-72,-51,19,20)]
    if not model.her:
        profile[4:] = [(54,-5,98,115),(25,-18,97,109),(-5,-33,91,87),
                       (-28,-46,88,68),(-55,-48,64,50),(-79,-49,24,22)]
    rows = [(0,model.guide['eyeLine']+height*.001,depth*.001,width*.001,radius*.001)
            for height,depth,width,radius in (sample_curve(profile,index/(7 if model.low else 10))
                                               for index in range(8 if model.low else 11))]
    def hairline(point, theta, progress, index):
        level = rows[index][1]-model.guide['eyeLine']
        part = .009 if model.her else .024
        peak = clamp(1-abs(point.x-part)/.07)
        edge = .049 if model.her else .058
        recess = clamp((edge+.017*peak-level)/.031)
        point.z -= .034*recess*clamp(point.z/.08)*clamp(1.65-abs(point.x)/.051)
        if model.her:
            temple = clamp((abs(point.x)-.05)/.023)*clamp(point.z/.03)
            point.z += .014*temple*clamp((level-.018)/.025)*clamp((.084-level)/.02)
        else:
            if index:
                point.y -= .005*peak**2*clamp((level-.08)/.05)
                point.z += .014*clamp((abs(point.x)-.035)/.03)*clamp((point.z-.01)/.04)
            point.x += .006*sin(4*theta)*clamp((level-.074)/.04)
        return point

    model.sweep('Crown','head','000000',HAIR,rows,(22,14),along=(0,-1,0),shape=hairline,ink=.2)
    base_channels(model.parts['Crown'])


def base_channels(part):
    part.tint = [(0.,0.,.7)]*len(part.points)
    part.loops = [(clamp((east-.01)/.48),clamp((down-.51)/.48)) for east,down in part.loops]


def forehead(point):
    return (point.x*.012, max(0,point.y-36)*.012, 1)


def temple(point):
    return (point.x*.009, max(0,point.y-44)*.01, max(.1,point.z*.009))


def airy_fringe(lock):
    for root, arc, middle, tip, height, width, lift in (
            (-24,-39,-53,-78,-9,22,0), (-12,-23,-35,-55,9,22,2),
            (1,-9,-12,-7,9,18,0), (12,14,19,35,10,19,2), (23,33,45,75,-1,22,0),
            (-12,-18,-23,-35,12,7,5), (6,2,2,13,1,6,4), (18,24,30,48,10,7,5)):
        def front(east):
            return 121-.0066*east**2+lift
        bend = middle*.55+tip*.45
        rows = [(root,86,86-.005*root**2), ((root+arc)*.5,70,front(arc)-8),
                (arc,55,front(arc)), (middle,37,front(middle)+1),
                (bend,height+.44*(37-height),front(bend)+1), (tip,height,front(tip)-1)]
        fine = width<8
        lock('Fringe',rows,width,width/(3.8 if fine else 4.8),
             (4,13) if fine else (8,14),(4,7) if fine else (4,8),forehead,BANG,12 if tip<0 else -15)


def scarf_clearance(east,level):
    shoulder = clamp((-level-40)/202)
    train = clamp((east+46)/158)
    return shoulder**2*(3-2*shoulder)*(19+107*train**2*(3-2*train))


def mantle(model):
    eye = model.guide['eyeLine']
    profile = [(49,100,-9,112,2.17), (13,104,-13,114,2.19), (-19,108,-21,115,2.19),
               (-61,111,-40,107,2.17), (-115,113,-93,83,1.49), (-164,117,-129,57,1.37),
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
        angle = span*(min(wrap,1.70)+max(0,wrap-1.70)*span**2)
        shell = 8*cos(theta)
        edge = max(0,abs(angle)-pi*.5)
        padding = 14*clamp((level+110)/60)*span**2
        turn = 9-6*clamp(level/60)
        point.x = .001*((radius+padding-shell)*sin(angle)+turn*span*edge+4*sin(6*progress))
        overlap = 24+24*clamp((9-level)/54)
        point.z = .001*(center-(depth-shell)*cos(angle)+overlap*edge-scarf_clearance(point.x*1000,level)-12*shoulder_drop(level))
        point.y += .093*abs(span)**1.6*clamp((-level-280)/177)
        normal = Vector((sin(angle),.01*max(0,level),-cos(angle))).normalized()
        base.hair_normals.append(normal if shell<0 else -normal)
        return point

    def bind(point,progress):
        return weight('Waves',point.x,1000*(point.y-eye),progress,True)

    model.sweep('Waves',bind,'000000',HAIR,rows,sides,along=(0,-1,0),shape=crescent,ink=.2)
    base_channels(base)


def face_frames(lock):
    for side, sign in SIDES:
        def draw(label, points, span, thickness, full, low, normal, roll, chisel=False):
            lock(label, [(sign*east,level,depth) for east,level,depth in points],
                 span,thickness,full,low,normal,LONG,roll*sign,chisel)

        def cheek(point):
            return (sign*(.08+1.05*clamp((point.y+115)/83)),max(0,point.y-36)*.01,1)

        draw('Sideburns',[(43,81,82),(56,52,101),(66,22,91),(71,0,81),
                          (73,-25,76),(69,-45,72),(62,-65,69),(59,-87,66),(61,-110+6*sign,82)],
             16,3.6,(6,19),(4,11),cheek,9)
        draw('Sideburns',[(48,84,74),(65,55,89),(77,28,80),(81,0,69),
                          (79,-32,66),(74,-65,58),(72,-96,76),(79,-132,127),
                          (90,-178,158),(92,-225,169),(83,-264,174),(70,-294-9*sign,174-3*sign)],
             21,5.2,(6,19),(4,11),cheek,-12,sign>0)
        tuck = 10 if sign<0 else 0
        for layer in range(3):
            guide = [
                [(46,85,70),(76,59,86),(85,32,79),(88,7,78+tuck*.5),
                 (86,-18,78+tuck),(83,-49,76+tuck),(78,-74,57)],
                [(48,82,55),(86,58,74),(90,23,63),(94,-8,54),(93,-41,62),
                 (94,-74,51),(117,-105,-81),(133,-154,-148),(145,-255,-177)],
                [(62,79,31),(96,51,61),(104,-2,35),(105,-51,45),(116,-101,-64),
                 (125,-159,-160),(137,-244,-181),(141,-328,-179),(129,-388+12*sign,-183)]
            ][layer]
            if layer:
                guide = [(east,level,depth-scarf_clearance(east*sign,level)-23*shoulder_drop(level))
                         for east,level,depth in guide]
            def outward(point):
                rake = (.004,.022,.021)[layer]
                return (sign,max(0,point.y-37)*.014,max(-.57,point.z*rake))
            draw('Waves' if layer else 'Fringe',guide,30,5.8 if layer else 7,
                 (6,15),(4,8),outward,-16 if layer else 6,layer==2)


def long_hair(lock, model):
    airy_fringe(lock)
    mantle(model)
    face_frames(lock)

    def panel(angle, end, overlay):
        drift = 11*sin(5*angle)
        sweep = 12 if angle>0 else -12
        lift = 9 if overlay else 0
        fall = [(45,94,-8,56,.9), (84,70,-9,100,1), (106,30,-10,122,1),
                (114,-24,-21,122,1), (119,-73,-52,112,.97),
                (124,-121,-96,88,.91), (132,-181,-137,58,.86),
                (146,-257,-146,48,.83), (139,-end+104,-148,50,.81),
                (131,-end+46,-156,52,.78), (133,-end,-169,54,.77)]
        rows = []
        for radius,level,center,depth,wrap in fall:
            along = clamp((64-level)/(end+64))
            bend = angle*wrap+.071*sin(along*6+angle*3)
            east = (radius+lift)*sin(bend)+drift*along**3
            if overlay:
                east += sweep*along**2
            front = center-(depth+lift)*cos(bend)+4*sin(6*along+angle)
            rows.append((east,level,front-scarf_clearance(east,level)-(28+35*clamp((east-40)/70))*shoulder_drop(level)))

        def normal(point):
            turn = angle*(1-.55*clamp(-point.y/200))
            return (sin(turn),max(0,point.y)*.01,-cos(turn))
        return rows,normal

    for index in range(9):
        angle = (index-4)*.38
        rows, normal = panel(angle,546-33*abs(angle)+10*sin(index*4.12),False)
        lock('Waves',rows,49-3*abs(angle),7.7,(8,16),(4,9),normal,LONG,10*sin(index),index%2==0)
    for index in range(9):
        angle = (index-4.4)*.365
        rows, normal = panel(angle,492-35*abs(angle)+12*cos(index*4.5),True)
        low = (4,7 if index==4 else 6) if index in (1,4,7) else None
        lock('Silk strands',rows,23+4*sin(index),3.8,(6,12),low,normal,LONG,18*cos(index),index in (2,4,6))
    lock('Details',[(69,66,63),(97,27,54),(106,4,39),(111,-20,22),
                    (111,-46,-6),(116,-70,-56),(123,-96,-109)],
         6,1.5,(4,13),(4,7),temple,BANG,21)
    for side, sign in SIDES:
        lock('Details',[(sign*86,51,28),(sign*107,14,37),(sign*119,-24,21),
                        (sign*114,-62,-12),(sign*120,-95,-40)],
             4.5,1.1,(4,13),None,temple,BANG,sign*14)


def swept_fringe(lock):
    for index, (root,arch,arc,turn,tip,end,span,lift) in enumerate((
            (18,4,-7,-7,12,-6,27,9), (13,-9,-24,-22,0,-1,25,6),
            (9,-19,-36,-40,-28,13,26,3), (5,-26,-49,-56,-64,2,25,7),
            (0,-32,-61,-69,-78,-5,23,1), (28,38,43,40,31,16,17,2),
            (32,50,55,55,77,12,18,4), (30,47,56,60,70,24,15,7))):
        def front(east):
            return 124-.0063*east*east+lift
        major = index<5
        rise = 4 if major else -5
        rows = [(root,96+rise,74), (arch,113+rise+lift*.54,front(arch)-36),
                (arc,95+rise,front(arc)-6), (turn-5 if major else turn+2,69,front(turn)+4),
                (turn,42,front(turn)+4), (.52*turn+.48*tip,end+.42*(42-end),front(turn)-1),
                (tip,end,front(tip)-6)]
        lock('Fringe',rows,span,span/3.9,(8,16) if major else (6,14),
             (6,12) if major else (6,10) if index<7 else None,forehead,
             COMMA if major else LAYER,19 if major else -17,index in (2,4,6))
    for index, (root,arc,tip,end,width) in enumerate(((-12,-17,3,-10,6),(-36,-55,-51,6,5),
                                                     (34,39,31,24,5),(-67,-79,-76,0,7))):
        def front(east):
            return 141-.0067*east*east
        rows = [(root,79,front(root)-11),(arc,58,front(arc)),(arc,35,front(arc)+2),
                (.62*arc+.38*tip,end+11,front(tip)-2),(tip,end,front(tip)-8)]
        lock('Fringe',rows,width,width/4,(4,12),None,forehead,LAYER,16)


def short_hair(lock):
    swept_fringe(lock)
    for side, sign in SIDES:
        for index, (rows,span) in enumerate((
                ([(76,53,68),(84,30,71),(86,7,64),(89,-9,59),(86,-25+5*sign,57)],13),
                ([(53,85,60),(75,66,77),(88,42,64),(92,30,36),(94,21,16),(91,13,-4)],22),
                ([(71,81,8),(86,63,32),(95,40,26),(96,29,-4),(91,2,-30)],21),
                ([(68,78,-23),(89,64,0),(97,45,-19),(94,28,-45),(86,12,-65)],18))):
            lock('Sideburns' if index==0 else 'Crest',
                 [(sign*east,level+sign*index,depth) for east,level,depth in rows],
                 span,span/4,(6,13),(4,8) if not index else (4,9),temple,LAYER,-17*sign,index==2)

    for index in range(9):
        sign = -1 if index<5 else 1
        sweep = (4-index)/4 if index<5 else (index-5)/3
        shift = sweep*117
        rows = [(24-16*sweep,112,44-.65*shift), (19+sign*24,133-9*sweep,61-shift),
                (sign*42,122-12*sweep,84-1.17*shift), (sign*66,100-16*sweep,92-1.35*shift),
                (sign*84,76-20*sweep,81-1.45*shift), (sign*95,59-18*sweep,64-1.43*shift),
                (sign*97,44-14*sweep,39-1.21*shift)]
        def normal(point):
            return (point.x*.011,max(0,point.y-36)*.013,point.z*.009)
        low = (6,9) if index not in (1,7) else None
        lock('Parting',rows,32-6*sweep,7,(8,14),low,normal,LAYER,22*sign,index in (1,6))

    for index in range(8):
        angle = (index-3.5)*.383
        sign = 1 if angle>0 else -1
        arc = abs(angle)/1.4
        def back(point):
            return (point.x*.011,max(0,point.y-40)*.012,point.z*.009)
        rows = []
        for radius,level,depth,offset in [(46,114,70,-.29),(76,89,105,-.1),(89,63,122,.07),
                                         (96,36,128,.16),(95,12,124,.18),(89,-18,112,.16),
                                         (74,-55+6*sin(5*index),91,-.04)]:
            bend = angle+sign*offset
            rows.append((radius*sin(bend),level+arc**2*clamp((46-level)/85)*44,-8-depth*cos(bend)))
        lock('Crest',rows,25,6.2,(8,13),(6,10) if index in (0,3,7) else None,
             back,LAYER,sign*21,index in (1,3,6))
    for index in range(6):
        angle = (index-2.5)*.434
        turn = sin(angle)
        end = -106+29*angle**2+9*cos(4*index)
        rows = [(86*turn,-23+14*angle**2,-47-58*cos(angle)),(81*turn,-43+15*angle**2,-47-61*cos(angle)),
                (72*turn,end+30,-45-42*cos(angle)),(58*turn,end+12,-46-22*cos(angle)),
                (47*turn+6*sin(index*5),end,-41-13*cos(angle))]
        lock('Nape',rows,24,5.7,(6,11),(4,10) if index!=4 else None,back,LAYER,17*turn,index==2)

    for index, rows in enumerate((
            [(2,114,50),(-15,136,67),(-31,137,75),(-46,128,80),(-56,112,87)],
            [(-31,106,89),(-54,107,100),(-71,99,98),(-89,88,92),(-98,90,83)],
            [(31,105,57),(48,125,67),(68,119,58),(78,114,44),(86,116,31)],
            [(-63,62,-46),(-84,38,-55),(-95,11,-58),(-92,-7,-55)],
            [(69,63,-64),(84,45,-81),(92,25,-84),(94,17,-92)],
            [(-88,49,56),(-96,41,55),(-99,21,56),(-96,5,65)])):
        low = (4,10 if index==1 else 8) if index<4 else None
        lock('Wisps' if index==0 else 'Details',rows,6,1.5,(4,13),low,normal,LAYER,18)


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
                anchor = blend(level,[(14,'head'),(120,spring)]) if level<120 else None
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
        lock('Wisps',[(-58,71,56),(-89,35,66),(-104,8,53),(-112,-20,40),
                      (-114,-43,11),(-118,-72,-23),(-125,-104,-62)],
             6,1.5,(6,9),(3,9),temple,BANG,-16)
    else:
        short_hair(lock)
    total = sum(part.count for part in model.parts.values() if part.surface[0][0]==HAIR)
    print('HAIR',model.who,'low' if model.low else 'full',total,flush=True)
    assert total == ((8346,2500) if model.her else (8916,3476))[model.low], 'Wardrobe index ranges changed'
