"""The circulating library, winter workshops and the attic above the square."""
from math import cos, sin, pi

from architecture import lantern, swag
from room_tiles import INLAY, BASE
from craft import (circle, paint, OAK, CHESTNUT, WALNUT, GOLD, BRASS, CREAM, IRON, FIR,
                   PINE, RED, RUBY, JADE, LAMP, WHITE)
from rooms import (HONEY, PARCHMENT, BERRY, BLUE, SAGE, PLUM, MOCHA, SUGAR,
                   carpet, hearth, portrait, candle, lamp, mug, sofa, star, parcel,
                   cabinet, kitchen, ovens, jar, tree)


def pendant(room, pos, length=.34):
    with room.at(pos):
        room.lathe((0, 0, 0), [(-length, .01), (-.071, .01), (-.042, .088), (0, .103)], BRASS, 10)
        lantern(room, (0, 0, -length-.231), .94)
        room.light((0, 0, -length-.442), 54, .26, (1., .655, .32))


def bindings(room, pos, width, height):
    with room.at(pos):
        shade = room.random.choice([PLUM, BLUE, PINE, BERRY, WALNUT, SAGE])
        room.box((0, .104, height/2), (width, .208, height), shade)
        room.box((0, .107, height), (width*.79, .185, .006), CREAM)
        index = room.random.randrange(8)
        points = [(-width/2, -.002, 0), (width/2, -.002, 0), (width/2, -.002, height), (-width/2, -.002, height)]
        batch = room.batch('clay')
        batch.face([batch.point(point) for point in points], WHITE,
                   [((INLAY+index*28+across)/BASE, high/BASE) for across, high in [(1, 2), (27, 2), (27, 222), (1, 222)]])
        for high in (.046, height-.046):
            room.trim((0, -.004, high), (width*.95, .007, .009), BRASS)


def library_bay(room, key):
    room.block(key, 0, -.213, 1.246, .442)
    room.box((0, -.062, 1.125), (1.234, .101, 2.25), WALNUT)
    for side in (-1, 1):
        room.box((side*.575, -.23, 1.124), (.088, .392, 2.25), CHESTNUT)
        room.trim((side*.574, -.426, 1.122), (.021, .031, 2.184), HONEY)
        room.trim((side*.269, -.374, .221), (.526, .038, .315), room.accent)
        room.trim((side*.269, -.397, .221), (.472, .025, .26), OAK)
        room.bead((side*.269, -.423, .228), .031, GOLD)
    for row in range(5):
        level = .392+row*.443
        room.box((0, -.247, level), (1.227, .391, .058), OAK)
        room.trim((0, -.445, level), (1.212, .024, .016), BRASS)
        if row == 4:
            break
        across = -.52
        while across < .424:
            width = room.random.uniform(.064, .109)
            bindings(room, (across+width/2, room.random.uniform(-.425, -.369), level+.029),
                     width, room.random.uniform(.234, .361))
            across += width+.005
    room.box((0, -.258, 2.232), (1.228, .448, .084), room.accent)
    star(room, (0, -.482, 2.232), .061, GOLD, 8)


def folio(room, pos, yaw, music=False):
    with room.at(pos, yaw):
        room.box((0, 0, .012), (.488, .336, .023), BERRY)
        room.box((0, 0, .036), (.465, .312, .032), PARCHMENT)
        for side in (-1, 1):
            pages = [(side*across, level) for across, level in [(0, .052), (.08, .081), (.177, .073), (.235, .056)]]
            for (start, low), (end, high) in zip(pages, pages[1:]):
                room.face([(start, -.156, low), (end, -.156, high), (end, .156, high), (start, .156, low)][::side], CREAM)
                room.face([(start, -.156, .05), (end, -.156, .05), (end, -.156, high), (start, -.156, low)][::side], PARCHMENT)
            for row in range(10 if music else 12):
                depth = -.116+row*.021+(.037 if music and row >= 5 else 0)
                room.bar((side*.036, depth, .066), (side*.08, depth, .082), .0025, MOCHA)
                room.bar((side*.08, depth, .082), (side*(.154 if row%4==0 else .19), depth, .075), .0025, MOCHA)
                if music:
                    note = side*(.083+.026*((row*3+side)%4))
                    room.bead((note, depth, .083), .007, IRON, 6)
                    room.bar((note+.005, depth, .084), (note+.005, depth+.033, .084), .002, IRON)
        room.wire([(0, .132, .055), (0, -.158, .055), (.014, -.186, .016), (.039, -.211, .004)], .008, RED, 4)


