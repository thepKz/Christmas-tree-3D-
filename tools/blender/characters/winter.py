"""Tailored winter silhouettes. Measurements in metres in the common bind pose."""
from math import cos, sin, pi, tau
from mathutils import Vector
from rig import SIDES
from tailor import (CLOTH, LEATHER, GOLD, GEM, KNIT, BRASS, HONEY, PLUM,
                    PEARL, ROSE, SEA, INK, blend, clamp)


def embroidery(model,hem,pleat):
    def point(angle,height,outset=0.):
        radius = .245-height*.34
        vertex = Vector(((radius+outset)*sin(angle),hem+height,(.161+outset-.18*height)*cos(angle)))
        return tuple(pleat(vertex,angle,0,0))
    for index in range(20):
        angle = tau*(index+.5)/20
        model.cord('Scallops',model.skirt,'c58953',[point(angle+delta,.045+.022*(delta/.157)**2,.005)
                   for delta in (-.157,-.08,0,.08,.157)],.0019,3)
        if not model.low:
            model.cord('Buds',model.skirt,BRASS,[point(angle+delta,height,.006) for delta,height in
                       [(-.004,.055),(-.035,.069),(0,.082),(.035,.069),(.004,.055)]],.0025,3)
    if not model.low:
        for index in range(52):
            angle = tau*index/52
            rows = []
            for vertical,size,shift in [(-.003,.007,0),(-.02,.014,0),(-.035+.004*sin(13*angle),.007,.01)]:
                east,level,front = point(angle+shift,vertical,.004)
                rows.append((east,level,front,size,size*.82))
            model.sweep('Tufts',model.skirt,'fff6df',CLOTH,rows,5,tile=3,ink=.19)


