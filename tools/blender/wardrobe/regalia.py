"""Paired remiges, fire silk and a small family of winter jewels."""
from math import sin, cos, pi, tau
from tailor import Tailor, CLOTH, KNIT, LEATHER, GOLD, GEM, BRASS, ROSE, FRONT


def wing(style):
    model = Tailor('her',True)
    bone = 'upperChest'
    tint = {'ice':'beffff','gold':'ffe496','silk':'ffb0da'}[style]
    if style == 'silk':
        for row, hue in enumerate(['ffc4df','b9efff','fff0af','e9aeff']):
            rows, line = [], []
            for step in range(24):
                along = step/23
                east = .035 + along*(1.03-row*.096)
                height = along*(.706-row*.354)+.22*sin(along*tau+row*.49)*sin(pi*along)
                depth = -.023*row-.08*sin(along*tau+.81*row)
                width = .003+.051*sin(pi*along)**.72
                rows.append((east,height,depth,.007,width))
                line.append((east,height+width,depth))
            model.sweep('Streamers',bone,hue,CLOTH,rows,5,axis=FRONT)
            model.cord('Luminous warp',bone,hue,line,.005,3,GEM,along=(1,0,0))
            model.star('Comets',bone,line[-1],.043,hue,GEM)
    else:
        frost = style=='ice'
        for layer, count in enumerate([8,5] if frost else [10,7,4]):
            for index in range(count):
                ratio = index/(count-1)
                length = (1.08-.55*ratio)*(1-.29*layer)
                rows, spine = [], []
                sections = [(0,.15),(.47,.91),(.72,1),(.998,.036)] if frost else [
                            (0,.12),(.27,.69),(.52,1),(.75,.92),(.935,.48),(.998,.04)]
                for along,width in sections:
                    east = .042+length*along+.038*layer
                    height = (.78-1.21*ratio)*along*(1-.21*layer)+.065*layer
                    height += sin(pi*along)*(.076 if frost else .147)-.05*ratio
                    depth = .042*layer-.016*index-.085*along**2
                    rows.append((east,height,depth,.024*width,(.113 if frost else .087)*width, .44+.56*along))
                    spine.append((east,height,depth+.023*width))
                model.sweep('Remiges',bone,(['79dbff','c1faff'] if frost else ['ffc25a','ffe59e','fffcef'])[layer],
                            CLOTH,rows,4 if frost else 6,axis=FRONT,uv=(.12,0,.245,1))
                if not layer or frost:
                    model.cord('Shaft',bone,tint,spine,.004,3,GEM if frost else GOLD,along=(1,0,0))
    if style=='ice':
        for index in range(6):
            east = .22+index*.102
            height = .072+.38*sin(index*.41)
            model.cord('Inlay',bone,'bcffff',[(east-.045,height+.063,.121),(east,height,.126),
                       (east+.085,height+.045,.113)],.004,4,GOLD)
            model.star('Splinter',bone,(east,height,.13),.036,'f1fffe',GEM)
            model.stud('Prism',bone,'60dfff',(east,height,.141),.017,GOLD)
    model.cord('Humerus',bone,BRASS,[(-.046,.006,.132),(0,0,0),(.114,.085,.021),(.253,.226,.03),(.411,.32,-.015)],.016,6)
    model.star('Pivot',bone,(.115,.073,.099),.094,BRASS)
    model.stud('Core',bone,tint,(.115,.073,.119),.039,GEM)
    return model


def spectacles(model):
    metal, enamel = 'dbac76','392a37'
    model.sweep('Bridge','head',metal,GOLD,[(.012*sin(step*pi/12),.098+.006*cos(step*pi/12),.123,.0022,.0022)
                for step in range(-6,7)],6,axis=FRONT)
    for sign in (-1,1):
        def rim(angle,depth):
            east = .045+.035*sin(angle)
            return (sign*east,.096+.034*cos(angle),depth-.008*sin(angle))
        for label,depth,size,tint in [('Round frames',.115,.0027,enamel),('Rim inlay',.117,.0013,metal)]:
            model.sweep(label,'head',tint,GOLD,[(*rim(step*6.281/40,depth),size,size) for step in range(41)],6,axis=FRONT)
        model.cord('Reflection','head','fff8ea',[rim(-1.22+step*.1,.119) for step in range(6)],.0009,4,LEATHER)
        model.sweep('Temples','head',metal,GOLD,[(sign*east,height,depth,.0028,.0021) for east,height,depth in
                    [(.079,.101,.107),(.092,.102,.1),(.101,.103,.076),(.112,.105,.013),(.111,.091,-.016)]],
                    6,axis=(0,1,0))
        model.stud('Hinge','head',metal,(sign*.086,.102,.104),.0042,sides=8)
        model.stud('Pads','head','ffcfae',(sign*.014,.089,.119),.004,LEATHER,depth=.007)


