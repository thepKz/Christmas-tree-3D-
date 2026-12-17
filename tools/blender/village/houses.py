"""Eight related but distinct chalets. Dimensions are wall spans before eaves."""
from math import pi
from craft import Piece, paint, circle, OAK, WALNUT, CHESTNUT, CREAM, STONE, SLATE, SNOW, IRON, GLOW, GOLD
from architecture import door, window, roof, swag, lantern, spire


CHALETS = [
    (6.2, 5.8, 2, 2.62, 'fff0c5', '991f32', 'gallery'),
    (7.8, 6.7, 2, 2.12, 'dea177', '17504b', 'oriel'),
    (5.6, 6.5, 3, 2.85, 'bfd5cd', '82402e', 'turret'),
    (8.2, 5.3, 2, 2.38, 'ffe8b1', '283a69', 'twins'),
    (6.9, 6.2, 2, 2.87, 'b95c48', '11564d', 'cross'),
    (7.9, 5.9, 2, 2.05, 'aed2e0', '922039', 'turret'),
    (5.3, 7.3, 3, 2.32, 'ffc58b', '345563', 'oriel'),
    (8.4, 6.8, 2, 2.61, 'f8d6a6', '875037', 'lodge'),
]


def balcony(piece, width, accent):
    piece.box((0, -.527, 0), (width, 1.11, .176), CHESTNUT)
    piece.box((0, -.561, .1), (width+.07, 1.13, .056), SNOW)
    for side in (-1, 1):
        for level in (.26, 1.):
            piece.box((side*(width/2-.065), -.52, level), (.137, 1.09, .116), WALNUT)
        piece.bar((side*(width/2-.27), -.083, -.632), (side*(width/2-.27), -.95, -.083), .137, OAK)
        for depth in (-.26, -.52, -.78):
            piece.box((side*(width/2-.065), depth, .63), (.12, .077, .71), OAK)
    for level, trim in [(.227, WALNUT), (.954, OAK), (1.05, SNOW)]:
        piece.box((0, -1.04, level), (width+.09, .178, .113), trim)
    count = round(width/.255)
    for index in range(count+1):
        across = (width-.158)*(index/count-.5)
        piece.cut([(across+offset, level) for offset, level in
                   [(-.092, .266), (.092, .266), (.046, .436), (.109, .604), (.048, .735),
                    (.088, .936), (-.088, .936), (-.048, .735), (-.109, .604), (-.046, .436)]],
                  -1.029, .093, accent if index%2 else CREAM)
    with piece.at((0, -1.165, .924)):
        swag(piece, width-.134, .32, 12)


def gable(piece, width, deep, eave, rise, stucco, label, dormer=True):
    half = width/2
    crown = eave+rise
    piece.cut([(-half, eave-.04), (half, eave-.04), (0, crown)], 0, deep*2, stucco)
    brim = .44 if width > 4.5 else .247
    roof(piece, half+brim, deep+.475, eave+.12-rise/half*brim, rise+rise/half*brim, mounts=label)
    for end in (0, pi):
        with piece.at((0, 0, 0), end):
            piece.box((0, -deep-.044, eave), (width+.16, .22, .19), WALNUT)
            for side in (-1, 1):
                piece.bar((side*(half-.08), -deep-.076, eave), (0, -deep-.076, crown-.07), .133, OAK)
                for fraction in (.38, .69):
                    length = rise*(1-fraction)
                    piece.box((side*half*fraction, -deep-.04, eave+length/2), (.136, .16, length), WALNUT)
                piece.bar((side*half*.38, -deep-.09, eave+.006),
                          (side*half*.69, -deep-.09, eave+.28*rise), .102, CHESTNUT)
            piece.box((0, -deep-.046, eave+rise*.51), (.13, .151, rise), WALNUT)
            with piece.at((0, -deep-.13, eave+rise*.403), tilt=pi/2):
                radius = min(.51, .19*rise)
                piece.lathe((0, 0, 0), [(0, radius+.135), (.068, radius+.134), (.136, radius+.07),
                            (.136, radius), (.078, radius)], OAK, 20, caps=False)
                piece.lathe((0, 0, .06), [(0, radius+.01), (.023, radius+.01)], GLOW, 20)
                for angle in (0, pi/2):
                    with piece.at((0, 0, .1), angle):
                        piece.box((0, 0, 0), (2*radius, .057, .059), WALNUT)
                piece.spill((0, 0, .15), .96)
    if dormer:
        for side in dormer if isinstance(dormer, tuple) else (-1, 1):
            with piece.at((side*half*.72, .84*side, eave+rise*.26), side*pi/2):
                piece.cut([(-.678, -.4), (.678, -.4), (.678, .89), (0, 1.52), (-.678, .89)], .74, 1.48, OAK)
                with piece.at((0, 0, .422)):
                    window(piece, .76, .608)
                with piece.at((0, .61, 0)):
                    roof(piece, .86, .91, .81, .81, small=True)


def chimney(piece, pos, label):
    with piece.at(pos):
        piece.box((0, 0, -1.43), (.727, .805, 2.86), STONE)
        for high, size, material in [(-.32, .81, SLATE), (-.104, .925, CHESTNUT), (.054, .98, SNOW)]:
            piece.box((0, 0, high), (size, size+.086, .153), material)
        for side in (-1, 1):
            piece.lathe((0, .214*side, .1), [(0, .129), (.23, .157), (.275, .19), (.37, .19),
                        (.37, .125), (.211, .121)], paint('aa5341'), 8, caps=False)
        piece.anchor('smoke_'+label, (0, 0, .47))


