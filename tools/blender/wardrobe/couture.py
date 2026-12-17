"""Original Solstice collection. All patterns in S's +Y up, +Z forward interchange space."""
from math import cos, sin, pi, tau
from mathutils import Vector
from tailor import Tailor, CLOTH, KNIT, LEATHER, GOLD, GEM, BRASS, ROSE, blend, mix, clamp, linear
from rig import SIDES
import winter
import locks

PALETTE = {
    'snow': ('30759e', 'effbff', 'bcfaff', 'cbe7ff'),
    'star': ('402967', '9fb7ff', '6ae8ff', BRASS),
    'lantern': ('640f34', 'ffd3a1', 'ff9946', 'ffc568'),
}
HANDS = {'Gloves','Thumb','Fingers','Glove embroidery'}
DOWN = (0,-1,0)


def source_cut(who, low, bare=False):
    model = Tailor(who, low)
    winter.coat(model)
    winter.scarf(model)
    for side, sign in SIDES:
        winter.sleeve(model, side, sign)
    remove = set(model.parts) - HANDS
    if bare:
        remove.update(('Beret','Hat band','Hat piping','Beret stem'))
    original = Tailor(who, low)
    winter.dress(original)
    locks.style(original)
    start, keep = 0, []
    for label, piece in original.parts.items():
        end = start + piece.count * 3
        if label not in remove:
            if keep and keep[-1][1] == start:
                keep[-1][1] = end
            else:
                keep.append([start,end])
        start = end
    return start, keep


def sleeve(model, style, trim, silk, metal):
    wrist, elbow = model.wrist, model.elbow
    for side, sign in SIDES:
        def weight(point, progress):
            length = (point.x*sign-model.span)*.5 + (1.247+model.lift-point.y)*.8660254
            return blend(length,[(-.066,'upperChest'),(.036,side+'UpperArm'),(elbow-.052,side+'UpperArm'),
                                 (elbow+.052,side+'LowerArm'),(wrist-.018,side+'LowerArm'),(wrist+.02,side+'Hand')])

        def band(label, tint, kind, profiles, sides=14):
            model.sweep(label,weight,tint,kind,[(*model.arm(sign,length),width,width*1.04) for length,width in profiles],
                        sides,along=(sign*.5,-.8660254,0),uv=(.06,0,.49,.9))

        if not model.her:
            top = 1.247+model.lift
            def shoulder(point,angle,progress,index):
                if index<4:
                    point.y = top+[.034,.026,.006,-.032][index] + (.5*index-1)*.009*sin(angle)*sign
                return point
            model.sweep('Sleeves',weight,'ffffff',CLOTH,
                        [(*model.arm(sign,length),wide,wide*1.04) for length,wide in
                         [(-.026,.047),(-.008,.065),(.012,.074),(.042,.073),(.101,.067),
                          (elbow-.055,.059),(elbow-.021,.056),(elbow,.058),(elbow+.028,.054),
                          (elbow+.055,.059),(wrist-.105,.054),(wrist-.078,.054),(wrist-.052,.048)]],
                        16,along=(sign*.5,-.8660254,0),uv=(.06,0,.49,.9),shape=shoulder)
            band('Gauntlet',trim,LEATHER,[(wrist-.104,.054),(wrist-.097,.061),
                 (wrist-.081,.061),(wrist-.022,.054),(wrist-.008,.046)])
            for length, size in [(.126,.068),(wrist-.093,.063),(wrist-.077,.062),(wrist-.025,.057)]:
                band('Welt',metal,GOLD,[(length-.003,size+.001),(length+.003,size)],12)
            for lift, tint, kind in [(0,metal,GOLD),(.006,trim,LEATHER)]:
                model.sweep('Shoulder boards',weight,tint,kind,
                            [(sign*reach,top+rise+lift,0,.007,depth) for reach,rise,depth in
                             [(.116,.044,.026),(.138,.048,.047),(.233,.036,.052),
                              (.25,.028,.049),(.262,.018,.032)]],8,axis=(0,1,0))
            model.cord('Shoulder braid',weight,metal,[(sign*reach,top+rise,depth) for reach,rise,depth in
                       [(.144,.042,.045),(.19,.008,.077),(.232,-.007,.078),(.263,.012,.044)]],.004,5)
            for length,depth,radius in [(.033,.082,.024),(wrist-.053,.063,.018)]:
                model.star('Sleeve clasp',weight,model.arm(sign,length,depth),radius,metal)
                model.stud('Opal',weight,silk,model.arm(sign,length,depth+.006),radius*.37,GEM)
            continue

        bell = .094 if style == 'lantern' else .057
        band('Sleeves','ffffff',CLOTH,[(-.058,.024),(-.035,.058),(.004,.074),(.048,.073),(.11,.059),
                         (elbow-.052,.061),(elbow-.021,.056),(elbow,.058),(elbow+.029,.055),
                         (elbow+.056,.06),(wrist-.095,bell),(wrist-.06,bell+.006),(wrist-.036,.05)])
        band('Gauntlet',trim,LEATHER,[(wrist-.087,bell+.004),(wrist-.06,bell+.011),(wrist-.041,.057),(wrist-.008,.046)])
        for length, size in [(.078,.073),(wrist-.084,bell+.006),(wrist-.025,.057)]:
            band('Welt',metal,GOLD,[(length-.005,size+.001),(length+.005,size)])
        band('Mantle',silk,LEATHER,[(-.055,.053),(-.025,.087),(.024,.089),(.072,.075)],18)
        model.star('Sleeve clasp',weight,model.arm(sign,.023,.091),.03,metal)
        model.stud('Opal',weight,'eaffff',model.arm(sign,.023,.101),.012,GEM)
        if style == 'snow':
            for index in range(4):
                length = .11+.023*index
                model.stud('Seed pearl',weight,silk,model.arm(sign,length,.063),.006,GOLD,sides=5)


