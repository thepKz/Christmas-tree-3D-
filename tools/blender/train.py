"""The poinsettia express. All cars roll toward local +X."""
from math import cos, pi, sin, tau

from mathutils import Matrix

from model import Batch, WHITE, material, rect, tint
from workshop import CREAM, GOLD, INK, JADE, SCARLET, bevel, cord, lathe, oval, pose, star

RADIUS = 1.15
RAIL_HEAD = .029
FRIEZE = rect(.012, .513, .988, .985)
TIMBER = rect(.012, .06, .453, .37)
BRASS = (.62, .272, .044)


def track(paint):
    ties = Batch(paint)
    for index in range(96):
        ties.frame = pose((0, 0, 0), index * tau / 96)
        ties.block((RADIUS, 0, .006), (.228, .031, .012), (.42, .55, .57), TIMBER)
        for side in (-1, 1):
            ties.block((RADIUS + side*.075, 0, .013), (.038, .017, .004), BRASS)
    ties.frame = Matrix.Identity(4)
    for side in (-1, 1):
        middle = RADIUS+side*.075
        profile = [(level, middle+delta) for level, delta in
                   [(.012,-.006), (.012,.006), (.026,.006), (RAIL_HEAD,.004), (RAIL_HEAD,-.004), (.026,-.006)]]
        lathe(ties, (0, 0, 0), profile, (.61, .39, .21), 128, closed=True)
    return [ties.finish()], Matrix.Identity(4)


def chassis(body, engine):
    half = .193 if engine else .152
    axles = [(-.132, .053), (-.01, .053), (.125, .042)] if engine else [(-.097, .04), (.097, .04)]
    for offset, radius in axles:
        body.beam((offset,-.09,radius), (offset,.09,radius), .012, INK)
        for side in (-1, 1):
            body.frame = pose((offset, side*.076, radius), pi if side == 1 else 0.)
            lathe(body, (0,0,0), [(-.009,radius*.79), (-.009,radius), (.009,radius),
                                   (.009,radius*.79)], INK, 20, 'Y', closed=True)
            lathe(body, (0,0,0), [(-.010,radius*.74), (-.010,radius*.92), (-.008,radius*.92),
                                   (-.008,radius*.74)], GOLD, 20, 'Y', closed=True)
            wheel = body.frame
            for spoke in range(8):
                body.frame = wheel @ Matrix.Rotation(spoke*pi/4, 4, 'Y')
                body.block((radius*.48,0,0), (radius*.66,.013,.008), SCARLET)
            body.frame = wheel
            body.beam((0,-.011,0), (0,.009,0), .014, SCARLET, 12)
            body.beam((0,-.014,0), (0,-.01,0), .009, GOLD, 10)
            body.frame = Matrix.Identity(4)
    for side in (-1, 1):
        if engine:
            bevel(body, (-.06,side*.091,.032), (.146,.007,.012), .003, CREAM)
            for offset in [-.12, .002]:
                body.beam((offset,side*.081,.032), (offset,side*.099,.032), .007, BRASS)
            cord(body, [(.002, side*.098,.032), (.106,side*.098,.082), (.17,side*.098,.082)], .004, GOLD)
            lathe(body, (0,side*.094,.082), [(.122,.016),(.17,.016)], SCARLET, 10, 'X')
            for offset in [.123,.166]:
                body.beam((offset,side*.094,.082), (offset+.005,side*.094,.082), .017, GOLD, 10)
        body.block((0,side*.049,.087), (2*half,.019,.052), INK)
        body.beam((side*half,0,.094), (side*(half+.026),0,.094), .009, BRASS)
        body.block((side*(half+.024),0,.094), (.007,.04,.024), INK)
    for level, thick, color in [(.111,.01,GOLD), (.121,.014,SCARLET), (.13,.006,BRASS)]:
        bevel(body, (0,0,level), (half*2, .207, thick), .005, color)


