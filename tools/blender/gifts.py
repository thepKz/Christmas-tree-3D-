"""Cut-paper boxes, bias-cut ribbons and hot-stamped tags. Local Z is up."""
from math import cos, pi, sin, tau

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

from model import Batch, UP, WHITE, WORK, material, rect, tint

GOLD = (1., .61, .195)
IVORY = (1., .864, .59)
CRIMSON = (.59, .017, .052)
PINE = (.025, .22, .138)


def contour(width, depth, inset, round_box):
    if round_box:
        return [(cos(index * tau / 48 - 3 * pi / 4) * (width - inset),
                 sin(index * tau / 48 - 3 * pi / 4) * (depth - inset)) for index in range(48)]
    corner = .006
    shape = []
    for step in range(4):
        angle = (step - 1) * pi / 2
        for corner_id, offset in [(step - 1, -pi/4), (step - 1, 0), (step, 0)]:
            phase = angle + offset
            shape.append(((width - corner) * (1 if corner_id in (0, 1) else -1) + (corner - inset) * cos(phase),
                          (depth - corner) * (1 if corner_id in (1, 2) else -1) + (corner - inset) * sin(phase)))
    return shape


def carton(batch, trim, row, width, depth, height, round_box):
    join = height * .835
    for lid in (False, True):
        start, end = (join, height) if lid else (.002, join - .0007)
        extra = .004 if lid else 0
        radius = .003
        lines = [(radius, start, 0), (.0008, start + .0008, .017), (0, start + radius, .035),
                 (0, end - radius, .965), (.0008, end - .0008, .983), (radius, end, 1)]
        previous = []
        for inset, high, level in lines:
            outline = contour(width + extra, depth + extra, inset, round_box)
            ring = [batch.point((*pair, high)) for pair in outline]
            scan = 1 - (row * 336 + (303 - level * 59 if lid else 224 - level * 216)) / 1024
            if previous:
                quarter = len(ring) // 4
                for index in range(len(ring)):
                    other = (index + 1) % len(ring)
                    panel, offset = divmod(index, quarter)
                    frac = [step / quarter for step in range(quarter + 1)] if round_box else [0, .016, .984, 1]
                    left, right = [(panel * 204 + 5 + 194 * sample) / 1024 for sample in frac[offset:offset + 2]]
                    batch.face([previous[index], previous[other], ring[other], ring[index]],
                               tint(WHITE, .77 if level < .02 else 1.), rect(left, last, right, scan),
                               round_box or offset != 1 or level != .965)
            else:
                bottom = [((90 + 204 * lid + left / width * 78) / 1024,
                           1 - (row * 336 + 322 - front / depth * 6) / 1024) for left, front in outline]
                batch.face(ring[::-1], WHITE, bottom[::-1])
            previous, last = ring, scan
        if lid:
            top = [((918 + left / (width + extra) * 96) / 1024,
                    1 - (row * 336 + 116 - front / (depth + extra) * 106) / 1024) for left, front in outline]
            batch.face(ring, WHITE, top)
        else:
            batch.face(ring, WHITE, [((508 + left / width * 78) / 1024,
                                      1 - (row * 336 + 322 - front / depth * 6) / 1024) for left, front in outline])
    for high, thickness in [(join + .006, .0028), (.009, .002)]:
        extra = .0043 if high > join else .0003
        line = contour(width + extra, depth + extra, 0, round_box)
        rows = [[trim.point((*pair, level)) for pair in line] for level in (high, high + thickness)]
        for index in range(len(line)):
            trim.face([rows[0][index-1], rows[0][index], rows[1][index], rows[1][index-1]], GOLD, smooth=round_box)


def spline(coords, count):
    path = [Vector(coord) for coord in coords]
    padded = [path[0], *path, path[-1]]
    points = []
    for step in range(count):
        param = step / count * (len(path) - 1)
        index = int(param)
        frac = param - index
        before, start, end, after = padded[index:index+4]
        points.append(start + .5 * frac * ((end - before) + frac * ((2*before - 5*start + 4*end - after)
                      + frac * (3*start - before - 3*end + after))))
    return points + [path[-1]]