def train(model, waist, top, metal, jewel):
    def cloak_weight(point, progress):
        if point.y <= model.hip-.19:
            return mix('coat_tail_right_2','coat_tail_left_2',.5+point.x/.3)
        side = 'left' if point.x >= 0 else 'right'
        return blend(point.y,[(model.hip-.19,'coat_tail_'+side+'_2'),(model.hip-.09,'coat_tail_'+side+'_1'),
                             (model.hip,'hips'),(waist,'spine'),(top-.14,'chest'),(top,'upperChest')])

    def crescent(point, angle, progress, index):
        point.z += (.114+.048*progress)*sin(angle)**2
        point.y += progress**3*(.125*sin(angle)**2+.016*cos(angle*10))
        point.z += .022*progress*cos(6*angle)
        return point

    shoulder = [(-.026,.096,.094),(.018,.201,.135),(.106,.227,.171)] if model.her else [
        (-.048,.113,.086),(-.007,.252,.13),(.106,.26,.171)]
    model.sweep('Starfall',cloak_weight,'ffffff',CLOTH,
                [(0,top-level,-depth,width,.016) for level,width,depth in shoulder+[
                 (.262,.237 if model.her else .25,.2),(.408,.243,.228),(.543,.27,.285),(.744,.321,.329),
                 (.931,.372,.39),(.994,.398,.412)]],44,along=DOWN,shape=crescent)
    cape = model.parts['Starfall']
    caps = cape.faces[-2:]
    del cape.faces[-2:]
    del cape.loops[-88:]
    for end,cap in enumerate(caps):
        base = min(cap)
        for step in range(22):
            strip = (11+step,12+step,10-step,11-step)
            ring = tuple(dict.fromkeys(column%44 for column in strip))
            if end:
                ring = ring[::-1]
            cape.faces.append(tuple(base+column for column in ring))
            cape.loops.extend((.01+.48*column/44,.49 if end else .01) for column in ring)
    cape.loops = [(.25-.24*sin(tau*(across-.01)/.48),down) for across,down in cape.loops]
    for sign in (-1,1):
        points = [cape.points[level*44+22+sign*11] for level in range(1,9)]
        model.cord('Cape edges',cloak_weight,metal,points,.006)
        model.star('Northern star',cloak_weight,points[-1],.041,metal)
        model.stud('Northern light',cloak_weight,jewel,points[-1]+Vector((0,0,-.01)),.012,GEM)
    for level in (7,8):
        points = [cape.points[level*44+column%44] for column in range(-11,12)]
        radius = .005 if level==8 else .0025
        model.sweep('Moon braid',cloak_weight,metal,GOLD,[(*point,radius,radius) for point in points],5,axis=(0,1,0))
    emblem = cape.points[4*44]+Vector((0,0,-.007))
    for radius, tint, kind in [(.074,metal,GOLD),(.027,jewel,GEM)]:
        socket = emblem-Vector((0,0,.013)) if not model.her and kind==GEM else emblem
        model.star('Back emblem',cloak_weight,socket,radius,tint,kind)
    if not model.her:
        drape = []
        for index in range(-5,6):
            column = index%44
            curve = 1-(index/5)**2
            point = cape.points[88+column].lerp(cape.points[132+column],curve)
            drape.append(point+Vector((0,0,-.006)))
        model.sweep('Constellation chain',cloak_weight,metal,GOLD,[(*point,.003,.003) for point in drape],5,axis=(0,0,1))
        for index,point in enumerate(drape):
            model.stud('Constellation beads',cloak_weight,jewel,point,.009 if index in (0,5,10) else .005,GEM)
        model.star('Pendant',cloak_weight,drape[5]+Vector((0,-.022,0)),.022,metal)


def line_hems(model):
    for label in ['Coat','Binding','Hem braid','Ermine','Brocade binding']:
        if label not in model.parts:
            continue
        part = model.parts[label]
        coat = label == 'Coat'
        faces, loops = part.faces, part.loops
        part.faces, part.loops = [], []
        caps, cursor = [], 0
        for face in faces:
            if len(face) == 4:
                part.faces.append(face)
                part.loops.extend(loops[cursor:cursor+4])
            else:
                caps.append(face)
            cursor += len(face)
        for first, last in zip(caps[::2],caps[1::2]):
            size = len(last)
            if coat:
                part.faces.append(first)
                part.loops.extend([(.25,.25)]*size)
            def bridge(outer,inner):
                for step in range(size):
                    after = (step+1)%size
                    part.faces.append((outer+step,inner+step,inner+after,outer+after))
                    left,right = (.01+.48*value/size for value in (step,step+1))
                    part.loops.extend([(left,.01),(left,.08),(right,.08),(right,.01)])
            previous = min(last)
            count = (previous-first[0])//size
            levels = range(count,-1,-1) if coat else (count,0)
            for level in levels:
                start = first[0]+level*size
                current = len(part.points)
                for index in range(start,start+size):
                    point = part.points[index].copy()
                    inset = .033 if coat else .018
                    point.x *= 1-inset
                    point.z *= 1-inset
                    part.points.append(point)
                    part.weights.append(part.weights[index])
                    part.tint.append(tuple(channel*.38 for channel in part.tint[index]))
                    part.surface.append(part.surface[index])
                bridge(previous,current)
                if coat and part.points[start].y >= model.hip+.01:
                    part.faces.append(tuple(reversed(range(current,current+size))))
                    part.loops.extend([(.25,.25)]*size)
                    break
                previous = current
            else:
                bridge(previous,first[0])


