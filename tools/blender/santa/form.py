from math import sin, cos, pi, tau, copysign
from mathutils import Vector
import bpy
import bmesh


def axis(point):
    east, height, front = point
    return Vector((east, -front, height)) * .01


def colour(hexcode):
    return tuple((channel / 255) ** 2.2 for channel in bytes.fromhex(hexcode))


gold = (5, 'ffffff')
bronze = (5, 'e5a873')
fur = (1, 'fff9f5')
red = (0, 'ffffff')
oak = (2, 'ffffff')
wrap = (8, 'ffffff')
leather = (4, '302031')
dark = (4, '160f24')
snow = (7, 'ffffff')
ice = (7, '82f8dd')
ink = (7, '1c1121')
holly = (4, '23645a')
ruby = (7, 'e81e43')
rose = (6, 'ffe2d4')
skin = (7, 'ffba8b')
tiles = {0: (0, 0, .5), 1: (.5, 0, .5), 2: (0, .5, .5), 8: (0, .5, 160/1024),
         4: (.5, .5, .25), 5: (.75, .5, .25), 6: (.5, .75, .25), 7: (.75, .75, .25)}


class Form:
    def __init__(self, low=False, detail=1):
        self.low = low
        self.detail = detail
        self.bone = None
        self.vertices, self.faces, self.uvs, self.colours, self.weights = [], [], [], [], []

    def steps(self, count):
        return max(3, round(count * (.59 if self.low else self.detail))) if count > 4 else count

    def skin(self, rings, finish, *, closed=False, shading=None, span=(0, 0, 1, 1), weights=None,
             flat=False, panel=False):
        tile, tint = finish
        base = colour(tint)
        start = len(self.vertices)
        sides, rows = len(rings[0]), len(rings)
        left, top, length = tiles[tile]
        def uv(column, row):
            across = span[0] + span[2] * column / sides
            down = span[1] + span[3] * (1 - row / (rows if closed else rows - 1))
            if panel:
                across = row / (rows - 1)
                down = .346 if column in (1,2) else .654
            elif finish == oak and span == (0, 0, 1, 1):
                down = .34 + .66 * down
            return left + (.024 + .952 * across) * length, 1 - top - (.024 + .952 * down) * length

        for row, ring in enumerate(rings):
            for column, point in enumerate(ring):
                self.vertices.append(axis(point))
                blend = weights[row] if weights else self.bone
                self.weights.append(blend if isinstance(blend, dict) else {blend: 1})
                light = shading(row, column, point) if shading else .78 + .22 * sin(pi * (row + .5) / rows)
                self.colours.append((*[min(1, value * light) for value in base], 1))
        for row in range(rows if closed else rows - 1):
            current, after = start + row * sides, start + (row + 1) % rows * sides
            for col in range(sides):
                nxt = (col + 1) % sides
                self.faces.append(((current + col, current + nxt, after + nxt, after + col), not flat))
                self.uvs.extend([uv(col, row), uv(col+1, row), uv(col+1, row+1), uv(col, row+1)])
        if not closed:
            for row in (0, rows - 1):
                self.faces.append((tuple(start + row * sides + col for col in range(sides)), False))
                self.uvs.extend(uv(col, row) for col in range(sides))

    def loft(self, finish, profile, count=16, *, power=1, wave=0, **options):
        size = self.steps(count)
        signed = lambda value: copysign(abs(value)**power, value)
        rings = []
        for index, (height, width, depth, east, front) in enumerate(profile):
            ring = []
            for column in range(size):
                angle = tau * (column / size - .5)
                puff = 1 + wave * (.63 * cos(angle * 7 + index * .31) + .37 * cos(angle * 11))
                ring.append((east + width * puff * signed(sin(angle)), height + wave * 5 * sin(5 * angle),
                             front + depth * puff * signed(cos(angle))))
            rings.append(ring)
        self.skin(rings, finish, **options)

    def oval(self, finish, center, radius, count=10, bands=6, **options):
        east, height, front = center
        width, rise, depth = radius
        rows = self.steps(bands)
        angles = [pi * (index / (rows-1) - .5) * .91 for index in range(rows)]
        self.loft(finish, [(height + rise * sin(angle), width * cos(angle), depth * cos(angle), east, front)
                           for angle in angles], count, **options)

    def cord(self, finish, path, radius, count=6, *, closed=False, squash=1, **options):
        points = [Vector(point) for point in path]
        size = self.steps(count)
        rings = []
        normal = Vector((0, 0, 1))
        for index, point in enumerate(points):
            before = points[index - 1] if index or closed else point
            after = points[(index+1) % len(points)] if index < len(points)-1 or closed else point
            tangent = (after - before).normalized()
            side = tangent.cross(normal)
            if side.length_squared < 1e-5:
                side = tangent.orthogonal()
            side.normalize()
            normal = side.cross(tangent).normalized()
            width = radius[index] if isinstance(radius, list) else radius
            rings.append([point + width * (normal * cos(tau * col / size) * squash + side * sin(tau * col / size))
                          for col in range(size)])
        self.skin(rings, finish, closed=closed, **options)

    def band(self, finish, center, radius, thickness, count=24, **options):
        east, height, front = center
        size = self.steps(count)
        path = [(east + radius[0]*sin(tau*col/size), height, front + radius[1]*cos(tau*col/size))
                for col in range(size)]
        self.cord(finish, path, thickness, 5, closed=True, **options)

    def gem(self, finish, center, radius, points=4, side=False):
        east, height, front = center
        rings = []
        for depth, scale in [(-.06, 1), (.12, 1), (.34, .22)]:
            ring = []
            for index in range(points * 2):
                width = radius * scale * (.38 if index % 2 else 1)
                offset = width * sin(pi * index / points)
                rise = width * cos(pi * index / points)
                if side:
                    ring.append((east + copysign(radius, east)*depth, height + rise, front + offset))
                else:
                    ring.append((east + offset, height + rise, front + radius*depth))
            rings.append(ring)
        self.skin(rings, finish, flat=True)

    def make(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], [indices for indices, smooth in self.faces])
        uv = mesh.uv_layers.new()
        uv.data.foreach_set('uv', [coord for pair in self.uvs for coord in pair])
        colors = mesh.color_attributes.new(name='Tint', type='BYTE_COLOR', domain='POINT')
        colors.data.foreach_set('color', [coord for value in self.colours for coord in value])
        mesh.color_attributes.active_color = colors
        mesh.polygons.foreach_set('use_smooth', [smooth for indices, smooth in self.faces])
        builder = bmesh.new()
        builder.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(builder, faces=list(builder.faces))
        assert all(edge.is_manifold for edge in builder.edges)
        builder.to_mesh(mesh)
        builder.free()
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        for index, blend in enumerate(self.weights):
            for bone, weight in blend.items():
                if bone:
                    group = obj.vertex_groups.get(bone) or obj.vertex_groups.new(name=bone)
                    group.add([index], weight, 'REPLACE')
        print('FORM', name, len(mesh.vertices), 'verts', len(mesh.loop_triangles), 'triangles')
        return obj
