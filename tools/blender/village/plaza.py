"""Walkable four-way court. Masons' bands, eight snowdrifts and interrupted parapets."""
from math import sin, cos, pi, tau
from craft import Piece, paint, STONE, SLATE, BRASS, GOLD, SNOW, PAVING


def annulus(piece, inner, outer, low, high, material, count):
    piece.lathe((0, 0, 0), [(low, outer), (high, outer), (high, inner), (low, inner)],
                material, count, caps=False, smooth=False)


def build():
    piece = Piece('plaza')
    piece.lathe((0, 0, 0), [(0, 14), (.032, 14)], PAVING, 160, smooth=False)
    annulus(piece, 3.315, 3.821, .012, .166, SLATE, 112)
    annulus(piece, 3.35, 3.426, .152, .204, BRASS, 112)
    annulus(piece, 3.733, 3.797, .158, .197, BRASS, 112)
    annulus(piece, 4.197, 4.277, .02, .039, STONE, 112)
    annulus(piece, 10.828, 11.174, .016, .046, SLATE, 144)
    annulus(piece, 10.97, 11.035, .038, .054, BRASS, 144)
    annulus(piece, 13.462, 14, .006, .062, STONE, 160)
    for index in range(56):
        with piece.at((0, 0, 0), index*tau/56):
            piece.box((0, -3.576, .175), (.364, .244, .034), SNOW if index%7 else GOLD)
    for index in range(8):
        angle = pi/8 + index*pi/4
        with piece.at((0, 0, 0), angle):
            for start, tip, spread in ((4.29, 6.858, .415), (10.817, 9.88, .297)):
                wing = start+.223*(tip-start)
                points = [(0, -tip, .044), (spread, -wing, .044), (0, -start, .044), (-spread, -wing, .044)]
                if tip < start:
                    points.reverse()
                piece.face(points, paint('a0aabd', 'ashlar'))
                piece.wire(points+[points[0]], .024, BRASS, 4)
            for section in range(-4, 5):
                with piece.at((0, 0, 0), section*.057):
                    for level in range(3):
                        piece.box((0, -13.272, .132+level*.174), (.747, .478, .17), SLATE if level == 0 else STONE)
                    piece.box((0, -13.272, .61), (.767, .605, .165), SLATE)
                    piece.box((0, -13.252, .717), (.761, .653, .115), SNOW)
                    if abs(section) == 4:
                        piece.box((0, -13.27, .462), (.643, .71, .87), STONE)
                        piece.box((0, -13.27, .94), (.743, .78, .1), SLATE)
                        piece.lathe((0, -13.27, .986), [(0, .399), (.11, .326), (.176, .085)], SNOW, 8)
                piece.anchor(f'wall_{index}_{section+4}', (13.272*sin(section*.057), -13.272*cos(section*.057), .778))
            rows = []
            phase = piece.random.uniform(0, tau)
            for step in range(49):
                fraction = step/48
                spread = (fraction-.5)*.69
                weight = sin(pi*fraction)**.61
                span = 1.33+.362*cos(16*fraction+phase)+.092*cos(33*fraction+phase)
                height = weight*(.253+.051*cos(19*fraction+phase)+piece.random.uniform(-.01, .01))
                rows.append([(distance*sin(spread), -distance*cos(spread), high) for distance, high in
                             ((13.31-span*weight, .021), (13.34-span*weight*.86, .026+height*.29),
                              (13.34-span*weight*.48, .024+height*.84), (13.39, .027+height),
                              (13.39+.361*weight, .027+height*.547), (13.41+.519*weight, .024))])
            piece.loft(rows, SNOW, caps=False, smooth=True, closed=False)
    yield piece
