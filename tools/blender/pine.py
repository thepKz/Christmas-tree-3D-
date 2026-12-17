"""A seeded alpine fir. Forked branch cards, draped snow pillows and a tapered trunk."""
from math import cos, pi, sin, tau
from random import Random

from mathutils import Vector

from model import Batch, UP, material, tint


def spray(batch, origin, outward, length, breadth, rise, sag, cant, color, frosted, pieces):
    lateral = UP.cross(outward) * cos(cant) + UP * sin(cant)
    previous = None
    for step in range(pieces + 1):
        along = step / pieces
        center = origin + outward * (length * along) + UP * (along * rise - sag * sin(along * pi))
        row = []
        for side in (-1, 0, 1):
            position = center + lateral * (breadth * side) - UP * (.35 * breadth * abs(side))
            position.z = max(.23, position.z)
            row.append(batch.point(position))
        height = (.008 + along * .484) + (0 if frosted else .5)
        shade = tint(color, .54 + along * .55)
        if previous:
            for index in range(2):
                left = index * .5
                batch.face((previous[index], row[index], row[index+1], previous[index+1]),
                           (last, shade, shade, last), [(left, low), (left, height),
                           (left+.5, height), (left+.5, low)], smooth=True)
        previous, low, last = row, height, shade


def drift(batch, anchor, outward, length, width, high, drop, rng):
    side = UP.cross(outward)
    start = batch.point(anchor)
    end = batch.point(anchor + outward * length - UP * drop)
    color = (.79,.86,.91)
    for station in (.25, .63):
        middle = anchor + outward * (station * length) - UP * (station * drop)
        row = [batch.point(middle + side * (width * scale * rng.uniform(.67, 1.13)) + UP * (high * lift))
               for scale, lift in [(1., .0), (.47, .92), (-.55, 1.), (-1., -.04), (0, -.62)]]
        for edge in range(5):
            shade = tint(color, 1. if edge in (1,2) else .77 if edge in (0,3) else .51)
            if station == .25:
                batch.face([start, row[edge], row[edge-1]], shade, smooth=True)
            else:
                batch.face([previous[edge-1], previous[edge], row[edge], row[edge-1]], shade, smooth=True)
                batch.face([row[edge-1], row[edge], end], shade, smooth=True)
        previous = row


def build():
    rng = Random(81)
    foliage = Batch(material('pine_needles', 'needles', .83, mask=True))
    snow = Batch(material('pine_snow', rough=.84))
    bark = Batch(material('pine_bark', rough=.91))
    bark.beam((0,0,0), (0,0,6.4), .137, (.093,.049,.023), 11, .013)
    for index in range(9):
        angle = tau * index / 9
        bark.beam((cos(angle)*.13, sin(angle)*.13, .044), (0,0,.76), .057,
                  (.05,.032,.021), 4, .009)
    for level, count in enumerate([8, 8, 9, 8, 8, 8, 7, 7, 6, 6, 5, 4]):
        fraction = level / 12
        azimuth = level * 2.4 + rng.uniform(-.1, .1)
        for limb in range(count):
            angle = azimuth + tau * limb / count + rng.uniform(-.13, .13)
            outward = Vector((cos(angle), sin(angle), 0))
            lateral = UP.cross(outward)
            anchor = Vector((0, 0, 1.34 + .405 * level + rng.uniform(-.122,.122)))
            length = (1.77 * (1 - fraction)**.76 + .12) * rng.uniform(.86, 1.12)
            breadth = length * rng.uniform(.37, .48) + .105
            rise = -.245 * length + .245 * fraction + rng.uniform(-.14, .14)
            sag = length * rng.uniform(.052, .113)
            color = tint((.92,1.,.98), rng.uniform(.67, 1.14))
            loaded = rng.random() > .14
            spray(foliage, anchor, outward, length, breadth, rise, sag, rng.uniform(-.31, .31),
                  color, loaded, 3)
            for sign in (-1,1):
                fork = anchor + outward * (.22*length) + UP * (.22*rise - .5*sag)
                direction = (outward + lateral * sign * rng.uniform(.37,.71)).normalized()
                spray(foliage, fork, direction, length*rng.uniform(.55, .78), .69*breadth,
                      rise * .61 + rng.uniform(-.23,.12), sag, sign * rng.uniform(-1.16,-.41), color,
                      loaded and rng.random() > .44, 2)
            spray(foliage, anchor - UP * .18, outward, length * .77, .47*breadth+.1,
                  rise + .14, sag, rng.uniform(.59,1.32), color, rng.random() > .52, 2)
            if loaded and limb % 3 == 0:
                drift(snow, anchor + outward * (.31*length) + UP * (.31*rise - sag*.94), outward,
                      length * rng.uniform(.23,.4), breadth * rng.uniform(.14,.24),
                      .095*breadth + .016, -.23*rise + .09*sag, rng)
    for index in range(5):
        direction = Vector((cos(index * tau / 5), sin(index * tau / 5), 0))
        spray(foliage, UP * 5.63, direction, .085 if index == 0 else .42, .27,
              1.16 if index == 0 else rng.uniform(.45,.79), .023, 0.,
              (.85,.92,.99), True, 2)
    return [batch.finish() for batch in (foliage, bark, snow)]
