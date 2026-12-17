"""Last layer of the winter rooms. Props sit on existing furniture, outside the exit path."""
from math import sin, cos, pi

from architecture import knot, lantern, swag
from craft import (circle, paint, WHITE, OAK, CHESTNUT, WALNUT, BRASS, GOLD, RED, PINE,
                   FIR, CREAM, RUBY, JADE, IRON, LAMP)
from room_tiles import STREET, KNIT, atlas_uv
from rooms import BERRY, HONEY, BLUE, SAGE, SUGAR, PLUM, star, candle, mug, parcel


def street(room, width, height, offset):
    half = width/2
    batch = room.batch('lamp')
    span = width/(2*height)
    corners = [(0, 0), (1, 0), (1, 1), (0, 1)]
    batch.face([batch.point(((across-.5)*width, 0, up*height)) for across, up in corners], WHITE,
               [atlas_uv(STREET, offset+across*span, up) for across, up in corners])
    frost = paint('c8e5ff')
    for index in range(17):
        across = (index-8)*width/19
        radius = .049+.028*cos(index*1.23)
        room.lathe((across, -.036, .026), [(-.018, .079), (radius*.54, .065), (radius, .029)], frost, 6)
    for side in (-1, 1):
        room.bar((side*half, -.054, height), (side*(half-.238), -.054, height-.222), .021, BRASS)
        for index in range(4):
            across = side*(half-.051-.049*index)
            room.lathe((across, -.027, height), [(-.097-.034*((index*3+side)%4), .003), (0, .025)], frost, 5)
    for index in range(21):
        across = width*.449*sin(16.91*index)
        high = height*(.5+.37*cos(7.21*index))
        room.bead((across, -.026, high), .007 if index%5 else .013, frost, 4)


def oriel(room, width, crop):
    with room.at((0, -.034, .891)):
        street(room, width, 1.229, crop)
        for side in (-1, 1):
            room.box((side*(width/2+.037), -.071, .617), (.09, .204, 1.38), CHESTNUT)
            room.trim((side*(width/2+.038), -.178, .624), (.025, .018, 1.34), GOLD)
            room.box((side*width*.194, -.104, .611), (.035, .048, 1.23), OAK)
            room.box((side*width*.194, -.134, .611), (.009, .017, 1.23), BRASS)
        room.box((0, -.121, .863), (width, .034, .04), OAK)
        for high in (-.046, 1.263):
            room.box((0, -.102, high), (width+.23, .261, .093), WALNUT)
            room.trim((0, -.243, high), (width+.249, .036, .032), HONEY)
        with room.at((0, -.212, 1.365)):
            swag(room, width+.097, .089, 12)
        for index in range(2):
            candle(room, (width*.36-index*.149, -.16, .003), .209-index*.063)
        room.light((width*.33, -.28, .276), 8, .122)
        room.light((0, -.439, .689), 68, .42, (.134, .499, 1.))


def blanket(room, width, depth, drop):
    """Continuous UVs over the rounded leading edge, a scalloped welt and twisted fringe."""
    batch = room.batch('clay')
    rows = []
    for along, high, turn in [(depth, .003, 0), (depth*.58, .003, 0), (.066, .003, 0), (.012, 0, .31),
                              (-.027, -.027, 1.13), (-.036, -.071, 1.57), (-.041, -.61*drop, 1.57),
                              (-.063, -drop, 1.57)]:
        row = []
        for index in range(21):
            across = index/20
            fold = .016+.013*sin(7*pi*across+.96*along)+.004*sin(15*pi*across+high)
            point = ((across-.5)*width+.035*high, along-fold*sin(turn),
                     high+fold*cos(turn)+.019*(high/drop)*cos(3*pi*across))
            row.append((batch.point(point), atlas_uv(KNIT, across, (along+drop+high+.066)/(depth+drop+.074)), point))
        rows.append(row)
    for first, second in zip(rows, rows[1:]):
        for index in range(20):
            quad = [first[index], second[index], second[index+1], first[index+1]]
            batch.face([entry[0] for entry in quad], WHITE, [entry[1] for entry in quad], True)
    for edge in (0, -1):
        room.wire([row[edge][2] for row in rows], .007, CREAM, 5)
    room.wire([entry[2] for entry in rows[-1]], .009, CREAM, 5)
    for index, (_, _, (across, along, high)) in enumerate(rows[-1]):
        room.wire([(across, along, high), (across+.005, along-.006, high-.021),
                   (across+.013*sin(index), along-.009, high-.054-.011*(index%2))], .006, CREAM, 4)


