"""Ground floors. Same local axes and wall origin as the chalets in houses.py."""
from math import cos, sin, pi, tau

from mathutils import Vector

from architecture import knot, swag, wreath
from craft import (Batch, Piece, TILES, paint, circle, OAK, CHESTNUT, WALNUT, GOLD, BRASS, CREAM,
                   STONE, SLATE, IRON, FIR, PINE, RED, RUBY, JADE, LAMP, WHITE)
from houses import CHALETS, build

TILES.update(clay=(.5, 0, .25), ashlar=(.75, .25, .25), glaze=(.95, 0, .05),
             metal=(.95, 0, .05), lamp=(.75, 0, .25), flame=(.75, 0, .25))
HONEY = paint('da8d4d', 'oak')
PARCHMENT = paint('ffe7b8', 'oak')
BERRY = paint('a62540')
BLUE = paint('21576b')
SAGE = paint('438171')
PLUM = paint('6f3051')
MOCHA = paint('502029')
SUGAR = paint('fff5ea', 'glaze')
FLAME = ('flame', WHITE)
CEILING = 2.62


def pivot(index):
    """Match Piece.finish even when eaves or the projecting oriel shift the origin."""
    exterior = list(build())[index-1]
    depths = [point.y for part in exterior.parts.values() for point in part.points]
    return (min(depths)+max(depths))/2


class Room(Piece):
    def __init__(self, index, material):
        super().__init__(f'interior_{index:02}')
        self.index = index
        self.width, self.depth, _, _, _, colour, _ = CHALETS[index-1]
        if index == 8:
            self.width, self.depth = 7.34, 11.2
        self.half = self.width/2
        self.back = self.depth/2
        self.accent = paint(colour, 'oak')
        self.velvet = {1: BERRY, 2: BERRY, 3: SAGE, 4: BLUE, 5: BERRY, 6: PLUM, 7: SAGE, 8: BERRY}[index]
        self.atlas = f'inlay_{index:02}.png' if index in (2, 6, 8) else 'textiles.png'
        self.material = material
        self.finish_name = 'joinery'
        self.colliders = {}
        self.mounts = {}
        self.bulbs = []
        if index != 8:
            self.frame.translation.y = -pivot(index)

    def batch(self, tile):
        name = {'glass': 'glass_emissive', 'lamp': 'lamp_emissive', 'flame': 'ember_emissive', 'metal': 'brass',
                'glaze': 'porcelain'}.get(tile, self.finish_name)
        if name not in self.parts:
            self.parts[name] = Batch(self.material(name))
        self.parts[name].frame = self.frame
        return self.parts[name]

    def block(self, key, across, depth, width, length, height=2.75):
        centre = self.frame @ Vector((across, depth, height/2))
        size = self.frame.to_3x3() @ Vector((width, length, height))
        assert key not in self.colliders
        self.colliders[key] = centre, tuple(map(abs, size))

    def light(self, pos, power, radius=.23, colour=(1., .46, .17)):
        self.bulbs.append((self.frame @ Vector(pos), power, radius, colour))
        if colour[0] > colour[2]:
            self.spill(pos, 1.18)

    def picture(self, points, tile, colour=WHITE):
        part = self.batch('clay')
        left, bottom, span = tile
        pad = .006
        part.face([part.point(point) for point in points], colour,
                  [(left+pad+hor*(span-2*pad), bottom+pad+ver*(span-2*pad))
                   for hor, ver in [(0, 0), (1, 0), (1, 1), (0, 1)]])

    def fabric(self, pos, size, finish, rim=.05):
        width, depth, height = size
        with self.at(pos):
            rows = []
            for level, inset in [(-.5, .55), (-.29, 0), (.29, 0), (.5, .55)]:
                rows.append([(side*(width/2-rim)+left*rim*(1-inset),
                              end*(depth/2-rim)+back*rim*(1-inset), level*height)
                             for corner, (side, end) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)])
                             for left, back in circle(8)[2*corner:2*corner+2]+[circle(8)[(2*corner+2)%8]]])
            self.loft(rows, finish, smooth=True)


def star(room, pos, radius, finish, points=5):
    with room.at(pos):
        outline = [(across*scale, up*scale) for (across, up), scale in
                   zip(circle(2*points, radius, pi/2), [1, .46]*points)]
        for index, (across, up) in enumerate(outline):
            other, high = outline[(index+1)%len(outline)]
            for side in (1, -1):
                room.face([(across, 0, up), (other, 0, high), (0, -radius*.36*side, 0)][::side], finish,
                          1 if index%2 else .77)


def portrait(room, key, pos, size=1.):
    with room.at(pos):
        width, height = .72*size, .48*size
        room.box((0, -.04, 0), (width+.19, .074, height+.19), WALNUT)
        room.trim((0, -.082, 0), (width+.13, .026, height+.13), CREAM)
        for extra, thick, finish in [(.025, .021, BRASS), (.078, .043, GOLD)]:
            for side in (-1, 1):
                room.box((0, -.096, side*(height/2+extra)), (width+extra*2, .026, thick), finish)
                room.box((side*(width/2+extra), -.096, 0), (thick, .026, height+extra*2), finish)
        room.picture([(across*width/2, -.098, up*height/2) for across, up in
                      [(-1, -1), (1, -1), (1, 1), (-1, 1)]], (.75, 0, .199) if key=='mantel' else (.5, .25, .25))
        room.mounts['photo_'+key] = (room.frame @ Vector((0, -.112, 0)), room.frame.to_quaternion(), width, height)


