"""Christmas market in metres. Each counter and each street prop gets its own pivot."""
from math import cos, sin, pi, tau
from craft import (Piece, paint, circle, OAK, WALNUT, CHESTNUT, CREAM, STONE, SLATE, SNOW,
                   GOLD, BRASS, IRON, PINE, RED, RUBY, JADE, LAMP)
from architecture import roof, swag, lantern, knot, wreath

MIDNIGHT = paint('234066')
COPPER = paint('ce622e', 'metal')
GINGER = paint('df8032')


def awning(piece, accent, count, level):
    span = 3.546/count
    with piece.at((0, 0, level)):
        for index in range(count):
            cloth = accent if index%2 == 0 else CREAM
            left = -1.773 + span*index
            path = [(-1.268, 0), (-.837, .068), (-.461, .213), (.02, .49), (.985, .142)]
            profile = path + [(deep, high+.041) for deep, high in path[::-1]]
            piece.loft([[(across, deep, high) for deep, high in profile] for across in (left, left+span)], cloth)
            fringe = [(left+span*(.5+.5*cos(step*pi/8)), -.139+.132*sin(step*pi/8)) for step in range(8, 17)]
            piece.cut(fringe+[(left+span, .021), (left, .021)], -1.269, .026, cloth)
            piece.bead((left+span/2, -1.266, -.286), .036, GOLD, 5)
            if index%2 == 0:
                piece.bead((left+span/2, -1.279, -.35), .033, LAMP, 5)
        for end in (-1, 1):
            for first, second in zip(path, path[1:]):
                piece.bar((1.77*end, *first), (1.77*end, *second), .052, GOLD)
        piece.box((0, .023, .531), (3.631, .137, .101), SNOW)
        piece.box((0, -1.285, 0), (3.602, .03, .038), BRASS)
        for index, across in enumerate((-1.73, 0, 1.73)):
            piece.anchor(f'lights_{piece.name}_{index}', (across, -1.302, -.296))


def hanging(piece, origin, radius, glaze):
    with piece.at(origin):
        piece.lathe((0, 0, 0), [(radius*sin(step*pi/6), radius*cos(step*pi/6))
                    for step in range(-2, 3)], glaze, 10)
        piece.lathe((0, 0, 0), [(-.013, radius+.002), (.013, radius+.002)], GOLD, 9, caps=False)
        piece.lathe((0, 0, .85*radius), [(0, radius*.344), (.065, radius*.351)], BRASS, 6)


def cookies(piece):
    for sign in (-1, 1):
        with piece.at((.789*sign, -.681, .037)):
            piece.box((0, 0, 0), (1.172, .535, .089), OAK)
            for offset in (-.216, .216):
                piece.box((0, offset, .073), (1.167, .049, .135), CHESTNUT)
            for position in (-.382, 0, .382):
                with piece.at((position, 0, .14), tilt=-.235):
                    outline = [(-.105, -.05), (-.017, -.05), (.024, .08), (.066, -.05), (.168, -.05),
                               (.095, .222), (.199, .188), (.194, .298), (.094, .365), (-.096, .365),
                               (-.176, .279), (-.169, .176), (-.059, .23)]
                    piece.cut(outline, -.014, .086, GINGER)
                    piece.bead((0, -.063, .432), .124, GINGER, 10)
                    for side in (-1, 1):
                        piece.bead((.045*side, -.171, .453), .022, WALNUT, 5)
                    piece.wire([(-.041, -.162, .415), (0, -.168, .393), (.041, -.162, .415)], .013, CREAM)
                    piece.box((0, -.072, .297), (.201, .025, .027), CREAM)
                    for height in (.152, .242):
                        piece.bead((0, -.073, height), .027, RUBY, 5)
    for index in range(7):
        with piece.at(((index-3)*.336, -.317, .848)):
            star = [(across*scale, high*scale) for (across, high), scale in
                    zip(circle(10, .145, pi/2), [1., .479]*5)]
            piece.cut(star, 0, .056, GINGER)
            piece.wire([(across*.79, -.033, high*.79) for across, high in star+[star[0]]], .009, CREAM, 4)
            piece.bead((0, -.045, 0), .056, CREAM)
            piece.bar((0, 0, .12), (0, 0, .842), .013, GOLD)