def wing_seats(model, style, metal, enamel):
    height = model.bones['upperChest']['head'][1]+.015
    depth = {'winter':.159 if model.her else .213, 'wool':.161,
             'snow':.154, 'star':.194, 'lantern':.145}[style]
    center = (0,height,-depth)
    model.star('Yoke star','upperChest',center,.041,metal)
    model.stud('Inlaid enamel','upperChest',enamel,(0,height,-depth-.009),.013,LEATHER,sides=8)
    for sign in (-1,1):
        east = sign*.046
        model.sweep('Wing seats','upperChest',metal,GOLD,
                    [(east,height,-depth+offset,wide,wide*1.32,shade) for offset,wide,shade in
                     [(.064,.012,.48),(.017,.019,.6),(.004,.016,1),(0,.01,.84)]],8)
        model.stud('Hinge pin','upperChest',enamel,(east,height,-depth),.008,LEATHER,sides=8)
        for row in range(3):
            rise = .029-.017*row
            model.sweep('Pinion','upperChest',metal,GOLD,
                        [(sign*reach,height+level,-depth+offset,wide,.004,shade) for reach,level,offset,wide,shade in
                         [(.009,-.007*row,.002,.004,.59),(.04,rise*.4,.009,.008,1),
                          (.068-.006*row,rise*.58,.015,.006,.82),(.091-.012*row,rise,.027,.001,1)]],
                        5,axis=(0,1,0))
    model.wing_depth = -depth


def seams(model, thread, braid, sides, rows):
    def follow(point,progress):
        return model.skirt(point,progress)

    shell = model.parts['Coat']
    for sign in (-1,1):
        for fraction in (.17,.83):
            column = round(sides*(.5+sign*fraction*.5))
            path = []
            for level in range(3,rows-1):
                point = shell.points[level*sides+column].copy()
                point.x *= 1.013
                point.z *= 1.021
                path.append(point)
            model.cord('Panel seams',follow,thread,path,.0021,4,LEATHER)
    path = []
    for column in range(sides+1):
        corner = (rows-1)*sides+column%sides
        point = shell.points[corner].lerp(shell.points[corner-sides],.52)
        point.x *= 1.012
        point.z *= 1.019
        path.append(point)
    model.cord('Hem piping',follow,braid,path,.0022,4,GOLD)


def fasteners(model, style, metal, jewel, top, width):
    if model.her and style!='winter':
        for row in range(4):
            height = top-.106-.041*row
            front = (.122-.004*row)*width
            model.stud('Buttons',model.torso,metal,(0,height,front),.013,sides=9)
            model.stud('Button centres',model.torso,jewel,(0,height,front+.007),.008,LEATHER,sides=8)
    if style=='lantern':
        for sign in (-1,1):
            east = sign*.158*width
            for rib in range(8):
                angle = tau*rib/8
                model.cord('Gilt ribs',model.skirt,metal,
                           [(east+wide*sin(angle),model.hip+level,.133+wide*cos(angle)) for level,wide in
                            [(.048,.023),(.022,.041),(-.016,.041),(-.042,.023)]],.0026,4)
            model.stud('Silk knot',model.skirt,metal,(east,model.hip-.063,.136),.012,sides=8)
    if style=='winter' and model.her:
        for height,depth in [(top-.113,.124),(top-.206,.111),(model.hip+.05,.124),(model.hip-.038,.142)]:
            model.star('Intaglio',model.skirt,(0,height,depth+.018),.012,'691b39',LEATHER)


def martingale(model, style, metal):
    waist = model.hip+.13
    if style=='winter':
        for height,depth in [(1.145+model.lift,.143),(1.05+model.lift,.13),(waist+.025,.119),(model.hip+.025,.147)]:
            for sign in (-1,1):
                model.stud('Toggle rivets',model.torso,metal,(sign*.081,height,depth-.003),.0065)
                for rise in (-.012,.012):
                    model.cord('Saddle stitch',model.torso,'e1b784',[(sign*east,height+rise,depth-offset)
                               for east,offset in [(.05,.001),(.069,.002),(.084,.007)]],.0013,4,LEATHER)
        strap = [(.0,.119,.022),(.056,.111,.022),(.085,.102,.029),(.109,.086,.022),(.119,.073,.006)]
        belt = [(sign*east,waist,-depth,wide,.006) for sign in (-1,1)
                for east,depth,wide in (strap[:0:-1] if sign<0 else strap)]
        model.sweep('Martingale',model.torso,model.trim,CLOTH,belt,8,axis=(0,1,0))
        for sign in (-1,1):
            model.stud('Martingale rivet',model.torso,metal,(sign*.085,waist,-.111),.011)
        for edge in (-1,1):
            model.sweep('Martingale edge',model.torso,metal,GOLD,[(east,waist+edge*wide*.82,depth-.004,.0018,.0018)
                        for east,_,depth,wide,_ in belt],4,axis=(0,1,0))
    if style in ('winter','wool'):
        depth = .129 if style=='winter' else .135
        for sign in (-1,1):
            model.cord('Buckle edge',model.torso,metal,[(sign*east,waist+rise,-depth) for east,rise in
                       [(.001,.027),(.026,.027),(.031,.022),(.031,-.022),(.026,-.027),(.001,-.027)]],.0035,6)
        model.cord('Tongue',model.torso,metal,[(0,waist-.03,-depth),(0,waist+.03,-depth)],.003,5)
        model.stud('Buckle pin',model.torso,metal,(0,waist,-depth-.004),.008)
        return

    trim,_,jewel,_ = PALETTE[style]
    model.stud('Recess',model.torso,metal,(0,waist,-.133),.039,sides=12,depth=.009)
    model.stud('Enamel',model.torso,trim,(0,waist,-.141),.034,LEATHER,sides=12,depth=.006)
    if style=='snow':
        for spoke in range(6):
            angle = spoke*tau/6
            for reach in (0,-.009,.009):
                points = [(.005,0),(.033,0)] if not reach else [(.015,reach*.1),(.023,reach)]
                model.cord('Rime',model.torso,metal,[(sin(angle)*radius+cos(angle)*side,
                           waist+cos(angle)*radius-sin(angle)*side,-.146) for radius,side in points],.0025,5)
    else:
        for sign in (-1,1):
            model.cord('Silk knot',model.torso,metal,[(sign*east,waist+rise,-.148) for east,rise in
                       [(.001,.024),(.023,0),(.001,-.024)]],.003,5)
    model.stud('Belt jewel',model.torso,jewel,(0,waist,-.152),.01,GEM)
    for sign in (-1,1):
        points = [(sign*east,waist+rise,-depth) for east,rise,depth in
                  [(.028,-.017,.14),(.047,-.042,.139),(.078,-.052,.131),(.105,-.047,.115),(.13,-.019,.096),(.14,0,.083)]]
        model.cord('Festoon',model.torso,metal,points,.003,5)
        model.stud('Festoon pin',model.torso,metal,points[-1],.011)
        model.stud('Drop',model.torso,jewel,points[2],.008,GEM)


