"""Layered crown, pointed bangs, waving lengths and three-strand plait."""
from math import sin, cos, pi, tau
from tailor import HAIR, GOLD, GEM, KNIT, LEATHER, ROSE, PLUM, BRASS, SEA, blend, clamp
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
    colors = ['a95b3f','bd6749','cc784e','8b3d31','a0503b'] if her else ['7283b5','8896c5','95a5d8','6274a0','7282b1']

    def lock(label, bone, index, rows, *, axis=(1,0,0), along=(0,-1,0), fine=False,
             sides=None, steps=None, ring=False):
        if steps:
            rows = list(curved(rows,steps[int(low)]))
        sections = [(east,height+model.lift,depth,radius,thickness) for east,height,depth,radius,thickness in rows]
        levels = None
        if ring:
            height = (1.498 if her else 1.537)+.002*sin(5*index)
            levels = []
            for east,level,front,*_ in rows:
                distance = height-level-.79*east*east+.027*front
                levels.append(.32+distance/(.305+max(0,abs(distance)-.033)*1.55))
        model.sweep(label,bone,colors[index%5],HAIR,sections,sides or ((6,4) if fine else (9,6)),
                    axis=axis,along=along,uv=(.087*(index%8),0 if ring else .44,.37,1 if ring else .55),
                    ink=.34 if fine else .56,levels=levels)

    lock('Crown','head',0,[(0,height,depth,width,thickness) for height,depth,width,thickness in
         [(1.612,-.008,.007,.009),(1.603,-.01,.056,.059),(1.574,-.01,.099,.098),
          (1.535,-.012,.123,.122),(1.5,-.023,.126,.12),(1.465,-.059,.113,.089),
          (1.411,-.078,.091,.058),(1.372,-.069,.062,.039)]],sides=(26,16),steps=(9,7),ring=True)
    fringe(model,lock)
    for side,sign in SIDES:
        def back(point,progress):
            return blend(point.y-model.lift,[(.991,'hair_'+side+'_3'),(1.209,'hair_'+side+'_2'),
                         (1.36,'hair_'+side+'_1'),(1.465,'head')] if her else
                         [(1.414,'hair_'+side+'_2'),(1.477,'hair_'+side+'_1'),(1.531,'head')])
        for index in range(2 if low else 3):
            offset = index*.015
            rows = [(sign*(.067+.3*offset),1.563,.045-offset,.012,.009),(sign*(.096+offset*.4),1.519,.074-offset,.029,.02),
                    (sign*(.11+offset*.64),1.456,.078-offset,.024,.017)]
            if her and sign>0:
                rows.extend([(.112+offset,1.387,.085-offset,.022,.017),(.117+offset,1.332,.108,.019,.015),
                             (.142+offset,1.25+offset,.144,.016,.012),(.139+offset,1.206+offset,.169,.009,.008),
                             (.113+offset,1.166+offset,.172,.0008,.0007)])
            elif her:
                rows.extend([(-.125-offset,1.399,.081-offset,.015,.011),(-.109-offset,1.349+offset,.111,.0006,.0006)])
            else:
                rows.extend([(sign*(.105+offset*.8),1.435+index*.01,.065-offset,.016,.012),
                             (sign*(.108+offset),1.409+index*.015,.053-offset,.0006,.0006)])
            lock('Sideburns','head',index+1,rows,axis=(1,0,-.93*sign),ring=True,steps=(10,7))
        if her:
            for index in range(5 if low else 7):
                ratio = index/(4 if low else 6)
                stagger = .012*sin(index*7.69)
                finish = .914+.076*ratio+.039*sin(5.7*index+sign)
                rows = []
                for height,width,depth,radius in [(1.555,.087,-.076,.034),(1.461,.129,-.129,.046),
                    (1.367,.145,-.148,.043),(1.283,.145,-.191,.041),(1.18,.15,-.197,.04),
                    (1.099,.143,-.181,.036),(finish+.047,.159,-.185,.023),(finish,.145,-.176,.001)]:
                    wave = clamp((1.51-height)*2.6)
                    east = sign*(ratio*width+.002+wave*.017*sin(24*height+index*1.3))
                    front = depth+ratio**3*.064+stagger+wave*.013*cos(25*height+index*2.78)
                    rows.append((east,height,front,radius,radius*.72))
                lock('Waves',back,index+int(sign),rows,axis=(1,0,sign*ratio),steps=(11,7),sides=(8,5),ring=True)
                if not low and index in (2,5):
                    lock('Silk strands',back,2,[(east+.019,height-.016,front-.026,wide*.18,deep*.17)
                                                for east,height,front,wide,deep in rows],fine=True,steps=(10,7))
        else:
            nape(lock,sign,back,low)
    if her:
        braid(model,lock)
        beret(model)
        lock('Wisps','ahoge',2,[(-.093,1.52,.048,.004,.004),(-.128,1.507,.056,.005,.003),
             (-.146,1.484,.049,.004,.002),(-.153,1.465,.05,.002,.001),(-.15,1.447,.039,.0006,.0005)],
             along=None,axis=(0,0,1),steps=(10,6))
    else:
        lock('Wisps','ahoge',2,[(-.043,1.588,.036,.012,.01),(-.064,1.632,.034,.011,.01),
             (-.097,1.646,.029,.008,.006),(-.125,1.638,.023,.004,.003),(-.141,1.62,.022,.0006,.0006)],
             along=None,axis=(0,0,1),steps=(16,9))


