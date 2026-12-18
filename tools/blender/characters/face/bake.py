"""Winter diffuse and directional shadow atlas. Use system Python with NumPy and Pillow."""
import numpy as np
from PIL import Image

from sources import RAW
from winter_face import Design
from face_paint import image, sample, smooth


def insert(design):
    down, across = np.indices((354, 416))
    position = (across+.5-208)/190
    band = (834-670-down-.5)/284+.5
    along = np.clip(position, -1, 1)
    upper, lower = design.arch(along, 1), design.arch(along, -1)
    height = design.aperture*(lower+(upper-lower)*band)+design.tilt*along
    horizontal = (position+.034)*design.span/design.iris_width
    vertical = (height-(.12 if design.her else .018)*design.aperture)*2/design.iris_height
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
    gem = ink+brush*(.23 if design.her else .32)+silver[..., None]*(.36 if design.her else .48)
    gem += smooth(.08, -.74, vertical)[..., None]*[16, 16, 23]
    shade = smooth(.02, .43, vertical)
    rim = smooth(.72, .911, radius)
    gem += (ink-gem)*np.maximum(.88*shade, rim)[..., None]
    crescent = smooth(-.17, -.72, vertical)*smooth(.47, .65, radius)*smooth(.86, .74, radius)
    gem += crescent[..., None]*[32, 34, 41]
    pupil = np.hypot(horizontal*1.14, vertical-.065)
    gem += (ink*.51-gem)*smooth(.49, .40, pupil)[..., None]
    white = [249., 243, 241]-smooth(.58, .77, band)[..., None]*[42, 47, 42]
    white -= smooth(.58, 1, abs(position))[..., None]*[10, 22, 18]
    return white+(gem-white)*smooth(1.015, .985, radius)[..., None]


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
    blush = wash(40, design.eye-26, 39, 10)
    paint -= blush[..., None]*([0, 25, 12] if design.her else [0, 11, 6])
    corner = wash(design.center+design.span*.45, design.eye+3, 10, 8)
    paint -= corner[..., None]*([7, 50, 35] if design.her else [6, 23, 19])
    paint -= wash(18, design.eye-2, 5, 3)[..., None]*[4, 29, 22]
    if design.her:
        mark = np.hypot(across-54, height-design.eye+16)
        paint += ([54, 36, 38]-paint)*smooth(1.46, .71, mark)[..., None]
    ridge = height-design.nose
    bridge = np.exp(-((across+.11*ridge-1.1)/1.48)**2)
    taper = smooth(-1, 4, ridge)*smooth(23, 6, ridge)
    paint -= (bridge*taper)[..., None]*([21, 35, 30] if design.her else [31, 45, 38])
    tip = np.hypot((across+.53*ridge-.8)/1.48, (ridge-.7)/4.2)
    paint -= smooth(1.4, .12, tip)[..., None]*[65, 88, 77]


def lacquer(design, across, height, paint):
    position = 2*abs(across)/design.lip_span
    roll = np.maximum(0, 1-position**2)**.675
    lip = height-design.mouth-design.rest_curl*position**2
    flush = np.exp(-((lip+.55)/3.7)**2)*roll
    petal = np.array([224., 126, 138] if design.her else [201., 126, 124])
    paint += (petal-paint)*flush[..., None]*(.74 if design.her else .33)
    seam = np.exp(-(lip/.83)**2)*smooth(1.05, .89, position)
    paint += ([85, 37, 46]-paint)*seam[..., None]
    sparkle = np.exp(-((across+3)/4.7)**2-((lip+2.64)/.82)**2)
    gloss = sparkle*roll*(.87 if design.her else .32)
    paint += ([255, 246, 236]-paint)*gloss[..., None]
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

    skin = np.array([248., 224, 214] if design.her else [243., 218, 209])
    paint = np.tile(skin, (1024, 1024, 1))
    powder(design, across, height, paint, wash)
    gloss = lacquer(design, across, height, paint)
    gloss += .69*wash(3.0, design.nose+3, 1.7, 1.2)
    warm = np.array([232., 201, 192])
    shade = np.array([201., 162, 160])
    field = thresholds(design, row, col)
    data = np.stack([field, np.full_like(field, 255), 32+28*gloss], -1)
    paint[648:, 656:] = skin+(warm-skin)*smooth(663, 752, row[648:, 656:])[..., None]
    data[648:, 656:] = [65, 186, 32]
    cartilage(paint, skin)
    neck(paint, data, design, skin)
    paint[670:, :416] = insert(design)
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
    image(paint).save(RAW/f'{who}.png')
    image(data).save(f'public/characters/{who}/face_sdf.webp', lossless=True, method=6)
    print(who, 'R at left/center/right', data[380, [242, 512, 782], 0].astype(int))


if __name__ == '__main__':
    for character in ('her', 'him'):
        bake(character)