def reading(room):
    with room.at((0, room.back, 0)):
        hearth(room)
        for index, across in enumerate((-2.97, -1.71, 1.71, 2.97)):
            with room.at((across, 0, 0)):
                library_bay(room, 'books_'+str(index))
        with room.at((-2.34, -.526, 2.33)):
            swag(room, 2.39, .145, 16)
        room.bar((1.119, -.536, 2.094), (3.59, -.536, 2.094), .046, BRASS)
        room.block('ladder', 2.42, -.802, .578, .739)
        with room.at((2.42, -1.059, 0), tilt=-.248):
            for side in (-1, 1):
                room.box((side*.223, 0, 1.133), (.056, .077, 2.266), HONEY)
                room.box((side*.223, 0, .056), (.067, .088, .124), BRASS)
                room.bead((side*.223, 0, 2.21), .046, GOLD)
            for row in range(8):
                room.box((0, 0, .224+row*.252), (.406, .122, .045), OAK)
    with room.at((-room.half, -.332, 0), pi/2):
        sofa(room)
        portrait(room, 'reading', (0, 0, 1.713), 1.387)
        with room.at((0, -.183, 2.34)):
            swag(room, 2.05, .145, 12)
    lamp(room, (-3.441, -1.798, 0))
    with room.at((-2.552, -2.915, .549), pi):
        folio(room, (0, 0, 0), .14)
    with room.at((-1.516, -.091, 0)):
        carpet(room, 2.86, 2.648)
        room.block('reading', 0, 0, 1.165, 1.165, .759)
        room.lathe((0, 0, 0), [(.014, .331), (.058, .36), (.091, .173), (.218, .09), (.312, .136),
                               (.435, .088), (.61, .077), (.679, .302), (.683, .599), (.752, .609)], OAK, 24)
        room.lathe((0, 0, 0), [(.698, .605), (.714, .608)], BRASS, 24, False)
        folio(room, (-.063, -.201, .752), .236)
        mug(room, (.356, -.132, .752), JADE)
        for index in range(3):
            with room.at((-.244, .198, .752+.067*index), .155-index*.273):
                room.box((0, 0, .03), (.316, .218, .062), [BLUE, PARCHMENT, BERRY][index])
                room.box((0, -.108, .03), (.296, .006, .041), CREAM)
        candle(room, (.175, .281, .752), .249)
        room.light((.195, .187, 1.095), 7, .159)
    with room.at((room.half, -.713, 0), -pi/2):
        for index in range(2):
            with room.at((index*1.247-.63, 0, 0)):
                library_bay(room, 'annex_'+str(index))
        with room.at((0, -.496, 2.32)):
            swag(room, 2.237, .162, 14)
    with room.at((2.36, -1.145, 0)):
        tree(room)
    for across in (-1.99, 1.76):
        pendant(room, (across, 1.517, 2.612))
    pendant(room, (-1.524, -.059, 2.614), .29)


def workbench(room, key, width, height, paintwork):
    room.block(key, 0, 0, width, .848, height+.155)
    for across in (-width/2+.133, width/2-.133):
        for depth in (-.303, .303):
            room.box((across, depth, height/2-.031), (.116, .116, height-.062), paintwork)
            room.box((across, depth, .074), (.133, .133, .094), BRASS)
    room.box((0, 0, .191), (width-.129, .685, .056), CHESTNUT)
    for plank in (-1, 0, 1):
        room.box((0, plank*.279, height-.047), (width, .276, .094), HONEY if plank else OAK)
    for index in (-1, 1):
        room.box((index*width*.232, 0, height-.183), (width*.452, .689, .177), paintwork)
        room.trim((index*width*.232, -.359, height-.183), (width*.442, .046, .139), OAK)
        room.bead((index*width*.232, -.414, height-.183), .041, GOLD)