def overcoat(model):
    her = model.her
    hip, waist, top = model.hip, model.hip+.13, 1.247+model.lift
    hem = model.bones['leftLowerLeg']['head'][1]+(.025 if her else .049)
    width = 1 if her else 1.16
    fabric, facing, metal, yarn = ('272533','3f3846','eab79f','ffabc3') if her else ('535562','383846','b7b4ad','c0c3cc')
    def folds(point,angle,progress,index):
        drop = clamp((hip-point.y)/(hip-hem))
        depth = drop*(.023*cos(angle*8)+.015*cos(angle*5))
        point.x *= 1+depth
        point.z *= 1+depth
        point.y += drop**3*(.018*cos(angle)+.009*cos(angle*6))
        return point
    flare = .275 if her else .217
    profile = [(top+.06,.079,.076,.74),(top+.035,.148,.092,.89),(top,.174,.097,1),
               (top-.048,.17,.109,1),(top-.11,.155,.118,1),(top-.174,.144,.112,.96),
               (waist+.046,.142,.102,.95),(waist,.137,.099,.83),(waist-.046,.151,.109,.93),
               (hip+.025,.177,.125,.98),(hip-.04,.19,.137,1),(hip-.104,.205,.146,1),
               (hem+.165,flare-.019,.154,1),(hem+.08,flare-.009,.163,.99),
               (hem+.012,flare,.169,.98),(hem,flare-.002,.168,.83)]
    model.sweep('Coat',model.skirt,fabric,CLOTH,[(0,height,0,east*width,deep*width,shade)
                for height,east,deep,shade in profile],48,along=DOWN,shape=folds)
    line_hems(model)
    for side,sign in SIDES:
        winter.sleeve(model,side,sign)
    for key in HANDS:
        model.parts.pop(key,None)
    for label,hue in [('Sleeves',fabric),('Cuffs',facing),('Cuff braid',metal),('Cuff stud',metal),
                      ('Sleeve yoke',facing),('Sleeve welting',metal),('Cuff belt',facing)]:
        if label in model.parts:
            piece = model.parts[label]
            piece.tint = [linear(hue)]*len(piece.points)
    front = [(0,height,deep*width+.003) for height,east,deep,shade in profile[6:]]
    model.sweep('Overlap',model.skirt,facing,CLOTH,[(*point,.007,.004) for point in front],8,along=DOWN,
                shape=lambda point,angle,progress,index:folds(point,0,progress,index))
    seams(model,metal,metal,48,len(profile))
    for label in ('Coat','Overlap','Panel seams','Hem piping'):
        piece = model.parts[label]
        for index,point in enumerate(piece.points):
            if point.y < hip-.095 and point.z > .057 and abs(point.x) < .071:
                piece.weights[index] = mix('rightUpperLeg','leftUpperLeg',.5+point.x/.066)
    for sign in (-1,1):
        lapel = [(sign*east*width,height,deep*width,radius,.009) for east,height,deep,radius in
                 [(.081,top+.044,.087,.029),(.125,top-.041,.089,.049),(.102,top-.063,.103,.021),
                  (.121,top-.071,.098,.049),(.084,top-.141,.115,.034),(.038,waist+.087,.113,.022),
                  (.009,waist+.047,.111,.004)]]
        model.sweep('Notch lapels',model.torso,facing,CLOTH,lapel,10,along=DOWN)
        model.cord('Pick stitch',model.torso,metal,[(east+sign*radius*.74,height,depth+.007)
                   for east,height,depth,radius,thickness in lapel],.0015,4)
        for level,depth in [(.048,.109),(-.038,.112),(-.126,.126),(-.207,.145)]:
            point = (sign*.053*width,waist+level,depth*width)
            model.stud('Rim',model.skirt,metal,point,.0135,sides=10)
            model.stud('Horn',model.skirt,'413344' if her else '23212a',
                       (point[0],point[1],point[2]+.005),.0104,LEATHER,sides=10)
        welt = [(sign*east*width,hip+level,depth*width) for east,level,depth in
                [(.151,.038,.067),(.146,.023,.076),(.119,-.051,.114),(.111,-.06,.119)]]
        model.sweep('Welt pockets',model.skirt,facing,CLOTH,[(*point,.019,.01) for point in welt],8,along=DOWN)
        model.cord('Pocket edge',model.skirt,metal,[(east,height,depth+.011) for east,height,depth in welt],.002)
        model.cord('Back seams',model.skirt,facing,[(sign*east*.54*width,height,-deep*.86*width)
                   for height,east,deep,shade in profile[3:-1]],.0028,5,LEATHER)
        model.sweep('Half belt',model.torso,facing,CLOTH,[(sign*east*width,waist,-depth*width,.023,.006)
                    for east,depth in [(.001,.107),(.082,.087),(.118,.062),(.14,.022)]],8,axis=(0,1,0))
        model.stud('Rear stud',model.torso,metal,(sign*.074*width,waist,-.098*width),.012)
    model.sweep('Collar','upperChest',facing,CLOTH,[(0,top+level,0,wide,deep) for level,wide,deep in
                [(.061,.092,.09),(.043,.12,.105),(.003,.16,.112),(-.04,.154,.102)]],28,along=DOWN)
    wing_seats(model,'wool',metal,facing)
    if not her:
        martingale(model,'wool',metal)
    for sign in (-1,1):
        for rise,depth in [(.048,.109),(-.038,.112),(-.126,.126),(-.207,.145)]:
            for offset in (-.003,.003):
                model.stud('Buttonholes',model.skirt,'17131b',(sign*.053*width+offset,waist+rise,depth*width+.011),
                           .0024,LEATHER,sides=5)
    for level in range(2):
        def twist(point,angle,progress,index):
            point.y += (.022 if level else -.015)*sin(angle)-.015*cos(angle)
            return point
        model.sweep('Cable scarf','upperChest',yarn,KNIT,
                    [(0,top+.077-.054*level-offset,.016,.147+extra+.012*level,.131+extra+.017*level,shade)
                     for offset,extra,shade in [(0,-.021,.72),(.01,-.004,1),(.033,.001,1),(.058,-.003,.95),(.072,-.023,.66)]],
                    40,along=DOWN,shape=twist,uv=(0,0,1,.14))
    def knit(point,angle,progress,index):
        point.z += .0038*cos(4*angle)*progress
        return point
    sign = -1 if her else 1
    tail = [(sign*east,top-drop,depth*width,wide,.016) for east,drop,depth,wide in
            [(.015,.016,.125,.053),(.026,.067,.155,.06),(.035,.131,.15,.071),(.047,.19,.143,.068),
             (.048,.255,.137,.069),(.051,.318,.133,.067),(.05,.342,.137,.069)]]
    model.sweep('Scarf train',model.torso,yarn,KNIT,tail,20,along=DOWN,shape=knit,uv=(0,0,.35,.57))
    edge = 'b45777' if her else '717987'
    for drop in [.311,.324]:
        model.sweep('Rib stripe',model.torso,edge,LEATHER,[(sign*.05,top-drop+shift,.135*width,.07,.02)
                    for shift in [.002,-.002]],20,along=DOWN)
    for index in range(13):
        east = .05*sign+.0099*(index-6)
        model.cord('Tassels',model.torso,yarn,[(east,top-.338,.138*width),
                   (east+.006*sin(index),top-.383+.006*cos(index*3),.15*width)],.0039,5,LEATHER)
    model.star('Scarf brooch','upperChest',(-.081*sign,top+.001,.163),.021,metal)
    model.stud('Scarf brooch','upperChest','ffa7bf' if her else 'cbebff',(-.081*sign,top+.001,.17),.008,GEM)
    return model