def coat(model):
    her = model.her
    hip = model.hip
    top = 1.247+model.lift
    width = 1 if her else 1.165
    hem = hip-(.238 if her else .168)
    waist = hip+.13
    profiles = [(top+.056,.071,.079,.67), (top+.033,.142,.085,.9), (top,.173,.089,1),
                (top-.045,.171,.103,1), (top-.11,.152,.115,1), (top-.167,.144,.108,.98),
                (waist+.037,.135,.095,.94), (waist,.132,.094,.89), (waist-.035,.138,.098,.85),
                (hip+.046,.166,.117,.96), (hip,.183,.126,1), (hip-.065,.199,.136,1),
                (hem+.055,.229 if her else .19,.15 if her else .136,.98),
                (hem+.008,.247 if her else .2,.16 if her else .14,.96),
                (hem,.245 if her else .198,.159 if her else .139,.7)]
    def pleat(point,angle,progress,index):
        flare = clamp((hip+.04-point.y)/.235)
        amount = 1 + flare*(.028*cos(angle*9)+.015*sin(angle*5)) + .009*cos(angle*6)
        point.x *= amount
        point.z *= amount
        point.y += flare*(.009*cos(angle*5)+.012*cos(angle))
        return point
    rows = [(0,height,0,east*width,depth*width,shade) for height,east,depth,shade in profiles]
    model.sweep('Coat',model.skirt,model.jacket,CLOTH,rows,(52,28),along=(0,-1,0),shape=pleat)
    for label,color,level,radius in [('Binding',model.trim,.014,.012),('Hem braid',BRASS,.029,.003)]:
        model.sweep(label,model.skirt,color,LEATHER if label=='Binding' else GOLD,
                    [(0,hem+level+offset,0,((.251 if her else .205)-offset*.38)*width,
                      ((.165 if her else .145)-offset*.18)*width) for offset in [radius,-radius]],
                    (52,28),shape=pleat,ink=.32)
    fasten = [(0,height,width*depth+.002,.026 if her else .032,.006) for height,east,depth,shade in profiles[2:-2]]
    model.sweep('Fly',model.skirt,'ffebce' if her else '213654',CLOTH,fasten,(8,6),along=(0,-1,0),shape=pleat)
    if her:
        embroidery(model,hem,pleat)
        def fur(point,angle,progress,index):
            point = pleat(point,angle,progress,index)
            wave = .0028*cos(13*angle)+.0016*sin(9*angle)
            point.y += wave
            point.z += wave*cos(angle)
            point.x += wave*sin(angle)
            return point
        model.sweep('Ermine',model.skirt,'fff8e7',CLOTH,
                    [(0,hem+offset,0,east,depth,shade) for offset,east,depth,shade in
                     [(.004,.248,.159,.72),(-.005,.257,.168,.99),(-.018,.26,.174,1),
                      (-.031,.257,.171,.97),(-.04,.25,.162,.9),(-.043,.241,.151,.83)]],
                    (80,36),tile=3,shape=fur)
        model.sweep('Waist cinch',model.torso,PLUM,LEATHER,
                    [(0,waist+offset,0,east,depth) for offset,east,depth in
                     [(.026,.14,.108),(.02,.143,.11),(-.018,.145,.111),(-.026,.142,.108)]],(24,14))
        for sign in [-1,1]:
            model.cord('Buckle',model.torso,BRASS,[(-sign*.002,waist+.022,.113),(sign*.031,waist+.022,.113),
                       (sign*.032,waist-.022,.114),(-sign*.002,waist-.022,.114)],.004)
        model.star('Buckle',model.torso,(0,waist,.119),.022)
        model.stud('Buckle',model.torso,SEA,(0,waist,.124),.007,GEM)
        for height,depth in [(top-.113,.124),(top-.206,.111),(hip+.05,.124),(hip-.038,.142)]:
            model.stud('Buttons',model.skirt,HONEY,(0,height,depth),.021)
            model.stud('Buttons',model.skirt,BRASS,(0,height,depth+.007),.017)
            if not model.low:
                model.star('Buttons',model.skirt,(0,height,depth+.017),.011,PLUM,LEATHER)
    else:
        model.sweep('Hood','upperChest','1c304b',CLOTH,
                    [(0,top+height,depth,east,front) for height,depth,east,front in
                     [(.068,-.065,.113,.077),(.033,-.085,.189,.096),(-.026,-.1,.207,.096),
                      (-.106,-.112,.166,.079),(-.187,-.126,.071,.052),(-.203,-.125,.025,.028)]],(24,14))
        for height,depth in [(top-.102,.143),(top-.197,.13),(waist+.025,.119),(hip+.025,.147)]:
            for sign in (-1,1):
                model.sweep('Frogs',model.torso,'704130',LEATHER,
                            [(sign*east,height,depth-offset,size,.008) for east,offset,size in
                             [(.036,.006,.012),(.072,.009,.024),(.096,.019,.017)]],(8,5),axis=(0,1,0))
                model.cord('Loops',model.torso,'d8ac77',[(sign*.063,height,depth),
                           (sign*.038,height+.011,depth+.007),(sign*.018,height,depth+.012)],.005,(5,4))
            model.sweep('Horn toggles',model.torso,'e3ad74',LEATHER,
                        [(east,height+east*.12,depth+.019,width,width) for east,width in
                         [(-.046,.004),(-.034,.01),(.014,.013),(.037,.011),(.044,.007)]],(9,6),axis=(0,1,0))
    for side,sign in SIDES:
        model.cord('Princess seams',model.skirt,BRASS if her else '6882a0',
                   [(sign*.026,height,width*depth+.007) for height,east,depth,shade in profiles[2:-2]],.0023,(5,3))
        model.sweep('Welt pockets',model.skirt,model.trim,LEATHER,
                    [(sign*east*width,hip+level,depth*width,.016,.009) for east,level,depth in
                     [(.138,.04,.074),(.134,.032,.082),(.095,-.05,.122),(.089,-.056,.125)]],(8,5))
        model.stud('Pocket fasteners',model.skirt,BRASS,(sign*.119*width,hip+.002,.107*width),.008,sides=(7,4))
        if not model.low:
            model.cord('Welt piping',model.skirt,BRASS,[(sign*.133*width,hip+.038,.088*width),
                       (sign*.109*width,hip-.006,.114*width),(sign*.087*width,hip-.051,.136*width)],.0024)
            model.cord('Back yoke',model.torso,HONEY if her else '52708d',[(sign*.158*width,top-.069,-.051),
                       (sign*.112*width,top-.086,-.092*width),(0,top-.11,-.117*width)],.003)
    if her:
        for sign in [-1,1]:
            model.sweep('Silk bow',model.torso,ROSE,LEATHER,[(sign*east,waist+level,-.128,wide,deep,shade)
                        for east,level,wide,deep,shade in [(.005,0,.018,.017,.65),(.044,.006,.031,.015,.8),
                        (.079,.011,.047,.024,1),(.093,.01,.043,.018,.9)]],(9,5),axis=(0,1,0))
            model.sweep('Silk ribbons',model.skirt,ROSE,LEATHER,[(sign*east,waist+level,depth,wide,.01)
                        for east,level,depth,wide in [(.009,0,-.126,.014),(.039,-.05,-.132,.025),
                        (.067,-.125,-.145,.026),(.076,-.197,-.159,.031)]],(7,4))
        model.stud('Bow knot',model.torso,PLUM,(0,waist,-.152),.026)