def silk(batch, path, width, shade, side, twist=0., kind='band'):
    """Sweep a closed hemmed cross section. Give the knot a pinch, the loops a roll and the tails a cut."""
    profile = [-1., -.88, 0., .88, 1.]
    across = profile + profile[::-1]
    count = len(across)
    last = None
    length = 0
    for index, center in enumerate(path):
        frac = index / (len(path) - 1)
        tangent = (path[min(index + 1, len(path)-1)] - path[max(0, index-1)]).normalized()
        axis = Vector(side) - tangent * tangent.dot(Vector(side))
        axis = Quaternion(tangent, twist * sin(pi * frac * 1.7)) @ axis.normalized()
        normal = tangent.cross(axis).normalized()
        pinch = 1.
        if kind == 'loop':
            pinch = .33 + .78 * sin(pi * frac) ** .6
        if kind == 'tail':
            pinch = .45 + .58 * min(1, frac * 4)
        row = []
        for offset, ratio in enumerate(across):
            edge = .00062 if offset < len(profile) else -.00062
            fold = width * (.034 if kind == 'band' else .107) * (1 - ratio ** 2)
            notch = .37 * width * (1 - abs(ratio)) if kind == 'tail' and index == len(path)-1 else 0
            row.append(batch.point(center + axis * (.5 * width * ratio * pinch) + normal * (edge + fold) - tangent * notch))
        if last is not None:
            old = length
            length += (center - path[index-1]).length / .06
            for offset in range(count):
                other = (offset + 1) % count
                left, right = [(1 + ratio) * .5 for ratio in (across[offset], across[other])]
                trim = offset in (0, 3, 4, 5, 8, 9)
                color = tuple(.59 * channel + .41 * edge for channel, edge in zip(shade, GOLD)) if trim else shade
                batch.face([last[offset], row[offset], row[other], last[other]], color,
                           [(left,old), (left,length), (right,length), (right,old)], offset not in (4, 9))
        elif kind == 'tail':
            batch.face(row, shade)
        last = row
    if kind == 'tail':
        for index in range(4):
            batch.face([last[index], last[-index-1], last[-index-2], last[index+1]], GOLD)


def straps(batch, width, depth, height, scale, shade):
    base = batch.frame
    for phase, half in [(0, width), (pi / 2, depth)]:
        batch.frame = base @ Matrix.Rotation(phase, 4, 'Z')
        outline = [(0, .0007), (half-.006, .0007), (half+.001, .003), (half+.002, .01),
                   (half+.002, height*.77), (half+.006, height*.842), (half+.006, height-.004),
                   (half+.004, height+.001), (half-.003, height+.003), (0, height+.003)]
        centerline = [Vector((left, 0, high + (.002 if phase and high > height else 0)))
                      for left, high in outline + [(-left, high) for left, high in outline[-2::-1]]]
        silk(batch, centerline, scale*.39, shade, (0, 1, 0))
    batch.frame = base


def bow(batch, height, size, shade, tilt):
    initial = batch.frame
    base = initial @ Matrix.Translation((0, 0, height+.009))
    for number, (angle, scale, twist) in enumerate([(0, 1, .57), (3.04, .94, -.51),
                                                    (.91, .8, -.57), (2.26, .86, .68)]):
        loop = [(.04,0,.095), (.5,.02,.025), (.85,.05,.07), (1.,0,.4), (.82,0,.68),
                (.51,-.03,.66), (.24,.01,.4), (0,0,.15)]
        path = spline(loop, 23)
        batch.frame = base @ Matrix.Rotation(angle + tilt * (1 + .32*number), 4, 'Z')
        lift = 1 + number * .045 + (.49 if number % 2 else -.41) * tilt
        silk(batch, [Vector((point.x * scale, point.y, point.z * lift)) * size for point in path],
             size * .48, shade, (0, 1, 0), twist + .5*tilt, 'loop')
    for sign in (-1, 1):
        angle = (-.83 if sign == 1 else -2.32) + tilt
        batch.frame = base @ Matrix.Rotation(angle, 4, 'Z')
        tail = [(0,0,.06), (.34,.07,.07), (.65,.14,.19), (.89,.09,.16),
                (1.14,0,.035), (1.37 if sign == 1 else 1.22,-.08,.06)]
        silk(batch, [point * size for point in spline(tail, 13)], size*.39, shade, (0,1,0), sign*.29, 'tail')
    batch.frame = base @ Matrix.Rotation(tilt, 4, 'Z')
    knot = [Vector((0, .231*cos(step*tau/14), .19+.19*sin(step*tau/14))) * size for step in range(15)]
    silk(batch, knot, size*.355, shade, (1,0,0), -.2)
    batch.frame = initial