def baubles(piece):
    for index in range(9):
        across = (index-4)*.291
        level = 1.03 if index%2 else .86
        piece.bar((across, -.426, level+.11), (across, -.426, 1.721), .015, GOLD)
        hanging(piece, (across, -.426, level), .117, (RUBY, JADE, GOLD)[index%3])
    for sign in (-1, 1):
        piece.box((.73*sign, -.67, .064), (1.34, .558, .124), BRASS)
        for index in range(5):
            hanging(piece, (.73*sign+(index-2)*.245, -.717, .212), .119, (JADE, RUBY, GOLD)[index%3])


def mulled_wine(piece):
    with piece.at((.426, -.594, .057)):
        piece.lathe((0, 0, 0), [(0, .269), (.093, .383), (.34, .397), (.458, .342),
                    (.488, .361), (.505, .366), (.509, .313), (.401, .315)], COPPER, 20, caps=False)
        piece.lathe((0, 0, .383), [(0, .331), (.061, .331)], paint('872438', 'glaze'), 20)
        for high, radius in ((.151, .397), (.473, .363)):
            piece.lathe((0, 0, high), [(0, radius), (.038, radius)], BRASS, 20, caps=False)
        for sign in (-1, 1):
            piece.wire([(sign*(.367+.117*sin(pi*step/8)), 0, .273+.098*cos(pi*step/8)) for step in range(9)],
                       .027, IRON)
        for across, deep in circle(4, .19):
            piece.lathe((across, deep, .441), [(0, .083), (.017, .083)], GINGER, 8)
        piece.bar((-.086, .057, .457), (-.217, .116, .822), .038, WALNUT)
        piece.anchor('steam_03', (0, 0, .526))
    for index in range(4):
        across = -.294-index*.28
        piece.lathe((across, -.731, .01), [(0, .087), (.174, .104), (.209, .097), (.209, .074),
                    (.149, .078)], RED if index%2 else CREAM, 9, caps=False)
        piece.wire([(across+.093+.063*sin(step*pi/6), -.731, .12+.064*cos(step*pi/6)) for step in range(7)],
                   .013, BRASS)
    for index in range(7):
        across = (index-3)*.276
        piece.lathe((across, .474, .55), [(0, .089), (.24, .089), (.31, .041), (.438, .038)],
                    JADE if index%2 else RUBY, 8)
        piece.box((across, .389, .127+.55), (.111, .02, .094), CREAM)


def parcels(piece):
    for row, total in enumerate((7, 5)):
        for index in range(total):
            across = (index-total/2+.5)*.375
            with piece.at((across, -.656, row*.306), piece.random.uniform(-.1, .1)):
                base = [PINE, RED, MIDNIGHT, OAK][(index+row)%4]
                piece.box((0, 0, .133), (.333, .354, .254), base)
                piece.box((0, 0, .271), (.359, .373, .068), base)
                piece.box((0, 0, .154), (.051, .387, .309), GOLD)
                piece.box((0, 0, .154), (.374, .047, .309), GOLD)
                if index in (0, total-1) or row:
                    knot(piece, (0, -.075, .364), .098)
    for across in (-.988, 0, .988):
        wreath(piece, (across, .293, .978), .204)


