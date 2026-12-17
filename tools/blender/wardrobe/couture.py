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

        bell = .094 if style == 'lantern' else .057
        band('Sleeves','ffffff',CLOTH,[(-.058,.024),(-.035,.058),(.004,.074),(.048,.073),(.11,.059),
                         (elbow-.052,.061),(elbow-.021,.056),(elbow,.058),(elbow+.029,.055),
                         (elbow+.056,.06),(wrist-.095,bell),(wrist-.06,bell+.006),(wrist-.036,.05)])
        band('Gauntlet',trim,LEATHER,[(wrist-.087,bell+.004),(wrist-.06,bell+.011),(wrist-.041,.057),(wrist-.008,.046)])
        for length, size in [(.078,.073),(wrist-.084,bell+.006),(wrist-.025,.057)]:
            band('Welt',metal,GOLD,[(length-.005,size+.001),(length+.005,size)])
        band('Mantle',silk,LEATHER,[(-.045,.052),(-.023,.078),(.024,.089),(.072,.075)])
        model.star('Sleeve clasp',weight,model.arm(sign,.023,.091),.03,metal)
        model.stud('Opal',weight,'eaffff',model.arm(sign,.023,.101),.012,GEM)
        if style == 'snow':
            for index in range(4):
                length = .11+.023*index
                model.stud('Seed pearl',weight,silk,model.arm(sign,length,.063),.006,GOLD,sides=5)


def train(model, waist, top, metal, jewel):
    def cloak_weight(point, progress):
        side = 'left' if point.x >= 0 else 'right'
        return blend(point.y,[(model.hip-.19,'coat_tail_'+side+'_2'),(model.hip-.09,'coat_tail_'+side+'_1'),
                             (model.hip,'hips'),(waist,'spine'),(top-.14,'chest'),(top,'upperChest')])

    def crescent(point, angle, progress, index):
        point.z += (.114+.048*progress)*sin(angle)**2
        point.y += progress**3*(.125*sin(angle)**2+.016*cos(angle*10))
        point.z += .022*progress*cos(7*angle)
        return point

    model.sweep('Starfall',cloak_weight,'ffffff',CLOTH,
                [(0,top-level,-depth,width,.016) for level,width,depth in [(-.026,.096,.094),(.018,.201,.135),
                 (.106,.227,.171),(.262,.237,.2),(.408,.243,.228),(.543,.27,.285),(.744,.321,.329),
                 (.931,.372,.39),(.994,.398,.412)]],44,along=DOWN,shape=crescent,uv=(0,0,2,1))
    for sign in (-1,1):
        points = [(sign*width,top-level,-depth) for level,width,depth in [(.018,.2,.015),(.11,.23,.042),
                  (.272,.239,.068),(.412,.246,.09),(.552,.272,.139),(.75,.323,.176),(.927,.4,.25)]]
        model.cord('Cape edges',cloak_weight,metal,points,.007)
        model.star('Northern star',cloak_weight,points[-1],.047,metal)
        model.stud('Northern light',cloak_weight,jewel,Vector(points[-1])+Vector((0,0,.012)),.016,GEM)
    for radius, tint, kind in [(.089,metal,GOLD),(.04,jewel,GEM)]:
        model.star('Back emblem',cloak_weight,(0,top-.45,-.277),radius,tint,kind)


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
    for label in ('Coat','Overlap'):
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


