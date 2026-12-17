from math import sin, cos, tau
from form import gold, bronze, fur, red, leather, dark, snow, ice, ink, rose, skin


def face(model, sign, side):
    model.bone = 'head'
    model.oval(skin, (21 * sign, 146, 3), (4.8, 6.4, 3.2), 11, 7)
    model.oval(rose, (22 * sign, 146, 5), (2.9, 4.2, 1.9), 9, 5, span=(.12, .1, .76, .8))
    model.oval(rose, (11 * sign, 144.1, 17), (9, 6.5, 5.1), 16, 9, span=(.11, 0, .78, 1))
    model.cord(fur, [(sign * east, height, depth) for east, height, depth in
                     [(3, 156.7, 21.8), (6.1, 158.4, 22), (10, 158.7, 20.8), (14, 157.7, 18),
                      (16.9, 156, 15.5), (18, 156.7, 14)]], [.45, 2, 2.15, 1.8, .74, .08], 8, squash=.68)
    model.bone = side + 'Eye'
    model.oval(ink, (8.4*sign, 151, 20.21), (4.4, 4.75, 2.22), 13, 8)
    model.oval(snow, (8.4*sign, 150.6, 20.66), (4.2, 4.38, 2.11), 13, 8)
    model.oval((7, '244051'), (8.25*sign, 150.46, 22.13), (3.31, 3.88, 1.47), 13, 7)
    model.oval((7, '52959b'), (8.25*sign, 149.14, 23), (2.72, 2.35, .73), 10, 6)
    model.oval(ink, (8.25*sign, 150.65, 23.18), (2.49, 3.05, .83), 12, 7)
    model.oval(snow, (8.25*sign - 1.25, 151.8, 23.94), (1.15, 1.15, .36), 8, 5)
    model.oval(snow, (8.25*sign + 1.44, 148.8, 23.89), (.58, .57, .23), 6, 4)
    model.bone = 'head'
    count = model.steps(30)
    model.cord(gold, [(sign * (9.9 + 7.55*sin(tau*step/count)), 148.2 + 7.55*cos(tau*step/count),
                       25.6 - 1.04*sin(tau*step/count)) for step in range(count)], .44, 6, closed=True)
    model.cord(gold, [(17.4*sign, 149.8, 24.4), (19*sign, 150.4, 24.2), (22.7*sign, 151.1, 5),
                      (23.2*sign, 150.1, .6), (23*sign, 147, -1.8)], .42)
    model.oval(bronze, (17.65*sign, 149.9, 24.7), (.97, .87, .87), 7, 5)
    model.gem(snow, (sign*15.45, 153.42, 25.15), 1.5)
    model.cord(fur, [(east*sign, height, depth) for east, height, depth in
                     [(1,141,25), (4.5,140.6,25.9), (8,139,25.8), (12.6,138.2,24),
                      (16.7,138.5,22.4), (19.8,140.6,20.8), (21.5,144.3,18.4)]],
               [.8, 3.27, 3.96, 3.85, 2.84, 1.56, .14], 11, squash=.77)
    model.cord(snow, [(east*sign, height, depth) for east, height, depth in
                     [(1,141,26), (6,141,28.6), (9,139.5,28.7), (13.6,138.72,26.5), (18.5,140.5,23.6)]],
               [.14, .81, .87, .6, .08], 5)


def beard(model):
    model.bone = 'beard'
    model.loft(fur, [(106, 3, 3, 0, 29), (110, 11, 5, 0, 28), (116, 17, 6, 0, 26),
                     (123, 23, 8, 0, 20), (131, 23, 8, 0, 16), (135, 21, 6, 0, 14),
                     (142, 17, 5, 0, 12)], 23, wave=.074)
    for row in range(-5, 6):
        ratio = row/5
        edge = abs(ratio)
        direction = 1 if row >= 0 else -1
        root = 131 + 13 * edge**2
        tip = 100 + 19 * edge + 2.4 * sin(row*4.3)
        path = []
        for index in range(8):
            along = index / 7
            east = 19*ratio + direction * (4*sin(along*3.8) + 1.65*sin(along*8.6+row) - along*1.8)
            depth = 21 + 14 * along - 10 * edge**2 + 1.8*sin(row*1.3 + along*7)
            path.append((east, root + (tip - root)*along, depth))
        model.cord(fur, path, [3, 5.64, 6, 5.55, 4.4, 3.4, 1.91, .29], 9, squash=.8,
                   span=(.13, 0, .51, 1), shading=lambda row, col, pos: .74 + .24*row/7)
        if not model.low:
            model.cord(snow, [(east-.44, height, depth+offset) for (east, height, depth), offset in
                              zip(path, [1, 3, 4.6, 4.5, 3.5, 2.65, 1.5, .25])],
                       [.15, .6, 1, 1, .69, .58, .33, .09], 5)
    model.bone = 'jaw'
    model.loft((7, '501429'), [(130.6,2,.31,0,24),(131.3,4.5,1.2,0,24),(132.9,6.3,1.5,0,24),
                              (136,9.3,1.62,0,24), (136.9,10.1,.7,0,24)], 16)
    model.oval((7, 'ff746c'), (0, 132.13, 25.1), (4.12, 1.42, .61), 12, 5)
    model.cord(snow, [(-8.4,136.7,24), (-4,135.96,25.5), (0,135.8,25.7), (4,135.96,25.5), (8.4,136.7,24)],
               [.19, .95, .94, .95, .19], 6)