def facade(piece, width, floors, accent, entry, style):
    for level in range(floors):
        bottom = 2.67*level
        piece.trim((0, -.054, bottom+.223), (width+.08, .193, .207), WALNUT)
        piece.trim((0, -.071, bottom+.397), (width+.067, .14, .071), OAK)
        for sign in (-1, 1):
            across = sign*(width/2-.105)
            piece.trim((across, -.052, bottom+1.34), (.206, .2, 2.68), CHESTNUT)
            if level:
                piece.bar((across, -.104, bottom+1.978), (across-sign*.608, -.104, bottom+2.679), .123, OAK)
                if width > 5.7:
                    piece.trim((width*sign*.16, -.04, bottom+1.45), (.132, .145, 2.38), WALNUT)
            if entry and sign == 1 and (style == 'turret' or (style == 'oriel' and not level)):
                continue
            spacing = width*(.327 if entry else .234)
            with piece.at((sign*spacing, 0, bottom+1.47)):
                window(piece, min(.99, width*.157), 1.344 if level else 1.29, accent if entry else None)
        if level and entry and style not in ('turret', 'twins'):
            with piece.at((0, 0, bottom+1.38)):
                window(piece, .918, 1.66)
        elif level and entry:
            ornament = [(across*radius, bottom+1.51+high*radius) for (across, high), radius in
                        zip(circle(16), [.573, .198]*8)]
            piece.cut(ornament, -.113, .106, GOLD)
            piece.bead((0, -.211, bottom+1.51), .121, accent)
    if not entry:
        return
    door(piece, accent)
    for side in (-1, 1):
        piece.box((side*.949, -.234, 2.24), (.061, .49, .067), IRON)
        lantern(piece, (side*.949, -.443, 1.981), .9)
    position = -width*.245 if style in ('turret', 'twins') else 0
    with piece.at((position, 0, 2.855)):
        balcony(piece, width*(.415 if position else .895 if style in ('gallery', 'lodge') else .564), accent)
    if style == 'turret':
        with piece.at((width/2-.92, -.115, 0)):
            height = floors*2.67+.69
            piece.lathe((0, 0, 0), [(0, 1.073), (.32, 1.069), (.43, .977), (height, .977)], STONE,
                        8, smooth=False, phase=pi/8)
            for level in range(floors):
                piece.lathe((0, 0, 2.67*level+2.53), [(0, 1.01), (.132, 1.096), (.23, 1.069)], CHESTNUT, 8, phase=pi/8)
                for angle in (-pi/4, 0, pi/4):
                    with piece.at((0, 0, 2.67*level+1.41), angle):
                        with piece.at((0, -.906, 0)):
                            window(piece, .43, 1.1)
            spire(piece, height, 1.278, 2.93)
    elif style == 'oriel':
        with piece.at((width*.314, -.55, 0)):
            piece.box((0, 0, 1.22), (1.46, .892, 2.44), STONE)
            with piece.at((0, -.448, 1.41)):
                window(piece, 1.13, 1.354)
            roof(piece, .917, .678, 2.32, .458, small=True)


def build():
    for index, (width, length, floors, rise, plaster, paintwork, style) in enumerate(CHALETS, 1):
        label = f'{index:02d}'
        piece = Piece('house_'+label)
        stucco, accent = paint(plaster), paint(paintwork, 'oak')
        eave = floors*2.67
        deep = length/2
        piece.box((0, 0, 1.36), (width, length, 2.72), STONE)
        piece.box((0, 0, .11), (width+.15, length+.15, .22), SLATE)
        for level in range(1, floors):
            piece.box((0, 0, level*2.67+1.34), (width, length, 2.68),
                      OAK if style == 'lodge' else stucco)
        for angle, span, depth in [(0, width, deep), (pi, width, deep), (pi/2, length, width/2), (-pi/2, length, width/2)]:
            with piece.at((0, 0, 0), angle):
                with piece.at((0, -depth, 0)):
                    facade(piece, span, floors, accent, angle == 0, style)
                    for across in range(-int(span/2), int(span/2)+1, 1 if angle == 0 else 2):
                        piece.box((across, -.158, eave-.249), (.133, .42, .142), CHESTNUT)
        if style == 'twins':
            for side in (-1, 1):
                with piece.at((side*width/4, 0, 0)):
                    gable(piece, width/2, deep, eave, rise+side*.26, stucco, label+('a' if side == -1 else 'b'), (side,))
        elif style == 'cross':
            with piece.at((0, 0, 0), pi/2):
                gable(piece, length, width/2, eave, rise, stucco, label, (1,))
            with piece.at((0, -deep*.688, 0)):
                gable(piece, 4.65, deep*.475, eave, rise-.62, stucco, label+'c', False)
        else:
            gable(piece, width, deep, eave, rise, stucco, label)
        chimney(piece, (-.34*width if style == 'twins' else -.216*width, .267*length, eave+rise+.495), label)
        if style == 'lodge':
            chimney(piece, (.229*width, -.15*length, eave+rise+.14), label+'b')
        yield piece