def label(trim, height, depth, direction, round_box):
    base = trim.frame
    batch_angle = .44 * direction if round_box else 0
    trim.frame = base @ Matrix.Rotation(batch_angle, 4, 'Z')
    shift = 0 if round_box else .058 * direction
    eye = Vector((shift, -depth-.011, height-.036))
    cord = [(0,0,height+.028), (shift*.5,-depth*.4,height+.016),
            (shift*1.08,-depth+.005,height+.009), (shift,-depth-.011,height-.003), eye]
    for start, end in zip(cord, cord[1:]):
        trim.beam(start,end,.00094,GOLD,5)
    trim.frame = trim.frame @ Matrix.Translation(eye) @ Matrix.Rotation(.23 * direction, 4, 'Y')
    corners = [(-.021,-.059), (.021,-.059), (.021,-.002), (.011,.009), (-.011,.009), (-.021,-.002)]
    for scale, offset, ink in [(1.,0,GOLD), (.93,-.0005,IVORY)]:
        edge = [trim.point((left*scale,offset,(high+.025)*scale-.025)) for left, high in corners]
        trim.face(edge, ink)
    for high, radius, ink, distance in [(0,.0043,GOLD,.001), (0,.002,(.14,.045,.02),.002),
                                       (-.032,.014,CRIMSON,.002), (-.032,.011,(.32,.006,.015),.003)]:
        trim.beam((0,0,high), (0,-distance,high), radius, ink, 12)
    star = [trim.point((sin(step*pi/8)*radius, -.0036, -.032+cos(step*pi/8)*radius))
            for step in range(16) for radius in [.003 if step%2 else .0085]]
    trim.face(star[::-1], GOLD)
    trim.frame = base


def bake(obj):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.seed = 1224
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    nodes = obj.active_material.node_tree.nodes
    source = next(node.image for node in nodes if node.type == 'TEX_IMAGE')
    dest = nodes.new('ShaderNodeTexImage')
    dest.image = bpy.data.images.new(obj.name+'_AO', width=1024, height=1024, alpha=False, float_buffer=True)
    dest.image.colorspace_settings.name = 'Non-Color'
    nodes.active = dest
    bpy.ops.object.bake(type='AO', margin=4, margin_type='EXTEND')
    pixels = np.empty(1024 * 1024 * 4, dtype=np.float32)
    dest.image.pixels.foreach_get(pixels)
    ao = pixels.reshape((1024, 1024, 4))[:, :, 0].copy()
    assert ao.max() > .95 and ao.min() < .5
    for axis in (0, 1):
        ao = (.5 * ao + .25 * np.roll(ao, -1, axis) + .25 * np.roll(ao, 1, axis))
    source.pixels.foreach_get(pixels)
    pixels.reshape(1024, 1024, 4)[:, :, :3] *= (.32 + .68 * ao[:, :, None])
    source.pixels.foreach_set(pixels)
    source.filepath_raw = str(WORK / f'{obj.name}-baked.png')
    source.file_format = 'PNG'
    source.save()
    nodes.remove(dest)
    print('AO', obj.name, 'samples', scene.cycles.samples, 'mean', round(float(ao.mean()), 4))


def build():
    paper = Batch(material('letterpress', 'wrap', .58))
    foil = Batch(material('gilt_fans', 'brocade', .34, .56))
    ribbon = Batch(material('satin', 'silk', .295, .29))
    trim = Batch(material('seals_and_braid', rough=.31, metal=.39))
    parcels = [
        (paper, 0, -.326, .10, -.2, .397, .36, .282, GOLD, .20),
        (foil, 0, .075, .158, .09, .273, .266, .316, CRIMSON, -.32),
        (paper, 1, .428, .086, .25, .315, .29, .238, IVORY, .08),
        (foil, 1, -.19, -.269, -.12, .31, .31, .19, GOLD, -.176),
        (paper, 2, .205, -.246, .13, .36, .23, .115, PINE, -.14),
    ]
    for wrap, row, left, front, turn, width, depth, height, shade, tilt in parcels:
        wrap.frame = ribbon.frame = trim.frame = Matrix.Translation((left,front,0)) @ Matrix.Rotation(turn,4,'Z')
        round_box = wrap is foil and row == 1
        scale = min(width, depth) * .374
        carton(wrap, trim, row, width/2, depth/2, height, round_box)
        straps(ribbon, width/2, depth/2, height, scale, shade)
        bow(ribbon, height, scale, shade, tilt)
        label(trim, height, depth/2, 1 if turn < .1 else -1, round_box)
    objects = [batch.finish() for batch in (paper, foil, ribbon, trim)]
    for obj in objects[:2]:
        bake(obj)
    return objects