def sleeve(model,side,sign):
    wrist, elbow = model.wrist, model.elbow
    arm = model.arm
    def skin(point,progress):
        along = (point.x*sign-model.span)*.5 + (1.247+model.lift-point.y)*.8660254
        return blend(along,[(-.061,'upperChest'),(.036,side+'UpperArm'),(elbow-.053,side+'UpperArm'),
                           (elbow+.053,side+'LowerArm'),(wrist-.02,side+'LowerArm'),(wrist+.023,side+'Hand')])
    def cut(label,tint,kind,profile,sides=(16,9),**options):
        model.sweep(label,skin,tint,kind,[(*arm(sign,length),radius,radius*1.05,shade) for length,radius,shade in profile],
                    sides,along=(sign*.5,-.8660254,0),**options)
    cut('Sleeves',model.jacket,CLOTH,[(-.055,.019,.95),(-.038,.049,1),(.001,.071,1),(.048,.07,1),
        (.104,.062,1),(elbow-.062,.057,1),(elbow-.032,.06,.99),(elbow-.015,.051,.86),(elbow,.056,1),
        (elbow+.033,.053,.93),(elbow+.05,.061,1),(wrist-.104,.056,1),(wrist-.082,.059,.95),
        (wrist-.061,.053,.83),(wrist-.036,.05,1)],shape=lambda point,angle,progress,index:
        (point.x,point.y+.009*sin(angle+index*1.4)*sin(progress*pi),point.z))
    cut('Cuffs','fff7e5' if model.her else '18263f',CLOTH,[(wrist+length,radius,shade) for length,radius,shade in
         [(-.067,.055,.83),(-.057,.064,1),(-.017,.063,1),(-.009,.053,.92)]],(24,10),tile=3,
         shape=lambda point,angle,progress,index:(point.x,point.y+.003*cos(angle*9),point.z))
    cut('Cuff braid',BRASS,GOLD,[(wrist-.074,.058,1),(wrist-.066,.059,1)],(14,8))
    model.stud('Cuff stud',skin,BRASS,arm(sign,wrist-.038,.065),.011,sides=(8,5))
    if not model.her:
        cut('Sleeve yoke','1d2b46',CLOTH,[(.045,.073,1),(.079,.071,1)],(18,10))
        for level in (.042,.078):
            cut('Sleeve welting','c59059',GOLD,[(level,.074,1),(level+.005,.074,1)],(18,10))
        model.stud('Sleeve pin',skin,HONEY,arm(sign,.062,.076),.022)
        model.star('Sleeve pin',skin,arm(sign,.062,.09),.018)
        cut('Cuff belt','673d37',LEATHER,[(wrist-.048,.067,1),(wrist-.029,.066,1)],(18,10))
    hand = side+'Hand'
    def glove(label,bone,rows,sides):
        model.sweep(label,bone,ROSE if model.her else '53323a',KNIT if model.her else LEATHER,
                    [(*arm(sign,wrist+length,front,offset),wide,deep) for length,front,offset,wide,deep in rows],
                    sides,axis=(sign*.866,.5,0),uv=(.15,0,.44,.74))
    palm = [(-.025,0,0,.033,.037),(.007,0,0,.029,.036),(.034,.003,0,.032,.043),(.068,0,0,.033,.046)]
    if model.her:
        palm += [(.105,.003,-.003,.03,.042),(.135,.004,-.009,.025,.035),
                 (.15,.005,-.014,.016,.023),(.156,.006,-.017,.006,.009)]
    else:
        palm += [(.084,0,-.003,.025,.043),(.091,0,-.004,.017,.037)]
    glove('Gloves',hand,palm,(12,7))
    if model.her:
        model.star('Glove embroidery',hand,arm(sign,wrist+.08,.022,.024),.014,PEARL,CLOTH)
    def thumb(point,progress):
        return blend(progress,[(0,hand),(.38,side+'ThumbProximal'),(.69,side+'ThumbIntermediate'),
                               (.95,side+'ThumbDistal')])
    glove('Thumb',thumb,[(.019,.018,.004,.016,.013),(.033,.037,.005,.023,.021),
                         (.044,.054,.005,.022,.021),(.064,.069,.003,.019,.019),
                         (.081,.076,-.004,.018,.017),(.094,.077,-.012,.014,.013),
                         (.1,.076,-.018,.006,.006)],(11,7))
    if not model.her:
        for index,name in enumerate(('Index','Middle','Ring','Little')):
            finger = side+name
            end = model.bones[finger+'Distal']
            def digit(point,progress):
                return blend(progress,[(.28,finger+'Proximal'),(.58,finger+'Intermediate'),(.9,finger+'Distal')])
            rows = []
            for fraction,size in [(0,.011),(.28,.011),(.52,.0105),(.77,.0098),(.93,.0085),(1,.004)]:
                point = Vector(model.bones[finger+'Proximal']['head']).lerp(Vector(end['tail']),fraction)
                point += Vector((sign*.866,.5,0))*(.012*fraction-(.02+index*.002)*fraction**2)
                rows.append((*point,size,size))
            model.sweep('Fingers',digit,'54333b',LEATHER,rows,(8,5))