def window(room, across, seat, bay=False):
    span = 1.13 if bay else min(.99, room.width*.157)
    with room.at((across, 0, 0)):
        inset = .74 if bay else .055
        for side in (-1, 1):
            room.box((side*(span/2+.04), inset/2-.04, 1.26), (.103, inset+.153, 1.51), OAK)
            room.box((side*(span/2+.047), -.128, 1.26), (.039, .042, 1.52), HONEY)
        for height in (.595, 1.91):
            room.box((0, inset/2-.065, height), (span+.32, inset+.202, .09), OAK)
            room.box((0, -.176, height), (span+.36, .034, .035), HONEY)
        room.box((0, inset, 1.26), (.039, .061, 1.33), CHESTNUT)
        for up in (1.04, 1.5):
            room.box((0, inset, up), (span, .04, .036), CHESTNUT)
        room.box((0, -.17, 2.12), (span+.64, .04, .04), BRASS)
        for side in (-1, 1):
            room.bead((side*(span/2+.32), -.17, 2.12), .054, GOLD)
            folds = []
            for level, width in [(.56, .3), (1.04, .114), (1.21, .15), (1.78, .37), (2.12, .39)]:
                folds.append([(side*(span/2+.17)+width*(step/10-.5-side*.18),
                               -.183-.05*cos(pi*step), level+.023*sin(step)*float(level==.56))
                              for step in range(11)])
            room.loft(folds, room.velvet, False, True, False)
            room.loft([row[::-1] for row in folds], room.velvet, False, True, False)
            room.box((side*(span/2+.15), -.2, 1.064), (.168, .101, .054), GOLD)
        room.light((0, -.36, 1.4), 97, .56, (.14, .44, 1.))
        if seat:
            room.block('window', 0, -.305, 1.57, .61, .82)
            room.box((0, -.283, .226), (1.49, .568, .451), CHESTNUT)
            for side in (-1, 1):
                room.trim((side*.363, -.581, .227), (.69, .058, .28), room.accent)
                room.bead((side*.363, -.621, .26), .038, GOLD)
            room.fabric((0, -.33, .476), (1.58, .64, .144), CREAM)
            for side, finish in [(-1, room.velvet), (1, SAGE if room.index!=7 else BERRY)]:
                with room.at((side*.516, -.382, .694), side*.295, -.28):
                    room.fabric((0, 0, 0), (.34, .17, .33), finish, .074)
                    star(room, (0, -.089, 0), .097, CREAM, 8)


def entrance(room):
    room.anchor('exit_door', (0, 0, 0))
    room.anchor('spawn_in', (0, -1.62, 0))
    for side in (-1, 1):
        room.box((side*.699, -.091, .917), (.162, .251, 1.84), OAK)
        room.box((side*.708, -.224, .917), (.077, .04, 1.84), HONEY)
        for plank in range(4):
            room.box((side*(plank+.5)*.155, -.079, .92), (.152, .074, 1.84), room.accent)
        for high in (.27, 1.52):
            room.box((side*.466, -.133, high), (.312, .05, .079), IRON)
            room.bead((side*.352, -.166, high), .029, GOLD)
    room.cut([(cos(step*pi/16)*.562, 1.83+sin(step*pi/16)*.562) for step in range(17)], -.04, .04, BLUE)
    for index in range(6):
        angle = (index+.5)*pi/6
        star(room, (.42*cos(angle), -.077, 1.83+.42*sin(angle)), .042, GOLD, 6)
    room.box((0, -.152, 1.83), (1.48, .191, .099), WALNUT)
    room.box((.456, -.145, .86), (.1, .06, .31), BRASS)
    room.bead((.456, -.232, .9), .071, GOLD, 12)
    for index in range(16):
        wedge = [(radius*cos(step*pi/16), 1.83+radius*sin(step*pi/16)) for radius, step in
                 [(.558, index), (.748, index), (.748, index+1), (.558, index+1)]]
        room.cut(wedge, -.111, .21, OAK if index%2 else HONEY)
        if index%3 == 2:
            room.bar((0, -.115, 1.83), (wedge[0][0], -.115, wedge[0][1]), .04, BRASS)
    wreath(room, (0, -.231, 1.199), .32)
    if room.index == 8:
        return
    for side in (-1, 1):
        bay = room.index == 7 and side < 0
        window(room, side*room.width*(.314 if bay else .327), side == (-1 if room.index==4 else 1), bay)


def wall(room, span, front=False):
    wallpaper = {1: (.68, .61, .53), 2: (.109, .343, .325), 3: (.24, .47, .54), 4: (.18, .42, .61),
                 5: (.79, .56, .39), 6: (.173, .233, .475), 7: (.17, .429, .376)}
    edge = -span/2
    breaks = []
    if front:
        for side in (-1, 1):
            bay = room.index == 7 and side < 0
            centre = side*room.width*(.314 if bay else .327)
            half = .565 if bay else min(.99, room.width*.157)/2
            breaks.append((centre-half, centre+half, .61, 1.91))
        breaks.insert(1, (-.62, .62, 0, 1.83))
    for left, right, sill, head in breaks+[(span/2, span/2, 0, CEILING)]:
        for start, end, low, high in [(edge, left, 0, CEILING), (left, right, 0, sill), (left, right, head, CEILING)]:
            if high<=low or start>=end:
                continue
            count = max(1, round((end-start)/1.95))
            step = (end-start)/count
            for index in range(count):
                across = start+index*step
                room.picture([(across, 0, low), (across+step, 0, low), (across+step, 0, high), (across, 0, high)],
                             (0, 0, .5), wallpaper[room.index])
            if not low:
                top = min(high, .764)
                room.trim(((start+end)/2, -.015, top/2), (end-start, .048, top), CHESTNUT)
                for height, thick, finish in [(.073, .146, WALNUT), (top-.091, .035, HONEY), (top, .073, OAK)]:
                    room.trim(((start+end)/2, -.036, height), (end-start, .103, thick), finish)
                for index in range(round((end-start)/.47)):
                    room.trim((start+.08+index*.47, -.04, top/2), (.046, .044, top-.12), OAK)
        edge = right
    room.trim((0, -.059, CEILING-.095), (span, .145, .19), CHESTNUT)
    room.trim((0, -.088, CEILING-.211), (span, .148, .047), HONEY)


