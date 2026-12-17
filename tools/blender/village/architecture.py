"""Alpine joinery, snow cornices and Christmas greenery shared by the kits."""
from math import cos, sin, pi
from craft import (paint, circle, OAK, WALNUT, CHESTNUT, STONE, SLATE, CREAM, SNOW,
                   GOLD, BRASS, IRON, PINE, FIR, RED, RUBY, GLOW, LAMP)


def knot(piece, origin, size):
    with piece.at(origin):
        for sign in (-1, 1):
            for outline in [[(0, 0), (.8, -.33), (1, .1), (.77, .46)],
                            [(0, 0), (.1, -1.23), (.37, -1.), (.65, -1.1), (.26, -.12)]]:
                piece.cut([(sign*width*size, level*size) for width, level in outline[::sign]], 0, .32*size, RED)
        piece.bead((0, -.17*size, 0), .26*size, GOLD)


def wreath(piece, origin, radius):
    with piece.at(origin):
        points = circle(20, radius)
        piece.wire([(across, 0, high) for across, high in points+[points[0]]], .22*radius, FIR)
        for index, (across, high) in enumerate(points):
            piece.cut([(.73*across, .73*high), (1.25*across, 1.25*high),
                       (1.12*across-.64*high, 1.12*high+.64*across)], -.13*radius,
                      .19*radius, PINE if index%2 else FIR)
            if index%2 == 0:
                piece.bead((across, -.25*radius, high), .152*radius, RUBY if index%4 else GOLD, 5)
        knot(piece, (0, -.34*radius, .91*radius), .62*radius)


def swag(piece, width, dip, count):
    path = [(width*(step/count-.5), 0, -dip*sin(pi*step/count)) for step in range(count+1)]
    piece.wire(path, .076, FIR)
    for index, (across, _, high) in enumerate(path):
        for side in (-1, 1):
            leaf = [(across, high-.041), (across+side*.087, high), (across+side*.15, high+.115)]
            piece.cut(leaf[::side], -.04, .054, FIR if index%2 else PINE)
        if index % 2:
            piece.bead((across, -.079, high-.065), .061, RUBY if index%4 == 1 else GOLD, 5)
        elif index not in (0, count):
            piece.bead((across, -.078, high-.015), .035, LAMP, 4)
    knot(piece, (0, -.14, -dip), .18)


def lantern(piece, centre, size=1.):
    with piece.at(centre):
        def spin(profile, paintwork):
            piece.lathe((0, 0, 0), [(height*size, radius*size) for height, radius in profile],
                        paintwork, 6, smooth=False, phase=pi/6)
        spin([(-.21, .065), (-.17, .147), (-.135, .14)], IRON)
        spin([(-.135, .115), (.14, .15)], LAMP)
        spin([(.138, .178), (.16, .178)], GOLD)
        spin([(.159, .18), (.24, .08), (.28, .032)], IRON)
        for across, depth in circle(6, size, pi/6):
            piece.bar((across*.116, depth*.116, -.14*size), (across*.151, depth*.151, .146*size), .018*size, IRON)
        piece.bead((0, 0, .285*size), .043*size, GOLD)
        piece.spill((0, 0, 0), 1.2*size)


def window(piece, width, height, accent=None, trim=CREAM):
    half, mid = width/2, height/2
    piece.trim((0, -.03, 0), (width+.21, .09, height+.2), WALNUT)
    piece.face([(-half, -.08, -mid), (half, -.08, -mid), (half, -.08, mid), (-half, -.08, mid)], GLOW)
    piece.spill((0, -.19, 0), .72*height+.32)
    for side in (-1, 1):
        piece.trim((side*(half+.035), -.093, 0), (.077, .093, height+.1), trim)
        piece.trim((0, -.09, side*(mid+.037)), (width+.2, .125, .075), trim)
        if accent:
            across = side*(half+.305)
            piece.box((across, -.061, 0), (.36, .071, height+.07), accent)
            for level in (-.34*height, .34*height):
                piece.box((across, -.11, level), (.38, .046, .077), CHESTNUT)
            piece.bar((across-.138, -.113, -.31*height*side), (across+.138, -.113, .31*height*side), .055, OAK)
            piece.cut([(across-.08, 0), (across, -.128), (across+.08, 0), (across, .128)], -.157, .022, GOLD)
    piece.trim((0, -.129, 0), (.047, .061, height), WALNUT)
    piece.trim((0, -.11, .12*height), (width, .06, .045), WALNUT)
    piece.box((0, -.136, -mid-.104), (width+.38, .32, .1), OAK)
    piece.trim((0, -.183, -mid-.031), (width+.26, .243, .065), SNOW)