def hat(model):
    model.bone = 'head'
    model.loft(red, [(162,22,22,0,0), (166,24,22,0,0), (171,23,21,1,-1), (176,21,19,3,-1),
                     (181,18,15,6,-2), (185,16,12,9,-3), (188,12,9,13,-3), (190,7,5,16,-3)], 26, wave=.036)
    model.cord(red, [(15,180,-4), (21,182.1,-4), (26.6,179.7,-4), (30,174.5,-4), (32.5,165,-2),
                     (34,158,1)], [10.5, 8.6, 7, 5.44, 3.75, 1.35], 17)
    model.loft(fur, [(158,22,21.5,0,0), (159.3,24.9,23.7,0,0), (162,26,25.2,0,0), (166,25.7,24,0,0),
                     (168.1,24,23.1,0,0), (169,22,20,0,0)], 36, wave=.041, span=(0,.36,1,.29))
    model.band(gold, (0, 169.6, 0), (23.7, 22.1), .63)
    model.gem(gold, (-13.55,164,21.96), 6.34, 8)
    model.oval(ice, (-13.55,164,23.54), (1.72,1.73,.94), 8, 5)
    model.bone = 'pompom'
    model.oval(fur, (34,155.8,2), (7.25,7.67,7.24), 19, 11, wave=.098)
    model.bone = 'head'
    for sign in (-1, 1):
        for index in range(4):
            start = 5 - index*5.8
            model.cord(fur, [(sign*19,163,start), (sign*20.7,156,start), (sign*20.9,149,start+1.3),
                             (sign*22.9,143,start+1), (sign*22.2,137,start+2.3), (sign*24.5,132,start+6),
                             (sign*22,127,start+8.6)], [3,4.7,4,3.9,4.75,3,.4], 8)
    model.loft(fur, [(124,11,5,0,-13), (130,21,11,0,-10), (144,22,13,0,-10),
                     (159,22.6,14,0,-9), (163,20,11,0,-8)], 18, wave=.07)


def coat(model):
    model.bone = 'hips'
    profile = [(45,36,32,0,2), (49,39,34,0,2), (56,40,35.2,0,2), (65,40,35,0,2), (76,38,34,0,2),
               (83,38.4,34.2,0,2), (93,37.8,33.3,0,2), (104,35,30,0,1), (115,32,26,0,0),
               (124,28,22,0,0), (129,21,17,0,0), (131,12,12,0,0)]
    blend = {'hips':.43,'spine':.57}
    model.loft(red, profile, 32, power=.95, wave=.013, weights=['hips']*5+[blend]*2+['spine']*5,
               shading=lambda row, col, pos: [.55,.59,.96,.97,.45,.42,.8,1,.99,.77,.61,.45][row])
    model.loft(fur, [(43,37,32,0,2),(44,40,35,0,2),(48,41.5,36.5,0,2), (52,41.5,36.6,0,2),
                     (54,40,35.5,0,2),(54.6,38,33,0,2)], 38, wave=.024, span=(0,.2,1,.26))
    model.band(gold,(0,56.5,2),(40.3,35.55),.72,34)
    model.loft(leather, [(72,38,34,0,2), (73,39.5,34.8,0,2), (75,39.8,35.46,0,2),
                         (85,39.65,35.3,0,2),(87,39.5,34.8,0,2), (88,38,34,0,2)], 32)
    for height in (74,86):
        model.band(bronze,(0,height,2),(39.55,35.3),.38,30)
    model.cord(gold,[(-8,72.8,38), (8,72.8,38), (9.2,74,38), (9.2,86,38), (8,87.3,38),
                     (-8,87.3,38), (-9.2,86,38), (-9.2,74,38)], 1.53, 8, closed=True)
    model.gem(gold,(0,80,38),6.43,8)
    model.oval(ice,(0,80,40), (1.8,1.9,.94), 9, 5)
    model.cord(fur, [(0,53,37),(0,63,37),(0,74,36)], 4.3, 11, squash=.53)
    for sign in (-1,1):
        for index in range(3):
            angle = .39 + index*.22
            model.oval(gold, (sign*39.74*sin(angle), 80, 2 + 35.44*cos(angle)), (.95,.96,.93), 6, 4)
        model.gem(gold, (sign*13,64.4,35.4), 4.3, 6)
        model.gem(gold, (sign*23.5,63,30.8), 2.59)
    model.bone = 'spine'
    model.cord(fur, [(0,86,36),(0,94,35),(0,105,31.3),(0,117,25),(0,123,22)], 4.44, 11, squash=.58)
    for height, depth in [(94,37), (104,34), (114,29.5)]:
        model.oval(gold,(0,height,depth),(2.66,2.77,1.59), 11, 6)
    model.loft(fur, [(112,19,18,0,0), (119,30,25,0,0), (125,34,25,0,0), (130,31,23,0,0),
                     (134,22,18,0,0), (135,17,13,0,0)], 32, wave=.053, span=(0,0,1,.4))