def volumes(room, pos, colours):
    with room.at(pos):
        for index, colour in enumerate(colours):
            with room.at((.012*sin(index), 0, index*.064), .14-.204*index):
                for level in (.005, .059):
                    room.box((0, 0, level), (.346, .241, .01), colour)
                room.box((0, .007, .032), (.333, .21, .046), CREAM)
                room.box((0, -.11, .032), (.344, .021, .058), colour)
                for side in (-1, 1):
                    for extra in (0, .014):
                        room.trim((side*(.124+extra), -.122, .032), (.006, .004, .057), GOLD)
                room.trim((0, -.122, .032), (.127, .005, .018), GOLD)
                room.box((-.071, .122, .033), (.028, .053, .003), RED)
        with room.at((0, 0, len(colours)*.064+.001), tilt=-pi/2):
            star(room, (0, 0, 0), .064, BRASS, 8)


def chandelier(room):
    with room.at((0, 0, 2.074)):
        room.lathe((0, 0, .304), [(0, .058), (.073, .026), (.382, .017), (.424, .138)], BRASS)
        for level, radius, finish in [(0, .414, FIR), (-.038, .413, GOLD), (.058, .405, PINE)]:
            hoop = [(across, depth, level) for across, depth in circle(32, radius)]
            room.wire(hoop+[hoop[0]], .042 if finish==FIR else .014, finish)
        for index, (across, depth) in enumerate(circle(12, .415)):
            if index%3==0:
                room.bar((0, 0, .343), (across, depth, .037), .013, BRASS)
            if index%2==0:
                candle(room, (across, depth, .037), .128)
            else:
                room.bar((across, depth, -.043), (across, depth, -.139), .008, GOLD)
                star(room, (across, depth, -.163), .066, GOLD, 6)
            room.bead((across*1.09, depth*1.09, 0), .027, LAMP if index%3 else RUBY)
        room.light((0, 0, -.137), 49, .282, (1., .548, .204))


def nook(room):
    with room.at((0, -room.back, 0), pi):
        seat = room.width*.327*(-1 if room.index==4 else 1)
        if room.index in (1, 3, 4, 7):
            with room.at((seat, .121, .606)):
                street(room, min(.99, room.width*.157), 1.304, {1:.46, 3:.16, 4:.018, 7:.579}[room.index])
        with room.at((seat, 0, 0)):
            if room.index in (3, 5):
                with room.at((0, -.647, .55)):
                    blanket(room, .631, .577, .318)
            if room.index != 2:
                volumes(room, (-.049, -.371, .55 if room.index not in (3, 5) else .575), [PINE, BERRY, BLUE])
            if room.index in (3, 6):
                mug(room, (.224, -.465, .55 if room.index==6 else .572), RUBY)
            lantern(room, (-.282, -.134, 1.676), .516)
            room.bar((-.282, -.134, 1.79), (-.282, -.134, 1.87), .013, BRASS)
            room.light((-.282, -.284, 1.547), 11, .143)


def oval(room, centre, radii, finish, sides=12):
    across, depth, height = centre
    width, length, tall = radii
    room.loft([[(across+left*width*cos(angle), depth+back*length*cos(angle), height+tall*sin(angle))
                for left, back in circle(sides)] for angle in (-1.32, -.81, -.402, 0, .402, .81, 1.32)],
              finish, smooth=True)