def locomotive(room, pos):
    with room.at(pos):
        for index, finish in enumerate([BERRY, PINE, BLUE]):
            with room.at((.516*index, 0, 0)):
                room.box((0, 0, .115), (.502, .203, .076), finish)
                for side in (-1, 1):
                    for across in (-.159, .159):
                        with room.at((across, side*.113, .083), tilt=-side*pi/2):
                            room.lathe((0, 0, 0), [(-.014, .082), (.017, .082), (.025, .072)], IRON, 12)
                            room.lathe((0, 0, 0), [(.025, .052), (.028, .052), (.035, .024)], GOLD, 10)
                if index:
                    room.box((0, 0, .21), (.466, .219, .136), finish)
                    room.box((0, 0, .268), (.479, .235, .028), BRASS)
                    for block in range(3):
                        with room.at(((block-1)*.135, 0, .33), block*.224):
                            room.box((0, 0, 0), (.129, .141, .127), [HONEY, CREAM, RED][block])
                            star(room, (0, -.071, 0), .043, GOLD, block+4)
                else:
                    room.box((.124, 0, .276), (.197, .215, .283), RED)
                    room.box((.124, 0, .423), (.243, .286, .049), FIR)
                    room.box((.124, 0, .316), (.11, .222, .111), LAMP)
                    with room.at((.028, 0, .245), -pi/2, pi/2):
                        room.lathe((0, 0, 0), [(0, .102), (.295, .102)], BLUE, 14)
                        for ring in (.062, .174, .293):
                            room.lathe((0, 0, ring), [(0, .109), (.021, .109)], GOLD, 14)
                    room.lathe((-.159, 0, .309), [(0, .034), (.086, .041), (.164, .067), (.178, .062)], IRON, 10)


def pony(room):
    """One runner still bare, a loose leg, and a brass socket waiting for the dowel."""
    for side in (-1, 1):
        finish = BERRY if side<0 else HONEY
        for index in range(-8, 8):
            segment = [(step*.098, offset+.0028*step**2)
                       for step, offset in [(index, 0), (index+1, 0), (index+1, .088), (index, .088)]]
            room.cut(segment, side*.158, .061, finish)
        for end in (-1, 1):
            room.box((end*.438, 0, .129), (.091, .351, .059), OAK)
            if (end, side) == (1, -1):
                room.bead((.267, -.164, .516), .036, BRASS, 8)
                continue
            room.bar((end*.438, side*.151, .132), (end*.236, side*.121, .558), .096, PARCHMENT)
            room.box((end*.412, side*.155, .187), (.147, .113, .092), WALNUT)
            room.bead((end*.262, side*.171, .513), .027, GOLD)
    body = [(-.36, .479), (-.215, .394), (.189, .386), (.371, .449), (.42, .601), (.325, .72),
            (.168, .743), (-.156, .713), (-.338, 1.046), (-.349, 1.193), (-.439, 1.096), (-.529, 1.055),
            (-.736, .848), (-.718, .747), (-.631, .712), (-.477, .805)]
    room.cut(body, 0, .247, PARCHMENT)
    for index in range(8):
        with room.at((-.338+.028*index, 0, 1.03-.043*index), tilt=.02):
            room.cut([(-.025, -.027), (.006, .042), (.169, -.034), (.064, -.062)], 0, .255, CHESTNUT if index%2 else WALNUT)
    for side in (-1, 1):
        room.bead((-.479, side*.122, .924), .033, IRON, 9)
        room.bead((-.49, side*.15, .935), .01, SUGAR)
        room.bead((-.68, side*.124, .816), .014, MOCHA)
        room.bar((-.571, side*.128, .742), (-.654, side*.128, .932), .036, BERRY)
        room.bar((-.597, side*.128, .847), (-.37, side*.128, 1.077), .021, BERRY)
        room.bead((-.611, side*.146, .838), .029, GOLD)
        room.wire([(-.599, side*.132, .801), (-.45, side*.183, .657), (-.27, side*.203, .652),
                   (-.079, side*.149, .783)], .012, BRASS)
        room.box((.059, side*.13, .641), (.34, .021, .203), BLUE)
        room.box((.059, side*.145, .549), (.342, .013, .019), GOLD)
        star(room, (.056, side*.147, .645), .077, GOLD, 6)
    for strand in range(5):
        room.wire([(.323, 0, .666), (.476, (strand-2)*.032, .671), (.566, (strand-2)*.032, .494),
                   (.667, (strand-2)*.027, .403+.013*strand)], .025, CHESTNUT if strand%2 else WALNUT)
    room.fabric((.053, 0, .75), (.397, .341, .106), BERRY)
    room.bar((.209, -.296, .05), (.644, -.296, .05), .094, PARCHMENT)
    room.bar((.196, -.296, .05), (.152, -.296, .05), .034, HONEY)
    room.box((.644, -.296, .056), (.097, .146, .104), WALNUT)