def door(piece, accent, double=False):
    half, head = (.97, 2.61) if double else (.62, 2.06)
    for index in range(2):
        piece.box((0, -.36+.1*index, .06+.12*index), (2*half+.9-.22*index, .88-.26*index, .12), STONE)
    arch = [(cos(index*pi/16), sin(index*pi/16)) for index in range(17)]
    piece.cut([(-half, .23), (half, .23)] + [(half*width, head+half*level) for width, level in arch], -.095, .17, accent)
    piece.cut([((half-.095)*width, head+(half-.095)*level) for width, level in arch], -.187, .02, GLOW)
    for index in range(2, 16, 3):
        width, level = arch[index]
        piece.bar((0, -.21, head), (width*half, -.21, head+level*half), .048, OAK)
    piece.box((0, -.218, head), (2*half, .1, .107), WALNUT)
    for index in range(16):
        wedge = []
        for radius, step in [(half, index), (half+.184, index), (half+.184, index+1), (half, index+1)]:
            width, level = arch[step]
            wedge.append((radius*width, head+radius*level))
        piece.cut(wedge, -.11, .273 if index%2 else .31, STONE if double else CREAM)
    for sign in (-1, 1):
        piece.box((sign*(half+.09), -.102, head/2), (.2, .272, head), STONE if double else CREAM)
        for level in (.45, head-.09):
            piece.box((sign*(half+.09), -.113, level), (.31, .34, .15), OAK if not double else SLATE)
        for index in range(2):
            piece.box((sign*half*(index+.45)*.5, -.189, head/2+.09), (.021, .04, head-.27), WALNUT)
        for level in (.53, head-.37):
            piece.box((sign*.68*half, -.226, level), (half*.61, .061, .078), IRON)
            piece.bead((sign*.48*half, -.265, level), .037, BRASS, 5)
    piece.box((0, -.195, head/2+.1), (.047, .051, head-.23), WALNUT)
    piece.bead((.74*half, -.287, 1.04), .074, GOLD)
    wreath(piece, (0, -.324, .68*head), .38 if double else .275)
    piece.spill((0, -.34, head), 1.15)


def roof(piece, half, deep, eave, rise, *, mounts=None, small=False):
    """Continuous undulating blanket over a wood fascia. Ridges run front to back."""
    thickness = .104 if small else .217
    count = 5 if small else max(10, round(deep*4))
    piece.cut([(-half, eave-thickness), (0, eave+rise-thickness), (half, eave-thickness),
               (half, eave), (0, eave+rise), (-half, eave)], 0, deep*2, WALNUT)
    rows = []
    for step in range(count+1):
        depth = (step/count*2-1)*(deep+.045)
        edge = half+piece.random.uniform(.012, .078)
        cap = thickness*piece.random.uniform(.87, 1.41)
        row = [(-edge+.061, depth, eave-.05), (0, depth, eave+rise-.036), (edge-.061, depth, eave-.05),
               (edge+.02, depth, eave+.017), (edge, depth, eave+cap*.69)]
        for fraction in (.93, .57, .09, 0., -.09, -.57, -.93):
            level = eave + rise*(1-abs(fraction)) + cap + .045*cos(5*fraction+depth)
            row.append((half*fraction, depth, level))
        row.extend([(-edge, depth, eave+cap*.69), (-edge-.02, depth, eave+.017)])
        rows.append(row[::-1])
    piece.loft(rows, SNOW, smooth=True)
    for sign in (-1, 1):
        if mounts:
            for index, depth in enumerate((-deep, 0, deep)):
                side = 'R' if sign == 1 else 'L'
                piece.anchor(f'lights_{mounts}_{side}_{index}', (sign*half, depth, eave-thickness))
        if not small:
            for index in range(0, count, 2):
                across = sign*(half-.083)
                depth = (2*index/count-1)*deep
                piece.lathe((across, depth, eave-.098), [(-piece.random.uniform(.162, .39), .007),
                            (.085, .068)], SNOW, 4, caps=False)
            for end in (-1, 1):
                piece.bar((0, end*(deep+.018), eave+rise-.155),
                          (sign*half, end*(deep+.018), eave-.155), .078, OAK)


def spire(piece, level, width, height):
    def profile(points, finish):
        piece.lathe((0, 0, level), [(high*height, wide*width) for high, wide in points], finish,
                    8, smooth=False, phase=pi/8)
    profile([(0, 1.), (.04, 1.04), (.1, .8), (.37, .48), (.71, .223), (1., .018)], paint('27495c', 'glaze'))
    profile([(.012, 1.05), (.041, 1.06)], BRASS)
    profile([(.044, 1.06), (.073, 1.01), (.146, .76), (.21, .635)], SNOW)
    profile([(.55, .351), (.576, .339)], GOLD)
    for across, deep in circle(8, width, pi/8):
        piece.bar((across*.649, deep*.649, level+.21*height), (0, 0, level+height), .036, BRASS)
    piece.bead((0, 0, level+height), .12, GOLD, 10)