def fringe(model, lock):
    her = model.her
    cuts = [(-.102,1.414,-.017,.023),(-.078,1.454,.003,.023),(-.045,1.485,.014,.029),
            (-.015,1.481,.021,.019),(.004,1.465,.032,.018),(.061,1.484,-.022,.024),
            (.108,1.411,-.002,.022)] if her else [
            (-.115,1.423,-.026,.03),(-.078,1.465,-.031,.029),(-.063,1.496,-.022,.025),
            (-.018,1.483,-.021,.021),(.013,1.466,-.024,.022),(.07,1.489,.004,.031),
            (.086,1.457,.019,.025),(.117,1.429,.024,.027)]
    for index,(tip,end,bow,size) in enumerate(cuts):
        rows = []
        steps = 7 if model.low else 12
        for sample in range(steps+1):
            unit = sample/steps
            arc = sin(unit*pi)
            east = tip*unit+(.011 if her else -.025)*(1-unit)+bow*arc+.009*sin(2*pi*unit)*arc
            level = 1.591+(end-1.591)*unit+.012*arc
            front = (.12 if her else .126)-.079*(1-unit)**3+.013*arc-3.74*east**2
            wide = size*(.43*(1-unit)+.82*arc**.89)+.0005
            rows.append((east,level,front,wide,wide*.49))
        lock('Fringe','head',index,rows,axis=(1,0,-tip*6),ring=True,sides=(9,6))
        if not model.low and index in (1,3,4,6):
            lock('Flyaways','head',2,[(east+.008,level-.008,front+.009,wide*.17,deep*.25)
                                       for east,level,front,wide,deep in rows],fine=True,ring=True)
    if not her:
        for index in range(5 if model.low else 7):
            ratio = 2*index/(4 if model.low else 6)-1
            lock('Crest','head',index,[(-.028+.014*ratio,1.599,-.012,.016,.008),
                 (-.023+.037*ratio,1.622-.018*ratio**2,.031,.028,.012),(-.012+.062*ratio,1.606-.016*ratio**2,.076,.031,.015),
                 (.003+.091*ratio,1.574-.012*ratio**2,.119-.04*ratio**2,.029,.014),
                 (.018+.113*ratio,1.53,.141-.063*ratio**2,.017,.009),
                 (.047+.108*ratio,1.499+.018*sin(index*3.7),.133-.083*ratio**2,.0005,.0004)],
                 along=None,axis=(1,0,-.66*ratio),steps=(11,7),sides=(8,5),ring=True)


def nape(lock,sign,back,low):
    for layer,count in enumerate((6,4) if low else (9,8)):
        for index in range(count):
            angle = (index+.42+.24*layer)*2.18/count
            phase = index*4.23+sign+layer*2.2
            finish = 1.378+.016*sin(phase)+.013*angle+.038*layer
            rows = []
            for radius,level,wide in [(.023,1.599,.011),(.067,1.59,.028),(.104,1.562,.032),
                                       (.127,1.513,.034),(.134,1.487,.029),(.13,finish+.017,.013),
                                       (.121+.011*sin(phase),finish,.0006)]:
                unit = (1.599-level)/(1.599-finish)
                turn = angle+.12*sin(phase+unit*4.5)+.08*unit
                radial = radius+.009*layer+.005*sin(phase+unit*4)+(.005+.013*sin(phase))*unit**4
                rows.append((sign*radial*sin(turn),level+layer*.01*(1-unit),-.013-radial*cos(turn),
                             wide*(1.3 if low else 1),wide*.55))
            lock('Tussled nape',back,index+layer,rows,axis=(cos(angle),0,sign*sin(angle)),
                 along=None,steps=(12,7),sides=(8,5),ring=True)


def braid(model,lock):
    def plait(point,progress):
        return blend(point.y,[(1.12,'braid_right_3'),(1.239,'braid_right_2'),(1.358,'braid_right_1'),(1.475,'head')])
    steps = 22 if model.low else 37
    for strand in range(3):
        rows = []
        for step in range(steps+1):
            progress = step/steps
            turn = tau*(3.31*progress+strand/3)
            east = -.112-.023*sin(progress*pi)+.017*cos(turn)-.01*clamp(1-progress*6)
            height = 1.466-progress*.348
            front = .04+.142*clamp(progress*2.3)+.012*sin(2*turn)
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
                 (0,1.543,.131,.136,.64)]],(48,24),along=(0,-1,0),shape=tilt,uv=(0,.09,1,.62))
    for label,shade,height,radius,half in [('Hat band',PLUM,1.547,.146,.011),('Hat piping',BRASS,1.541,.148,.002)]:
        model.sweep(label,'head',shade,LEATHER if label=='Hat band' else GOLD,
                    [(0,height+sign*half,-.009,radius,radius+.006) for sign in [1,-1]],(42,20),along=(0,-1,0),shape=tilt)
    model.stud('Beret stem','head',ROSE,(-.034,1.664,-.013),.015,LEATHER)
    model.star('North star','head',(.103,1.522,.125),.041,BRASS,GEM)
    model.stud('North star','head',SEA,(.103,1.522,.136),.011,GEM)
    for index in range(2):
        east = .126+.012*index
        model.cord('Chains','head',BRASS,[(.107,1.517,.12),(east,1.482,.106),(east-.002,1.452-index*.021,.102)],.0018,4)
        model.stud('Drops','head',BRASS,(east-.002,1.452-index*.021,.102),.006)