def limbs(model, sign, side):
    upper, lower = side+'UpperArm', side+'LowerArm'
    model.bone = upper
    model.cord(red, [(sign*23,116,0), (sign*30,114,0), (sign*37,106,1), (sign*42,95,2), (sign*44,89,3),
                     (sign*47,84,6), (sign*49,74,11),(sign*51,69,15)], [10,14,13,11.7,12,11.9,12.4,11], 15,
               weights=[upper]*4+[{upper:.45,lower:.55}]+[lower]*3)
    model.bone = lower
    model.cord(gold, [(sign*48.7,76,10), (sign*49.1,74.5,11)], 12.75, 14)
    model.cord(fur, [(sign*49,73,12), (sign*49.3,72,12.6), (sign*50,69,14),
                     (sign*51,64,16.4), (sign*51.5,62,17.6)], [11.5,13.4,13.7,12.73,10], 17)
    model.bone = side+'Hand'
    model.loft(leather, [(48.5,3,3,sign*53,23),(50,6,5,sign*53,22), (53.8,7,7,sign*53,21.3),
                         (59,7.9,8,sign*52,20), (63,7.6,7.6,sign*52,18), (66,7,6,sign*51,15)], 12)
    model.cord(leather, [(sign*49,62,23), (sign*47,59.4,26), (sign*46,55,26.9),(sign*46,53.9,27)],
               [3.8,3.72,3,1.48], 8)
    model.gem(gold, (sign*54,57,28), 2.75)
    east = sign*17.6
    model.bone = side+'UpperLeg'
    model.loft(red, [(26,9,10,east,1), (30,13.3,13.6,east,0), (38,14.6,15,east,1),
                     (47,14,15,east,0), (66,14,15,sign*15,0)], 14,
               weights=[side+'LowerLeg']*2+[model.bone]*3)
    model.bone = side+'LowerLeg'
    model.loft(leather, [(8,10,10,east,1),(15,10.3,11,east,0),(18,11.33,11.54,east,0),
                         (20,10.5,11.31,east,0),(29.5,13,13,east,0),(32,14.2,14.8,east,0),
                         (36,14.6,15,east,0)], 15)
    model.band(gold,(east,30,0),(13.2,13.5),.88,15)
    model.band(fur,(east,36,0),(13.6,14.4),2.5,18)
    model.gem(gold,(east,25,12),3.6)
    model.bone = side+'Foot'
    model.loft(dark, [(0,11,17,east,6),(1,12.55,18.5,east,6), (4,12.6,18.7,east,6), (5,12,18,east,6)],
               16, power=.66)
    model.loft(leather, [(4.5,12,18.3,east,6), (8,12.2,18.4,east,6), (12,11.6,17.7,east,5.6),
                         (14,10.6,15,east,4), (17,10.45,11,east,.5)], 17, power=.76)
    model.band(bronze, (east,4.4,6),(12.5,18.7),.56,16)


def sack(model):
    model.bone = 'spine'
    model.loft((4, '298473'), [(63,11,11,-11,-36), (66,21,18,-12,-37), (74,28,23,-13,-40),
                               (90,30,23,-14,-40), (109,27,21,-15,-40), (128,22,17,-17,-38),
                               (140,12,10,-22,-35), (145,7,7,-24,-32), (154,15,14,-29,-33),
                               (160,18,15,-30,-33), (161,16,13,-30,-33)], 26, wave=.13)
    for height in (143.7,146.3):
        model.band(gold, (-24,height,-32), (10.4,10.4),1.33,16)
    for sign in (-1,1):
        model.cord(bronze, [(-24,145,-41), (-24+sign*12,135,-52),(-24+sign*14,121,-56),
                            (-23+sign*12,112,-60)], .78, 6)
        model.oval(gold, (-23+sign*12,111,-60),(2.7,2.8,2.7),8,6)
    model.gem(gold,(-42,104,-40),9,8,True)


def santa(model):
    coat(model)
    sack(model)
    model.bone = 'head'
    model.loft(skin, [(127,8,9,0,4), (132,15,15,0,3), (138,20,18,0,2), (144,22.3,20,0,2),
                      (150,22,20.4,0,1.5), (156,22.3,20.9,0,1), (163,21,20,0,1), (169,15,17,0,1)], 28)
    model.oval(rose, (0,144.6,24.44), (6.56,5.49,5.57), 19, 10, span=(.2,.26,.6,.56))
    model.cord(gold, [(-2.44,149,26.2), (-1.61,150,26.2), (0,150.54,26.45),
                      (1.61,150,26.2), (2.44,149,26.2)], .53)
    beard(model)
    hat(model)
    for sign, side in [(-1,'right'),(1,'left')]:
        face(model, sign, side)
        limbs(model, sign, side)
