"""Winter diffuse and directional shadow atlas. Use system Python with NumPy and Pillow."""
from pathlib import Path

import numpy as np
from PIL import Image

from sources import RAW
from winter_face import Design
from face_paint import image, sample, smooth


def insert(design):
    down, across = (np.indices((708, 832))+.5)/2
    position = (across-208)/190
    band = (834-670-down)/284+.5
    along = np.clip(position, -1, 1)
    upper, lower = design.arch(along, 1), design.arch(along, -1)
    height = design.aperture*(lower+(upper-lower)*band)+design.tilt*along
    horizontal = (position+.056)*design.span/design.iris_width
    vertical = (height-(.045 if design.her else .07)*design.aperture)*2/design.iris_height
    radius = np.hypot(horizontal, vertical)
    source = np.asarray(Image.open(RAW/('sumi.png' if design.her else 'graphite.png')).convert('RGB'), dtype=float)
    ink = np.array([18., 15, 20] if design.her else [29., 26, 32])
    brush = sample(source, .5+horizontal*.45, .5-vertical*.45)
    pearl = np.asarray(Image.open(RAW/'pearl.png').convert('L'), dtype=float)
    fibres = sample(pearl, .5+horizontal*.476, .5-vertical*.476)
    if not design.her:
        brush = .28*brush+.72*brush.mean(axis=-1, keepdims=True)
    mica = np.asarray(Image.open(RAW/'mica.png').convert('L'), dtype=float)
    spokes = sample(mica, .5+horizontal*.487, .5-vertical*.487)
    silver = .39*fibres + .61*spokes
    gem = ink+brush*(.23 if design.her else .32)+silver[..., None]*(.33 if design.her else .395)
    target = Path('lanes/T-char-face/target')/('her.webp' if design.her else 'him.webp')
    box = (213, 216, 247, 241) if design.her else (208, 214, 236, 227)
    swatch = Image.open(target).crop(box).convert('RGB').resize((512, 512), Image.Resampling.BICUBIC)
    reference = sample(np.asarray(swatch, dtype=float), .5-.52*horizontal, .5-height/design.aperture)
    gem = .57*gem+.43*np.minimum(reference, 138)
    gem += smooth(.08, -.68, vertical)[..., None]*[14, 10, 17]
    shade = smooth(.02, .44, vertical)
    rim = smooth(.78, .97, radius)
    gem += (ink-gem)*np.maximum(.83*shade, rim)[..., None]
    bottom = smooth(.45, .08, band)*smooth(.90, .61, abs(horizontal))
    gem += bottom[..., None]*[46, 33, 39]
    pupil = np.hypot(horizontal*1.16, vertical*1.28-.034)
    gem += (ink*.76-gem)*smooth(.50, .27, pupil)[..., None]
    pearl_edge = smooth(.54, .98, abs(position))
    white = [255., 246, 245]-smooth(.42, .96, band)[..., None]*[82, 89, 83]
    white -= pearl_edge[..., None]*[10, 35, 29]
    paint = white+(gem-white)*smooth(1.015, .985, radius)[..., None]
    lining = smooth(.84, 1.02, band)*.68+smooth(.10, -.015, band)*.52
    return paint+(ink-paint)*lining[..., None]


def decals(atlas, design):
    atlas.paste(image(insert(design)), (0, 1340))
    down, across = np.indices((152, 112))
    along, edge = (across-56)/44, (down-76)/52
    root = smooth(-.98, -.31, along)
    fibre = np.sin(93*edge+14*along+5*edge**2)
    stroke = smooth(.22, 1.15, abs(edge))
    liner = np.array([24, 17, 28])+(stroke+.5*(1-root))[..., None]*[33, 14, 10]
    brow = np.array([53, 36, 41] if design.her else [32, 23, 34])
    brow = brow+(stroke+.40*fibre+.82*(1-root))[..., None]*[22, 18, 17]
    fold = [104, 54, 58]+(stroke+.66*along**2)[..., None]*[77, 60, 47]
    for index, tile in enumerate((liner, brow, fold)):
        atlas.paste(image(tile), (848+112*index, 1340))
    radius = np.hypot((across-56)/42, (down-76)/56)
    for index, tone in enumerate(([121, 100, 92], [86, 75, 64])):
        highlight = [255, 255, 255]-smooth(.37, 1.21, radius)[..., None]*tone
        atlas.paste(image(highlight), (848+112*index, 1492))


