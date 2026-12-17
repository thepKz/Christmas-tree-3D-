"""St Nicholas chapel, with a freestanding bell inside an open octagonal lantern."""
from math import cos, sin, pi, tau
from craft import (Piece, paint, circle, CREAM, GOLD, BRASS, IRON, GLOW, LAMP, WHITE,
                   SLATE, STONE, SNOW, CHESTNUT, WALNUT)
from architecture import door, lantern, spire, roof, swag


def rose(piece):
    with piece.at((0, -.058, 5.73), tilt=pi/2):
        piece.lathe((0, 0, 0), [(0, 1.615), (.083, 1.643), (.165, 1.576), (.171, 1.476),
                    (.243, 1.451), (.264, 1.354), (.116, 1.317)], CREAM, 48, caps=False)
        piece.lathe((0, 0, .02), [(0, 1.357), (.081, 1.357)], GLOW, 48)
        for radius in (.428, 1.278, 1.504):
            loop = [(width, deep, .198) for width, deep in circle(48, radius)]
            piece.wire(loop+[loop[0]], .033, BRASS)
        for index in range(12):
            with piece.at((0, 0, .119), tau*index/12):
                outline = [(0, .346), (.156, .62), (.206, .96), (.167, 1.098), (0, 1.263),
                           (-.167, 1.098), (-.206, .96), (-.156, .62)]
                petal = [(width, high, .083) for width, high in outline]
                piece.wire(petal + [petal[0]], .048, IRON, 6)
                jewel = ('garnet', 'azure', 'violet')[index%3]
                piece.face([(width, high, .027) for width, high in outline], (jewel, WHITE))
                piece.bead((0, .961, .09), .082, paint('bc3455' if index%2 else '15779d', 'glaze'))
                piece.bead((0, 1.436, .108), .066, GOLD)
        star = [(width*(.397 if index%2 == 0 else .164), deep*(.397 if index%2 == 0 else .164), .219)
                for index, (width, deep) in enumerate(circle(16))]
        piece.face(star, LAMP)
        piece.wire(star+[star[0]], .037, BRASS)
        piece.spill((0, 0, .19), 2.4)


def lancet(piece, width, height):
    outline = [(-width, 0), (width, 0), (width, height), (.76*width, height+width*.6),
               (0, height+width*1.35), (-.76*width, height+width*.6), (-width, height)]
    piece.cut(outline, -.044, .067, GLOW)
    points = [(across, -.102, level) for across, level in outline]
    piece.wire(points+[points[0]], .098, CREAM, 8)
    piece.box((0, -.132, -.076), (2*width+.46, .38, .216), SLATE)
    piece.box((0, -.164, .058), (2*width+.41, .382, .09), SNOW)
    piece.trim((0, -.102, .496*height), (.07, .13, height), IRON)
    for high in (height*.333, height*.667, height):
        piece.trim((0, -.094, high), (2*width, .078, .048), IRON)
    for side in (-1, 1):
        piece.bar((side*width*.876, -.111, height), (0, -.111, height+width*.94), .071, WALNUT)
    piece.spill((0, -.12, height/2), 1.64)


def pier(piece, high):
    piece.box((0, -.214, high/2), (.563, .685, high), STONE)
    for level, width in ((0, .825), (.51, .724), (high-.35, .693), (high, .821)):
        piece.box((0, -.225, level+.125), (width, width, .25), SLATE)
        piece.box((0, -.248, level+.269), (width+.026, width, .077), SNOW)
    piece.cut([(-.45, high+.29), (.45, high+.29), (0, high+.74)], -.231, .878, CREAM)
    for sign in (-1, 1):
        piece.bar((sign*.501, -.23, high+.312), (0, -.23, high+.794), .132, SNOW, .92)


def bell(piece):
    piece.lathe((0, 0, 0), [(0, .855), (.099, .864), (.196, .731), (.314, .691),
                (.517, .57), (1., .429), (1.12, .402), (1.25, .31), (1.3, .157)], GOLD, 32, caps=False)
    piece.lathe((0, 0, 0), [(.655, .451), (.305, .589), (.064, .76), (0, .855)], BRASS, 32, caps=False)
    for high, radius in ((.183, .758), (.27, .706), (.955, .461), (1.07, .427)):
        piece.lathe((0, 0, high), [(0, radius), (.034, radius+.023), (.063, radius)], BRASS, 32)
    piece.lathe((0, 0, 0), [(-.19, .069), (.936, .072)], IRON)
    piece.bead((0, 0, -.183), .177, BRASS, 14)
    piece.box((0, 0, 1.431), (2.64, .304, .323), WALNUT)
    for across, deep in circle(16, .62):
        piece.bead((across, deep, .509), .046, BRASS)


