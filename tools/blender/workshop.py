"""Turned, folded and bent parts for the Christmas miniatures."""
from math import cos, pi, sin, tau

from mathutils import Matrix, Vector

from model import UP, rect, tint

GOLD = (.99, .54, .12)
CREAM = (1., .83, .5)
SCARLET = (.66, .012, .023)
JADE = (.009, .19, .126)
INK = (.011, .016, .033)


def pose(center, angle=0., axis='Z'):
    return Matrix.Translation(center) @ Matrix.Rotation(angle, 4, axis)


def lathe(batch, center, profile, color, sides=16, axis='Z', uv=None, closed=False):
    """Profile of (height, radius) or (height, x radius, y radius), from bottom to top."""
    turn = {'Z': Matrix.Identity(3), 'X': Matrix.Rotation(pi/2, 3, 'Y'),
            'Y': Matrix.Rotation(-pi/2, 3, 'X')}[axis]
    angles = [tau * step / sides for step in range(sides)]
    rings = [[batch.point(Vector(center) + turn @ Vector((row[1]*cos(angle), row[-1]*sin(angle), row[0])))
              for angle in angles] for row in profile]
    if closed:
        rings.append(rings[0])
    else:
        batch.face(rings[0][::-1], color)
        batch.face(rings[-1], color)
    for level, (below, above) in enumerate(zip(rings, rings[1:])):
        for index in range(sides):
            nxt = (index + 1) % sides
            patch = None
            if uv:
                left, bottom, right, top = uv
                width, height = (right-left)/sides, (top-bottom)/(len(rings)-1)
                patch = rect(left+width*index, bottom+height*level, left+width*(index+1), bottom+height*(level+1))
            batch.face([below[index], below[nxt], above[nxt], above[index]], color, patch, True)


def oval(batch, center, radii, color, sides=10, rows=6, uv=None):
    width, depth, height = radii
    arcs = [pi * ((step+.5) / rows - .5) for step in range(rows)]
    lathe(batch, center, [(height*sin(arc), width*cos(arc), depth*cos(arc)) for arc in arcs], color, sides, uv=uv)


def cord(batch, path, radius, color, sides=6):
    """Parallel transport along the centreline, shared rings at bends."""
    path = list(map(Vector, path))
    rings = []
    normal = UP
    for index, point in enumerate(path):
        tangent = (path[min(index+1, len(path)-1)] - path[max(index-1, 0)]).normalized()
        if abs(tangent.dot(normal)) > .99:
            normal = Vector((1, 0, 0)) if abs(tangent.x) < .8 else Vector((0, 1, 0))
        across = tangent.cross(normal).normalized()
        normal = across.cross(tangent)
        size = radius[index] if isinstance(radius, list) else radius
        rings.append([batch.point(point + size * (normal*cos(tau*step/sides) + across*sin(tau*step/sides)))
                      for step in range(sides)])
    batch.face(rings[0][::-1], color)
    batch.face(rings[-1], color)
    for first, last in zip(rings, rings[1:]):
        for index in range(sides):
            nxt = (index+1) % sides
            batch.face([first[index], first[nxt], last[nxt], last[index]], color, smooth=True)


def star(batch, center, radius, color=GOLD, points=5, inner=.42, depth=.26):
    """Embossed metal star, face toward -Y."""
    rim = []
    for index in range(2*points):
        angle = pi*index/points
        size = radius * (inner if index%2 else 1.)
        rim.append(batch.point(Vector(center) + Vector((-size*sin(angle), 0, size*cos(angle)))))
    for side in (-1, 1):
        peak = batch.point(Vector(center) + Vector((0, side*depth*radius, 0)))
        for index, vertex in enumerate(rim):
            edge = [rim[index-1], vertex]
            batch.face([peak] + (edge if side < 0 else edge[::-1]), tint(color, .78 if index%2 else 1.))


def bevel(batch, center, size, chamfer, color):
    """Painted board with clipped corners and two planed edges."""
    width, depth, height = Vector(size)/2
    rings = []
    for level, inset in [(-height, chamfer*.5), (-height+chamfer*.5, 0),
                         (height-chamfer*.5, 0), (height, chamfer*.5)]:
        ring = []
        for east, north in [(1,1),(-1,1),(-1,-1),(1,-1)]:
            corner = [(width-inset, depth-chamfer), (width-chamfer, depth-inset)]
            for left, back in (corner if east == north else corner[::-1]):
                ring.append(batch.point(Vector(center) + Vector((east*left, north*back, level))))
        rings.append(ring)
    batch.face(rings[0][::-1], color)
    batch.face(rings[-1], color)
    for lower, upper in zip(rings, rings[1:]):
        for index in range(8):
            batch.face([lower[index-1], lower[index], upper[index], upper[index-1]], color)