def floorboards(room):
    half, back = room.half, room.back
    room.finish_name = 'room_gi'
    room.box((0, 0, -.068), (room.width, room.depth, .12), WALNUT)
    count = round(room.depth/.196)
    step = room.depth/count
    for row in range(count):
        start = -half
        while start < half:
            end = min(start+room.random.uniform(1.43, 2.51), half)
            if half-end < .37:
                end = half
            level = row*step-back
            grain = room.random.uniform(.334, .682)
            room.picture([(start, level, 0), (end, level, 0), (end, level+step, 0),
                          (start, level+step, 0)], (0, .5, .5), (grain, grain*.492, grain*.232))
            start = end


def shell(room):
    floorboards(room)
    half, back = room.half, room.back
    if room.index in (1, 4, 7):
        stair_ceiling(room)
    elif room.index != 6:
        room.box((0, 0, CEILING+.053), (room.width, room.depth, .102), PARCHMENT)
        for index in range(-2, 3):
            across = index*room.width/5
            room.box((across, 0, CEILING-.076), (.156, room.depth, .172), CHESTNUT)
            room.box((across, 0, CEILING-.164), (.177, room.depth, .032), OAK)
    for name, pos, yaw, span in [('front', (0, -back, 0), pi, room.width), ('rear', (0, back, 0), 0, room.width),
                                 ('west', (-half, 0, 0), pi/2, room.depth), ('east', (half, 0, 0), -pi/2, room.depth)]:
        with room.at(pos, yaw):
            wall(room, span, name=='front')
            room.block(name, 0, .014, span+.3, .29)
            for across in (-span/2+.104, span/2-.104):
                room.box((across, -.076, 1.31), (.192, .185, 2.62), WALNUT)
                room.bar((across, -.145, 1.94), (across*.78, -.145, 2.456), .121, OAK)
    room.finish_name = 'joinery'
    with room.at((0, -back, 0), pi):
        entrance(room)


def stair_ceiling(room):
    half, back = room.half, room.back
    room.box((-.551, 0, CEILING+.053), (room.width-1.102, room.depth, .102), PARCHMENT)
    room.box((half-.551, -.961, CEILING+.053), (1.102, room.depth-1.922, .102), PARCHMENT)
    room.box((half-.551, back-.961, CEILING+.476), (1.102, 1.922, .091), WALNUT)
    room.box((half-1.103, back-.961, CEILING+.227), (.053, 1.922, .46), WALNUT)
    room.box((half-.551, back-1.918, CEILING+.227), (1.102, .053, .46), WALNUT)
    room.box((half-.551, back, CEILING+.227), (1.102, .053, .46), WALNUT)
    room.box((half, back-.961, CEILING+.227), (.053, 1.922, .46), WALNUT)
    for index in range(-2, 3):
        across = index*room.width/5
        inset = .961 if index==2 else 0
        room.box((across, -inset, CEILING-.089), (.164, room.depth-2*inset, .204), CHESTNUT)
        room.box((across, -inset, CEILING-.193), (.187, room.depth-2*inset, .04), OAK)


def parcel(room, pos, size, colour, yaw):
    with room.at(pos, yaw):
        room.box((0, 0, .42*size), (size, size, size*.84), colour)
        room.box((0, 0, .8*size), (size*1.036, size*1.036, size*.14), colour)
        for angle in (0, pi/2):
            with room.at((0, 0, 0), angle):
                room.box((0, 0, .441*size), (.16*size, 1.05*size, .887*size), GOLD)
        knot(room, (0, 0, size*.96), .29*size)