def toolboard(room):
    room.box((0, .393, 1.604), (1.963, .068, 1.062), WALNUT)
    for index in range(-6, 7):
        room.trim((index*.149, .352, 1.61), (.146, .042, .983), room.accent)
    for level in (1.107, 1.694, 2.103):
        room.box((0, .294, level), (2.026, .218, .057), HONEY)
    for index, finish in enumerate([RED, CREAM, PINE, BLUE, BERRY, SAGE, GOLD]):
        with room.at(((index-3)*.262, .226, 1.726)):
            room.lathe((0, 0, 0), [(0, .097), (.022, .096), (.208, .092), (.23, .099)], finish, 12)
            for level in (.026, .205):
                room.lathe((0, 0, level), [(0, .099), (.016, .099)], BRASS, 12, False)
            star(room, (0, -.098, .119), .054, CREAM, 6)
    for index in range(-3, 4):
        with room.at((index*.249, .249, 1.24)):
            room.lathe((0, 0, 0), [(0, .022), (.035, .039), (.215, .024), (.256, .026)], OAK, 8)
            room.box((0, 0, .217), (.069, .061, .032), BRASS)
            if index%2:
                room.box((0, 0, .295), (.176, .086, .084), IRON)
            else:
                room.lathe((0, 0, .236), [(0, .026), (.058, .038), (.113, .016)], CREAM, 7)
            room.box((0, .035, .243), (.11, .119, .031), GOLD)


def workshop(room):
    with room.at((.062, room.back, 0)):
        hearth(room)
    with room.at((-1.723, 2.248, 0)):
        tree(room)
    with room.at((1.846, 2.853, 0)):
        cabinet(room, 1.221, PINE)
        room.block('gifts', 0, -.353, 1.28, .736)
        portrait(room, 'station', (0, -.033, 1.714), 1.058)
        for index in (-1, 0, 1):
            parcel(room, (.341*index, -.337, .947), .334-.061*abs(index), [SAGE, RED, BLUE][index], index*.216)
    for side in (-1, 1):
        with room.at((side*2.235, -.214, 0), -side*pi/2):
            workbench(room, 'bench_'+str(side), 2.242, .836, PINE if side==1 else BERRY)
            if side < 0:
                toolboard(room)
                locomotive(room, (-.529, -.159, .836))
                with room.at((0, .278, 2.274)):
                    swag(room, 1.88, .133, 14)
            else:
                room.box((0, .214, 1.611), (1.983, .232, .065), HONEY)
                for index in range(-3, 4):
                    with room.at((index*.282, .156, 1.645)):
                        room.lathe((0, 0, 0), [(0, .098), (.035, .093), (.096, .045), (.213, .082),
                                               (.243, .042)], BERRY if index%2 else BLUE, 8)
                        room.bead((0, 0, .302), .077, HONEY, 8)
                        room.lathe((0, 0, .331), [(0, .099), (.022, .093), (.141, .062)], FIR, 8)
                        for eye in (-.031, .031):
                            room.bead((eye, -.067, .308), .011, IRON, 4)
                        star(room, (0, -.08, .174), .034, GOLD)
                for index, finish in enumerate((RUBY, JADE, SUGAR)):
                    jar(room, (.563+index*.188, .094, .836), finish)
                folio(room, (-.442, -.036, .836), .142)
            pendant(room, (0, -.193, 2.618), .203)
    with room.at((-.016, .585, 0)):
        carpet(room, 2.757, 2.143)
        workbench(room, 'trestle', 1.859, .574, BLUE)
        with room.at((0, 0, .574)):
            pony(room)
    pendant(room, (0, .579, 2.524), .157)
    room.light((.7, -.441, 1.901), 47, .46, (.6, .795, 1.))