def reader(room):
    coat = paint('e98939')
    stripe = paint('903321')
    oval(room, (.069, 0, .13), (.228, .164, .135), coat, 16)
    for index in range(3):
        across = .005+index*.074
        scale = (1-((across-.069)/.228)**2)**.5
        path = [(across+.006*sin(angle*3), -.164*scale*sin(angle), .13+.134*scale*cos(angle))
                for angle in (0, .38, .74, 1.08, 1.39)]
        room.wire(path, .012, stripe)
    room.wire([(.19, .056, .103), (.283, 0, .114), (.29, -.106, .108), (.212, -.184, .087),
               (.103, -.221, .071), (.021, -.217, .064)], .046, coat, 9)
    oval(room, (.01, -.217, .064), (.065, .048, .049), CREAM)
    for side in (-1, 1):
        oval(room, (-.136+.062*side, -.168, .052), (.061, .076, .044), CREAM)
    with room.at((-.142, -.066, .186), .295, -.114):
        oval(room, (0, 0, 0), (.159, .134, .132), coat, 16)
        for side in (-1, 1):
            ear = [(.034*side, .083), (.139*side, .042), (.138*side, .181)]
            room.cut(ear[::side], .006, .076, coat)
            room.cut([(.071*side, .089), (.126*side, .058), (.124*side, .146)][::side], -.034, .009, BERRY)
            oval(room, (.028*side, -.117, -.04), (.047, .024, .039), CREAM)
            room.wire([(.036*side, -.131, .007), (.062*side, -.126, -.001),
                       (.081*side, -.116, .003), (.094*side, -.104, .016)], .006, IRON)
            for high in (-.018, -.039):
                room.bar((.068*side, -.127, high), (.163*side, -.13, high*1.62), .003, CREAM)
        for offset in (-.033, 0, .033):
            room.wire([(offset, -.064, .112), (offset, -.091, .092), (offset*.9, -.108, .069)], .009, stripe)
        room.cut([(-.015, -.017), (0, -.035), (.015, -.017)], -.144, .011, IRON)


def bear(room):
    plush = paint('c57843')
    felt = paint('ffe2af')
    oval(room, (0, 0, .159), (.151, .124, .161), plush, 16)
    oval(room, (0, -.091, .145), (.104, .046, .114), felt)
    oval(room, (0, 0, .374), (.162, .14, .149), plush, 16)
    oval(room, (0, -.121, .34), (.081, .049, .064), felt)
    oval(room, (0, -.167, .366), (.032, .018, .021), WALNUT)
    room.bar((0, -.169, .348), (0, -.17, .323), .004, WALNUT)
    for side in (-1, 1):
        oval(room, (side*.128, .012, .488), (.062, .04, .066), plush)
        oval(room, (side*.128, -.021, .488), (.039, .012, .043), felt)
        room.bead((side*.068, -.125, .402), .019, IRON, 9)
        room.bead((side*.068-.006, -.141, .409), .005, SUGAR)
        room.wire([(0, -.171, .321), (side*.017, -.17, .316), (side*.035, -.166, .327)], .004, WALNUT)
        oval(room, (side*.148, -.026, .176), (.056, .059, .093), plush)
        oval(room, (side*.106, -.125, .079), (.077, .083, .083), plush)
        oval(room, (side*.106, -.192, .079), (.049, .022, .046), felt)
        for step in (-1, 1):
            room.bar((side*.106-.013, -.216, .079-.013*step), (side*.106+.013, -.216, .079+.013*step), .004, BERRY)
    room.lathe((0, 0, .255), [(-.028, .131), (.003, .145), (.034, .126)], BERRY, 16)
    knot(room, (0, -.153, .258), .084)
    star(room, (0, -.144, .133), .043, GOLD)