def thresholds(design, row, col):
    """Nine nested masks at pi/8 steps. Signed normal distances to cheek curves and nose tip."""
    height = (381-row[:, 0]-.5)/2.4
    east = col+.5-512
    cheek = np.exp(-((height+13)/(23 if design.her else 17))**2)
    brow = np.exp(-((height-design.eye-9)/14)**2)
    nose = np.exp(-((height-design.nose)/4.3)**2)
    chin = smooth(-60, -103, height)
    profile = [(435, 14, 12, 0), (296, 42, 19, 7), (161, 50, 24, 12),
               (14, 9, 11, -15), (-103, 18, 18, 13), (-242, 32, 15, 9), (-378, 17, 11, 0)]
    distances = [np.full_like(east, 116.)]
    for step, (center, radius, temple, tip) in enumerate(profile, 1):
        boundary = center+radius*cheek-temple*brow+tip*nose-58*chin
        normal = np.hypot(1, np.gradient(boundary))
        field = (boundary[:, None]-east)/normal[:, None]
        distances.append(np.minimum(field, distances[-1]))
    distances.append(np.full_like(east, -116.))
    progress = np.zeros_like(east)
    for frame, (near, far) in enumerate(zip(distances, distances[1:])):
        crossing = (near >= 0) & (far < 0)
        progress[crossing] = (frame+near[crossing]/(near[crossing]-far[crossing]))/8
    back = smooth(476, 506, abs(east))
    tip = np.exp(-((abs(east)-10)/10)**2-((height[:, None]-design.nose+1)/4.2)**2)
    progress -= .11*tip*np.tanh(east/9)
    return np.clip((progress*(1-back)+.05*back)*255+.5, 1, 254)


def neck(paint, data, design, skin):
    row, col = np.indices((229, 368))
    drop = 80+(row+744.5-784)/2
    across = (col+656.5-832)/3.45
    contour = (120 if design.her else 132)-.71*np.hypot(across-2, 4)
    shade = np.array([207., 163, 157] if design.her else [204., 165, 164])
    shadow = smooth(contour+2, contour-2, drop)
    paint[744:973, 656:] = skin+(shade-skin)*shadow[..., None]
    data[744:973, 656:, 1] = 255-42*shadow


def powder(design, across, height, paint, wash):
    blush = wash(45, design.eye-22, 34, 12)
    paint -= blush[..., None]*([1, 39, 22] if design.her else [1, 16, 11])
    corner = wash(design.center+design.span*.42, design.eye+3, 11, 9)
    duct = wash(design.center-design.span*.47, design.eye-2, 6, 4)
    fold = wash(design.center, design.eye+design.aperture*.65, 22, 5)
    liner = wash(design.center, design.eye-design.aperture*.57, 21, 3)
    paint -= (corner+duct+.62*fold+.41*liner)[..., None]*([9, 54, 40] if design.her else [8, 37, 26])
    if design.her:
        mark = np.hypot(across-56, height-design.eye+17)
        paint += ([54, 36, 38]-paint)*smooth(1.46, .71, mark)[..., None]
    ridge = height-design.nose
    tip = np.hypot((across+.52*ridge-.65)/1.8, (ridge-.8)/4.2)
    paint -= smooth(1.46, .1, tip)[..., None]*[68, 89, 82]
    light = np.exp(-((across-3)/1.65)**2-((ridge-4)/3.25)**2)
    paint += ([255, 255, 251]-paint)*light[..., None]
    return light


