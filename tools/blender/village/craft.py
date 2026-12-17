"""Local construction frames. Front is Blender -Y, exported as glTF +Z."""
from contextlib import contextmanager
from math import cos, sin, sqrt, tau
from random import Random
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

from sources import WORK

sys.path.insert(1, str(Path(__file__).resolve().parent.parent))
from model import Batch, WHITE, UP, tint


def paint(hexcode, tile='clay'):
    return tile, tuple((value / 255) ** 2.2 for value in bytes.fromhex(hexcode))


OAK = paint('aa6036', 'oak')
WALNUT = paint('56291f', 'oak')
CHESTNUT = paint('81402a', 'oak')
STONE = paint('c3b9af', 'ashlar')
SLATE = paint('66596a', 'ashlar')
CREAM = paint('ffedc8')
SNOW = paint('f4faff', 'snow')
GOLD = paint('ffbf58', 'metal')
BRASS = paint('d08737', 'metal')
IRON = paint('353247', 'metal')
PINE = paint('195940')
FIR = paint('123c33')
RED = paint('bd1838')
RUBY = paint('e42838', 'glaze')
JADE = paint('0cb591', 'glaze')
GLOW = 'glow', WHITE
LAMP = 'lamp', WHITE
PAVING = 'paving', WHITE
TILES = {'oak': (0, .5, .5), 'ashlar': (.5, .5, .5), 'clay': (0, 0, .5),
         'snow': (.5, .25, .25), 'metal': (.75, .25, .25), 'glaze': (.5, 0, .25),
         'glow': (0, 0, .75), 'garnet': (0, .75, .25), 'azure': (.28125, .75, .25), 'violet': (.5625, .75, .25)}
LUMINOUS = ('glow', 'lamp', 'garnet', 'azure', 'violet')


