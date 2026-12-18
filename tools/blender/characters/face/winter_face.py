"""Winter portraits in mm from the original rig eye pivot, glTF axes."""
from math import asin, cos, pi, radians, sin, sqrt, tan, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from face_form import KEYS, MOUTH, Part, Portrait, colour, mix, soft, steps


EXPRESSIONS = (*KEYS, 'laugh', 'pout')


class Design:
    def __init__(self, who):
        self.her = who == 'her'
        self.width = 241*(.73 if self.her else .74)
        self.eye = 8.835 if self.her else 15.2
        self.span = 45.6 if self.her else 44.2
        self.aperture = 21.1 if self.her else 17.5
        self.center = 39.5 if self.her else 40.2
        self.tilt = tan(radians(4.8 if self.her else 3.1))*self.span/2
        self.iris_height = self.aperture*.98
        self.iris_width = self.iris_height*.97
        self.nose = -60 if self.her else -58
        self.mouth = -75 if self.her else -73.5
        self.lip_span = 42 if self.her else 41
        self.lower_lip = 4.6 if self.her else 3.4
        self.rest_curl = 2.35 if self.her else 1.18

    def arch(self, position, direction):
        """Shared by the mesh and its unwarped iris projection. Position runs from duct to temple."""
        curve = 1-position**2
        if direction > 0:
            if not self.her:
                return curve**.64*(.44+.033*position)
            return curve**.70*(.56+.042*position)
        if not self.her:
            return curve**.96*(-.56+.092*position)
        return curve**.79*(-.44+.10*position)