def rosebuds(model):
    shell,thread,pink = 'ffb9ce','fff1dc','b44569'
    model.sweep('Velvet band','head',shell,KNIT,
                [(.168*cos(step*pi/32),.106+.214*sin(step*pi/32),0,.022,.013) for step in range(33)],10,axis=FRONT)
    for sign in (-1,1):
        model.sweep('Shearling','head',shell,KNIT,[(sign*east,.106,0,size,size,shade) for east,size,shade in
                    [(.101,.048,.75),(.126,.079,.93),(.165,.09,1),(.198,.084,1),(.22,.065,.94),(.225,.052,.89)]],
                    28,axis=FRONT,shape=lambda point,angle,progress,index:(point.x+.003*cos(14*angle),point.y,point.z))
        model.sweep('Piping','head',thread,LEATHER,[(sign*east,.106,0,size,size) for east,size in
                    [(.213,.071),(.22,.071),(.227,.064)]],24,axis=FRONT)
        model.sweep('Resin','head','ff94b2',LEATHER,[(sign*east,.106,0,size,size) for east,size in
                    [(.219,.067),(.228,.062),(.234,.053),(.237,.038)]],24,axis=FRONT)
        for index in range(10):
            angle = tau*index/10
            model.sweep('Spots','head',pink,LEATHER,[(sign*east,.106+.047*sin(angle),.047*cos(angle),size,size)
                        for east,size in [(.232,.006),(.237,.006),(.239,.003)]],6,axis=FRONT)
        model.sweep('Gilt flower','head',BRASS,GOLD,[(sign*east,.106,0,size,size) for east,size in
                    [(.235,.031),(.241,.034),(.244,.026)]],10,axis=FRONT,
                    shape=lambda point,angle,progress,index:(point.x,.106+(point.y-.106)*(.7+.3*cos(5*angle)),point.z*(.7+.3*cos(5*angle))))
        model.sweep('Pearl','head',thread,LEATHER,[(sign*east,.106,0,size,size) for east,size in
                    [(.241,.012),(.25,.011),(.254,.007)]],10,axis=FRONT)


def accessory(style):
    model = Tailor('her',True)
    if style=='glasses':
        spectacles(model)
        return model
    if style=='rose':
        rosebuds(model)
    if style in ('berry','mist'):
        for level in range(2):
            model.sweep('Cloud','neck',ROSE if style=='berry' else 'b3ecff',CLOTH,
                        [(0,.041-.049*level-height,.014,width+.012*level,width-.012+.012*level) for height,width in
                         [(0,.128),(.014,.161),(.052,.167),(.073,.136)]],32,
                        shape=lambda point,angle,progress,index:(point.x,point.y+(.024 if level else -.014)*sin(angle),point.z))
        for index in range(2):
            model.sweep('Fringe','neck',ROSE if style=='berry' else 'b3ecff',CLOTH,
                        [(.066+index*.063+offset,-.019-drop,.157+depth,.039,.016) for drop,offset,depth in
                        [(0,0,0),(.082,.004,.036),(.15,.024,.032),(.214+.063*index,.065,.011)]],10)
            for strand in range(6):
                east,height = .101+index*.063+strand*.012,-.232-.063*index
                model.cord('Tassels','neck',BRASS,[(east,height,.168),(east+.011,height-.053,.164)],.004)
        model.star('Brooch','neck',(.08,-.021,.193),.061,BRASS)
        model.stud('Cabochon','neck','b9ffff',(.08,-.021,.213),.021,GEM)
    if style=='muffs':
        points = [(.167*cos(pi*step/28),.097+.222*sin(pi*step/28),0) for step in range(29)]
        model.cord('Arc','head',BRASS,points,.013,8)
        for sign in (-1,1):
            model.sweep('Ear pads','head','fff3ea',CLOTH,[(sign*east,.106,.011,size,size) for east,size in
                        [(.107,.044),(.141,.082),(.172,.088),(.205,.071),(.218,.042)]],28,axis=FRONT,
                        shape=lambda point,angle,progress,index:(point.x+.003*cos(11*angle),point.y,point.z))
            model.star('Flake','head',(sign*.177,.096,.096),.048,BRASS)
            model.stud('Rose quartz','head','ff6278',(sign*.177,.096,.107),.017,GEM)
    if style=='halo':
        for radius,thickness,hue,kind in [(.237,.008,BRASS,GOLD),(.201,.004,'ffe8a4',GEM)]:
            points = [(radius*sin(step*tau/48),.338-.059*cos(step*tau/48),radius*cos(step*tau/48)) for step in range(49)]
            points[-1] = (.0002,points[0][1],radius)
            model.cord('Aureole','head',hue,points,thickness,7,kind)
        for index in range(10):
            angle = tau*index/10
            model.star('Nova','head',(.222*sin(angle),.338-.059*cos(angle),.226*cos(angle)),.042 if index%2==0 else .019,'ffe6aa',GEM)
    if style=='crown':
        def position(angle, height):
            return .171*sin(angle),height+.023*(1-cos(angle)),.17*cos(angle)
        for level in [.19,.211]:
            model.sweep('Diadem','head',BRASS,GOLD,[(*position(-1.56+step*3.12/32,level),.006,.006)
                        for step in range(33)],6,axis=(0,1,0))
        for index in range(-4,5):
            angle = index*.33
            apex = .314-.021*abs(index)
            model.cord('Prongs','head',BRASS,[position(angle-.16,.202),position(angle,apex),position(angle+.16,.202)],.006,5)
            model.star('Aster','head',position(angle,apex),.039 if index==0 else .027,BRASS)
            model.stud('Ice chips','head','7afcff',position(angle,.194),.018,GEM)
        model.star('Kiss','head',position(0,.162),.034,'ffebb9',GEM)
    across,rise,depth = {'muffs':(.79,.79,.85),'rose':(.79,.79,.85),'crown':(.70,.79,.75),
                        'halo':(.82,.87,.82),'berry':(.94,.91,.94),'mist':(.94,.91,.94)}[style]
    for piece in model.parts.values():
        for point in piece.points:
            point.x *= across
            point.y *= rise
            point.z *= depth
    return model