def surface(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.use_backface_culling = True
    graph = material.node_tree
    shader = graph.nodes['Principled BSDF']

    def image(key, linear=False):
        node = graph.nodes.new('ShaderNodeTexImage')
        node.image = bpy.data.images.load(str(WORK / f'{key}.png'))
        if linear:
            node.image.colorspace_settings.name = 'Non-Color'
        return node.outputs[0]

    if name == 'window_emissive':
        graph.links.new(image('light'), shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value = 3.65
        shader.inputs['Base Color'].default_value = (.18, .046, .008, 1.)
        shader.inputs['Roughness'].default_value = .23
    else:
        graph.links.new(image(name), shader.inputs['Base Color'])
        normal = graph.nodes.new('ShaderNodeNormalMap')
        normal.inputs['Strength'].default_value = .67
        graph.links.new(image(name + '_normal', True), normal.inputs['Color'])
        graph.links.new(normal.outputs[0], shader.inputs['Normal'])
        if name == 'alpine':
            split = graph.nodes.new('ShaderNodeSeparateColor')
            graph.links.new(image('response', True), split.inputs[0])
            graph.links.new(split.outputs[1], shader.inputs['Roughness'])
            graph.links.new(split.outputs[2], shader.inputs['Metallic'])
        else:
            shader.inputs['Roughness'].default_value = .42
    return material


def projection(points, tile):
    if tile == 'lamp':
        return [(.914, .929)] * len(points)
    if tile == 'paving':
        return [(point[0]/6.4, point[1]/6.4) for point in points]
    left, bottom, width = TILES[tile]
    spans = [max(axis) - min(axis) for axis in zip(*points)]
    if tile in ('metal', 'glaze') or (tile not in LUMINOUS and max(spans) < .33):
        return [(left+width*.5, bottom+width*.56)] * len(points)
    axes = sorted(range(3), key=lambda index: -spans[index])[:2]
    if tile != 'oak':
        axes.sort()
    low = [min(point[index] for point in points) for index in axes]
    size = 0 if tile in LUMINOUS else {'ashlar': 3.1, 'oak': 1.65}.get(tile, 1.9)
    return [tuple(start + width * (.055 + .89 * (point[index] - floor) / max(size, spans[index], .0001))
                  for index, floor, start in zip(axes, low, (left, bottom))) for point in points]


def circle(count, radius=1., phase=0.):
    return [(radius*cos(phase+tau*index/count), radius*sin(phase+tau*index/count)) for index in range(count)]


def links(count, close=True):
    return ((index, (index+1) % count) for index in range(count if close else count-1))


class Piece:
    def __init__(self, name):
        self.name = name
        self.random = Random(name)
        self.frame = Matrix.Identity(4)
        self.parts = {}
        self.anchors = {}
        self.lights = []

    @contextmanager
    def at(self, pos, yaw=0., tilt=0.):
        previous = self.frame
        self.frame = previous @ Matrix.Translation(pos) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
        try:
            yield
        finally:
            self.frame = previous

    def anchor(self, key, pos):
        assert key not in self.anchors
        self.anchors[key] = self.frame @ Vector(pos)

    def spill(self, pos, radius):
        self.lights.append((self.frame @ Vector(pos), radius))

    def batch(self, tile):
        key = 'window_emissive' if tile in LUMINOUS else 'paving' if tile == 'paving' else 'alpine'
        if key not in self.parts:
            self.parts[key] = Batch(surface(key))
        self.parts[key].frame = self.frame
        return self.parts[key]

    def face(self, points, finish, shade=1.):
        tile, colour = finish
        part = self.batch(tile)
        part.face([part.point(point) for point in points], tint(colour, shade), projection(points, tile))

    def loft(self, rows, finish, caps=True, smooth=False, closed=True):
        tile, colour = finish
        part = self.batch(tile)
        rings = [[part.point(point) for point in row] for row in rows]
        for lower, upper in links(len(rows), False):
            for start, end in links(len(rows[0]), closed):
                quad = [(lower, start), (lower, end), (upper, end), (upper, start)]
                part.face([rings[row][col] for row, col in quad], colour,
                          projection([rows[row][col] for row, col in quad], tile), smooth)
        if caps:
            self.face(rows[0][::-1], finish)
            self.face(rows[-1], finish)

    def box(self, centre, size, finish):
        across, deep, high = centre
        half, side, rise = [value/2 for value in size]
        self.loft([[(across+width, deep+depth, level) for width, depth in
                    ((-half, -side), (half, -side), (half, side), (-half, side))]
                   for level in (high-rise, high+rise)], finish)

    def trim(self, centre, size, finish):
        """Applied trim, omitting embedded back face and the two tenon ends."""
        across, deep, high = centre
        width, depth, height = [value/2 for value in size]
        front = [(across+offset, deep-depth, high+level) for offset, level in
                 ((-width, -height), (width, -height), (width, height), (-width, height))]
        back = [(left, deep+depth, up) for left, _, up in front]
        self.face(front, finish)
        for index in (0, 2) if width > height else (1, 3):
            other = (index+1)%4
            self.face([front[index], back[index], back[other], front[other]], finish)

    def cut(self, outline, depth, thickness, finish):
        self.loft([[(across, plane, high) for across, high in outline]
                   for plane in (depth+thickness/2, depth-thickness/2)], finish)

    def lathe(self, centre, profile, finish, sides=12, caps=True, smooth=True, phase=0.):
        across, deep, high = centre
        self.loft([[(across+width, deep+depth, high+level) for width, depth in circle(sides, radius, phase)]
                   for level, radius in profile], finish, caps, smooth)

    def bead(self, centre, radius, finish, sides=6):
        self.lathe(centre, [(-.92*radius, .38*radius), (0, radius), (.92*radius, .38*radius)], finish, sides)

    def bar(self, start, end, width, finish, depth=None):
        delta = Vector(end) - Vector(start)
        previous = self.frame
        track = 'Y' if abs(delta.normalized().y) < .99 else 'X'
        self.frame = previous @ Matrix.Translation(start) @ delta.to_track_quat('Z', track).to_matrix().to_4x4()
        self.box((0, 0, delta.length/2), (width, depth or width, delta.length), finish)
        self.frame = previous

    def wire(self, path, radius, finish, sides=5):
        points = list(map(Vector, path))
        guide = (points[1]-points[0]).orthogonal().normalized()
        rows = []
        for index, point in enumerate(points):
            tangent = (points[min(index+1, len(points)-1)]-points[max(index-1, 0)]).normalized()
            lateral = tangent.cross(guide).normalized()
            guide = lateral.cross(tangent)
            rows.append([point + guide*across + lateral*depth for across, depth in circle(sides, radius)])
        self.loft(rows, finish, False, True)

    def finish(self):
        objects = [part.finish() for part in self.parts.values()]
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        if len(objects) > 1:
            bpy.ops.object.join()
        body = objects[0]
        body.data.name = body.name = self.name + '_body'
        bake(body.data, self.lights)
        axes = list(zip(*[point.co for point in body.data.vertices]))
        base = Vector([(min(axis)+max(axis))/2 for axis in axes[:2]] + [min(axes[2])])
        body.data.transform(Matrix.Translation(-base))
        root = bpy.data.objects.new(self.name, None)
        bpy.context.collection.objects.link(root)
        body.parent = root
        for key, position in self.anchors.items():
            anchor = bpy.data.objects.new(key, None)
            anchor.parent = root
            anchor.location = position - base
            anchor['mount'] = key.split('_')[0]
            bpy.context.collection.objects.link(anchor)
        print('SOURCE', self.name, len(body.data.loop_triangles), 'tris', len(self.anchors), 'anchors', flush=True)


def bake(mesh, lights):
    """Distance-weighted, cosine-distributed AO and amber bounce stored in linear COLOR_0."""
    points = [point.co.copy() for point in mesh.vertices]
    tree = BVHTree.FromPolygons(points, [face.vertices[:] for face in mesh.polygons])
    samples = 16
    kernel = []
    for index in range(samples):
        radius = sqrt((index+.5)/samples)
        angle = 2.399963 * index
        kernel.append(Vector((radius*cos(angle), radius*sin(angle), sqrt(1-radius**2))))
    attribute = mesh.color_attributes.active_color.data
    values = []
    for face in mesh.polygons:
        if mesh.materials[face.material_index].name == 'window_emissive':
            continue
        centre, normal = face.center, face.normal
        rotation = UP.rotation_difference(normal)
        rays = [rotation @ direction for direction in kernel]
        for corner in face.loop_indices:
            point = points[mesh.loops[corner].vertex_index]
            origin = point.lerp(centre, .053) + normal * .009
            hits = (tree.ray_cast(origin, direction, .85)[3] for direction in rays)
            ao = 1 - .81 * sum(1-distance/.85 for distance in hits if distance is not None) / samples
            ao *= .63 + .37 * min(1., point.z/.35)
            bounce = sum(max(0, 1-(point-source).length_squared/(radius*radius))**2 for source, radius in lights)
            values.append(ao)
            colour = attribute[corner].color
            attribute[corner].color = (*[min(1., colour[index]*ao*(1+gain*bounce) + lift*bounce)
                                         for index, (gain, lift) in enumerate(((1.35, .065), (.49, .015), (.1, .001)))], 1.)
    print('AO', mesh.name, samples, 'rays/corner, min/mean', round(min(values), 3), round(sum(values)/len(values), 3))