def frock(model, style, top, waist, trim, metal):
    hip = model.hip
    tails = style=='star'
    sides = 40
    mid = (hip+model.bones['leftLowerLeg']['head'][1])*.5
    hem = mid+{'snow':-.009,'lantern':.002,'star':-.082}[style]
    wide = {'snow':.204,'lantern':.21,'star':.198}[style]
    depth = .146 if tails else .149

    def vents(point,angle,progress,index):
        if point.y<hip:
            drop = clamp((hip+.012-point.y)/(hip+.012-hem))
            center = clamp(1-abs(sin(angle))*sides/tau*1.05)
            if cos(angle)<0:
                rise = (.174 if tails else .119)*center
            elif tails:
                rise = (hip-.125-hem)*clamp((cos(angle)+.13)/1.03)+.021*center
            else:
                rise = (hip-.115-hem)*center
            point.y += drop*rise
            if not tails or cos(angle)<0:
                point.x *= 1-.43*drop*clamp(2-abs(sin(angle))*sides/tau)
            point.z += .003*drop*cos(8*angle)
        return point

    rows = [(top+.057,.093,.082,.8),(top+.039,.17,.095,.98),(top+.017,.207,.101,1),
            (top-.039,.212,.119,1),(top-.101,.207,.14,1),(top-.159,.197,.14,1),
            (top-.219,.187,.131,.98),(waist+.04,.179,.12,.94),(waist,.17 if tails else .176,.116,.76),
            (waist-.042,.18,.121,.9),(hip+.012,.193,.136,1),(hip-.064,wide-.005,depth-.006,1),
            (hem+.058,wide-.001,depth-.001,1),(hem+.012,wide,depth,.98),(hem,wide,.001+depth,.78)]
    model.sweep('Coat',model.skirt,'ffffff',CLOTH,[(0,height,0,width,deep,shade)
                for height,width,deep,shade in rows],sides,along=DOWN,shape=vents)
    shell = model.parts['Coat'].points
    def edge(level,column,extra):
        point = shell[level*sides+column%sides].copy()
        point.x *= 1+extra
        point.z *= 1+extra
        return point

    for sign in (-1,1):
        for column in (sign*5,20+sign*5):
            path = [edge(level,column,.017) for level in range(3,len(rows)-1)]
            model.cord('Panel seams',model.skirt,trim,path,.0023,4,LEATHER)
    for level,offset,radius,tint,kind in [(-1,.012,.007,trim,LEATHER),(-2,.042,.0032,metal,GOLD)]:
        path = [edge(level,column,offset) for column in range(sides)]
        path.append(path[0].lerp(path[1],.018))
        model.sweep('Bound vents',model.skirt,tint,kind,[(*point,radius,radius) for point in path],
                    6,axis=(0,1,0))
    path = [edge(level,20,.025) for level in range(9,len(rows))]
    model.sweep('Placket',model.skirt,trim,LEATHER,[(*point,.018,.005) for point in path],8,along=DOWN)
    model.cord('Fly braid',model.skirt,metal,[point+Vector((0,0,.006)) for point in path],.0026,5)
    for sign in (-1,1):
        for column in (2,3,4):
            point = edge(-2,20+sign*column,.025)
            point.y += (.023 if column==3 else .017) if tails else (.038 if column==3 else .026)
            model.star('Stellaria',model.skirt,point,.016 if column==3 else .011,metal)
    if style!='lantern':
        for sign in (-1,1):
            pocket = [(sign*east,hip+rise+(.023 if tails else 0),front) for east,rise,front in
                      [(.111,-.011,.121),(.133,.01,.103),(.155,.031,.08)]]
            model.sweep('Pocket welts',model.skirt,trim,LEATHER,[(*point,.011,.005) for point in pocket],
                        8,axis=(0,1,0))
            model.cord('Pocket piping',model.skirt,metal,[(east,height,front+.006)
                       for east,height,front in pocket],.002,4)
            model.stud('Pocket stud',model.skirt,metal,pocket[-1],.008)

    def breeches(point,progress):
        side = 'left' if point.x>=0 else 'right'
        return mix('hips',side+'UpperLeg',clamp((hip-point.y)/.117)*clamp(abs(point.x)/.067))

    model.sweep('Trouser yoke',breeches,'202438',LEATHER,
                [(0,hip+rise,0,width,deep) for rise,width,deep in
                 [(.03,.147,.094),(-.062,.162,.098),(-.111,.168,.091),(-.154,.15,.068)]],
                24,along=DOWN,shape=lambda point,angle,progress,index:
                (point.x,point.y+.022*progress**3*cos(angle)**8,point.z))
    line_hems(model)
    for label in ('Coat','Bound vents','Placket','Fly braid'):
        panel = model.parts[label]
        for index,point in enumerate(panel.points):
            if hip-.1 < point.y < hip and point.z>.1 and abs(point.x)<.07:
                panel.weights[index] = mix('rightUpperLeg','leftUpperLeg',.5+point.x/.14)


