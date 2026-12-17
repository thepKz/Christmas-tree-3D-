from math import cos, sin, tau
from form import gold, bronze, fur, red, leather, dark, snow, ice, ink, ruby

chestnut = (1, 'bd7144')
fawn = (1, 'e6a669')
point = (1, '693334')
cream = (1, 'ffedc8')
horn = (4, 'efbc75')


def leg(model, sign, front):
    east, depth = 13*sign, 32 if front else -36
    quarter = ('left' if sign == 1 else 'right') + ('Fore' if front else 'Hind')
    knee = depth + (-1 if front else -10)
    high, low, hoof = quarter+'Leg', quarter+'Knee', quarter+'Hoof'
    model.bone = high
    model.loft(chestnut, [(17,3.4,3.6,east,depth-3), (27,3.4,3.45,east,knee+2), (37,5,5.6,east,knee),
                          (43,5.7,6.6,east,depth-2), (59,8.1,11,east,depth+2), (72,10,15,east,depth),
                          (89,9,13,east,depth), (98,5,8,east,depth)], 9,
               weights=[low, low, {low:.5,high:.5}, high, high, high, high, high])
    model.bone = low
    model.loft(point, [(8,3.8,4,east,depth), (13,4.7,5.3,east,depth-1), (17,3.6,3.8,east,depth-3),
                       (24,3.52,3.8,east,(knee + depth)/2-1)], 9)
    model.band(gold, (east,16,depth-2), (3.91,4.43), .64, 9)
    model.bone = hoof
    model.loft(cream, [(7,4.8,5.2,east,depth+.56), (10,5,5.1,east,depth), (13,4.9,5.2,east,depth-1)],9)
    for side in (-1, 1):
        model.loft(dark, [(0,2.63,7,east+side*2.95,depth+2.4), (3,2.94,7.2,east+side*2.95,depth+2),
                          (9,2.44,5.6,east+side*2.4,depth+.8)], 7, power=.76)


def antler(model, sign):
    def branch(path, widths):
        model.cord(horn, [(sign*east,height,depth) for east,height,depth in path], widths, 6,
                   shading=lambda row,col,pos: .39 + .61*row/(len(path)-1))
    branch([(7,142,68),(10,150,64),(16,157,61),(22,160,56),(26,163,48),(31,171,45),
            (34,180,47),(33,189,51)], [3.4,3,2.8,2.7,2.7,2.35,1.35,.16])
    branch([(11,151,64),(8,157,69),(7,164,72),(9,170,72)], [2.5,1.94,1.26,.2])
    branch([(21,160,56),(23,168,59),(21,175,62),(18,181,61)], [2.62,1.87,1.05,.15])
    branch([(29,168,46),(36,171,41),(42,177,40),(45,184,41)], [2.45,1.85,1.14,.21])
    branch([(33,179,47),(29,183,49),(27,189,52)], [1.28,1.09,.17])
    model.band(gold, (sign*10,150,64),(3.45,3.43), .82, 8)
    model.cord(chestnut, [(12*sign,139,64),(20*sign,144,62),(27*sign,147,62),(34*sign,152,63)],
               [4.15,7.05,4.81,.51],9,squash=.46)
    model.cord((1,'ffb193'), [(14*sign,139,66),(21*sign,144,64.6),(26*sign,147,64),(32*sign,151,63.4)],
               [1.5,4.31,2.5,.25],7,squash=.28)


