"""Layered crown, pointed bangs, waving lengths and three-strand plait."""
from math import sin, cos, pi, tau
from tailor import HAIR, GOLD, GEM, KNIT, LEATHER, ROSE, PLUM, BRASS, SEA, blend, clamp
from rig import SIDES


def style(model):
    her = model.her
    colors = ['894436','a65539','b25e3e','783632','9e5036'] if her else ['25263b','313550','474962','191d31','2e3549']
    def lock(label, bone, index, rows, *, axis=(1,0,0), along=(0,-1,0), fine=False):
        sections = [(east,height+model.lift,depth,radius,thickness) for east,height,depth,radius,thickness in rows]
        if model.low and len(rows)>6:
            sections = [sections[0],*sections[1:-1:2],sections[-1]]
        model.sweep(label,bone,colors[index%5],HAIR,sections,(6,4) if fine else (9,5),axis=axis,
                    along=along,uv=(.09*(index%8),.03*(index%4),.3,.85),ink=.62)
    model.sweep('Crown','head',colors[0],HAIR,
                [(0,height+model.lift,depth,width,thickness) for height,depth,width,thickness in
                 [(1.61,-.008,.022,.026),(1.596,-.01,.071,.082),(1.568,-.009,.106,.106),
                  (1.532,-.009,.124,.122),(1.5,-.022,.126,.119),(1.465,-.059,.113,.089),
                  (1.411,-.078,.091,.058),(1.372,-.069,.062,.039)]],(26,14),along=(0,-1,0))
    tips = [(-.107,1.404),(-.084,1.465),(-.061,1.488),(-.019,1.47),(.009,1.456),
            (.032,1.487),(.064,1.482),(.091,1.434),(.11,1.393)] if her else [
            (-.119,1.424),(-.094,1.448),(-.067,1.487),(-.027,1.466),(-.003,1.432),
            (.02,1.458),(.047,1.484),(.085,1.449),(.105,1.416)]
    for index,(east,end) in enumerate(tips):
        sign = 1 if east>0 else -1
        rows = []
        for progress,width in [(0,.017),(.22,.034),(.44,.035),(.65,.026),(.84,.014),(1,.0008)]:
            horizontal = east*(.31+.69*progress)+(.02 if her else -.026)*(1-progress)
            horizontal += sin(progress*pi)*(-sign*.018 if her else .013*cos(index))
            height = 1.592-(1.592-end)*progress
            depth = .119-(.079 if her else .056)*(1-progress)**4+.014*sin(pi*progress)-4.1*horizontal**2
            rows.append((horizontal,height,depth,width*(1 if her else .88),width*.48))
        lock('Fringe','head',index,rows,axis=(1,0,-east*7))
        if not model.low and index%2==0:
            lock('Flyaways','head',2,[(east+.009,height-.007,depth+.009,wide*.22,thick*.24)
                                       for east,height,depth,wide,thick in rows],fine=True)
    for side,sign in SIDES:
        def back(point,progress):
            return blend(point.y-model.lift,[(.991,'hair_'+side+'_3'),(1.209,'hair_'+side+'_2'),
                         (1.36,'hair_'+side+'_1'),(1.465,'head')] if her else
                         [(1.414,'hair_'+side+'_2'),(1.477,'hair_'+side+'_1'),(1.531,'head')])
        lock('Temple', 'head', 0, [(sign*.072,1.569,.069,.03,.027), (sign*.089,1.529,.085,.031,.027),
             (sign*.096,1.47,.075,.028,.025),(sign*.125,1.396,.066,.003,.004)],axis=(1,0,-.68*sign))
        for index in range(2 if model.low else 3):
            offset = index*.016
            finish = (1.15 if sign>0 else 1.33)+.026*index if her else 1.39+.011*index
            rows = [(sign*(.079+offset*.32),1.549,.074,.026,.019),(sign*.112,1.485,.051-offset,.034,.025),
                    (sign*(.108+offset),1.418,.073-offset,.026,.019)]
            if her and sign>0:
                rows.extend([(.116+offset,1.35,.099,.021,.019),(.146+offset,1.275,.118,.017,.013),
                             (.143+offset,1.208+offset,.145,.009,.008)])
            rows.append((sign*((.118 if her else .103)+offset),finish,.128 if her else .037,.001,.001))
            lock('Sideburns','head',index+1,rows,axis=(1,0,-.6*sign))
        if her:
            for index in range(6 if model.low else 11):
                ratio = index/(5 if model.low else 10)
                stagger = .012*sin(index*7.69)
                finish = .914+.076*ratio+.039*sin(5.7*index+sign)
                rows = []
                for height,width,depth,radius in [(1.555,.087,-.076,.034),(1.461,.129,-.129,.046),
                    (1.367,.147,-.148,.043),(1.283,.16,-.191,.041),(1.18,.187,-.197,.044),
                    (1.099,.183,-.181,.038),(finish+.047,.204,-.185,.023),(finish,.172,-.176,.001)]:
                    wave = clamp((1.51-height)*2.6)
                    east = sign*(ratio*width+.002+wave*.017*sin(24*height+index*1.3))
                    front = depth+ratio**3*.085+stagger+wave*.013*cos(25*height+index*2.78)
                    rows.append((east,height,front,radius,radius*.72))
                lock('Waves',back,index+int(sign),rows,axis=(1,0,sign*ratio))
                if not model.low and index%2:
                    lock('Silk strands',back,2,[(east+.019,height-.016,front-.026,wide*.18,deep*.17)
                                                for east,height,front,wide,deep in rows],fine=True)
        else:
            for level in range(2 if model.low else 3):
                count = 7 if model.low else 11
                for index in range(count):
                    angle = (index+.18+.27*level)*1.89/count
                    radius = .144+.014*sin(index*7)
                    tip = 1.352+.046*level+.029*cos(index*2.7+sign)+.029*angle
                    rows = []
                    for fraction,radial,wide in [(0,.022,.024),(.29,.099,.033),(.54,.131,.034),(.81,.138,.024),(1,radius+.01*level,.0009)]:
                        turn = angle+.15*sin(fraction*4+index)
                        height = 1.606+(tip-1.606)*fraction+.02*sin(pi*fraction)
                        rows.append((sign*radial*sin(turn),height,-radial*cos(turn),wide,wide*.68))
                    lock('Tussled nape',back,index+level,rows,axis=(cos(angle),0,sign*sin(angle)))
    if her:
        braid(model,lock)
        beret(model)
        lock('Wisps','ahoge',2,[(-.102,1.534,.107,.008,.005),(-.137,1.543,.121,.009,.004),
             (-.161,1.565,.101,.006,.004),(-.164,1.592,.092,.002,.001),(-.144,1.611,.09,.0006,.0005)],
             along=None,axis=(0,0,1))
    else:
        for index in range(6 if model.low else 12):
            ratio = 2*index/(5 if model.low else 11)-1
            lock('Crest','head',index,[(-.056,1.589,0,.015,.012),(.046*ratio,1.61,.035,.033,.024),
                 (.081*ratio,1.594,.072,.036,.03),(.119*ratio,1.558,.1-.03*ratio**2,.024,.018),
                 (.143*ratio+.019,1.482+.047*abs(ratio)+.018*sin(index*4),.132-.07*ratio**2,.001,.001)],
                 along=None,axis=(1,0,-.4*ratio))
        lock('Wisps','ahoge',2,[(-.048,1.587,.044,.017,.012),(-.075,1.637,.042,.019,.015),
             (-.113,1.652,.043,.012,.007),(-.149,1.639,.04,.001,.001)],along=None,axis=(0,0,1))