def stall(index, accent, goods):
    piece = Piece(f'stall_{index:02d}')
    piece.box((0, 0, .086), (3.143, 1.81, .17), WALNUT)
    for sign in (-1, 1):
        for depth in (-.839, .78):
            across = sign*1.429
            piece.box((across, depth, 1.21), (.162, .16, 2.416), OAK)
            piece.bar((across, depth, 1.844), (across*.646, depth, 2.304), .093, CHESTNUT)
            for high in (.288, .924, 1.895):
                piece.box((across, depth, high), (.198, .204, .106), BRASS)
        piece.box((sign*1.412, 0, .497), (.118, 1.583, .729), CHESTNUT)
        piece.box((sign*1.413, 0, .915), (.206, 1.628, .145), OAK)
        lantern(piece, (sign*1.453, -1.047, 1.752), .882)
        piece.box((sign*1.419, -.985, 2.018), (.054, .31, .067), IRON)
    for index_plank in range(14):
        across = (index_plank-6.5)*.207
        piece.box((across, -.892, .562), (.198, .103, .798), OAK if index_plank%2 else CHESTNUT)
    for high in (.178, .856):
        piece.box((0, -.946, high), (3.075, .141, .13), accent)
    piece.box((0, .777, 1.251), (2.79, .14, 2.174), CHESTNUT)
    for high in (1.464, 2.124):
        piece.box((0, .518, high), (2.789, .497, .099), OAK)
    piece.box((0, -.648, .948), (3.228, .833, .143), OAK)
    piece.box((0, -.811, 2.348), (3.23, .134, .157), WALNUT)
    awning(piece, accent, (11, 13, 9, 15)[index-1], 2.412+index*.027)
    with piece.at((0, -1.061, .821)):
        swag(piece, 2.846, .36, 12)
    with piece.at((0, 0, 1.022)):
        goods(piece)
    return piece


def lamp():
    piece = Piece('lamp_post')
    piece.lathe((0, 0, 0), [(0, .235), (.092, .234), (.137, .166), (.45, .133),
                (.531, .092), (2.29, .055), (2.424, .171), (2.526, .183)], IRON, 12)
    for level, radius in ((.182, .182), (.364, .154), (.598, .111), (2.052, .096), (2.333, .139)):
        piece.lathe((0, 0, level), [(0, radius), (.031, radius+.018), (.079, radius)], BRASS)
    for sign in (-1, 1):
        piece.wire([(sign*width, 0, high) for width, high in [(.052, 1.688), (.268, 1.853), (.368, 2.014),
                    (.326, 2.13), (.194, 2.123), (.172, 2.031), (.241, 1.998)]], .04, IRON, 8)
        piece.bead((.235*sign, 0, 2.007), .057, GOLD)
    lantern(piece, (0, 0, 2.817), 1.956)
    piece.lathe((0, 0, 3.123), [(0, .375), (.117, .304), (.239, .069)], SNOW, 6, phase=pi/6)
    wreath(piece, (0, -.168, 1.968), .232)
    return piece


def bench():
    piece = Piece('bench')
    for sign in (-1, 1):
        across = sign*.747
        piece.wire([(across, depth, high) for depth, high in [(-.281, .042), (-.224, .351), (-.114, .401),
                   (.102, .401), (.209, .338), (.253, .042)]], .046, IRON, 8)
        piece.bar((across, .128, .377), (across, .341, .989), .066, IRON)
        piece.wire([(across, -.184+.482*step/12, .419+.249*sin(step*pi/16)) for step in range(13)], .038, IRON, 8)
        for depth in (-.28, .25):
            piece.box((across, depth, .025), (.094, .104, .05), IRON)
    for step in range(5):
        depth = (step-2)*.113
        piece.box((0, depth, .445), (1.917, .095, .053), OAK)
    for step in range(3):
        with piece.at((0, .166+.042*step, .617+.131*step), tilt=-.311):
            piece.box((0, 0, 0), (1.927, .055, .116), CHESTNUT)
            for sign in (-1, 1):
                piece.bead((.743*sign, -.027, 0), .019, BRASS)
    piece.box((0, .278, .972), (1.931, .134, .075), SNOW)
    return piece