def dress_uniform(model, style, top, waist):
    trim,silk,jewel,metal = PALETTE[style]
    frock(model,style,top,waist,trim,metal)
    model.sweep('Sash',model.torso,trim,LEATHER,[(0,waist+rise,0,wide,deep,shade) for rise,wide,deep,shade in
                [(.036,.188,.128,.89),(0,.187,.13,1),(-.036,.19,.129,.93)]],32,along=DOWN)
    for rise in (.032,-.032):
        model.sweep('Goldwork',model.torso,metal,GOLD,[(0,waist+rise+offset,0,.192,.132)
                    for offset in (.003,-.003)],32,along=DOWN)
    for sign in (-1,1):
        strap = [(sign*east,waist+rise,depth) for east,rise,depth in
                 [(.014,-.006,.143),(.062,-.049,.132),(.096,-.058,.122),(.13,-.038,.101),(.149,0,.082)]]
        model.cord('Chains',model.skirt,metal,strap,.0028,5)
        model.stud('Pearls',model.skirt,jewel,strap[2],.007,GEM)
        model.stud('Belt eyelets',model.skirt,metal,strap[-1],.01)
        if style=='lantern':
            lamp(model,sign,1.165,metal,jewel,strap[-1])
    if style!='star':
        martingale(model,style,metal)

    model.sweep('Collar','upperChest',trim,LEATHER,[(0,top+rise,0,wide,deep,shade) for rise,wide,deep,shade in
                [(.082,.085,.081,.96),(.069,.088,.084,1),(.05,.097,.098,.79),(.034,.129,.115,.96),
                 (.014,.148,.136,.95),(-.006,.149,.14,1),(-.013,.136,.115,.73)]],32,along=DOWN,
                shape=lambda point,angle,progress,index: (point.x,point.y-.031*progress*cos(angle)**2,point.z))
    model.sweep('Collar braid','upperChest',metal,GOLD,[(0,top+rise,0,.09,.086) for rise in (.081,.075)],28,along=DOWN)
    if style!='star':
        def shearling(point,angle,progress,index):
            point.y -= .026*cos(angle)**2+.002*sin(21*angle+index)
            return point
        model.sweep('Ruff','upperChest',silk,CLOTH,[(0,top+rise,0,wide,deep) for rise,wide,deep in
                    [(.064,.096,.098),(.059,.119,.113),(.04,.133,.126),(.028,.135,.132)]],
                    40,along=DOWN,shape=shearling)
    if style=='lantern':
        facing = [(0,top-.022,.134,.014),(0,top-.039,.143,.015),(.076,top-.08,.14,.016),
                  (.094,top-.106,.134,.013),(.096,top-.196,.125,.013),(.086,waist+.034,.115,.013)]
        model.sweep('Lapels',model.torso,trim,LEATHER,[(east,height,depth,wide,.006)
                    for east,height,depth,wide in facing],8,along=DOWN)
        model.cord('Facing',model.torso,metal,[(east,height,depth+.006) for east,height,depth,_ in facing],.0028,5)
    else:
        for sign in (-1,1):
            lapel = [(.077,.017,.114,.024),(.136,-.029,.117,.041),(.108,-.049,.13,.026),
                     (.136,-.055,.118,.043),(.119,-.093,.133,.041),(.08,-.158,.145,.029),(.03,-.297,.124,.012)]
            if style=='snow':
                lapel = lapel[:2]+lapel[4:]
            model.sweep('Lapels',model.torso,trim,LEATHER,[(sign*east,top+rise,front,wide,.009)
                        for east,rise,front,wide in lapel],10,along=DOWN)
            model.cord('Facing',model.torso,metal,[(sign*(east-wide*.78),top+rise,front+.008)
                       for east,rise,front,wide in lapel],.0035,5)
    for row,depth in enumerate([.145,.14,.132,.124]):
        height = top-.108-.052*row
        model.stud('Frog knots',model.torso,metal,(0,height,depth+.009),.007,sides=6)
        for sign in (-1,1):
            reach = .09-.014*row if style!='lantern' else .091
            front = depth+.009 if style!='lantern' else depth-.002
            end = (sign*reach,height,front)
            model.cord('Frogging',model.torso,metal,[(sign*.002,height,depth+.009),
                       (sign*reach*.55,height-.006,depth+.008),end],.0038,5)
            model.stud('Brass fastener',model.torso,metal,end,.012,sides=8)
            model.stud('Button centres',model.torso,trim,(end[0],height,front+.007),.006,LEATHER)
    for height,depth,radius in [(waist,.14,.045),(top-.032,.151,.036)]:
        model.star('Medallion',model.torso,(0,height,depth),radius,metal)
        model.stud('Heartstone',model.torso,jewel,(0,height,depth+.011),radius*.41,GEM)