def tree(room):
    room.block('tree', 0, 0, 1.34, 1.34, 2.26)
    room.lathe((0, 0, 0), [(0, .5), (.068, .48), (.098, .189), (.72, .077)], CHESTNUT)
    for band in range(7):
        radius = .667-band*.079
        height = .36+band*.235
        for step in range(13):
            angle = step*tau/13+band*.57
            with room.at((0, 0, height+room.random.uniform(-.03, .035)), angle):
                tip = radius*room.random.uniform(.91, 1.09)
                ridge = [(0, -tip, 0), (.32*radius, -.535*radius, .117), (0, -.395*radius, .229),
                         (-.32*radius, -.535*radius, .117)]
                room.loft([[(0, -.04, .296), (.031, 0, .341), (0, 0, .409), (-.031, 0, .341)],
                           ridge], FIR if (band+step)%3 else PINE, False)
                for side in (-1, 1):
                    leaf = [(.04*side, -.49*radius, .167), (.237*radius*side, -tip*.94, -.034),
                            (.404*radius*side, -.558*radius, .122)]
                    room.face(leaf[::side], SAGE if step%5==2 else PINE)
                    room.face(leaf[::-side], FIR)
                if (step+band)%2 and band!=6:
                    finish = (RUBY, GOLD, JADE, RED, SUGAR)[(step+band*2)%5]
                    room.lathe((0, -tip*.945, -.009), [(-.062, .023), (-.04, .055), (0, .062),
                                                     (.043, .049), (.057, .022)], finish, 8)
                    room.box((0, -tip*.945, .063), (.034, .032, .045), GOLD)
    lights = []
    for index in range(112):
        fraction = index/111
        radius = .689-.553*fraction
        angle = fraction*tau*4.71
        point = (cos(angle)*radius, sin(angle)*radius, .481+fraction*1.469)
        lights.append(point)
        room.bead(point, .024 if index%3 else .031, LAMP if index%7 else FLAME, 4)
    room.wire(lights, .007, BRASS, 3)
    star(room, (0, 0, 2.135), .172, GOLD)
    star(room, (0, -.041, 2.135), .108, LAMP)
    for index, (across, depth) in enumerate(circle(6, .591, .291)):
        parcel(room, (across, depth, 0), [.22, .32, .25][index%3], (RED, SAGE, PLUM)[index%3], index*.68)
    room.light((0, -.565, 1.22), 51, .395)
    room.light((0, -.175, 2.177), 24, .165)


def candle(room, pos, height=.187):
    with room.at(pos):
        room.lathe((0, 0, 0), [(0, .062), (.016, .068), (.04, .041)], GOLD, 9)
        room.lathe((0, 0, 0), [(.037, .043), (height, .042), (height+.006, .039)], CREAM, 10)
        room.lathe((0, 0, height), [(0, .009), (.029, .02), (.079, .003)], LAMP, 6)


def hearth(room):
    room.block('hearth', 0, -.382, 1.98, .829)
    room.box((0, -.178, 1.305), (1.569, .38, 2.61), STONE)
    room.box((0, -.383, .539), (1.19, .054, 1.02), IRON)
    room.box((0, -.455, .075), (1.949, .902, .15), SLATE)
    room.box((0, -.456, .166), (1.993, .917, .057), STONE)
    for side in (-1, 1):
        for index in range(4):
            room.box((side*.701, -.379, .294+index*.194), (.311, .745, .186), STONE if index%2 else PARCHMENT)
        room.trim((side*.734, -.406, 1.817), (.12, .144, 1.281), CHESTNUT)
        with room.at((0, -.621+side*.076, .279), side*.169):
            with room.at((-.401, 0, 0), pi/2, pi/2):
                room.lathe((0, 0, 0), [(0, .071), (.802, .076)], WALNUT, 11)
                for end in (-.003, .802):
                    room.lathe((0, 0, end), [(0, .057), (.003, .057)], OAK, 11)
        room.lathe((side*.469, -.793, .191), [(0, .042), (.061, .031), (.284, .026)], IRON, 9)
        room.bead((side*.469, -.793, .495), .052, BRASS, 9)
    for level in (.252, .349):
        room.box((0, -.817, level), (.974, .043, .035), IRON)
    for index in range(8):
        room.bar((-.373+.107*index, -.828, .203), (-.373+.107*index, -.828, .398), .023, IRON)
    for index in range(13):
        wedge = [(radius*cos(pi*step/13), .604+.694*radius*sin(pi*step/13))
                 for radius, step in [(.551, index), (.764, index), (.764, index+1), (.551, index+1)]]
        room.cut(wedge, -.583, .37, OAK if index%2 else HONEY)
    for height, width, finish in [(1.095, 1.86, CHESTNUT), (1.176, 1.99, WALNUT), (1.231, 2.047, HONEY)]:
        room.box((0, -.415, height), (width, .824, .088), finish)
    room.trim((0, -.835, 1.148), (1.92, .037, .026), GOLD)
    room.anchor('fire_hearth', (0, -.655, .337))
    room.light((0, -.881, .499), 63, .342, (1., .251, .043))
    for index in range(12):
        height = room.random.uniform(.115, .381)
        with room.at((-.397+index*.071, -.611+room.random.uniform(-.089, .09), .315), .31*index):
            room.loft([[(centre+across, depth, high*height) for across, depth in circle(5, size)]
                       for centre, size, high in [(0, .049, 0), (.021, .061, .314), (-.04, .028, .69),
                                                 (.007, .005, 1)]], LAMP if index%3 else FLAME)
    for side in (-1, 1):
        candle(room, (side*.758, -.599, 1.277), .259)
        candle(room, (side*.583, -.694, 1.277))
        room.light((side*.695, -.651, 1.589), 9, .157)
        for index in range(2):
            with room.at((side*(.38+.356*index), -.874, 1.156-index*.027), 0, -.088):
                outline = [(-.081, -.03), (-.092, -.304), (-.063, -.366), (.14, -.365), (.193, -.326),
                           (.181, -.252), (.077, -.208), (.073, -.02)]
                room.cut([(side*across, height) for across, height in outline[::side]], 0, .066,
                         BERRY if index else FIR)
                room.fabric((0, 0, -.034), (.209, .105, .108), SUGAR, .027)
                star(room, (0, -.038, -.168), .054, GOLD, 6)
                room.bead((0, 0, .035), .033, BRASS)
    portrait(room, 'mantel', (0, -.375, 1.822), 1.142)
    with room.at((0, -.561, 2.369)):
        swag(room, 1.719, .121, 12)