def locomotive(body, light):
    lathe(body, (0,0,.194), [(-.073,.064), (.131,.064), (.143,.059)], SCARLET, 28, 'X')
    for offset in [-.058,.022,.105,.134]:
        lathe(body, (0,0,.194), [(offset,.065), (offset+.008,.065)], GOLD, 28, 'X')
    for side in (-1, 1):
        cord(body, [(-.073,.059*side,.171), (-.058,.075*side,.171), (.107,.075*side,.171),
                    (.123,.057*side,.171)], .0038, GOLD)
        for offset in [-.036,.048,.102]:
            body.beam((offset,side*.074,.17), (offset,side*.05,.17), .004, BRASS)
    lathe(body, (0,0,.194), [(.141,.062), (.157,.062), (.162,.051)], INK, 28, 'X')
    lathe(body, (0,0,.194), [(.16,.055), (.164,.055), (.164,.047)], GOLD, 28, 'X')
    for index in range(12):
        angle = index*tau/12
        body.beam((.163,.04*cos(angle),.194+.04*sin(angle)),
                  (.167,.04*cos(angle),.194+.04*sin(angle)), .003, BRASS, 6)
    lathe(body, (0,0,.194), [(.16,.023),(.18,.031),(.185,.031)], BRASS, 18, 'X')
    light.beam((.184,0,.194), (.19,0,.194), .025, WHITE, 20, .021)
    light.uvs[-20:] = [(.5+.44*cos(tau*step/20),.5+.44*sin(tau*step/20)) for step in range(20)]
    for side in (-1, 1):
        body.beam((.192,side*.098,.11), (.215,side*.09,.038), .006, GOLD)
    for step in range(-4,5):
        body.beam((.188,step*.02,.108), (.212,step*.02,.041), .004, SCARLET)
    body.block((.212,0,.041), (.012,.19,.012), GOLD)
    lathe(body, (.085,0,0), [(.24,.019),(.28,.022),(.309,.041),(.324,.041),(.326,.032),
                              (.308,.03),(.28,.012)], INK, 24)
    for level, radius in [(.259,.022), (.28,.024), (.316,.043)]:
        lathe(body, (.085,0,level), [(0,radius-.003),(0,radius),(.007,radius),(.007,radius-.003)],
              GOLD, 24, closed=True)
    lathe(body, (-.011,0,0), [(.249,.026),(.272,.026),(.283,.021),(.287,.009)], GOLD)
    body.beam((-.011,0,.286), (-.011,0,.298), .006, BRASS)
    bevel(body, (-.13,0,.174), (.13,.184,.086), .006, SCARLET)
    bevel(body, (-.13,0,.219), (.141,.2,.008), .006, GOLD)
    light.block((-.13,0,.254), (.102,.154,.068), WHITE, rect(.13,.05,.87,.95))
    for side in (-1,1):
        body.block((-.13,side*.092,.176), (.116,.003,.056), WHITE, rect(.239,.533,.761,.967))
        for offset in [-.19,-.13,-.07]:
            body.beam((offset,side*.083,.22), (offset,side*.083,.301), .008, SCARLET, 8)
        body.block((-.13,side*.081,.255), (.108,.005,.005), BRASS)
        body.block((-.13+.054*side,0,.255), (.007,.008,.068), BRASS)
        for offset in [-.184, -.076]:
            body.beam((offset,side*.093,.15), (offset,side*.093,.207), .003, GOLD, 6)
        for level in [.148, .207]:
            body.beam((-.186,side*.093,level), (-.074,side*.093,level), .003, GOLD, 6)
    for step in range(-5,6):
        depth = step*.021
        body.frame = pose((-.13,depth,.315-2.05*depth**2), -4.1*depth, 'X')
        body.block((0,0,0), (.171,.023,.013), INK)
        body.block((0,0,.007), (.168,.004,.004), BRASS)
    body.frame = Matrix.Identity(4)
    for offset in [-.216,-.044]:
        cord(body, [(offset,step*.021,.315-2.05*(step*.021)**2) for step in range(-5,6)], .006, GOLD)
    for side in [-1,1]:
        body.beam((-.217,side*.115,.291), (-.043,side*.115,.291), .006, GOLD)


def parcel(body, offset, depth, height, width, angle, paper, ribbon):
    body.frame = pose((offset, depth, .134+height/2), angle)
    body.block((0,0,0), (width,width,height), WHITE, paper)
    body.block((0,0,height*.44), (width+.004,width+.004,height*.14), WHITE, paper)
    for index in range(2):
        body.block((0,0,.001), (width+.006,.015,height+.005), ribbon)
        body.frame @= Matrix.Rotation(pi/2, 4, 'Z')
    for side in [-1,1]:
        cord(body, [(side*width*distance, 0, height/2+width*lift+.003) for distance, lift in
                    [(0,.03),(.2,.19),(.265,.15),(.25,.075),(.18,.042),(.03,.03)]], .004, ribbon, 5)
    oval(body, (0,0,height/2+.011), (.012,.011,.009), ribbon, 7, 4)
    body.frame = Matrix.Identity(4)


def wagon(body, number):
    for side in [-1,1]:
        for level in [.14,.196]:
            body.block((0,.093*side,level), (.302,.01,.008), GOLD)
            body.block((.146*side,0,level), (.01,.186,.008), GOLD)
        body.block((0,.091*side,.168), (.29,.008,.049), WHITE, FRIEZE)
        body.block((.144*side,0,.168), (.009,.183,.049), WHITE, rect(.146,.52,.854,.98))
        for offset in [-.144, .144]:
            body.beam((offset,side*.094,.134), (offset,side*.094,.206), .007, BRASS)
            oval(body, (offset,side*.094,.208), (.009,.009,.009), GOLD, 7, 4)
    plaid, wine = rect(.49,.036,.715,.451), rect(.756,.16,.969,.47)
    if number == 1:
        parcel(body, -.076, .019, .15, .108, -.083, plaid, GOLD)
        parcel(body, .057, .027, .117, .105, .1, wine, CREAM)
        parcel(body, .04, -.055, .09, .052, .08, plaid, SCARLET)
    else:
        parcel(body, -.074, -.024, .125, .11, .035, wine, GOLD)
        for step in range(4):
            level, radius = .16+.043*step, .083-.012*step
            lathe(body, (.058,0,level), [(0,radius*.83),(.005,radius),(.08,.005)],
                  tint(JADE, 1+step*.24), 12)
            for index in range(6):
                angle = tau*index/6+step*.56
                oval(body, (.058+radius*.94*cos(angle),radius*.94*sin(angle),level+.013),
                     (.008,.008,.008), SCARLET if index%2 else GOLD, 6, 4)
        star(body, (.058,0,.376), .027)


def build():
    paint = material('poinsettia_enamel', 'carols', .285, .36)
    cabin = material('express_glow', 'candle', .24, 0., emission=4.)
    result = {'track': track(paint)}
    for number, (name, distance) in enumerate([('engine', 0), ('wagon_1', -.399), ('wagon_2', -.76)]):
        body = Batch(paint)
        chassis(body, number == 0)
        if number:
            wagon(body, number)
            pieces = [body.finish()]
        else:
            light = Batch(cabin)
            locomotive(body, light)
            pieces = [body.finish(), light.finish()]
        angle = distance / RADIUS
        placement = pose((RADIUS*sin(angle), -RADIUS*cos(angle), RAIL_HEAD), angle)
        result[name] = pieces, placement
    return result