def lamp(model,sign,width,metal,jewel,socket):
    hip = model.hip
    east = sign*.158*width
    model.cord('Lantern hanger',model.skirt,metal,[socket,(sign*.138*width,hip+.108,.093*width),
               (east,hip+.049,.131)],.004,6)
    model.sweep('Lamp',model.skirt,jewel,GEM,[(east,hip+level,.133,size,size) for level,size in [
                (.05,.022),(.022,.041),(-.016,.041),(-.044,.022)]],10)
    for level in [.046,-.044]:
        model.sweep('Finial',model.skirt,metal,GOLD,[(east,hip+level+shift,.133,.026,.026) for shift in [.008,-.008]],10)
    if model.her:
        model.cord('Silk tassel',model.skirt,ROSE,[(east,hip-.04,.133),(east,hip-.136,.151)],.009,6,LEATHER)
    else:
        model.sweep('Silk tassel',model.skirt,ROSE,LEATHER,[(east,hip-drop,depth,radius,radius,shade)
                    for drop,depth,radius,shade in [(.048,.133,.005,.64),(.072,.137,.008,.82),
                    (.093,.142,.012,1),(.137,.152,.016,.88),(.14,.153,.014,.68)]],12)
        for fringe in (-1,0,1):
            model.cord('Silk thread',model.skirt,'fbc784',[(east+fringe*wide,hip-drop,depth)
                       for wide,drop,depth in [(.003,.073,.143),(.007,.093,.153),(.011,.137,.166)]],.0015,4)


def outfit(who, style):
    model = Tailor(who,True)
    if style == 'wool':
        return overcoat(model)
    if style == 'winter':
        winter.coat(model)
        wing_seats(model,style,BRASS,model.trim)
        seams(model,'b78259' if model.her else '56719c',BRASS,28,15)
        fasteners(model,style,BRASS,model.trim,1.247+model.lift,1)
        if not model.her:
            martingale(model,style,BRASS)
        line_hems(model)
        winter.scarf(model)
        for side,sign in SIDES:
            winter.sleeve(model,side,sign)
        for key in HANDS:
            model.parts.pop(key,None)
        for key in ['Cable scarf','Scarf train']:
            piece = model.parts[key]
            piece.tint = [linear(ROSE if model.her else 'b7c4dc')]*len(piece.points)
        return model

    trim,silk,jewel,metal = PALETTE[style]
    top, hip, waist = 1.247+model.lift, model.hip, model.hip+.13
    if model.her:
        gown(model,style,top,waist)
    else:
        dress_uniform(model,style,top,waist)
    wing_seats(model,style,metal,trim)
    if model.her:
        seams(model,trim,metal,40,14)
        line_hems(model)
    fasteners(model,style,metal,trim,top,1 if model.her else 1.165)
    sleeve(model,style,trim,silk,metal)
    if style=='star':
        train(model,waist,top,metal,jewel)
    return model