def footwear(model,side,sign):
    center,knee,front = model.bones[side+'LowerLeg']['head']
    her = model.her
    shin = side+'LowerLeg'
    foot = side+'Foot'
    def leg(point,progress):
        return blend(point.y,[(.068,foot),(.131,shin),(knee-.055,shin),(knee+.064,side+'UpperLeg')])
    rows = [(model.hip-(.127 if her else .101),.064),(model.hip-.148,.074),(knee+.077,.061),(knee+.035,.055),
            (knee,.053),(knee-.032,.051),(knee-.105,.054),(knee-.158,.051),(.213,.044),(.157,.038),(.118,.037)]
    model.sweep('Tights' if her else 'Trousers',leg,'38293f' if her else '202438',CLOTH,
                [(center,height,front*clamp(1-abs(height-knee)/.32),size*(1 if her else 1.09),size*1.1)
                 for height,size in rows if her or height>.24]+([] if her else [(center,height,0,size,size) for height,size in
                 [(.222,.063),(.201,.057),(.192,.064),(.176,.059),(.153,.049)]]),(16,10),tile=3,along=(0,-1,0))
    def boot(label,color,profile,kind=LEATHER,sides=(18,10)):
        model.sweep(label,leg,color,kind,[(center,height,depth,radius,length,shade)
                    for height,depth,radius,length,shade in profile],sides,along=(0,-1,0),tile=3,
                    shape=lambda point,angle,progress,index:
                    (center+(point.x-center)*(1+.16*cos(angle)),point.y,point.z))
    boot('Boots',model.boot,[(.23,0,.063,.065,1),(.201,0,.066,.07,.9),(.145,0,.06,.064,1),
         (.126,0,.062,.068,.92),(.105,.009,.058,.073,.86),(.089,.031,.059,.097,.99),
         (.073,.058,.06,.123,1),(.058,.068,.062,.135,1),(.031,.068,.064,.139,.9)])
    boot('Stacked soles',INK,[(.039,.068,.067,.14,.96),(.029,.068,.068,.144,1),
         (.008,.068,.066,.144,.94),(0,.068,.063,.135,.78)])
    boot('Welt',HONEY,[(.041,.068,.068,.143,1),(.035,.068,.068,.144,1)],GOLD)
    boot('Boot collars',PEARL if her else '35202b',[(.249,0,.067,.071,1),(.242,0,.073,.075,1),
         (.208,0,.072,.075,.94),(.204,0,.066,.07,.84)],CLOTH)
    boot('Ankle straps',model.trim if her else '392433',[(.145,0,.064,.071,1),(.124,0,.066,.073,1)])
    model.stud('Clasp',leg,BRASS,(center+sign*.036,.135,.064),.014)
    boot('Boot braid',BRASS,[(.206,0,.071,.077,1),(.199,0,.071,.077,1)],GOLD)
    if not her:
        boot('Heel guard','4b2b2b',[(.101,0,.063,.076,1),(.05,.004,.065,.08,1)])
        model.cord('Pull tab',shin,'7b4830',[(center,.219,-.07),(center,.261,-.076),
                   (center,.273,-.065),(center,.22,-.051)],.009,(7,4),LEATHER)
    if not model.low:
        for index in range(3):
            height = .196-.017*index
            for direction in (-1,1):
                model.cord('Laces',leg,'e5bc85' if her else 'aa754e',
                           [(center+direction*east,height+level,depth) for east,level,depth in
                            [(-.031,0,.063),(0,-.008,.074),(.031,-.016,.062)]],.0028,4,LEATHER)
        for direction in (-1,1):
            model.cord('Toe seams',leg,HONEY,[(center+direction*east,height,depth) for east,height,depth in
                       [(0,.074,.161),(.032,.072,.159),(.056,.062,.143),(.068,.041,.124)]],.0018,4)