def gingerbread(room):
    biscuit = paint('b85927', 'oak')
    room.fabric((0, 0, .026), (.954, .731, .042), SUGAR, .082)
    with room.at((0, .042, .046)):
        room.cut([(-.329, 0), (.329, 0), (.329, .364), (0, .658), (-.329, .364)], 0, .455, biscuit)
        room.box((0, -.235, .116), (.151, .024, .23), MOCHA)
        room.wire([(-.083, -.252, .006), (-.083, -.252, .237), (0, -.252, .274),
                   (.083, -.252, .237), (.083, -.252, .006)], .013, SUGAR, 7)
        room.bead((.048, -.259, .121), .014, GOLD)
        star(room, (0, -.246, .412), .103, LAMP, 6)
        for side in (-1, 1):
            for depth in (-.222, .222):
                room.lathe((side*.322, depth, 0), [(0, .028), (.353, .028)], SUGAR, 9)
                room.wire([(side*.322+.027*cos(step*.69), depth+.027*sin(step*.69), .008+step*.009)
                           for step in range(39)], .007, RED, 4)
            for across, depth, yaw in [(side*.207, -.234, 0), (side*.333, 0, side*pi/2)]:
                with room.at((across, depth, .188), yaw):
                    room.box((0, 0, 0), (.133, .012, .148), LAMP)
                    for offset in (-1, 0, 1):
                        room.box((.07*offset, -.01, 0), (.016, .02, .176), SUGAR)
                        room.box((0, -.011, .077*offset), (.149, .023, .014), SUGAR)
                    room.box((0, -.018, -.091), (.181, .054, .02), BERRY)
            with room.at((0, 0, .682), side*pi/2, .734):
                room.box((0, -.253, 0), (.603, .534, .054), HONEY)
                for tile in range(5):
                    for row in range(3):
                        if side>0 and tile+row>3:
                            continue
                        with room.at(((tile-2)*.116, -.088-.168*row, .041), tilt=.105):
                            room.fabric((0, 0, 0), (.115, .185, .036),
                                        SUGAR if (row+tile)%2 else paint('f2b294'), .052)
                room.wire([(step*.024, -.521, .033+.017*sin(step*1.57)) for step in range(-12, 13)], .014, SUGAR)
            room.bar((0, -.309, .711), (side*.396, -.309, .353), .031, SUGAR)
            for index in range(6):
                across = (index+.55)*.061
                room.bead((side*across, -.318, .713-across*.9), .03, [RUBY, JADE, SUGAR][index%3], 8)
        room.box((-.189, .132, .643), (.089, .112, .23), biscuit)
        room.fabric((-.189, .132, .764), (.12, .143, .047), SUGAR, .04)
        room.light((0, -.391, .31), 1.65, .17)


def flour(room):
    room.lathe((0, 0, 0), [(0, .089), (.031, .108), (.127, .186), (.177, .196), (.19, .184),
                            (.17, .175), (.047, .082)], JADE, 24)
    room.lathe((0, 0, .156), [(0, .201), (.014, .201)], CREAM, 24, False)
    room.lathe((0, 0, .122), [(0, .156), (.061, .151), (.123, .048), (.126, .024)], SUGAR, 14)
    room.bar((0, 0, .155), (.205, .119, .477), .034, OAK)
    for index in range(107):
        across, depth = room.random.gauss(0, .129), room.random.gauss(-.217, .061)
        if abs(across)<.265 and depth>-.386:
            radius = room.random.uniform(.002, .012)
            room.face([(across+left, depth+back, .002) for left, back in circle(5, radius)], SUGAR)
    with room.at((-.06, -.235, .041), 1.761, pi/2):
        room.lathe((0, 0, 0), [(-.294, .016), (-.253, .021), (-.201, .015), (-.189, .043), (.189, .043),
                                (.201, .015), (.253, .021), (.294, .016)], PARCHMENT, 14)