def tea(room):
    room.lathe((0, 0, 0), [(0, .214), (.011, .228), (.031, .233), (.034, .226), (.018, .201)], BRASS, 24)
    room.lathe((0, 0, .018), [(0, .098), (.029, .106), (.092, .148), (.161, .141), (.216, .094)], JADE, 20)
    for high, radius in [(.029, .108), (.236, .102)]:
        room.lathe((0, 0, high), [(0, radius), (.015, radius+.002)], GOLD, 20)
    room.lathe((0, 0, .246), [(0, .103), (.034, .047), (.038, .029)], SUGAR, 16)
    room.bead((0, 0, .298), .029, GOLD, 10)
    room.loft([[(across+left*radius, back*radius, high) for left, back in circle(10)]
               for across, high, radius in [(-.105, .088, .057), (-.182, .138, .038), (-.203, .231, .024),
                                              (-.251, .251, .029), (-.251, .259, .033)]], JADE, False, True)
    room.lathe((-.251, 0, .254), [(0, .034), (.011, .034), (.011, .026), (-.001, .026)], GOLD, 10, False)
    room.wire([(.116, 0, .093), (.199, 0, .106), (.236, 0, .192), (.207, 0, .247), (.083, 0, .222)], .016, GOLD, 8)
    star(room, (0, -.147, .146), .062, GOLD, 8)
    for side in (-1, 1):
        mug(room, (side*.424, -.042, .002), SUGAR, side)
        for index in range(3):
            room.lathe((side*.743, 0, .031*index), [(0, .112), (.021, .132), (.031, .132)], SUGAR, 16)


def stocking(room, across, finish, side):
    with room.at((across, 0, 0)):
        room.bead((0, 0, 0), .028, BRASS)
        room.bar((0, -.014, 0), (0, -.029, -.059), .018, GOLD)
        outline = [(-.078, -.076), (-.092, -.293), (-.068, -.339), (.133, -.339),
                   (.183, -.311), (.181, -.257), (.074, -.201), (.075, -.076)]
        room.cut([(side*left, high) for left, high in outline[::side]], -.036, .054, finish)
        room.fabric((0, -.033, -.079), (.183, .097, .081), CREAM, .026)
        star(room, (0, -.068, -.182), .049, GOLD, 6)
        knot(room, (side*.047, -.094, -.066), .037)
        for index in range(4):
            room.bar((side*(.061+index*.028), -.066, -.299), (side*(.053+index*.028), -.066, -.274), .009, CREAM)


def recipes(room):
    from winter_rooms import folio
    for side in (-1, 1):
        with room.at((side*2.158, room.back, 1.082)):
            room.box((0, -.218, -.034), (1.421, .434, .068), OAK)
            room.trim((0, -.439, -.029), (1.407, .022, .023), GOLD)
            for end in (-1, 1):
                room.bar((end*.493, -.061, -.354), (end*.493, -.377, -.061), .058, CHESTNUT)
            with room.at((0, -.465, -.041)):
                stocking(room, -.295, PINE, -1)
                stocking(room, .295, BERRY, 1)
            if side==1:
                folio(room, (-.021, -.205, 0), -.076)
                mug(room, (.416, -.23, 0), JADE)
                lantern(room, (-.492, -.174, .164), .777)
                room.light((-.492, -.425, .258), 16, .147)
            else:
                volumes(room, (-.339, -.247, 0), [BLUE, SAGE, BERRY])
                parcel(room, (.19, -.201, 0), .259, PINE, -.169)
                parcel(room, (.488, -.216, 0), .198, RED, .072)
                room.light((.209, -.671, .416), 14, .291)