def scarf(model):
    top = 1.324+model.lift
    color = 'ffffff' if model.her else 'cbcfd9'
    for level in range(2):
        model.sweep('Cable scarf','upperChest',color,KNIT,
                    [(0,top-.051*level-offset,.013,.147+extra+level*.012,.132+extra+level*.016,shade)
                     for offset,extra,shade in [(0,-.022,.81),(.012,-.004,1),(.038,.001,1),(.061,-.005,.97),(.071,-.024,.7)]],
                    (32,16),uv=(0,.13*level,1,.39),
                    shape=lambda point,angle,progress,index:(point.x,point.y+(.022 if level else -.013)*sin(angle)-.016*cos(angle),point.z))
    def train(point,progress):
        return blend(progress,[(0,'upperChest'),(.29,'scarf_back_1'),(.74,'scarf_back_2')])
    model.sweep('Scarf train',train,color,KNIT,[(east,top-height,depth,width,.017) for east,height,depth,width in
                [(.072,.023,-.1,.039),(.132,.084,-.175,.068),(.163,.162,-.215,.063),(.191,.237,-.211,.061),
                 (.187,.298,-.228,.065),(.212,.373,-.236,.07)]],(16,8),along=(0,-1,0),uv=(0,0,1,.94))
    count = 8 if model.low else 16
    for index in range(count):
        east = .147+.128*index/(count-1)
        model.cord('Tassels','scarf_back_2',ROSE if model.her else 'a4aab8',[(east,top-.369,-.235),
                   (east+.008+.004*sin(index),top-.418+.008*cos(index*4),-.244+.006*sin(index))],.0037,4,LEATHER)
    model.stud('Scarf brooch','upperChest',HONEY,(.086,top-.079,.139),.028)
    model.star('Scarf brooch','upperChest',(.086,top-.079,.157),.031)
    model.stud('Scarf brooch','upperChest',SEA,(.086,top-.079,.164),.01,GEM)


def dress(model):
    coat(model)
    scarf(model)
    for side,sign in SIDES:
        sleeve(model,side,sign)
        footwear(model,side,sign)