def sofa(room):
    room.block('sofa', 0, -.492, 1.968, .894, 1.011)
    for across, depth in [(-.802, -.182), (-.802, -.767), (.802, -.182), (.802, -.767)]:
        room.lathe((across, depth, 0), [(0, .046), (.043, .055), (.114, .041), (.2, .073)], WALNUT, 8)
    room.fabric((0, -.467, .268), (1.84, .82, .254), room.velvet, .119)
    room.fabric((0, -.467, .204), (1.846, .827, .042), GOLD, .113)
    with room.at((0, -.203, .631), 0, -.112):
        room.fabric((0, 0, 0), (1.832, .268, .798), room.velvet, .125)
        for row in range(2):
            for column in range(8-row):
                room.bead(((column-3.5+row*.5)*.199, -.132, .025+row*.195), .022, BRASS)
    for side in (-1, 1):
        room.fabric((side*.367, -.611, .414), (.718, .656, .227), room.velvet, .085)
        room.fabric((side*.367, -.606, .437), (.719, .669, .014), HONEY, .092)
        room.fabric((side*.849, -.506, .555), (.249, .84, .358), room.velvet, .122)
        with room.at((side*.552, -.502, .684), -.297*side, -.265):
            room.fabric((0, 0, 0), (.379, .199, .382), CREAM, .091)
            star(room, (0, -.102, 0), .102, RED, 8)
            room.bead((0, -.136, 0), .041, GOLD)


def mug(room, pos, finish, side=1):
    with room.at(pos, side*.289):
        room.lathe((0, 0, 0), [(0, .059), (.019, .068), (.148, .078), (.156, .074),
                              (.154, .067), (.129, .063)], finish, 24)
        room.lathe((0, 0, 0), [(.136, .077), (.142, .078)], GOLD, 24, False)
        room.lathe((0, 0, 0), [(.128, .066), (.135, .067)], MOCHA, 16)
        room.wire([(side*(.065+.067*cos(angle)), 0, .085+.052*sin(angle))
                   for angle in [pi*(step/10-.5) for step in range(11)]], .011, finish, 6)
        for across, depth in circle(3, .029):
            room.lathe((across, depth, .135), [(0, .014), (.021, .015), (.026, .013)], SUGAR, 7)
        star(room, (0, -.075, .073), .039, CREAM, 6)


def table(room):
    room.block('cocoa', 0, 0, .918, .918, .668)
    room.lathe((0, 0, 0), [(0, .295), (.057, .277), (.114, .145), (.29, .071),
                          (.336, .124), (.408, .093), (.445, .328)], CHESTNUT, 16)
    room.lathe((0, 0, 0), [(.426, .457), (.464, .486), (.512, .486), (.528, .468)], HONEY, 32)
    room.lathe((0, 0, 0), [(.472, .488), (.487, .488)], GOLD, 32, False)
    for side, colour in [(-1, RUBY), (1, JADE)]:
        mug(room, (side*.251, .105, .529), colour, side)
        candle(room, (side*.063, .303, .529), .115 if side==1 else .182)
    room.light((0, .287, .794), 6, .14)
    room.lathe((0, -.127, .529), [(0, .157), (.029, .212), (.041, .213), (.018, .162)], SUGAR, 40)
    room.lathe((0, -.127, .529), [(.041, .214), (.04, .2)], GOLD, 40, False)
    for across, depth in circle(24, .177):
        room.bead((across, depth-.127, .553), .006, RED, 4)
    for side in (-1, 1):
        with room.at((side*.291, -.134, .546), -.189*side):
            room.box((0, -.035, 0), (.022, .153, .009), GOLD)
            room.fabric((0, .061, .001), (.061, .081, .017), BRASS, .029)
            room.bead((0, -.116, 0), .013, BRASS)
    for across, depth in circle(16, .433):
        room.bead((across, depth, .528), .01, GOLD, 5)
    for index, (across, depth) in enumerate(circle(6, .115)):
        with room.at((across, -.127+depth, .556), .536*index):
            biscuit = [(.002, .045), (.016, .051), (.023, .048), (.026, .042)]
            room.lathe((0, 0, 0), biscuit, HONEY, 19)
            if index%2:
                for left, back in circle(5, .029):
                    room.bead((left, back, .027), room.random.uniform(.005, .008), MOCHA, 6)
                room.bead((.004, -.004, .027), .007, MOCHA)
            else:
                with room.at((0, 0, .026), 0, -pi/2):
                    star(room, (0, 0, 0), .04, SUGAR)


def carpet(room, width, depth):
    room.finish_name = 'room_gi'
    room.picture([(side*width/2, end*depth/2, .013) for side, end in [(-1, -1), (1, -1), (1, 1), (-1, 1)]],
                 (.5, .5, .5))
    room.finish_name = 'joinery'
    for side in (-1, 1):
        for step in range(55):
            across = width*(step/55-.49)
            room.face([(across-.011, side*depth/2, .012), (across+.011, side*depth/2, .012),
                       (across+.006, side*(depth/2+room.random.uniform(.043, .068)), .005)][::side], CREAM)


