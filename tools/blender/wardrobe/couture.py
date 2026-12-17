"""Original Solstice collection. All patterns in S's +Y up, +Z forward interchange space."""
from math import cos, sin, pi, tau
from mathutils import Vector
from tailor import Tailor, CLOTH, LEATHER, GOLD, GEM, BRASS, ROSE, blend, clamp, linear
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


def outfit(who, style):
    model = Tailor(who,True)
    if style == 'winter':
        winter.coat(model)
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
    hem = hip - ({'snow':.377, 'star':.225, 'lantern':.274}[style] if model.her else .212)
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
    sleeve(model,style,trim,silk,metal)
    if style=='star':
        train(model,waist,top,metal,jewel)
    return model