def bakery(room):
    with room.at((0, room.back, 0)):
        ovens(room)
        room.anchor('fire_hearth', (-.551, -.808, .77))
        for side, name in [(-1, 'sugar'), (1, 'spice')]:
            portrait(room, name, (side*2.162, -.08, 1.748), 1.097)
        with room.at((0, -.878, 2.351)):
            swag(room, 2.478, .129, 18)
    with room.at((-room.half, .46, 0), pi/2):
        kitchen(room)
    with room.at((room.half, .059, 0), -pi/2):
        room.block('pantry', 0, -.364, 2.138, .756)
        cabinet(room, 2.1, BLUE)
        for shelf in range(3):
            height = .947+.453*shelf
            if shelf:
                room.box((0, -.188, height-.028), (2.092, .381, .056), OAK)
            for index in range(6):
                jar(room, ((index-2.5)*.302, -.212, height), [CREAM, RUBY, JADE][(index+shelf)%3])
        with room.at((0, -.346, 2.291)):
            swag(room, 1.876, .135, 14)
    with room.at((2.476, -1.809, 0)):
        tree(room)
    with room.at((-.088, .436, 0)):
        workbench(room, 'dough', 2.722, .87, FIR)
        with room.at((-.049, .012, .87), .072):
            gingerbread(room)
        with room.at((.912, .049, .87)):
            flour(room)
        room.box((-.926, .099, .895), (.621, .49, .037), IRON)
        for index in range(6):
            with room.at((-1.124+index%3*.196, -.016+.216*(index//3), .934), .15*index, -pi/2):
                star(room, (0, 0, 0), .094, OAK, 6)
                if index not in (2, 5):
                    star(room, (0, -.021, 0), .059, SUGAR, 6)
                    room.bead((0, -.042, 0), .015, RUBY)
        with room.at((-.969, -.279, .048+.87), 1.639, 1.69):
            room.lathe((0, 0, 0), [(-.174, .054), (-.148, .022), (-.121, .069), (.148, .019)], CREAM, 10)
            room.lathe((0, 0, 0), [(.14, .022), (.203, .006)], BRASS, 10)
            room.lathe((0, 0, 0), [(-.161, .031), (-.14, .031)], BERRY, 10)
        for across in (-.802, .802):
            pendant(room, (across, -.143, 2.611), .208)
    room.light((-1.972, 1.823, 1.759), 39, .336)
    room.light((2.019, 1.643, 1.853), 53, .38, (.366, .655, 1.))


def glass(room, corners, size, uv):
    batch = room.batch('glass')
    batch.face([batch.point(point) for point in corners], WHITE,
               [((INLAY+2+across*(size-4))/BASE, (2+high*(size-4))/BASE) for across, high in uv])


def rooflight(room):
    eave, ridge, span = 2.61, 4.963, room.back
    slope = (ridge-eave)/span
    room.finish_name = 'room_gi'
    for side in (-1, 1):
        room.face([(side*room.half, -span, eave), (side*room.half, 0, ridge), (side*room.half, span, eave)][::side], BLUE)
        for across in (-2.92, -1.528, 1.528, 2.92):
            room.bar((across, side*span, eave-.063), (across, 0, ridge-.063), .167, CHESTNUT)
            room.bar((across, side*span, eave-.15), (across, 0, ridge-.15), .043, HONEY)
        room.face([(-room.half, 0, ridge), (-room.half, side*span, eave),
                   (room.half, side*span, eave), (room.half, 0, ridge)][::side], WALNUT)
    room.box((0, 0, ridge-.085), (room.width, .223, .207), CHESTNUT)
    room.finish_name = 'joinery'
    corners = [(across, depth, ridge-slope*depth-.079) for across, depth in
               [(-1.49, 2.828), (1.49, 2.828), (1.49, .593), (-1.49, .593)]]
    glass(room, corners, 288, [(0, 0), (1, 0), (1, 1), (0, 1)])
    for start, end in zip(corners, corners[1:]+corners[:1]):
        room.bar(start, end, .112, OAK)
        room.bar((*start[:2], start[2]-.077), (*end[:2], end[2]-.077), .025, GOLD)
    for side in (-1, 1):
        room.bar((side*1.068, .59, ridge-slope*.59-.106), (side*1.068, 2.84, ridge-slope*2.84-.106), .055, BRASS)
    room.light((0, 1.628, 3.192), 206, .731, (.159, .368, 1.))


def fairy(room, span, dip, count):
    path = [((step/count-.5)*span, 0, -dip*sin(pi*step/count)) for step in range(count+1)]
    room.wire(path, .009, BRASS, 4)
    for index, (across, depth, high) in enumerate(path):
        drop = .118 if index%3 else .198
        room.bar((across, depth, high), (across, depth, high-drop), .012, BRASS)
        if index%5 == 2:
            star(room, (across, depth, high-drop), .067, LAMP, 6)
            room.spill((across, depth, high-drop), .46)
        else:
            room.bead((across, depth, high-drop), .032, LAMP)


def snapshots(room):
    span = 3.494
    path = [(span*(step/32-.5), 0, -.248*sin(step*pi/32)) for step in range(33)]
    room.wire(path, .009, HONEY)
    for index in range(4):
        across, _, high = path[4+8*index]
        with room.at((across, 0, high)):
            room.box((0, .031, -.298), (.696, .033, .535), OAK)
            room.box((0, .009, -.298), (.693, .019, .532), CREAM)
            width, height = .613, .41
            room.picture([(side*width/2, -.003, -.28+up*height/2) for side, up in
                          [(-1, -1), (1, -1), (1, 1), (-1, 1)]], (.75, 0, .199) if index%2 else (.5, .25, .25))
            with room.at((0, -.006, -.28)):
                room.mounts[f'photo_ribbon_{index+1:02}'] = (room.frame.translation.copy(), room.frame.to_quaternion(),
                                                        width, height)
            for side in (-1, 1):
                room.box((side*.221, -.012, -.019), (.034, .039, .098), HONEY)
                room.bead((side*.221, -.036, -.021), .014, BRASS)
            star(room, (0, -.012, -.521), .024, BERRY)
    for index in range(0, 33, 2):
        across, _, high = path[index]
        room.bead((across, -.021, high+.012), .021, LAMP, 5)


def upright(room):
    room.block('piano', 0, -.424, 1.801, .896, 1.443)
    room.block('stool', 0, -1.107, .939, .425, .552)
    ebony = paint('271d30', 'oak')
    room.box((0, -.243, .69), (1.767, .468, 1.38), ebony)
    room.box((0, -.256, 1.412), (1.81, .536, .064), CHESTNUT)
    room.box((0, -.246, 1.369), (1.791, .535, .023), GOLD)
    room.trim((0, -.482, 1.077), (1.62, .065, .405), WALNUT)
    room.trim((0, -.519, 1.077), (1.569, .023, .353), ebony)
    room.box((0, -.671, .728), (1.788, .415, .086), WALNUT)
    room.box((0, -.863, .728), (1.796, .043, .016), GOLD)
    room.box((0, -.565, .851), (1.597, .048, .027), BERRY)
    for index in range(36):
        across = (index-17.5)*.043
        room.box((across, -.706, .791), (.041, .302, .046), SUGAR)
        if index%7 in (0, 1, 3, 4, 5) and index<35:
            room.box((across+.0215, -.65, .833), (.025, .187, .043), ebony)
    for side in (-1, 1):
        room.lathe((side*.813, -.768, 0), [(0, .057), (.048, .079), (.123, .046), (.222, .061),
                                         (.506, .037), (.571, .072), (.69, .067)], CHESTNUT)
        room.box((side*.837, -.683, .816), (.122, .401, .097), ebony)
        candle(room, (side*.721, -.309, 1.448), .23)
        candle(room, (side*.531, -.218, 1.448))
        room.light((side*.623, -.497, 1.731), 11, .16)
        star(room, (side*.573, -.531, 1.073), .106, BRASS, 8)
        for depth in (-1.251, -.957):
            room.box((side*.376, depth, .224), (.061, .061, .448), WALNUT)
            room.box((side*.376, depth, .035), (.073, .073, .07), BRASS)
    for index in (-1, 0, 1):
        room.box((index*.085, -.551, .109), (.047, .206, .032), BRASS)
    room.fabric((0, -1.108, .471), (.936, .427, .155), BERRY, .064)
    for index in range(6):
        room.bead((.141*(index-2.5), -1.106, .546), .018, BRASS)
    room.box((0, -.606, .915), (.688, .183, .037), OAK)
    with room.at((0, -.613, 1.108), tilt=1.363):
        folio(room, (0, 0, 0), 0, True)


def attic(room):
    rooflight(room)
    with room.at((0, room.back, 0)):
        upright(room)
        with room.at((0, -.237, 2.416)):
            fairy(room, 6.952, .356, 34)
    with room.at((-room.half, .174, 0), pi/2):
        hearth(room)
    with room.at((room.half, .122, 0), -pi/2):
        sofa(room)
        with room.at((0, -.221, 2.188)):
            snapshots(room)
        with room.at((0, -.238, 2.753)):
            fairy(room, 4.692, .332, 23)
    with room.at((-2.324, 1.967, 0)):
        tree(room)
    for side in (-1, 1):
        with room.at((side*2.247, .336, 3.482)):
            for end in (-1, 1):
                room.bar((end*1.655, 0, 0), (end*1.655, 0, 1.214), .014, BRASS)
            fairy(room, 3.31, .697, 18)
    lamp(room, (3.356, 1.918, 0))
    with room.at((-.031, .669, 0)):
        carpet(room, 2.766, 2.861)
    room.light((2.766, -.066, 1.98), 59, .571, (1., .45, .319))


def furnish(room):
    if room.index == 2:
        reading(room)
    elif room.index == 3:
        workshop(room)
    elif room.index == 5:
        bakery(room)
    elif room.index == 6:
        attic(room)