class WinterFace(Portrait, Design):
    def __init__(self, who, low, key='rest'):
        Design.__init__(self, who)
        self.low, self.key = low, key
        self.head, self.overlay = Part(), Part()
        self.fringe_ink = set()
        poses = {
            'rest': (self.lip_span/2, .016, self.rest_curl, 0),
            'smile': (23, .016, 4.95, .34), 'laugh': (24, 14, 5.2, .65),
            'pout': (12, 1.65, -1.1, .55), 'A': (15, 15, 1, 0),
            'I': (22, 5.2, 1.2, 0), 'shy': (17, .016, 3.3, .6),
            'sad': (17, .36, -3.4, 0), 'U': (10, 7, 0, .5),
            'O': (10, 15, 0, 0), 'surprised': (8.4, 10.5, 0, .32),
        }
        self.half_lip, self.opening, self.curl, self.raise_lip = poses.get(key, MOUTH.get(key, poses['rest']))
        self.lower = max(0, self.opening-3)*.20
        self.cranium()
        self.lips()
        for side in (-1, 1):
            self.side = side
            self.blink = key == ('blinkLeft' if side > 0 else 'blinkRight') or (key == 'wink' and side > 0) or key == 'laugh'
            self.socket()
            self.insert()
            self.lines()
        self.skin_uv()
        self.ear_start = len(self.head.points)
        for side in (-1, 1):
            self.side = side
            self.ear()

    def ear(self):
        """Tilted helix, pinched tragus and an inset concha, including a soft lobe."""
        spans = [(.57, -10), (1, -2), (.89, 3.4), (.70, 1.4), (.54, 2.2), (.34, -1.6)]
        if self.low:
            spans = [spans[index] for index in (0, 1, 2, 5)]
        for index, (size, offset) in enumerate(spans):
            ring = []
            for unit in steps(8 if self.low else 16)[:-1]:
                lateral, level = cos(tau*unit), sin(tau*unit)
                north = level*size
                east = size*lateral*(1+.19*level)
                tragus = soft((level+.09)/.27)*max(0, -lateral)
                width = east*(12.8 if self.her else 14)+3*level*size+3.7*tragus
                reach = offset+2.1*tragus+1.75*soft((level+.72)/.24)
                across = self.width/2+(.47*width+.88*reach)+(.45 if self.her else -2.2)
                height = self.eye-(22 if self.her else 27)+north*(19.36 if self.her else 22.44)
                depth = (13 if self.her else 36)-.88*width+.47*reach
                uv = 924+47*east, 696-38*north
                ring.append(self.head.point((self.side*across, height, depth), uv, ink=.45))
            if index:
                self.head.bridge(previous, ring)
            else:
                self.head.face(ring)
            previous = ring
        self.head.face(previous)

    def cage(self):
        """The chin turns under the jaw, with the nadir at the rig's chin landmark."""
        self.chin = {
            -96: (-98.4, 80), -95: (-99.6, 84), -94: (-100, 88), -93: (-99.7, 91),
            -91: (-98.4, 95), -90: (-97, 97.2), -88: (-94.3, 100), -86: (-91.2, 102),
        }
        if self.low:
            angles = [0, .074, .153, .30, .49, .68, .92, 1.125, 1.35]
            levels = [-96, -94, -91, -88, -86, -76, -66, -62, -60 if self.her else -58, -53, -43, -29,
                      -15, 12, 43, 76, 112, 136, 145]
            inside, outside, lip, rear = 2, 6, 5, 3
        else:
            angles = [0, .044, .088, .14, .21, .30, .43, .56, .713, .92, 1.06, 1.21, 1.39]
            levels = [-96, -95, -94, -93, -91, -90, -88, -86, -83, -76, -70, -66, -64, -62, -60,
                      -58, -55, -44, -34, -24, -15, -6, 3, 12, 22, 32, 43,
                      54, 76, 103, 126, 145]
            inside, outside, lip, rear = 3, 9, 8, 4
        count = len(angles)
        angles.extend(pi/2+pi/2*unit for unit in steps(rear))
        self.ring_size = 2*(len(angles)-1)
        self.chin_rows = levels[:levels.index(-86)+1]
        patches = [(-lip, lip, -86, -76, -66), (inside, outside, -15, 12, 43),
                   (-outside, -inside, -15, 12, 43)]
        return angles, count, levels, patches

    def dimensions(self, height):
        if height > 45:
            dome = sqrt(max(.003, 1-((height-45)/100)**2))
            return (self.width/2-.8)*dome, 0, 110*dome, -111*dome
        jaw = max(0, -height-5)/91
        width = self.width/2-(45 if self.her else 42)*jaw**(1.51 if self.her else 1.68)
        width -= .0004*max(0, height)**2
        front = 110-2*soft((height-self.eye)/22)-10*jaw**4
        front += 1.2*soft((height-self.mouth)/9)-1.8*soft((height+84)/5)
        return width, 27*jaw**2, front, -111+62*jaw**1.7

    def surface(self, across, height):
        width, center, front, _ = self.dimensions(height)
        plane = center+(front-center)*max(0, 1-(across/width)**2)**.35
        east = abs(across)
        ridge = height-self.nose
        root = height-self.eye
        base = max(0, min(1, (ridge+8)/8))
        bridge = max(0, 12.4-.132*ridge-.000022*max(0, ridge)**3)*soft(across/(6.7+.143*max(0, ridge)))
        tip = 3.3*soft(across/4.6)*soft(ridge/4.7)
        nose = (bridge+tip)*base**2*(3-2*base)*(1 if self.her else 1.11)
        brow = (1.2 if self.her else 2)*soft((east-31)/27)*soft((root-18)/12)
        orbit = -1.45*soft((east-self.center)/23)*soft(root/14)
        lift = {'smile': 1.7, 'shy': 1.1, 'laugh': 2.6}.get(self.key, 0)
        cheek = (1.5+lift)*soft((east-49)/24)*soft((root+24+lift)/20)
        return plane+nose+brow+orbit+cheek

    def cranium(self):
        super().cranium()
        ring = self.ring_size
        self.neck_start = len(self.head.points)-3*ring
        for index, (across, height, depth) in enumerate(self.head.points[:self.neck_start]):
            if depth > 78 and abs(across) > 9 and -90 <= height < -60:
                weight = soft((abs(across)-25)/14)*soft((height+70)/11)
                height += max(0, self.curl+self.raise_lip-1)*weight
                depth = self.surface(across, height)
            course = index//ring
            if course < len(self.chin_rows):
                row = self.chin_rows[course]
                level, reach = self.chin[row]
                width, center, front, _ = self.dimensions(row)
                forward = max(0, (depth-center)/(front-center))
                radius = 17 if self.her else 15
                lift = (sqrt(across**2+radius**2)-radius)*(.88 if self.her else .76)
                weight = min(1, (-row-80)/12)
                height += forward**.75*(level-row)+.64*weight*forward*lift
                depth += (reach-front)*forward**1.35
            self.head.points[index] = across, height, depth
            outline = .68 if height < -25 else .59
            if index < ring:
                outline *= min(1, max(0, (depth-45)/25))
            if depth > 63 and -84 <= height <= self.eye+20:
                outline *= max(0, min(1, (abs(across)-12)/24))
            self.head.ink[index] = outline
        self.fair_jaw()
        self.neck_end = len(self.head.points)
        taper = (.71, .69, .87) if self.her else (.81, .81, .94)
        for index in range(self.neck_start, self.neck_end):
            course = (index-self.neck_start)//ring
            across, height, depth = self.head.points[index]
            if not course:
                height += 10*max(0, depth/46)-self.lower*.48
            self.head.points[index] = across*taper[course], height, depth
            self.head.ink[index] = .5 if course else 0

    def fair_jaw(self):
        """Relax the mandibular angle before inserting the lips and eyelids."""
        neighbours = {}
        for face in self.head.faces:
            for index, vertex in enumerate(face):
                neighbours.setdefault(vertex, set()).update((face[index-1], face[(index+1) % len(face)]))
        weights = {}
        for index, (across, height, depth) in enumerate(self.head.points[:self.neck_start]):
            if abs(across) > 22 and -94 < height < -1 and depth > -22:
                weights[index] = .54*min(1., (abs(across)-22)/13, -height/22, (height+94)/11)
        for _ in range(3):
            source = self.head.points.copy()
            for index, weight in weights.items():
                local = [source[other] for other in neighbours[index] if other < self.neck_start]
                centroid = (sum(axis)/len(local) for axis in zip(*local))
                self.head.points[index] = tuple(mix(value, target, weight) for value, target in zip(source[index], centroid))

    def skin_uv(self):
        """One continuous projection across grid, cheek and recessed support rings."""
        cursor = 0
        for face in self.head.faces:
            rear = self.head.corners[cursor][0] == 840 and max(face) < self.neck_start
            if rear:
                side = 1 if sum(self.head.points[index][0] for index in face) > 0 else -1
            for index in face:
                if self.head.corners[cursor] == (832, 900):
                    self.head.corners[cursor] = 832, 795
                elif self.neck_start <= index < self.neck_end:
                    across, height, depth = self.head.points[index]
                    self.head.corners[cursor] = 832+3.45*across, 784+2*(-height-80)
                elif rear or self.head.corners[cursor][1] < 648:
                    across, height, depth = self.head.points[index]
                    east = 303*asin(max(-1, min(1, 2*across/self.width)))
                    if rear and depth < 0:
                        east = side*(476+31*min(1, abs(depth)/76))
                    self.head.corners[cursor] = 512+east, 381-2.4*height
                cursor += 1

    def lip(self, position, direction):
        round_lip = self.key in ('O', 'U', 'surprised', 'pout')
        wave = max(0, 1-position**2)**(.54 if round_lip else .8)
        height = self.mouth+self.raise_lip+self.curl*position**2
        height += self.opening*(.32 if direction > 0 else -.68)*wave
        cupid = (.17 if self.her else .09)*soft((abs(position)-.32)/.21)-.07*soft(position/.19)
        height += cupid*(1-.25*self.lower*wave)
        if self.key == 'shy':
            height += .65*sin(position*pi*1.6)
        if self.key == 'pout':
            height += 1.8*sin(abs(position)*pi)
        return self.half_lip*position, height

    def lips(self):
        border = self.rims[0]
        previous = border
        for band in ([1, .74, .37, 0, -1] if not self.low else [.86, .38, 0, -1]):
            ring = []
            for index in range(len(border)):
                angle = tau*index/len(border)
                position = -cos(angle)
                upper = index <= len(border)//2
                direction = 1 if upper else -1
                across, height = self.lip(position, direction)
                roll = abs(sin(angle))
                width = 2.7+.4*soft((abs(position)-.32)/.24) if upper else self.lower_lip*(1-.1*self.lower)
                width *= (1 if self.her else .79)*roll**.86
                if band >= 0:
                    across += .34*position*band
                    if index in (0, len(border)//2):
                        inner = position*cos(tau/len(border))
                        adjacent = (self.lip(inner, 1)[1]+self.lip(inner, -1)[1])/2
                        height += (height-adjacent)*.34*band/(self.half_lip*(1-abs(inner)))
                    else:
                        height += self.curl*((across/self.half_lip)**2-position**2)
                    height += direction*width*band
                    thrust = 1.7 if self.key in ('U', 'O', 'pout') else 0
                    fullness = .98 if self.her else .7
                    volume = ((1.16 if upper else fullness)+thrust)*(1 if self.her else .77)
                    depth = volume*(1-.85*band**2+.47*sin(pi*band))*roll-.86*position**4
                else:
                    across += 4*position
                    height += 4*sin(angle)
                    depth = -8
                weight = 0 if upper else .22*roll
                point = across, height, self.surface(across, height)+depth
                ring.append(self.head.point(point, (512, 500), {'jaw': weight, 'head': 1-weight}))
            self.head.bridge(previous, ring, 6 if band < 0 else None)
            previous = ring
        center = self.head.point((0, self.mouth, 88), colour(6))
        for index in range(len(previous)):
            self.head.face([previous[index-1], previous[index], center], 6)
        for direction, shade in [(1, 8), (-1, 7)]:
            samples = []
            for unit in steps(4 if self.low else 9):
                position = 1.89*(unit-.5)
                across, height = self.lip(position, direction)
                reveal = max(0, self.opening-3)*(1-position**2)
                size = min(2.25, reveal*.17) if direction > 0 else reveal*.38
                level = height+direction*(.82-.86*size)
                samples.append((across, level, self.surface(across, level)-3.6-position**2, 0, .16+.79*size))
            self.head.stroke(samples, shade)

    def lid(self, position, direction):
        edge = self.eye+self.tilt*position
        if self.blink:
            wave = (1-position**2)**.76
            happy = self.key in ('wink', 'laugh')
            height = edge-(3.2 if happy else 1.6)+wave*((6 if happy else -.23*self.aperture)+.14*direction)
        else:
            arc = self.arch(position, direction)*self.aperture
            arc *= {'shy': .79, 'sad': .91, 'surprised': 1.42, 'angry': .74, 'pout': .87}.get(self.key, 1.)
            edge += {'angry': 4.7, 'sad': -2.9, 'smile': .4, 'pout': 1.8}.get(self.key, 0)*position
            height = edge+arc+{'smile': 1.1, 'shy': -2, 'pout': -.8}.get(self.key, 0)
        return self.side*(self.center+position*self.span/2), height

    def socket(self):
        """Place the support loop under the animated lid, reusing the cheek rim on LOD1."""
        start = len(self.head.points)
        super().socket()
        border = self.rims[self.side]
        rise = {'smile': 1.5, 'laugh': 1.9, 'shy': .7}.get(self.key, 0)
        for index in range(len(border)//2+1, len(border)):
            angle = tau*index/len(border)
            position = -cos(angle)
            vertex = border[index] if self.low else start+index
            across, height, depth = self.head.points[vertex]
            east, level = self.lid(position, -1)
            taper = sin(angle)**2
            east += self.side*position*2.5
            level -= 3.6-rise
            ridge = self.surface(east, level)+(.35 if self.her else .2)+rise
            self.head.points[vertex] = mix(across, east, taper), mix(height, level, taper), mix(depth, ridge, taper)

    def insert(self):
        """Curved, closed patch cropped to the animated lids even for a depth-free pass."""
        eye = self.overlay
        joint = 'leftEye' if self.side > 0 else 'rightEye'
        columns, rows = (10, 3) if self.low else (18, 6)
        grid = []
        for column in range(columns+1):
            position = -cos(pi*column/columns)*.999
            across, upper = self.lid(position, 1)
            _, lower = self.lid(position, -1)
            stripe = []
            for unit in steps(rows):
                height = mix(lower, upper, unit)
                curve = (1-position**2)*sin(pi*unit)
                depth = self.surface(across, height)-.58+1.07*curve
                move = min(.82, 1.24*curve) if not self.blink else 0
                uv = 208+position*190, 834-(unit-.5)*284
                stripe.append(eye.point((across, height, depth), uv, {joint: move, 'head': 1-move}))
            if column:
                for row in range(rows):
                    eye.face([grid[-1][row], stripe[row], stripe[row+1], grid[-1][row+1]])
            grid.append(stripe)
        rim = ([stripe[0] for stripe in grid]+grid[-1][1:]+
               [stripe[-1] for stripe in grid[-2::-1]]+grid[0][-2:0:-1])
        back = eye.point((self.center*self.side, self.eye, 80), colour(0))
        for index, vertex in enumerate(rim):
            eye.face([rim[index-1], vertex, back], 0)
        for offset, rise, radius, shade in [(-.19, .684, .129 if self.her else .117, 4), (.184, .346, .067, 5)]:
            position = offset*2*self.iris_width/self.span*self.side
            across, upper = self.lid(position, 1)
            _, lower = self.lid(position, -1)
            height = mix(lower, upper, rise)
            depth = self.surface(across, height)+(1.57 if not self.blink else -1.4)
            size = self.iris_width*radius if not self.blink else .035
            move = .8 if not self.blink else 0
            ring = []
            facets = (6 if self.low else 10) if shade == 4 else (4 if self.low else 6)
            for unit in steps(facets)[:-1]:
                east, north = cos(unit*tau), sin(unit*tau)
                wide, tall = (1, .94) if shade == 4 else (1.13, .87)
                point = across+east*wide*size, height+size*(tall*north+.17*east), depth-.4*self.side*east*size
                ring.append(eye.point(point, colour(shade), {joint: move, 'head': 1-move}))
            eye.face(ring)
            tip = eye.point((across, height, depth-.34), colour(shade), {joint: move, 'head': 1-move})
            for index in range(len(ring)):
                eye.face([ring[index-1], ring[index], tip])

    def line_ink(self, samples, shade):
        start = len(self.overlay.points)
        self.overlay.stroke(samples, shade, pointed=len(samples) > 4)
        self.fringe_ink.update(range(start, len(self.overlay.points)))

    def lines(self):
        side, key = self.side, self.key
        upper, crease, lower = [], [], []
        for unit in steps(9 if self.low else 19):
            position = -cos(pi*unit)
            across, height = self.lid(position, 1)
            thickness = .08+sin(pi*unit)**.69*(2.08 if self.her else 1.77)*(1+.64*position)
            height += .54*thickness
            upper.append((across, height, self.surface(across, height)+.98, side*position*.42, thickness))
            if .14 <= unit <= .86:
                fold = height+(3.7 if self.her else 2.55)+1.4*sin(pi*unit)
                width = .075+(.8 if self.her else .61)*sin(pi*unit)**1.5
                crease.append((across, fold, self.surface(across, fold)+.94, 0, width))
        self.line_ink(upper, 0)
        self.overlay.stroke(crease, 2, pointed=True)
        for unit in steps(4 if self.low else 7):
            start = -.69 if self.her else -.78
            position = start+(1-start)*sin(unit*pi/2)
            across, height = self.lid(position, -1)
            if not self.her and not self.blink:
                height -= .21*sin(pi*unit)
            lower.append((across, height, self.surface(across, height)+1, side*position*.16, .05+.38*sin(pi*unit)))
        self.overlay.stroke(lower, 1, pointed=True)
        wings = ([(.18, 2.4, 3.8), (.39, 3.5, 4.3), (.57, 4.5, 4.1), (.71, 5.6, 3.9),
                  (.82, 6.4, 3.6), (.92, 6.9, 3.4)] if self.her else [(.86, 5.8, 1.25)])
        for start, length, rise in wings[-2:] if self.low else wings:
            across, height = self.lid(start, 1)
            samples = []
            for unit in steps(2 if self.low else 3):
                east, level = across+side*length*unit, height+rise*unit**2+(1.8 if self.her else .6)*unit
                width = (.64 if start < .7 else 1.25)*(1-unit)+.036
                samples.append((east, level, self.surface(east, level)+1.35+unit*2, -side*width*.4, width))
            self.line_ink(samples, 0)
        brow = []
        for unit in steps(5 if self.low else 12):
            across = side*(self.center+(self.span+9)*(unit-.49))
            tilt = {'angry': 13, 'shy': -6, 'sad': -12, 'pout': 8}.get(key, 0)
            level = self.eye+(23.8 if self.her else 20.3)+tilt*(unit-.59)
            level += (4.8 if self.her else 1.75)*sin(pi*unit*.87)-2.6*unit**5
            level += {'surprised': 7, 'smile': 2, 'angry': -3, 'shy': -1.7, 'laugh': 4}.get(key, 0)
            level -= 2 if self.blink else 0
            thick = (.10+sin(pi*unit)**.55*(1.49 if self.her else 2.26))*(1.45-unit**1.8)
            brow.append((across, level, self.surface(across, level)+1.4, 0, thick))
        self.line_ink(brow, 1)
        if not self.low:
            for index in (0, 1, 2):
                start, base, *_ = brow[index]
                samples = []
                for unit in steps(2):
                    across = start+side*(unit*2.75-1.05)
                    height = base-1.5+unit*(3+index*.68)
                    samples.append((across, height, self.surface(across, height)+1.52, .28-.25*unit, 0))
                self.line_ink(samples, 1)