def gown(model,style,top,waist):
    trim,silk,jewel,metal = PALETTE[style]
    hip = model.hip
    width = 1
    spread = .314 if style=='snow' else .282
    hem = hip - {'snow':.377, 'star':.264, 'lantern':.286}[style]
    size = .178

    def folds(point, angle, progress, index):
        flare = clamp((hip+.055-point.y)/(hip+.055-hem))
        fluting = flare*(.065*cos(angle*10)+.023*cos(angle*5))
        point.x *= 1+fluting
        point.z *= 1+fluting
        point.y += flare**2*(.034*cos(angle*5)+.057*cos(angle))
        return point

    def shell(label, material, tint, rows, sides=40):
        model.sweep(label,model.skirt,tint,material,[(0,height,0,wide*width,deep*width,shade)
                    for height,wide,deep,shade in rows],sides,along=DOWN,shape=folds)

    shell('Coat',CLOTH,'ffffff',[(top+.05,.077,.076,.71),(top+.033,.139,.089,.88),(top,.173,.096,1),
          (top-.043,.17,.109,1),(top-.1,.155,.118,1),(top-.167,.143,.112,.96),(waist+.041,.138,.101,.92),
          (waist,.13,.094,.76),(waist-.042,.143,.104,.86),(hip+.018,.18,.126,.96),(hip-.05,.19,.133,1),
          (hem+.085,spread-.023,size-.014,1),(hem+.019,spread,size,1),(hem,spread-.003,size-.002,.79)])
    for offset, thickness, tint, kind in [(0,.041,trim,LEATHER),(.035,.009,metal,GOLD),(.009,.006,silk,GOLD)]:
        extra = .004 if offset==0 else .009
        shell('Brocade binding',kind,tint,[(hem+level,spread+extra-level*.13,size+extra-level*.09,1)
              for level in [offset+thickness,offset]],40)
    shell('Sash',LEATHER,trim,[(waist+.045,.147,.111,.9),(waist,.141,.11,1),(waist-.042,.152,.115,.92)],24)
    for height in [waist+.038,waist-.033]:
        shell('Goldwork',GOLD,metal,[(height+offset,.152,.117,1) for offset in [.004,-.004]],24)
    mantle = 1
    model.sweep('Collar','upperChest',trim if style == 'star' else silk,LEATHER,
                [(0,top+level,.01,wide*mantle,deep*mantle,shade) for level,wide,deep,shade in [
                (.079,.086,.085,.86),(.042,.092,.092,.59),(.018,.149,.112,.98),(-.016,.18,.119,.85),(-.044,.127,.131,.64)]],
                28,along=DOWN,shape=lambda point,angle,progress,index:(point.x,point.y-.028*progress*cos(angle),point.z))
    if style!='star':
        def plush(point,angle,progress,index):
            ripple = .003*cos(19*angle+index)+.002*sin(11*angle)
            point.y += ripple-.026*cos(angle)
            point.x += ripple*sin(angle)
            point.z += ripple*cos(angle)
            return point
        model.sweep('Ruff','upperChest',silk,CLOTH,
                    [(0,top+level,.01,wide*mantle,deep*mantle,shade) for level,wide,deep,shade in
                     [(.007,.169,.119,.72),(-.009,.186,.13,1),(-.028,.18,.138,1),
                      (-.043,.154,.14,.93),(-.05,.134,.126,.73)]],48,along=DOWN,shape=plush)
    for height,wide,deep,dip in [(.074,.09,.09,.001),(-.045,.148,.141,.027)]:
        model.cord('Mantle piping','upperChest',metal,[(wide*mantle*sin(angle),top+height-dip*cos(angle),.01+deep*mantle*cos(angle))
                   for angle in [-3.135+step*6.27/36 for step in range(37)]],.004,5)
    for index in range(-3,4):
        angle = index*.34
        model.stud('Winter pearls','upperChest',metal if index else jewel,
                   (.148*mantle*sin(angle),top-.035-.018*cos(angle),.146*mantle*cos(angle)+.008),.007 if index else .013)
    for sign in (-1,1):
        lapel = [(sign*east*width,height,depth*width) for east,height,depth in [(.105,top+.035,.083),(.117,top-.064,.095),
                  (.062,top-.14,.119),(.028,waist+.047,.114),(.016,waist,.121)]]
        model.sweep('Lapels',model.torso,trim,LEATHER,[(*point,.023,.007) for point in lapel],8,along=DOWN)
        model.cord('Facing',model.torso,metal,[(east,height,depth+.009) for east,height,depth in lapel],.004)
        for row in range(2):
            chain = [(sign*(.01+.117*step/12)*width,waist-.027-.044*row-.051*sin(pi*step/12),
                      (.123+.009*row-.049*(step/12)**2)*width) for step in range(13)]
            model.cord('Chains',model.skirt,metal,chain,.0027)
            model.stud('Pearls',model.skirt,jewel,chain[6],.008,GEM)
        for step in range(3):
            angle = sign*(step+.5)*tau/10
            point = folds(Vector((spread*width*sin(angle),hem+.066,size*width*cos(angle))),angle,1,0)
            model.star('Stellaria',model.skirt,point,.024,metal)
        if style == 'lantern':
            socket = (sign*.105*width,waist,.072*width)
            model.stud('Belt eyelets',model.skirt,metal,socket,.014,sides=9)
            lamp(model,sign,width,metal,jewel,socket)
    for height, depth, radius in [(waist,.133*width,.052),(top-.06,.153*mantle,.046)]:
        model.star('Medallion',model.torso,(0,height,depth),radius,metal)
        model.stud('Heartstone',model.torso,jewel,(0,height,depth+.014),radius*.43,GEM)