def braid(model,lock):
    def plait(point,progress):
        return blend(point.y,[(1.12,'braid_right_3'),(1.239,'braid_right_2'),(1.358,'braid_right_1'),(1.475,'head')])
    steps = 23 if model.low else 42
    for strand in range(3):
        rows = []
        for step in range(steps+1):
            progress = step/steps
            turn = tau*(3.31*progress+strand/3)
            east = -.112-.023*sin(progress*pi)+.017*cos(turn)
            height = 1.437-progress*.319
            front = .057+.125*clamp(progress*2.4)+.012*sin(2*turn)
            rows.append((east,height,front,.018-.007*progress,.017-.006*progress))
        lock('Plait',plait,strand,rows,fine=True)
    model.sweep('Braid clasp','braid_right_3',BRASS,GOLD,[(-.112,level,.183,width,width) for level,width in
                [(1.133,.03),(1.122,.027),(1.115,.029)]],(12,7))
    model.stud('Braid clasp','braid_right_3',SEA,(-.112,1.123,.212),.009,GEM)
    for index in (-1,0,1):
        lock('Plait tip','braid_right_3',index,[(-.112+.008*index,1.118,.184,.012,.013),
             (-.111+index*.014,1.089,.192,.018,.014),(-.094+index*.024,1.046+.012*index,.185,.001,.001)])


def beret(model):
    def tilt(point,angle,progress,index):
        point.y += .142*point.x+.005*sin(4*angle)
        return point
    model.sweep('Beret','head','fff8f6',KNIT,[(east,height,-.013,wide,deep,shade) for east,height,wide,deep,shade in
                [(-.032,1.664,.025,.027,1),(-.031,1.658,.076,.082,1),(-.029,1.635,.136,.122,1),
                 (-.022,1.607,.169,.168,.99),(-.012,1.577,.169,.169,.85),(-.006,1.552,.152,.161,.72),
                 (0,1.543,.131,.136,.64)]],(36,18),along=(0,-1,0),shape=tilt,uv=(0,.09,1,.62))
    for label,shade,height,radius,half in [('Hat band',PLUM,1.547,.146,.011),('Hat piping',BRASS,1.541,.148,.002)]:
        model.sweep(label,'head',shade,LEATHER if label=='Hat band' else GOLD,
                    [(0,height+sign*half,-.009,radius,radius+.006) for sign in [1,-1]],(34,16),along=(0,-1,0),shape=tilt)
    model.stud('Beret stem','head',ROSE,(-.034,1.664,-.013),.015,LEATHER)
    model.star('North star','head',(.103,1.522,.125),.041,BRASS,GEM)
    model.stud('North star','head',SEA,(.103,1.522,.136),.011,GEM)
    for index in range(2):
        east = .126+.012*index
        model.cord('Chains','head',BRASS,[(.107,1.517,.12),(east,1.482,.106),(east-.002,1.452-index*.021,.102)],.0018,4)
        model.stud('Drops','head',BRASS,(east-.002,1.452-index*.021,.102),.006)