def bookcase(room):
    room.block('books', 0, -.181, 1.078, .392)
    room.box((0, -.049, 1.098), (.959, .09, 2.161), WALNUT)
    for side in (-1, 1):
        room.box((side*.497, -.191, 1.093), (.075, .386, 2.185), CHESTNUT)
        room.trim((side*.497, -.382, 1.096), (.021, .036, 2.112), HONEY)
    for index in range(6):
        height = .112+index*.403
        room.box((0, -.219, height), (1.086, .398, .066), OAK)
        room.trim((0, -.418, height), (1.04, .012, .014), BRASS)
        if index==5:
            continue
        across = -.451
        while across < .37:
            width = room.random.uniform(.059, .118)
            size = room.random.uniform(.226, .349)
            finish = room.random.choice([PLUM, BLUE, PINE, RED, HONEY, WALNUT, SAGE])
            with room.at((across+width/2, room.random.uniform(-.365, -.303), height+.033)):
                room.box((0, .115, size/2), (width, .23, size), finish)
                room.box((0, .111, size), (width*.81, .21, .004), CREAM)
                for mark in (.036, size-.056):
                    room.trim((0, -.002, mark), (width*.92, .008, .011), GOLD)
            across += width+.004
    candle(room, (-.36, -.238, 2.15))
    candle(room, (.31, -.269, 2.15), .126)


def lamp(room, pos):
    with room.at(pos):
        room.block('lamp', 0, 0, .415, .415, 1.725)
        room.lathe((0, 0, 0), [(0, .198), (.036, .194), (.067, .106), (.147, .042),
                              (.194, .067), (.26, .025), (1.14, .021), (1.186, .065),
                              (1.275, .036), (1.31, .094)], BRASS, 12)
        room.loft([[(across*radius*(1+.09*(index%2)), depth*radius*(1+.09*(index%2)), level)
                    for index, (across, depth) in enumerate(circle(40))]
                   for level, radius in [(1.27, .251), (1.639, .155)]], LAMP, False)
        for height, radius in [(1.271, .272), (1.639, .169)]:
            room.lathe((0, 0, height), [(-.016, radius), (.02, radius)], GOLD, 24, False)
        room.light((0, 0, 1.438), 74, .33)


def stairs(room):
    room.block('stairs', 0, -.064, 1.035, 3.348)
    for index in range(14):
        depth = -1.374+.215*index
        height = (index+1)*.184
        room.box((0, depth, height/2), (.828, .218, height), CHESTNUT)
        room.box((0, depth-.021, height), (.881, .256, .043), HONEY)
        room.box((0, depth-.021, height+.022), (.485, .25, .012), BERRY)
        if index<9:
            room.lathe((-.434, depth, height), [(0, .041), (.054, .049), (.087, .027), (.419, .024),
                                                (.487, .039), (.594, .023), (.748, .032)], OAK, 7)
    room.bar((-.434, -1.513, .839), (-.434, .47, 2.533), .103, WALNUT)
    for index in range(5):
        depth = -.496+index*.434
        tall = .724+index*.369
        room.box((-.422, depth, tall/2), (.048, .401, tall), WALNUT)
        room.box((-.453, depth, tall/2), (.038, .349, tall-.086), room.accent)
        with room.at((-.475, depth, tall-.257), -pi/2):
            star(room, (0, 0, 0), .093, GOLD, 6)
    room.bead((-.434, -1.542, .872), .093, GOLD, 10)
    wreath(room, (0, -1.402, .818), .354)
    room.bar((-.434, -1.36, .816), (.429, -1.36, .816), .094, RED)
    for index, (across, size) in enumerate([(-.297, .327), (.057, .406), (.386, .216)]):
        parcel(room, (across, -1.603, 0), size, [BLUE, BERRY, SAGE][index], .16*index)


def cabinet(room, width, finish):
    room.box((0, -.292, .448), (width, .586, .875), WALNUT)
    room.box((0, -.328, .903), (width+.066, .679, .081), HONEY)
    room.trim((0, -.663, .886), (width+.062, .026, .028), BRASS)
    count = round(width/.51)
    step = width/count
    for index in range(count):
        across = step*(index+.5)-width/2
        room.trim((across, -.6, .469), (step-.019, .068, .725), finish)
        room.trim((across, -.641, .469), (step-.119, .028, .617), OAK)
        room.trim((across, -.66, .469), (step-.162, .019, .579), finish)
        room.bead((across+.092, -.708, .649), .034, GOLD)


def jar(room, pos, finish):
    with room.at(pos):
        room.lathe((0, 0, 0), [(0, .076), (.026, .089), (.18, .089), (.201, .072), (.23, .07)], finish, 10)
        room.lathe((0, 0, .214), [(0, .082), (.026, .082), (.041, .024), (.066, .02)], BRASS, 10)
        room.trim((0, -.089, .126), (.098, .007, .066), CREAM)
        star(room, (0, -.099, .125), .032, RED)


def kitchen(room):
    room.block('kitchen', 0, -.34, 2.12, .726, 1.317)
    cabinet(room, 2.09, room.accent)
    provisions(room)