def tower(piece):
    piece.box((0, 0, 4.312), (3.142, 3.14, 8.624), STONE)
    for high, width in ((.174, 3.415), (5.81, 3.38), (8.2, 3.42), (8.448, 3.677), (11.371, 3.612)):
        piece.box((0, 0, high), (width, width, .283), SLATE)
        piece.box((0, 0, high+.16), (width+.09, width+.09, .13), SNOW)
    for angle in (0, pi/2, pi, -pi/2):
        with piece.at((0, 0, 0), angle):
            piece.box((-1.382, -1.394, 9.96), (.394, .388, 2.749), CREAM)
            for level in (8.73, 10.48):
                piece.box((-1.382, -1.394, level), (.55, .56, .26), CHESTNUT)
                piece.box((-1.382, -1.394, level+.175), (.58, .58, .074), GOLD)
            opening = [(1.221*cos(index*pi/16), 10.175+.964*sin(index*pi/16)) for index in range(17)]
            piece.cut([(-1.58, 10.165), (-1.22, 10.165)] + opening[::-1] +
                      [(1.22, 10.165), (1.58, 10.165), (1.58, 11.363), (-1.58, 11.363)], -1.36, .384, CREAM)
            piece.wire([(width, -1.553, high) for width, high in opening], .066, BRASS)
            if angle != -pi/2:
                with piece.at((0, -1.585, 1.687)):
                    lancet(piece, .523, 2.917)
                with piece.at((0, -1.594, 7.106), tilt=pi/2):
                    piece.lathe((0, 0, 0), [(0, .951), (.148, .955), (.206, .792)], BRASS, 36)
                    piece.lathe((0, 0, .207), [(0, .78), (.035, .78)], GLOW, 36)
                    for step in range(12):
                        with piece.at((0, 0, .266), step*pi/6):
                            piece.box((0, .681, 0), (.054, .115, .043), IRON)
                    for hand in [(-.353, .206, .273), (.476, .309, .273)]:
                        piece.bar((0, 0, .267), hand, .067, IRON)
                    piece.bead((0, 0, .287), .084, GOLD)
    with piece.at((0, 0, 9.313)):
        bell(piece)
    spire(piece, 11.56, 2.176, 4.964)
    piece.box((0, 0, 17.072), (.101, .11, 1.15), GOLD)
    piece.box((0, 0, 17.253), (.737, .11, .096), GOLD)


def build():
    piece = Piece('church')
    for level in range(3):
        high = 2.29*(level+.5)
        for across in (-1.835, 1.835):
            piece.box((across, 0, high), (3.67, 11.18, 2.29), STONE)
        for sign in (-1, 1):
            for block in (-1, 0, 1):
                piece.box((sign*3.649, block*3.724, high), (.073, 3.724, 2.29), STONE)
    piece.cut([(-3.67, 6.87), (3.67, 6.87), (0, 10.57)], 0, 11.18, STONE)
    for high, width, length, depth, material in [(.287, 7.72, 11.49, .57, SLATE), (.634, 7.85, 11.686, .133, SNOW)]:
        piece.box((0, .25, high), (width, length-.5, depth), material)
        for side in (-1, 1):
            piece.box((side*(width/4+.591), -length/2+.25, high), (width/2-1.182, .5, depth), material)
    roof(piece, 4.27, 6.084, 6.463, 4.283, mounts='church')
    for end in (0, pi):
        with piece.at((0, 0, 0), end):
            with piece.at((0, -5.6, 0)):
                rose(piece)
                if end == 0:
                    door(piece, WALNUT, True)
                    with piece.at((0, -.35, 3.943)):
                        swag(piece, 3.78, .381, 16)
                for sign in (-1, 1):
                    piece.bar((0, -.209, 10.354), (3.877*sign, -.209, 6.389), .238, CREAM)
                    piece.bar((0, -.243, 9.952), (3.65*sign, -.243, 6.341), .109, BRASS)
                    with piece.at((sign*3.197, 0, 0)):
                        pier(piece, 6.278)
                    with piece.at((sign*2.295, 0, 1.493)):
                        lancet(piece, .358, 2.843)
                    piece.box((sign*1.572, -.27, 2.582), (.088, .586, .08), IRON)
                    lantern(piece, (sign*1.572, -.536, 2.128), 1.65)
                piece.box((0, -.076, 8.521), (.141, .13, 1.708), BRASS)
                piece.box((0, -.085, 8.839), (.951, .141, .135), BRASS)
    for sign in (-1, 1):
        with piece.at((3.67*sign, 0, 0), sign*pi/2):
            for index in range(5):
                with piece.at(((index-2)*2.13, 0, 0)):
                    with piece.at((0, 0, 1.501)):
                        lancet(piece, .555, 3.33)
                    if index < 4:
                        with piece.at((1.065, 0, 0)):
                            pier(piece, 5.236)
    with piece.at((5.124, -3.936, 0)):
        tower(piece)
    yield piece