def head(model):
    model.bone = 'head'
    model.loft(chestnut, [(114,7,9,0,75), (118,12.7,14,0,74),(126,16.9,18,0,71),
                          (133,17.3,16,0,70), (142,15,15,0,68), (147,11,11,0,67), (150,5,6,0,67)],18)
    model.loft(fawn, [(116,10,14,0,82),(121,12.4,13,0,82),(126,10,12,0,81),(135,6,7,0,80),
                      (142,4,5,0,80)],12)
    model.oval(cream, (0,117.5,88.6),(12.8,8.53,13.3),15,8)
    model.oval(ruby,(0,120.5,99.8),(7.35,6.7,6.75),14,8)
    model.oval(snow, (-2.4,123.5,105.36), (1.28,1,.4), 7, 4)
    model.cord(point, [(-7,115,98.4),(-4,113,99),(0,112.5,99.4),(4,113,99),(7,115,98.4)],
               [.22,.61,.71,.61,.22],5)
    for sign in (-1,1):
        antler(model,sign)
        model.oval(point, (12.5*sign,131,81), (5.28,6.2,3.9), 10, 7)
        model.oval(ink, (13*sign,131.35,81.6), (4.93,5.56,4.1), 12, 8)
        model.oval((7,'bd6839'), (13*sign,129.46,83.4),(4.1,3.5,2.6),9,6)
        model.oval(ink, (13*sign,131.34,83.2), (3.67,4,3.02), 10, 6)
        model.oval(snow, (13*sign-1,133.06,85.54), (1.35,1.4,.92), 7, 5)
        model.oval(snow, (15*sign,129.8,85.63), (.61,.63,.4), 6, 4)
        model.cord(cream, [(7*sign,139,82.2),(10*sign,140.7,81), (14*sign,139,77)], [.25,1.65,.32], 6)
        model.cord(leather,[(16.8*sign,135,73),(16.4*sign,126,76),(12.3*sign,120.6,84.5),
                            (11.4*sign,117.1,91.6)], 1.6,6)
        model.oval(gold, (16.6*sign,125,77), (2.18,2.48,2.15), 7,5)
    model.gem(gold, (0,138.91,85), 4.7, 6)
    for index in (-1,0,1):
        model.cord(fawn, [(index*4,144,70),(index*6,149,76),(index*6-2,147,81),(index*5-5,143,83)],
                   [3,4.5,3.55,.31], 7)


def deer(model):
    model.bone = 'hips'
    count = model.steps(16)
    profile = [(-57,86,6,9),(-52,85,14,17),(-43,84,19,23),(-28,83,21,25),(-7,82,20,23),
               (16,82,21,27),(32,83,22,29),(44,85,18,25),(54,89,10,16),(56,93,5,9)]
    model.skin([[(width*sin(tau*step/count),height-rise*cos(tau*step/count),depth)
                 for step in range(count)] for depth,height,width,rise in profile], chestnut,
               shading=lambda row,col,pos: .46 + .55 * (pos[1]-53)/57)
    model.oval(cream, (0,64,-4), (16,7.2,37),13,6)
    model.bone = 'tail'
    model.cord(cream, [(0,92,-50),(0,95,-59),(0,101,-64),(0,109,-66)], [3.8,6,5.52,.41], 9)
    model.bone = 'neck'
    model.loft(chestnut, [(77,18,22,0,33),(93,20,22,0,37),(105,18,19,0,45), (117,14,16,0,53),
                          (126,13,15,0,60),(134,13,12,0,63)], 16,
               weights=['hips', {'hips':.51,'neck':.49},'neck','neck','neck','neck'])
    model.loft(cream, [(69,3,5,0,49), (79,14,10,0,48), (90,17,10,0,51),
                       (105,16,9,0,56), (116,10,10,0,61),(124,9,9,0,63)], 15, wave=.057)
    model.loft(red, [(94,20,24,0,40), (96,21,24,0,40), (103,20,23,0,44), (105,19.4,22.4,0,45)], 19)
    for height, depth, width in [(94.4,40,21), (104.5,45,20)]:
        model.band(gold,(0,height,depth),(width,24),.83,20)
    for index in range(-2,3):
        angle = index*.65
        east, depth = sin(angle)*21, 41 + cos(angle)*24
        model.cord(leather,[(east,99,depth),(east*1.1,91,depth+1)],1.51,5)
        model.oval(gold,(east*1.1,90,depth+2),(3.88,4.19,3.81),9,6)
        model.band(bronze,(east*1.1,89,depth+2),(3.75,3.73),.49,9)
        model.oval(dark, (east*1.1,87.91,depth+5.07),(.75,.91,.47),6,4)
    model.gem(gold, (0,99,66.62), 6.1, 6)
    model.gem(ice, (0,99,68.34), 2.4)
    for sign in (-1,1):
        model.bone = 'hips'
        for index in range(6):
            model.oval(cream, (sign*(19.3 + .48*cos(index)), 89 + 4.2*sin(index*2.6), -37+index*6),
                       (1.06,1.54,2.14),6,4)
        model.cord(leather, [(0,108,14),(sign*14,102,14),(sign*20.6,92,14), (sign*21.2,78,14),
                             (sign*14,62,14),(0,55,14)],3.26,7,squash=.63)
        model.oval(gold, (sign*22,86,14), (2.53,3.9,4.2),8,5)
        leg(model,sign,False)
        leg(model,sign,True)
    head(model)
