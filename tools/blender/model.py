"""Build indexed geometry in metres. Apply local frames at construction time."""
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'assets-src/H-blender'
WHITE = (1., 1., 1.)
PLAIN = (.77, .04)
UP = Vector((0, 0, 1))
LIMITS = {'gifts': 30000, 'cabin': 15000, 'pine': 4000, 'train': 25000, 'snowman': 12000,
          'sleigh': 8000, 'lantern_star': 3000, 'grotto': 15000}


def tint(color, value):
    return tuple(min(1, channel * value) for channel in color)


def material(name, texture=None, rough=.7, metal=0., mask=False, emission=0.):
    surface = bpy.data.materials.new(name)
    surface.use_nodes = True
    surface.use_backface_culling = not mask
    graph = surface.node_tree
    shader = graph.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Base Color'].default_value = (*WHITE, 1.)
    if texture:
        image = graph.nodes.new('ShaderNodeTexImage')
        image.image = bpy.data.images.load(str(WORK / f'{texture}.png'))
        graph.links.new(image.outputs['Color'], shader.inputs['Base Color'])
        if mask:
            clip = graph.nodes.new('ShaderNodeMath')
            clip.operation = 'GREATER_THAN'
            clip.inputs[1].default_value = .39
            graph.links.new(image.outputs['Alpha'], clip.inputs[0])
            graph.links.new(clip.outputs[0], shader.inputs['Alpha'])
        if emission:
            graph.links.new(image.outputs['Color'], shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value = emission
    return surface


class Batch:
    def __init__(self, surface):
        self.surface = surface
        self.frame = Matrix.Identity(4)
        self.points, self.faces, self.uvs, self.colors, self.smooth = [], [], [], [], []

    def point(self, xyz):
        self.points.append(self.frame @ Vector(xyz))
        return len(self.points) - 1

    def face(self, indices, color=WHITE, uv=None, smooth=False):
        self.faces.append(indices)
        self.smooth.append(smooth)
        self.uvs.extend(uv if uv is not None else [PLAIN] * len(indices))
        shades = color if isinstance(color[0], tuple) else [color] * len(indices)
        self.colors.extend((*shade, 1.) for shade in shades)

    def finish(self):
        mesh = bpy.data.meshes.new(self.surface.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.materials.append(self.surface)
        assert not mesh.validate(), mesh.name
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        coord = mesh.uv_layers.new(name='UVMap')
        coord.data.foreach_set('uv', [value for pair in self.uvs for value in pair])
        colors = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        colors.data.foreach_set('color', [value for shade in self.colors for value in shade])
        mesh.update()
        obj = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj

    def beam(self, start, end, radius, color, sides=8, tip=None, wood=None):
        start, end = Vector(start), Vector(end)
        axis = (end - start).normalized()
        normal = axis.cross(UP).normalized() if abs(axis.z) < .95 else Vector((1, 0, 0))
        lateral = axis.cross(normal).normalized()
        unit = [(cos(tau * step / sides), sin(tau * step / sides)) for step in range(sides)]
        rings = [[self.point(center + (normal * left + lateral * top) * size) for left, top in unit]
                 for center, size in [(start, radius), (end, radius if tip is None else tip)]]
        for step in range(sides):
            nxt = (step + 1) % sides
            uv = None
            if wood is not None:
                lower, upper = wood + step * .23 / sides, wood + (step + 1) * .23 / sides
                uv = [(.01, lower), (.01, upper), (.99, upper), (.99, lower)]
            self.face([rings[0][step], rings[0][nxt], rings[1][nxt], rings[1][step]], color, uv, True)
        ends = [(.25 + left * .24, .25 + top * .24) for left, top in unit] if wood is not None else None
        self.face(rings[0][::-1], color, ends[::-1] if ends else None)
        self.face(rings[1], color, ends)

    def block(self, center, size, color, rect=None):
        half = Vector(size) / 2
        corners = [self.point(Vector(center) + Vector((left * half.x, depth * half.y, top * half.z)))
                   for top in (-1, 1) for left, depth in [(-1,-1), (1,-1), (1,1), (-1,1)]]
        for face in [(0,3,2,1), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)]:
            self.face([corners[idx] for idx in face], color, rect)


def rect(left, bottom, right, top):
    return [(left, bottom), (right, bottom), (right, top), (left, top)]