def lacquer(design, across, height, paint):
    position = 2*abs(across)/design.lip_span
    roll = np.maximum(0, 1-position**2)**.675
    lip = height-design.mouth-design.rest_curl*position**2
    flush = np.exp(-((lip+1.55)/2.85)**2)*roll
    petal = np.array([245., 143, 137] if design.her else [222., 146, 134])
    paint += (petal-paint)*flush[..., None]*(.62 if design.her else .21)
    seam = np.exp(-(lip/(.52+.24*position))**2)*smooth(1.055, .92, position)
    paint += ([87, 44, 47]-paint)*(seam*(.66+.34*position))[..., None]
    sparkle = np.exp(-((across-3)/3.18)**2-((lip+3.53)/.98)**2)
    gloss = sparkle*roll
    paint += ([255, 251, 247]-paint)*gloss[..., None]
    return gloss


def cartilage(paint, skin):
    down, right = np.indices((92, 144))
    north = (48-down)/38
    east = (right-72)/47
    radius = np.hypot(east/(1+.17*north), north)
    fold = np.exp(-((radius-.71)/.14)**2)*smooth(-.83, .08, north)
    concha = np.exp(-((east+.14)/.34)**2-((north+.12)/.38)**2)
    arc = np.exp(-((east+.39-.57*north)/.17)**2-((north-.22)/.36)**2)
    shadow = .11+.46*fold+.86*concha+.32*arc
    paint[648:740, 852:996] = skin-shadow[..., None]*[76, 115, 100]


def bake(who):
    design = Design(who)
    row, col = np.indices((1024, 1024))
    across = design.width*.5*np.sin((col+.5-512)/303)
    distance = abs(across)
    height = (381-row-.5)/2.4

    def wash(center, level, wide, tall):
        return np.exp(-((distance-center)/wide)**2-((height-level)/tall)**2)

    skin = np.array([255., 234, 222] if design.her else [252., 226, 216])
    paint = np.tile(skin, (1024, 1024, 1))
    gloss = powder(design, across, height, paint, wash)
    gloss += lacquer(design, across, height, paint)
    warm = np.array([232., 201, 192])
    shade = np.array([201., 162, 160])
    field = thresholds(design, row, col)
    data = np.stack([field, np.full_like(field, 255), 32+28*gloss], -1)
    paint[648:, 656:] = skin+(warm-skin)*smooth(663, 752, row[648:, 656:])[..., None]
    data[648:, 656:] = [65, 186, 32]
    cartilage(paint, skin)
    neck(paint, data, design, skin)
    data[656:, :416] = [240, 255, 96]
    tiles = ['1b1219' if design.her else '241b23', '39252c' if design.her else '322635',
             '965759' if design.her else '895752', 'deaaa3',
             'fffcf7' if design.her else 'faf9ff', 'fffaff', '742737' if design.her else '572f32',
             'd97881', 'fff6ec', 'ffefe9', 'fb897f', 'dc8d89', '936563', 'ab4657', 'faf0da', 'bd817d']
    for index, code in enumerate(tiles):
        left, top = 424+56*(index % 4), 670+76*(index//4)
        tile = np.s_[top:top+76, left:left+56]
        paint[tile] = list(bytes.fromhex(code))
        data[tile] = [232, 255, (128, 160, 128, 128, 96, 96, 192, 192, 192, 32, 32, 32, 32, 192, 96, 32)[index]]
    ratio = shade/warm if design.her else np.array([.78, .77, .81])
    ramp = smooth(.425, .56, np.linspace(0, 1, 608))[:, None]
    paint[989:1024, 416:] = 255*(ratio+(1-ratio)*ramp)
    atlas = image(paint).resize((2048, 2048), Image.Resampling.BICUBIC)
    decals(atlas, design)
    atlas.save(RAW/f'{who}.png')
    atlas.resize((1024, 1024), Image.Resampling.LANCZOS).save(RAW/f'{who}_lod1.png')
    image(data).save(f'public/characters/{who}/face_sdf.webp', lossless=True, method=6)
    print(who, 'R at left/center/right', data[380, [242, 512, 782], 0].astype(int))


if __name__ == '__main__':
    for character in ('her', 'him'):
        bake(character)