def music_box(room):
    """Tiny wind-up roundabout with a key, striped canopy and wooden swans."""
    room.lathe((0, 0, 0), [(0, .144), (.014, .168), (.026, .151), (.079, .149), (.09, .163)], BERRY, 24)
    for high in (.015, .084):
        room.lathe((0, 0, high), [(0, .164), (.008, .164)], GOLD, 24)
    room.lathe((0, 0, .092), [(0, .148), (.009, .148)], SAGE, 24)
    for across, depth in circle(16, .153):
        room.bead((across, depth, .05), .011, GOLD)
    room.bar((.147, 0, .051), (.219, 0, .051), .012, GOLD)
    for side in (-1, 1):
        ring = [(.229+width, 0, .051+.02*side+high) for width, high in circle(10, .022)]
        room.wire(ring+[ring[0]], .006, GOLD)
    room.lathe((0, 0, .099), [(0, .028), (.032, .02), (.134, .012), (.18, .024)], BRASS)
    for index, (across, depth) in enumerate(circle(4, .096, -.985)):
        room.bar((across, depth, .101), (across, depth, .273), .008, GOLD)
        with room.at((across, depth, .163), index*pi/2+.586):
            oval(room, (0, 0, 0), (.041, .022, .019), SUGAR, 8)
            room.wire([(.016, 0, 0), (.031, 0, .028), (.028, 0, .046), (.039, 0, .051)], .008, SUGAR)
            room.bead((.04, 0, .049), .011, CREAM)
            room.bead((.052, 0, .049), .006, GOLD)
            room.bead((.04, -.011, .052), .002, IRON, 4)
            for side in (-1, 1):
                room.cut([(-.049, .029), (-.013, -.006), (.019, .006)], side*.021, .008, GOLD)
    points = circle(16, .173)
    for index, (across, depth) in enumerate(points):
        left, back = points[index-1]
        room.face([(left, back, .268), (across, depth, .268), (0, 0, .369)], CREAM if index%2 else RED)
        room.bar((left, back, .268), (across, depth, .268), .013, GOLD)
        room.bead((across, depth, .255), .009, LAMP)
    room.lathe((0, 0, .262), [(0, .169), (.009, .169)], GOLD, 16)
    star(room, (0, 0, .389), .046, GOLD)
    room.light((0, -.193, .25), 2.8, .09)


def lovebirds(room):
    for side, trim in [(-1, BERRY), (1, SAGE)]:
        with room.at((side*.137, 0, 0), -.568*side):
            for leg in (-.034, .034):
                room.bar((leg, 0, 0), (leg, 0, .105), .014, BRASS)
                for end in (-1, 1):
                    room.bar((leg, .011, .006), (leg+end*.019, -.038, .006), .009, BRASS)
            oval(room, (0, 0, .143), (.109, .121, .102), CREAM)
            for across in (-1, 1):
                oval(room, (across*.089, .037, .14), (.039, .092, .061), SUGAR)
            room.lathe((0, -.036, .2), [(0, .088), (.022, .083)], trim, 16)
            room.bead((0, -.121, .201), .02, GOLD)
            oval(room, (0, -.056, .271), (.086, .084, .082), SUGAR)
            for across in (-1, 1):
                room.bead((across*.047, -.122, .281), .012, IRON, 8)
                room.bead((across*.047-.002, -.132, .286), .004, CREAM, 4)
            room.loft([[(left*radius, depth, high*radius+level) for left, high in circle(7)]
                       for depth, level, radius in [(-.129, .258, .022), (-.171, .248, .003)]], GOLD)
            if side<0:
                knot(room, (-.051, -.106, .336), .05)
            else:
                room.lathe((0, -.038, .331), [(0, .097), (.013, .097), (.016, .058), (.097, .064)], IRON)
                room.lathe((0, -.038, .353), [(0, .063), (.017, .061)], trim, 12, False)
    room.light((0, -.242, .222), 3, .106)


