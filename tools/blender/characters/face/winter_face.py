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
        self.eye = 145-241*(.565 if self.her else .535)
        self.span = self.width*(.244 if self.her else .255)
        self.aperture = self.span*(.297 if self.her else .324)
        self.center = self.width*(.226 if self.her else .25)
        self.tilt = tan(radians(-2.6 if self.her else .9))*self.span/2
        self.iris_width = self.span*(.609 if self.her else .454)
        self.iris_height = self.span*(.532 if self.her else .464)
        self.nose = -41 if self.her else -18.5
        self.mouth = -65 if self.her else -51
        self.lip_span = self.width*(.228 if self.her else .16)

    def arch(self, position, direction):
        """Shared by the mesh and its unwarped iris projection. Position runs from duct to temple."""
        curve = 1-position**2
        if direction > 0:
            return curve**(.68 if self.her else .47)*(.52+.098*position*curve**.32)
        return curve**(.78 if self.her else .61)*(-.48+.059*position*curve**.32)


class WinterFace(Portrait, Design):
    def __init__(self, who, low, key='rest'):
        Design.__init__(self, who)
        self.low, self.key = low, key
        self.head, self.overlay = Part(), Part()
        self.fringe_ink = set()
        poses = {
            'rest': (self.lip_span/2, 1.36 if self.her else 1.12, 1.26 if self.her else -1.67, 0),
            'smile': (20.5, 11.5, 5, 1), 'laugh': (23, 20, 5.8, 1.6),
            'pout': (10, 2.45, -1.1, .55), 'A': (15.7, 19.8, 1, 0),
            'I': (22, 5.8, 1.2, 0), 'shy': (12, 1.65, 2.5, .8),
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
            start = len(self.head.points)
            self.ear()
            for index in range(start, len(self.head.points)):
                across, height, depth = self.head.points[index]
                wide = (side*across-109)*(.87 if self.her else 1.09)
                across = self.width/2+wide+(-6.5 if self.her else 2.8)
                height = self.eye-(22 if self.her else 27)+(height+12)*(.88 if self.her else 1.02)
                self.head.points[index] = side*across, height, depth+(-4 if self.her else 24)
                self.head.ink[index] = .45

    def dimensions(self, height):
        if height > 45:
            dome = sqrt(max(.003, 1-((height-45)/100)**2))
            return (self.width/2-.8)*dome, 0, 110*dome, -111*dome
        jaw = max(0, -height-5)/91
        width = self.width/2-(51 if self.her else 46)*jaw**(1.47 if self.her else 1.90)
        width -= .0004*max(0, height)**2
        front = 110-3.3*soft((height-self.eye)/21)-16*jaw**4
        front += 1.2*soft((height-self.mouth)/7)-1.4*soft((height-self.nose+10)/6)
        return width, 27*jaw**2, front, -111+62*jaw**1.7

    def surface(self, across, height):
        width, center, front, _ = self.dimensions(height)
        plane = center+(front-center)*max(0, 1-(across/width)**2)**(.38 if self.her else .345)
        ridge = height-self.nose
        bridge = soft(across/8.5)*(4.8*soft((ridge-11)/18)+7.1*soft(ridge/6.5))
        cheek = soft((abs(across)-40)/26)*soft((height+14)/17)
        if self.her:
            plane += .88*soft(across/13)*soft((height-self.mouth+2)/6)
        return plane+bridge*(1 if self.her else 1.08)+cheek*(.95 if self.her else .61)

    def cranium(self):
        super().cranium()
        ring = 24 if self.low else 38
        self.neck_start = len(self.head.points)-3*ring
        for index, (across, height, depth) in enumerate(self.head.points[:self.neck_start]):
            if -26 < height < 78 and depth > 0:
                shift = self.eye*min(1, (height+26)/26, (78-height)/48)*min(1, depth/44)
                height += shift
                depth = self.surface(across, height)
            if index < ring*(3 if self.low else 4) and depth > 25:
                radius = 8 if self.her else 4.5
                lift = (sqrt(across**2+radius**2)-radius)*(.81 if self.her else .62)
                course = index//ring
                floor = -100-self.lower+lift
                if course:
                    height -= (4.15 if course == 1 else 1.25)*soft(across/23)
                    floor += course*.25
                    floor = (height+floor+sqrt((height-floor)**2+2.25))/2
                else:
                    depth -= 5.8*max(0, (depth-50)/43)**2
                height = mix(height, floor, min(1, (depth-25)/17))
            self.head.points[index] = across, height, depth
            outline = .68 if height < -25 else .59
            if index < ring:
                outline *= min(1, max(0, (depth-45)/25))
            if depth > 63 and -73 <= height <= self.eye+20:
                outline *= max(0, min(1, (abs(across)-12)/24))
            self.head.ink[index] = outline
        self.neck_end = len(self.head.points)
        taper = (.80, .78, .91) if self.her else (.98, .98, 1.04)
        for index in range(self.neck_start, self.neck_end):
            course = (index-self.neck_start)//ring
            across, height, depth = self.head.points[index]
            if not course:
                height += 10*max(0, depth/46)-self.lower*.48
            self.head.points[index] = across*taper[course], height, depth
            self.head.ink[index] = .5 if course else 0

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
        if self.her:
            height += .88*soft((abs(position)-.46)/.31)-.32*soft(position/.22)
        elif self.key == 'rest':
            height -= .40*direction*soft(position/.18)
        if self.key == 'shy':
            height += .65*sin(position*pi*1.6)
        if self.key == 'pout':
            height += 1.8*sin(abs(position)*pi)
        return self.half_lip*position, height

    def lips(self):
        self.recess(0, self.lip, 10)
        for direction, shade in [(1, 8), (-1, 7)]:
            samples = []
            for unit in steps(6 if self.low else 12):
                position = 1.89*(unit-.5)
                across, height = self.lip(position, direction)
                reveal = max(0, self.opening-3)*(1-position**2)
                size = min(2.25, reveal*.17) if direction > 0 else reveal*.38
                level = height+direction*(.65-.55*size)
                samples.append((across, level, self.surface(across, level)-3.6-position**2, 0, .16+.59*size))
            self.head.stroke(samples, shade)
        if self.her:
            level = self.lip(0, -1)[1]-3.25
            self.head.stroke([(offset, level+.65*unit**2, self.surface(offset, level)+.94, 0, .04+.46*sin(pi*unit))
                              for unit in steps(4) for offset in [-5.8+7.9*unit]], 9)
        else:
            samples = []
            for unit in steps(5):
                across, height = -.24+1.2*unit, self.nose-1.7-unit*5.2
                samples.append((across, height, self.surface(across, height)+.52, .03+.39*sin(pi*unit), 0))
            self.head.stroke(samples, 12)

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

    def insert(self):
        """Curved, closed patch cropped to the animated lids even for a depth-free pass."""
        eye = self.overlay
        joint = 'leftEye' if self.side > 0 else 'rightEye'
        columns, rows = (10, 4) if self.low else (22, 6)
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
        for offset, rise, radius, shade in [(-.173, .666, .044 if self.her else .032, 4), (.175, .24, .022, 5)]:
            position = offset*2*self.iris_width/self.span*self.side
            across, upper = self.lid(position, 1)
            _, lower = self.lid(position, -1)
            height = mix(lower, upper, rise)
            depth = self.surface(across, height)+(1.14 if not self.blink else -1.4)
            size = self.iris_width*radius if not self.blink else .035
            move = .8 if not self.blink else 0
            ring = []
            for unit in steps(8 if self.low else 14)[:-1]:
                east, north = cos(unit*tau), sin(unit*tau)
                wide, tall = (1, .94) if shade == 4 else (1.62, .56)
                point = across+east*wide*size, height+size*(tall*north+.17*east), depth-.4*self.side*east*size
                ring.append(eye.point(point, colour(shade), {joint: move, 'head': 1-move}))
            eye.face(ring)
            tip = eye.point((across, height, depth-.34), colour(shade), {joint: move, 'head': 1-move})
            for index in range(len(ring)):
                eye.face([ring[index-1], ring[index], tip])

    def line_ink(self, samples, shade):
        start = len(self.overlay.points)
        self.overlay.stroke(samples, shade)
        self.fringe_ink.update(range(start, len(self.overlay.points)))

    def lines(self):
        side, key = self.side, self.key
        upper, crease, lower = [], [], []
        for unit in steps(9 if self.low else 19):
            position = -cos(pi*unit)
            across, height = self.lid(position, 1)
            thickness = .10+sin(pi*unit)**.63*(2.28 if self.her else 2.05)*(1+.45*position)
            height += .54*thickness
            upper.append((across, height, self.surface(across, height)+.98, side*position*.42, thickness))
            if .14 <= unit <= .86:
                fold = height+(3.8 if self.her else 4.8)+1.15*sin(pi*unit)
                width = .04+(.24 if self.her else .36)*sin(pi*unit)**2
                crease.append((across, fold, self.surface(across, fold)+.94, 0, width))
        self.line_ink(upper, 0)
        self.overlay.stroke(crease, 2)
        for unit in steps(4 if self.low else 7):
            start = -.28 if self.her else -.78
            position = start+(1-start)*sin(unit*pi/2)
            across, height = self.lid(position, -1)
            if not self.her and not self.blink:
                height -= .21*sin(pi*unit)
            lower.append((across, height, self.surface(across, height)+1, side*position*.16, .06+.46*sin(pi*unit)))
        self.overlay.stroke(lower, 1)
        wings = ([(.71, 8.1, 1.63), (.82, 9.1, .51), (.92, 6.5, -.27)]
                 if self.her else [(.87, 6.1, -1.65)])
        for start, length, rise in wings[1 if self.low and self.her else 0:]:
            across, height = self.lid(start, 1)
            samples = []
            for unit in steps(2 if self.low else 3):
                east, level = across+side*length*unit, height+rise*unit**2-1.1*sin(pi*unit)
                samples.append((east, level, self.surface(east, level)+1.35, 0, (1.83 if self.her else 1.42)*(1-unit)+.055))
            self.line_ink(samples, 0)
        brow = []
        for unit in steps(6 if self.low else 12):
            across = side*(self.center+self.span*(unit-.54))
            tilt = {'angry': 13, 'shy': -6, 'sad': -12, 'pout': 8}.get(key, 0)
            level = self.eye+(18.8 if self.her else 29)+tilt*(unit-.59)
            level += 3.75*sin(pi*unit)-2.2*unit if self.her else 1.13*sin(pi*unit)+.86*unit
            level += {'surprised': 7, 'smile': 2, 'angry': -3, 'shy': -1.7, 'laugh': 4}.get(key, 0)
            level -= 2 if self.blink else 0
            thick = (.10+sin(pi*unit)**.52*(1.44 if self.her else .92))*(1.44-unit)
            brow.append((across, level, self.surface(across, level)+1.4, 0, thick))
        self.line_ink(brow, 1)
        for index in range(3):
            samples = []
            for unit in steps(2):
                across = side*(41+index*5+unit*3.8)
                height = self.eye-23+unit*4.6+index*.45
                depth = self.surface(across, height)+(1.23 if key == 'shy' else -3.2)
                samples.append((across, height, depth, .055+.56*sin(pi*unit), 0))
            self.head.stroke(samples, 11)
