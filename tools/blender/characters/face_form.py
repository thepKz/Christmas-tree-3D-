"""Corresponding cage for each morph. Millimetres relative to eye line, +Z forward."""
from math import asin, cos, exp, pi, sin, sqrt, tau


KEYS = ('blinkLeft', 'blinkRight', 'smile', 'A', 'I', 'U', 'E', 'O', 'surprised', 'shy', 'angry', 'sad', 'wink')
MOUTH = {
    'rest': (17, 1.48, 2.2, 0), 'smile': (22.5, 15.6, 5.3, 1), 'A': (19, 21, 2, 0),
    'I': (23, 6, 2, 0), 'U': (8, 7, 0, 1), 'E': (22, 13, 2, 0), 'O': (11, 18, 0, 0),
    'surprised': (8, 12, 0, 2), 'shy': (12, 1.4, 2, 1), 'angry': (15, 1.8, -3, 1),
    'sad': (12, 1.55, -4, 0), 'wink': (21, 4, 5, 1),
}


def colour(index):
    return 452+56*(index % 4), 708+76*(index//4)


def skin(across, height):
    return 512+303*asin(max(-1, min(1, across/108))), 381-height*2.4


def steps(count):
    return [index/count for index in range(count+1)]


def mix(start, end, weight):
    return start+(end-start)*weight


def soft(value):
    return exp(-value*value)


class Part:
    def __init__(self):
        self.points, self.weights, self.uv, self.ink = [], [], [], []
        self.faces, self.corners = [], []

    def point(self, position, uv, weight=None, ink=0):
        self.points.append(position)
        self.uv.append(uv)
        self.weights.append(weight or {'head': 1.})
        self.ink.append(ink)
        return len(self.points)-1

    def face(self, loop, shade=None):
        self.faces.append(list(loop))
        self.corners.extend(self.uv[index] if shade is None else colour(shade) for index in loop)

    def bridge(self, before, after, shade=None):
        assert len(before) == len(after)
        for index in range(len(before)):
            self.face([before[index-1], before[index], after[index], after[index-1]], shade)

    def stroke(self, samples, shade, pointed=False):
        """Tapered closed triangular section; its keel is bedded in the skin."""
        def cap(section, end):
            if not pointed:
                self.face(section)
                return
            tip = self.point(end[:3], colour(shade))
            for slot, vertex in enumerate(section):
                self.face([section[slot-1], vertex, tip])

        body = samples[1:-1] if pointed else samples
        for index, (across, height, depth, wide, tall) in enumerate(body):
            ring = [self.point((across+offset, height+rise, depth+lift), colour(shade))
                    for offset, rise, lift in ((-wide, -tall, 0), (wide, tall, .1), (0, 0, -.88))]
            if index:
                self.bridge(previous, ring)
            else:
                cap(ring, samples[0])
            previous = ring
        cap(previous, samples[-1])


class Portrait:
    def __init__(self, who, low, key='rest'):
        self.her, self.low, self.key = who == 'her', low, key
        self.head, self.brows = Part(), Part()
        self.width, self.opening, self.curl, self.raise_lip = MOUTH.get(key, MOUTH['rest'])
        if not self.her and key in ('rest', 'blinkLeft', 'blinkRight', 'wink'):
            self.width, self.opening, self.curl, self.raise_lip = 19.5, 4.45, 4.1, .7
        self.lower = max(0, self.opening-2)*.22
        self.cranium()
        self.lips()
        for side in (-1, 1):
            self.side = side
            self.blink = key == ('blinkLeft' if side > 0 else 'blinkRight') or (key == 'wink' and side > 0)
            self.socket()
            self.eye()
            self.lines()
            self.ear()

    def dimensions(self, height):
        """Width, centre of coronal arc, front, back. The mandible tapers sooner on her."""
        jaw = max(0, -height-13) / 83
        width = 111-46*jaw**(1.76 if self.her else 2.15)-.00113*(height-24)**2
        if not self.her:
            width -= 5.2*soft((height+18)/42)+9.6*jaw**1.3
        center = 17*jaw**2
        front = 110-3*soft(height/19)-21*jaw**4-3*soft((height+39)/6)+3*soft((height+53)/7)
        back = -111+60*jaw**1.66
        if height > 45:
            dome = sqrt(max(.003, 1-((height-45)/100)**2))
            return 110*dome, 0, 110*dome, -111*dome
        return width, center, front, back

    def surface(self, across, height):
        width, center, front, _ = self.dimensions(height)
        plane = center+(front-center)*max(0, 1-(across/width)**2)**.382
        bridge = soft(across/7)*(6*soft((height+18)/17)+7.6*soft((height+31)/6.5))
        return plane+bridge*(1 if self.her else 1.22)+(2.7 if self.her else 1.7)*soft((abs(across)-46)/30)*soft((height+27)/13)

    def cage(self):
        angles = ([0, .082, .175, .34, .505, .68, .86, 1.21] if self.low else
                  [0, .075, .145, .24, .34, .48, .61, .735, .86, 1.01, 1.17, 1.36])
        count = len(angles)
        angles.extend(pi/2+pi/2*index/(4 if self.low else 7) for index in range(5 if self.low else 8))
        levels = [-96, -92, -77, -55, -39, -31, -26, 0, 30, 45, 78, 104, 125, 139, 145]
        if not self.low:
            levels = sorted(levels+[-86, -66, -46, -35, -33, -18, -11, 14, 23, 63, 94, 134])
        socket = angles.index(.86)
        lip = angles.index(.34)
        patches = [(-lip, lip, -77, -55, -39), (1, socket, -26, 0, 30), (-socket, -1, -26, 0, 30)]
        return angles, count, levels, patches

    def cranium(self):
        angles, count, levels, patches = self.cage()
        end = len(angles)-1
        self.rims = {}
        grid = {}
        columns = range(-end, end)
        for level, height in enumerate(levels):
            width, center, front, back = self.dimensions(height)
            for column in columns:
                if any(left < column < right and bottom < height < top for left, right, bottom, _, top in patches):
                    continue
                angle = angles[abs(column)] * (-1 if column < 0 else 1)
                across = width*sin(angle)
                forward = max(0, cos(angle))
                lift = (1-cos(angle)) * max(0, -height-14)**1.5 * .032
                depth = self.surface(across, height) if abs(column) < count else center+(center-back)*cos(angle)
                jaw = max(0, min(1, (-height-53)/32))*forward
                point = (across, height+lift-self.lower*jaw, depth)
                uv = (512+303*angle, 381-height*2.4) if abs(column) <= count else (840, 757-height*.4)
                grid[column, height] = self.head.point(point, uv, {'jaw': jaw*.55, 'head': 1-jaw*.55}, 1)
            if not level:
                continue
            for column in columns:
                if any(left <= column < right and bottom < height <= top for left, right, bottom, _, top in patches):
                    continue
                after = column+1 if column+1 != end else -end
                loop = [grid[column, levels[level-1]], grid[after, levels[level-1]], grid[after, height], grid[column, height]]
                if column < -count or column >= count:
                    self.head.face(loop)
                    self.head.corners[-4:] = [(840, 831-height*.36)]*4
                else:
                    self.head.face(loop)
        self.head.face([grid[column, levels[-1]] for column in columns], 9)
        for left, right, bottom, mid, top in patches:
            heights = levels[levels.index(bottom):levels.index(top)+1]
            arc = ([grid[left, height] for height in heights if mid <= height < top]
                   + [grid[column, top] for column in range(left, right)]
                   + [grid[right, height] for height in heights[:0:-1]]
                   + [grid[column, bottom] for column in range(right, left, -1)]
                   + [grid[left, height] for height in heights if height < mid])
            if right < 0:
                half = len(arc)//2
                arc = [arc[(half-index) % len(arc)] for index in range(len(arc))]
            self.rims[0 if left < 0 < right else (1 if left > 0 else -1)] = arc
        previous = [grid[column, -96] for column in columns]
        for height, radius, center, slope, weight in [(-82, 46, 0, 13, .23), (-111, 41, -2, 0, .64), (-166, 46, -2, 0, 1)]:
            ring = []
            for index, column in enumerate(columns):
                angle = pi*column/end
                point = (radius*sin(angle), height-slope*cos(angle), center+radius*cos(angle))
                ring.append(self.head.point(point, (823, 882+slope*1.35-72*cos(angle)), {'neck': weight, 'head': 1-weight}, 1))
            self.head.bridge(previous, ring)
            if slope:
                self.head.corners[-4*len(ring):] = [(832, 900)]*(4*len(ring))
            previous = ring
        self.head.face(previous)

    def recess(self, side, contour, inset):
        """Concentric quad loops turn into a closed cavity behind each aperture."""
        border = self.rims[side]
        current = border
        for amount, depth in ([(1, .16), (1, -inset)] if self.low else [(.56, .32), (1, .25), (1, -inset)]):
            ring = []
            for index, original in enumerate(border):
                angle = tau*index/len(border)
                across, height = contour(-cos(angle), 1 if index <= len(border)//2 else -1)
                position = self.head.points[original]
                across = mix(position[0], across, amount)
                height = mix(position[1], height, amount)
                if depth < 0:
                    across += -cos(angle)*5*(side or 1)
                    height += sin(angle)*4
                relief = 0
                if not side and depth >= 0:
                    relief = amount*(.38*sin(angle)**2-.85*cos(angle)**4)
                point = (across, height, self.surface(across, height)+depth+relief)
                jaw = .22*max(0., -sin(angle)) if not side else 0.
                ring.append(self.head.point(point, skin(across, height), {'jaw': jaw, 'head': 1-jaw}))
            self.head.bridge(current, ring, (3 if side else 6) if depth < 0 else None)
            current = ring
        center = self.head.point((45*side, 0 if side else -56, 76 if side else 89), colour(6))
        for index in range(len(current)):
            self.head.face([current[index-1], current[index], center], 6)

    def lip(self, position, direction):
        wave = max(0, 1-position**2)**(.54 if self.key in ('O', 'U', 'surprised') else .78)
        up = self.opening*(.32 if direction > 0 else -.68)
        level = -55+self.raise_lip+self.curl*position**2+up*wave
        if self.key == 'shy':
            level += .75*sin(position*pi*1.65)
        return (self.width if self.her else self.width*1.07)*position, level

    def lips(self):
        self.recess(0, self.lip, 10)
        for direction, shade in [(1, 8), (-1, 7)]:
            samples = []
            for unit in steps(6 if self.low else 12):
                position = 1.92*(unit-.5)
                across, height = self.lip(position, direction)
                curve = max(0, 1-position*position)
                amount = (min(3, self.opening*.24) if direction == 1 else self.opening*.35)*curve
                offset = (.34 if self.opening < 5 else .8 if direction > 0 else .52)*amount
                center = height+direction*(.68-offset)
                samples.append((across, center, self.surface(across, center)-4.3-position**2, 0, .23+amount*.68))
            self.head.stroke(samples, shade)
        across, height = self.lip(0, -1)
        self.head.stroke([(offset, height-2.1, self.surface(offset, height-2.1)+.97, 0, .06+.47*sin(pi*unit))
                          for unit in steps(4) for offset in [unit*7-5]], 9)
        self.head.stroke([(offset, -34.8+unit, self.surface(offset, -34.8+unit)+.73, 0, .06+.6*sin(pi*unit))
                          for unit in steps(4) for offset in [unit*3.6+.32]], 12)

    def lid(self, position, direction):
        size = 27.8 if self.her else 25.7
        wave = max(0, 1-position**2)**.68
        edge = (1.7 if self.her else 1.85)*position
        if self.blink:
            height = edge+(-3+(.25*direction+(5 if self.key == 'wink' else -2))*wave)
        else:
            upper, lower = (15.1, -12.4) if self.her else (11.65, -9.6)
            arc = upper*(1+.115*position) if direction == 1 else lower
            arc *= {'smile': .81, 'shy': .78, 'sad': .88, 'surprised': 1.26, 'angry': .77}.get(self.key, 1.)
            edge += {'angry': 5, 'sad': -4, 'smile': -2}.get(self.key, 0)*position
            height = edge+wave*arc+(2 if self.key == 'smile' else -2 if self.key == 'shy' else 0)
        return self.side*(45+position*size), height

    def socket(self):
        self.recess(self.side, self.lid, 13)

    def eye(self):
        side = self.side
        name = 'leftEye' if side > 0 else 'rightEye'
        center = side*(42.4 if self.her else 42)
        level = -2 if self.key == 'shy' else .4
        radius = (16.2 if self.her else 14.45)*(.83 if self.key == 'surprised' else 1)
        count = 16 if self.low else 32

        def lens(across, height):
            return self.surface(across, height)-2.35-.0018*((across-center)**2+(height-level)**2)

        previous = None
        for scale, lift in ([(.435, .44), (1, 0), (None, 0)] if self.low else
                            [(.42, .57), (.52, .35), (.93, .15), (1, 0), (None, 0)]):
            ring = []
            for index in range(count):
                angle = tau*index/count
                across = center+cos(angle)*(scale*radius if scale else 34)
                height = level+sin(angle)*(scale*radius*1.14 if scale else 24)
                eye = .92 if scale else .1
                white = (370, 830-(height-level)*7)
                uv = (168+144*scale*cos(angle), 832-144*scale*sin(angle)) if scale else white
                ring.append(self.head.point((across, height, lens(across, height)+lift), uv, {name: eye, 'head': 1-eye}))
            if previous is None:
                self.head.face(ring)
            elif scale:
                self.head.bridge(previous, ring)
            else:
                for index in range(count):
                    first, last = previous[index-1], previous[index]
                    self.head.face([first, last, ring[index], ring[index-1]])
                    self.head.corners[-4:-2] = [(370, 830-(self.head.points[vertex][1]-level)*7) for vertex in (first, last)]
            previous = ring
        back = self.head.point((center, level, 78), colour(0))
        for index in range(count):
            self.head.face([previous[index-1], previous[index], back], 0)
        for offset, rise, wide, tall, shade in [(-.35, .33, .216, .176, 4), (.47, -.37, .093, .097, 5)]:
            ring = []
            for unit in steps(7 if self.low else 14)[:-1]:
                across = center+radius*(offset+wide*cos(tau*unit))
                height = level+radius*(rise+tall*sin(tau*unit)+.035*cos(tau*unit))
                ring.append(self.head.point((across, height, lens(across, height)+1.16), colour(shade), {name: .92, 'head': .08}))
            self.head.face(ring)
            tip = self.head.point((center+radius*offset, level+radius*rise, lens(center+radius*offset, level+radius*rise)+.66),
                                  colour(shade), {name: .92, 'head': .08})
            for index in range(len(ring)):
                self.head.face([ring[index-1], ring[index], tip])

    def lines(self):
        side, key = self.side, self.key
        for direction in (1, -1):
            samples = []
            crease = []
            for unit in steps(9 if self.low else 17):
                position = -cos(unit*pi)
                across, height = self.lid(position, direction)
                thick = .16+sin(unit*pi)**.64*(2.18 if self.her else 1.91)*(.93+.4*position)
                if direction < 0:
                    thick = .13+.38*sin(unit*pi)**.55
                height += direction*.34*thick
                samples.append((across, height, self.surface(across, height)+1.23, side*.46*position, thick))
                if .12 < unit < .91:
                    fold = height+4.4+sin(unit*pi)*2
                    crease.append((across, fold, self.surface(across, fold)+1.1, 0, .08+.37*sin(unit*pi)**2))
            self.head.stroke(samples, 0 if direction == 1 else 1)
            if direction == 1:
                self.head.stroke(crease, 2)
        for start, length, rise in ([(.73, 10, 1.55), (.85, 12.5, 3.7), (.962, 8.75, 2)]
                                    if self.her and not self.low else [(.82, 10.4, 1.1)]):
            across, height = self.lid(start, 1)
            samples = []
            for unit in steps(3):
                lateral, level = across+side*length*unit, height+rise*unit**2-1.5*sin(pi*unit)
                samples.append((lateral, level, self.surface(lateral, level)+1.72, 0, 2.13*(1-unit)+.06))
            self.head.stroke(samples, 0)
        if not self.low and self.her:
            for position in (.56, .72):
                across, height = self.lid(position, -1)
                self.head.stroke([(across+side*unit*3.7, height-1.8*unit,
                                   self.surface(across+side*unit*3.7, height-1.8*unit)+1.15, 0, .08+.62*(1-unit))
                                  for unit in steps(2)], 1)
        brow = []
        for unit in steps(6 if self.low else 12):
            across = side*(17+53*unit)
            tilt = {'angry': 14, 'shy': -5, 'sad': -12}.get(key, 0)
            height = (31 if self.her else 25)+5.2*sin(pi*unit)-3*unit+tilt*(unit-.59)
            if not self.her:
                height += 2.1*(1-unit)-.85*sin(tau*unit)
            height += {'surprised': 9, 'smile': 3, 'angry': -5, 'shy': -2}.get(key, 0)
            height -= 3 if self.blink else 0
            thick = (.17+sin(pi*unit)**.54*(1.65 if self.her else 2.85))*(1.36-.94*unit)
            brow.append((across, height, self.surface(across, height)+2.08, 0, thick))
        self.brows.stroke(brow, 1)
        for index in range(3):
            samples = []
            for unit in steps(2):
                across = side*(45+index*6+unit*4.5)
                height = -31+unit*7+index*.4
                depth = self.surface(across, height)+(1.2 if self.key == 'shy' else -3.2)
                samples.append((across, height, depth, .08+.68*sin(pi*unit), 0))
            self.head.stroke(samples, 11)

    def ear(self):
        rings = [(.42, -7, 2), (1, -2, 3), (.85, 4, 3), (.59, 2, 2), (.44, .4, 15), (.21, 1, 12)]
        if self.low:
            rings = [rings[index] for index in (0, 1, 2, 4)]
        for index, (scale, offset, shade) in enumerate(rings):
            ring = []
            for unit in steps(9 if self.low else 16)[:-1]:
                level = sin(tau*unit)
                wide = scale*(14*cos(tau*unit)*(1+.19*level)+4*level)
                position = (self.side*(109+.7*wide+.714*offset), -12+scale*22*level, 7-.714*wide+.7*offset)
                ring.append(self.head.point(position, (820, 727) if index < 3 else colour(shade), ink=.72))
            if index:
                self.head.bridge(previous, ring, shade if index >= 3 else None)
            else:
                self.head.face(ring)
            previous = ring
        self.head.face(previous)