def collection(room):
    from winter_rooms import folio
    with room.at((0, -room.back, 0), pi):
        for side in (-1, 1):
            with room.at((side*2.428, 0, .334)):
                oriel(room, 1.278, .049 if side==1 else .423)
    with room.at((-1.939, -2.497, 0)):
        with room.at((-.366, -.337, 1.044)):
            blanket(room, .572, .147, .373)
        with room.at((.425, .049, .518), pi):
            folio(room, (0, 0, 0), .07, True)
        lantern(room, (.772, .086, .663), .699)
        room.light((.682, -.046, .937), 16, .157)
    with room.at((1.939, -2.497, 0), pi):
        volumes(room, (.256, -.039, .518), [BERRY, FIR])
        mug(room, (.634, -.103, .518), JADE)
    with room.at((0, room.back-1.063, 1.198)):
        for side in (-1, 1):
            with room.at((side*1.657, -.096, -.904)):
                parcel(room, (0, 0, 0), .416, SAGE if side==1 else RED, -.103)
                parcel(room, (.296*side, -.177, 0), .218, PLUM, .18)
                room.light((0, -.113, .647), 17, .253)
    with room.at((0, -room.back+1.995, 3.592), pi):
        for index in (-3, -2, -1, 1, 2, 3):
            stocking(room, index*.612, BERRY if index%2 else PINE, 1 if index>0 else -1)


def dress(room):
    if room.index!=8:
        nook(room)
    if room.index==1:
        with room.at((-room.half, -.413, 0), pi/2):
            with room.at((.122, -.939, .529)):
                blanket(room, .573, .558, .307)
        with room.at((-1.163, -.352, 0)):
            chandelier(room)
        with room.at((.065, room.back, 0)):
            parcel(room, (-.324, -.595, 1.276), .239, SAGE, -.124)
            parcel(room, (.329, -.633, 1.276), .184, PLUM, .191)
            with room.at((0, -.661, 1.276)):
                lantern(room, (0, 0, .148), .704)
                room.light((0, -.309, .18), 11, .102)
    elif room.index==2:
        with room.at((room.half, 1.569, 0), -pi/2):
            oriel(room, 1.625, .267)
        with room.at((-room.half, -.332, 0), pi/2):
            with room.at((.041, -.936, .529)):
                blanket(room, .697, .546, .354)
            with room.at((.042, -.651, .551), -.184):
                reader(room)
            room.light((.066, -.862, 1.038), 12, .157)
    elif room.index==3:
        with room.at((2.235, -.23, .837), -pi/2):
            bear(room)
            room.light((0, -.341, .607), 15, .166)
        with room.at((1.846, 2.853, 0)):
            with room.at((0, -.143, 2.292)):
                swag(room, 1.318, .112, 10)
            room.light((0, -.531, 1.312), 17, .199)
    elif room.index==4:
        with room.at((-2.43, -room.back, 0), pi):
            with room.at((-.09, -.939, .528)):
                blanket(room, .611, .511, .34)
        with room.at((.061, .801, 1.634)):
            tea(room)
        with room.at((.061, .466, 2.53)):
            for side in (-1, 1):
                room.bar((side*.604, 0, .112), (side*.604, 0, -.201), .016, BRASS)
                lantern(room, (side*.604, 0, -.295), .527)
                room.light((side*.604, 0, -.43), 12, .16)
    elif room.index==5:
        recipes(room)
        with room.at((room.half, 1.981, 0), -pi/2):
            oriel(room, 1.347, .398)
    elif room.index==6:
        with room.at((-room.half, -1.856, 0), pi/2):
            oriel(room, 1.345, .077)
        with room.at((-1.256, room.back-.212, 1.141)):
            room.box((0, .012, -.029), (.604, .401, .058), WALNUT)
            room.trim((0, -.191, -.022), (.606, .012, .019), GOLD)
            for side in (-1, 1):
                room.bar((side*.214, .18, -.318), (side*.214, -.124, -.053), .044, OAK)
                room.bead((side*.214, -.198, -.026), .013, GOLD)
            music_box(room)
        with room.at((room.half-.939, .122, .529), -pi/2):
            blanket(room, .649, .559, .334)
    elif room.index==7:
        with room.at((.054, 1.713, 0)):
            chandelier(room)
        with room.at((.031, room.back-.939, .529)):
            blanket(room, .568, .539, .323)
        with room.at((-room.half+.636, 1.098, 1.276), pi/2):
            lovebirds(room)
    else:
        collection(room)