def outfit(who, style):
    model = Tailor(who,True)
    if style == 'wool':
        return overcoat(model)
    if style == 'winter':
        winter.coat(model)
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
    width = 1 if model.her else 1.165
    spread = (.314 if style=='snow' else .282) if model.her else .21
    hem = hip - ({'snow':.377, 'star':.264, 'lantern':.286}[style] if model.her else .248)
    size = .178 if model.her else .154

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
    model.sweep('Collar','upperChest',trim if style == 'star' else silk,LEATHER,
                [(0,top+level,.01,wide,deep,shade) for level,wide,deep,shade in [
                (.079,.086,.085,.86),(.042,.092,.092,.59),(.018,.149,.112,.98),(-.016,.18,.119,.85),(-.044,.127,.131,.64)]],
                28,along=DOWN,shape=lambda point,angle,progress,index:(point.x,point.y-.028*progress*cos(angle),point.z))
    for height,wide,deep,dip in [(.074,.09,.09,.001),(-.041,.138,.135,.027)]:
        model.cord('Mantle piping','upperChest',metal,[(wide*sin(angle),top+height-dip*cos(angle),.01+deep*cos(angle))
                   for angle in [-3.135+step*6.27/36 for step in range(37)]],.004,5)
    for index in range(-3,4):
        angle = index*.34
        model.stud('Winter pearls','upperChest',metal if index else jewel,
                   (.148*sin(angle),top-.035-.018*cos(angle),.146*cos(angle)+.008),.007 if index else .013)
    for sign in (-1,1):
        lapel = [(sign*east*width,height,depth*width) for east,height,depth in [(.105,top+.035,.083),(.117,top-.064,.095),
                  (.062,top-.14,.119),(.028,waist+.047,.114),(.016,waist,.121)]]
        model.sweep('Lapels',model.torso,trim,LEATHER,[(*point,.023,.007) for point in lapel],8,along=DOWN)
        model.cord('Facing',model.torso,metal,[(east,height,depth+.009) for east,height,depth in lapel],.004)
        for row in range(2):
            chain = [(sign*(.01+.117*step/12)*width,waist-.027-.044*row-.051*sin(pi*step/12),
                      (.127+.013*row-.034*(step/12)**2)*width) for step in range(13)]
            model.cord('Chains',model.skirt,metal,chain,.0027)
            model.stud('Pearls',model.skirt,jewel,chain[6],.008,GEM)
        for step in range(3):
            angle = sign*(step+.5)*tau/10
            point = folds(Vector((spread*width*sin(angle),hem+.066,size*width*cos(angle))),angle,1,0)
            model.star('Stellaria',model.skirt,point,.024,metal)
        if style == 'lantern':
            east = sign*.158*width
            model.cord('Lantern hanger',model.skirt,metal,[(east*.78,waist,.09),(east,hip+.049,.131)],.005)
            model.sweep('Lamp',model.skirt,jewel,GEM,[(east,hip+level,.133,size,size) for level,size in [
                        (.05,.022),(.022,.041),(-.016,.041),(-.044,.022)]],10)
            for level in [.046,-.044]:
                model.sweep('Finial',model.skirt,metal,GOLD,[(east,hip+level+shift,.133,.026,.026) for shift in [.008,-.008]],10)
            model.cord('Silk tassel',model.skirt,ROSE,[(east,hip-.04,.133),(east,hip-.136,.151)],.009,6,LEATHER)
    for height, depth, radius in [(waist,.133*width,.052),(top-.06,.153,.046)]:
        model.star('Medallion',model.torso,(0,height,depth),radius,metal)
        model.stud('Heartstone',model.torso,jewel,(0,height,depth+.014),radius*.43,GEM)
    if not model.her:
        for sign in (-1,1):
            for row in range(3):
                height = top-.113-.047*row
                front = .149-.005*row
                model.cord('Frogging',model.torso,metal,[(sign*reach,height+rise,front-depth) for reach,rise,depth in
                           [(.002,0,0),(.037,-.009,.002),(.08,.006,.011),(.114,.024,.033)]],.004,5)
                model.stud('Brass fastener',model.torso,metal,(sign*.084,height+.007,front-.009),.012)
            for index in range(5):
                east = sign*(.184+.014*index)
                model.cord('Epaulettes',('left' if sign>0 else 'right')+'UpperArm',metal,
                           [(east,top+.024,.062),(east+.007*sign,top-.038-.01*index,.084)],.005,5)
        model.sweep('Placket',model.skirt,trim,LEATHER,[(0,height,depth,.029,.011) for height,depth in
                    [(waist-.042,.136),(hip+.016,.154),(hip-.052,.164),(hem+.128,.191),(hem+.095,.192)]],10)
    line_hems(model)
    sleeve(model,style,trim,silk,metal)
    if style=='star':
        train(model,waist,top,metal,jewel)
    return model