def fence():
    piece = Piece('fence')
    for across in (-1.172, 1.172):
        piece.box((across, 0, .571), (.156, .162, 1.142), WALNUT)
        piece.box((across, 0, 1.062), (.221, .223, .077), BRASS)
        piece.lathe((across, 0, 1.102), [(0, .16), (.069, .159), (.153, .054)], SNOW, 4, phase=pi/4)
    for level in (.262, .878):
        piece.box((0, 0, level), (2.296, .097, .113), CHESTNUT)
        piece.box((0, 0, level+.07), (2.294, .115, .04), SNOW)
    for index in range(10):
        with piece.at(((index-4.5)*.221, -.082, 0)):
            piece.cut([(-.058, .109), (.058, .109), (.058, .948), (0, 1.052), (-.058, .948)], 0, .077, OAK)
            piece.bead((0, -.041, .87), .026, BRASS, 5)
    with piece.at((0, -.17, .87)):
        swag(piece, 2.24, .327, 10)
    return piece


def sign():
    piece = Piece('signpost')
    piece.lathe((0, 0, 0), [(0, .134), (.186, .129), (.301, .083), (2.382, .074)], WALNUT, 8)
    piece.bead((0, 0, 2.407), .123, GOLD, 8)
    for index, accent in enumerate((PINE, RED, MIDNIGHT)):
        high = 1.41+.332*index
        with piece.at((0, -.093, high), .207-index*.119):
            signum = -1 if index == 1 else 1
            border = [(-.531, -.121), (.471, -.121), (.638, 0), (.471, .121), (-.531, .121)]
            piece.cut([(signum*width, level) for width, level in border[::signum]], 0, .077, accent)
            piece.box((0, 0, .144), (1.028, .119, .046), SNOW)
            for side in (-1, 1):
                piece.bar((signum*.332, -.058, side*.078), (signum*.479, -.058, 0), .029, GOLD)
            piece.box((0, -.048, 0), (.843, .032, .036), GOLD)
            piece.bead((0, -.064, 0), .049, BRASS)
    return piece


def well():
    piece = Piece('well')
    for row in range(4):
        for step in range(15):
            angle = (step+row*.5)*tau/15
            with piece.at((0, 0, .103+row*.204), angle):
                piece.box((0, -.827, 0), (.344, .244, .192), STONE if row%2 else SLATE)
    piece.lathe((0, 0, .789), [(0, .995), (.104, .995), (.162, .928), (.147, .67), (.01, .678)],
                SNOW, 24, caps=False)
    piece.lathe((0, 0, .026), [(0, .814), (.393, .814)], paint('204552', 'glaze'), 24)
    for signum in (-1, 1):
        piece.box((signum*.828, 0, 1.482), (.162, .164, 1.851), WALNUT)
        piece.bar((signum*.819, 0, 1.851), (signum*.39, 0, 2.377), .109, OAK)
    piece.bar((-1., 0, 1.726), (1.135, 0, 1.726), .113, CHESTNUT)
    piece.bar((1.119, 0, 1.752), (1.119, 0, 1.379), .061, BRASS)
    piece.box((1.197, 0, 1.389), (.219, .093, .093), WALNUT)
    piece.box((0, 0, 1.538), (.025, .025, .451), OAK)
    piece.lathe((0, 0, .992), [(0, .148), (.334, .196), (.353, .198), (.353, .168), (.071, .131)], OAK, 12)
    for high, radius in ((1.037, .164), (1.289, .196)):
        piece.lathe((0, 0, high), [(0, radius), (.044, radius)], BRASS, caps=False)
    roof(piece, 1.181, .88, 2.204, .666, small=True)
    return piece


def build():
    for index, (accent, goods) in enumerate([(RED, cookies), (PINE, baubles), (MIDNIGHT, mulled_wine),
                                             (paint('91375c'), parcels)], 1):
        yield stall(index, accent, goods)
    for prop in (lamp, bench, fence, sign, well):
        yield prop()