def provisions(room):
    for height in (1.527, 1.996):
        room.box((0, -.168, height), (2.081, .327, .056), OAK)
        for side in (-1, 1):
            room.bar((side*.904, -.273, height), (side*.904, -.04, height-.216), .046, BRASS)
    for index, paintwork in enumerate([JADE, RUBY, CREAM, SAGE, PLUM, GOLD, SUGAR]):
        jar(room, (-.828+index*.272, -.161, 2.026), paintwork)
    for across in (-.771, -.388, .036):
        mug(room, (across, -.164, 1.556), SUGAR)
    for index in range(5):
        room.lathe((.539, -.156, 1.559+index*.029), [(0, .128), (.028, .151)], SUGAR, 14)
    room.box((-.419, -.327, .952), (.861, .558, .034), IRON)
    for across in (-.635, -.208):
        room.lathe((across, -.317, .969), [(0, .169), (.013, .161)], BRASS, 18)
    with room.at((-.624, -.329, .981)):
        room.lathe((0, 0, 0), [(0, .122), (.034, .149), (.169, .146), (.193, .157), (.219, .09)], RUBY, 16)
        room.bead((0, 0, .228), .039, BRASS)
        room.wire([(-.123, 0, .152), (-.123, 0, .311), (-.08, 0, .364), (.08, 0, .364),
                   (.123, 0, .311), (.123, 0, .152)], .019, IRON)
        room.wire([(.106, 0, .091), (.198, 0, .152), (.24, 0, .231)], .038, RUBY)
    room.lathe((.57, -.39, .945), [(0, .13), (.096, .206), (.158, .208), (.064, .111)], SUGAR, 16)
    for index, (across, depth) in enumerate(circle(5, .115)):
        room.lathe((.57+across, -.39+depth, 1.114), [(-.069, .042), (-.033, .066), (0, .073),
                                                  (.046, .062), (.062, .023)], RUBY if index%2 else HONEY, 10)
        room.bar((.57+across, -.39+depth, 1.168), (.585+across, -.391+depth, 1.201), .011, WALNUT)
        room.face([(.581+across, -.393+depth, 1.185), (.596+across, -.412+depth, 1.19),
                   (.635+across, -.393+depth, 1.207), (.607+across, -.379+depth, 1.211)], PINE)
    room.box((.428, -.227, 1.442), (.89, .037, .036), BRASS)
    for across, colour in zip((.126, .361, .608, .774), (OAK, BRASS, OAK, HONEY)):
        room.wire([(across, -.247, 1.443), (across, -.278, 1.411), (across, -.243, 1.383)], .011, IRON, 5)
        room.box((across, -.237, 1.311), (.027, .023, .174), colour)
        with room.at((across, -.241, 1.197), 0, pi/2):
            room.fabric((0, 0, 0), (.08, .115, .023), colour, .036)
    room.light((0, -.524, 1.407), 18, .264)


def ovens(room):
    room.block('ovens', 0, -.396, 2.417, .788)
    room.box((0, -.342, 1.167), (2.376, .684, 2.334), STONE)
    room.box((0, -.397, 1.611), (2.497, .818, .084), HONEY)
    for side in (-1, 1):
        with room.at((side*.551, -.703, .658)):
            room.trim((0, 0, -.263), (1.068, .153, .526), WALNUT)
            for index in range(8):
                with room.at(((index%4-1.5)*.216, -.091, -.396+(index//4)*.231), 0, pi/2):
                    room.lathe((0, 0, 0), [(-.182, .102), (0, .106)], CHESTNUT, 8)
                    room.lathe((0, 0, .001), [(0, .087), (.01, .086)], HONEY, 8)
            room.cut([(-.374, 0), (.374, 0)]+[(.374*cos(step*pi/12), .352+.374*sin(step*pi/12))
                                             for step in range(13)], -.014, .107, IRON)
            room.trim((0, -.079, .203), (.658, .041, .253), FLAME)
            for index in range(12):
                room.cut([(radius*cos(step*pi/12), .352+radius*sin(step*pi/12))
                          for radius, step in [(.383, index), (.522, index), (.522, index+1), (.383, index+1)]],
                         -.021, .188, CHESTNUT if index%2 else OAK)
            for index in range(7):
                room.trim(((index-3)*.094, -.122, .214), (.023, .044, .305), IRON)
            room.box((0, -.165, .412), (.606, .057, .056), BRASS)
            room.light((0, -.337, .342), 19, .242, (1., .211, .053))
        for index in range(3):
            jar(room, (side*(.998-index*.235), -.656, 1.656), [RUBY, SUGAR, JADE][index])
    wreath(room, (0, -.782, 1.989), .256)


def tart(room, fruit):
    room.loft([[(across*radius*(1+.032*(index%2)), depth*radius*(1+.032*(index%2)), level)
                for index, (across, depth) in enumerate(circle(48))]
               for level, radius in [(.031, .143), (.098, .171), (.103, .16), (.08, .145)]], HONEY)
    for ring, count in enumerate((1, 6, 12)):
        for across, depth in circle(count, ring*.054):
            room.lathe((across, depth, .08), [(0, .018), (.026, .029), (.058, .021), (.072, .006)],
                       fruit if ring!=1 else SUGAR, 7)
    for angle in (0, .68):
        with room.at((0, 0, .157), angle):
            room.face([(0, 0, 0), (.046, -.024, .021), (.079, 0, .04), (.041, .019, .032)], SAGE)


def yule_log(room, finish):
    with room.at((-.131, .055, .115), 1.164, pi/2):
        room.lathe((0, 0, 0), [(0, .092), (.272, .092)], finish, 16)
        room.lathe((0, 0, 0), [(.273, .084), (.275, .084)], OAK, 16)
        room.wire([(cos(index*.461)*index*.0024, sin(index*.461)*index*.0024, .278)
                   for index in range(32)], .0065, CREAM, 5)
        for across, depth in circle(12, .093):
            room.bar((across, depth, .007), (across, depth, .267), .007, SUGAR if depth>0 else WALNUT)
    for across in (-.061, .021, .079):
        room.bead((across, -.023, .218), .028, RUBY, 7)


def cake(room, pos, index):
    with room.at(pos):
        finish = [MOCHA, BERRY, SUGAR][index%3]
        icing = SUGAR if index%3!=2 else MOCHA
        room.lathe((0, 0, 0), [(0, .163), (.021, .206), (.03, .21)], GOLD, 16)
        if index in (0, 4, 7):
            tart(room, RUBY if index!=4 else PLUM)
            return
        if index in (1, 6, 9):
            yule_log(room, MOCHA if index!=6 else BERRY)
            return
        room.lathe((0, 0, .032), [(0, .161), (.126, .161)], finish, 24)
        room.lathe((0, 0, .09), [(0, .163), (.021, .163)], icing, 20, False)
        room.loft([[(across, depth, .147-.037*(step%2)) for step, (across, depth) in enumerate(circle(24, .166))],
                   [(across, depth, .17) for across, depth in circle(24, .167)]], icing, smooth=True)
        for across, depth in circle(7, .112):
            room.lathe((across, depth, .171), [(0, .031), (.022, .029), (.042, .021)], SUGAR, 6)
            room.bead((across, depth, .222), .023, RUBY if index%2 else PLUM, 9)
        if index%2:
            star(room, (0, 0, .247), .071, GOLD)


def counter(room):
    room.block('pastries', 0, -.341, 2.883, .746, 1.698)
    cabinet(room, 2.82, BLUE)
    for across in (-1.265, 1.265):
        for depth in (-.082, -.547):
            room.bar((across, depth, .93), (across, depth, 1.631), .043, BRASS)
            room.bead((across, depth, 1.667), .061, GOLD)
    for height in (1.269, 1.611):
        room.box((0, -.332, height), (2.721, .639, .041), OAK)
        room.trim((0, -.654, height), (2.722, .023, .026), GOLD)
        room.box((0, -.546, height-.03), (2.509, .034, .018), LAMP)
    for side in (-1, 1):
        with room.at((side*.663, -.76, .868)):
            swag(room, 1.294, .174, 10)
    for step in range(5):
        across = (step-2)*.482
        cake(room, (across, -.313, .945), step)
        cake(room, (across, -.313, 1.291), step+5)
    for side in (-1, 1):
        room.light((side*.725, -.765, 1.345), 24, .237)
        candle(room, (side*1.063, -.343, 1.634))


def layout(room):
    from keepsakes import dress
    if room.index == 8:
        from chapel import nave
        nave(room)
    else:
        shell(room)
        if room.index in (1, 4, 7):
            family(room)
        else:
            from winter_rooms import furnish
            furnish(room)
    door_lamps(room)
    dress(room)


def family(room):
    back, half = room.back, room.half
    with room.at((half-.586, back-1.541, 0)):
        stairs(room)
    if room.index==1:
        with room.at((.065, back, 0)):
            hearth(room)
        with room.at((-1.63, back, 0)):
            bookcase(room)
        with room.at((-half, -.413, 0), pi/2):
            sofa(room)
            portrait(room, 'family', (0, 0, 1.638), 1.25)
        with room.at((-1.163, -.352, 0), pi/2):
            carpet(room, 2.38, 2.234)
            table(room)
        with room.at((-2.287, 1.654, 0), .447):
            tree(room)
        with room.at((half, -1.561, 0), -pi/2):
            kitchen(room)
        lamp(room, (1.53, 2.281, 0))
    elif room.index==4:
        with room.at((-half, .697, 0), pi/2):
            hearth(room)
        with room.at((2.21, back, 0)):
            bookcase(room)
        with room.at((-2.43, -back, 0), pi):
            sofa(room)
        with room.at((-2.388, -.944, 0), .152):
            carpet(room, 2.394, 1.978)
            table(room)
        with room.at((-2.43, 1.686, 0), .375):
            tree(room)
        with room.at((.091, back, 0)):
            ovens(room)
        with room.at((.061, 1.116, 0)):
            counter(room)
        lamp(room, (3.527, -1.137, 0))
        with room.at((half, -1.484, 0), -pi/2):
            portrait(room, 'cafe', (0, 0, 1.68))
    else:
        with room.at((-half, 1.098, 0), pi/2):
            hearth(room)
        with room.at((half, -1.184, 0), -pi/2):
            bookcase(room)
        with room.at((.051, back, 0)):
            sofa(room)
            portrait(room, 'couple', (0, 0, 1.662), 1.48)
            with room.at((0, -.124, 2.33)):
                swag(room, 2.39, .183, 16)
        with room.at((.054, 1.713, 0)):
            carpet(room, 2.252, 2.573)
            table(room)
        with room.at((-1.612, 2.866, 0), .497):
            tree(room)
        with room.at((-half, -1.613, 0), pi/2):
            kitchen(room)
        lamp(room, (1.222, 3.01, 0))


def door_lamps(room):
    back = room.back
    for across in (-1, 1):
        with room.at((across*(1.431 if room.index == 8 else .984), -back+.22, 1.854), pi):
            room.box((0, .113, .108), (.053, .242, .064), BRASS)
            room.lathe((0, 0, 0), [(-.119, .048), (-.088, .104), (.114, .086)], LAMP, 10)
            room.lathe((0, 0, 0), [(.111, .14), (.148, .124), (.208, .031)], BRASS, 10)
            room.light((0, -.13, 0), 23, .146)
    room.light((0, 0, 2.24), 39, .719, (1., .794, .581))
