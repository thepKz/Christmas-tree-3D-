"""Winter diffuse and directional shadow atlas. Use system Python with NumPy and Pillow."""
import numpy as np
from PIL import Image

from sources import RAW
from winter_face import Design
from face_paint import image, read, sample, smooth


def insert(design):
    down, across = np.indices((354, 416))
    position = (across+.5-208)/190
    band = (834-670-down-.5)/284+.5
    arch = np.maximum(0, 1-position**2)**(.665 if design.her else .76)
    height = arch*design.aperture*((1+.063*position)*band-.445)
    horizontal = (position+.025)*design.span/design.iris_width
    vertical = (height-.054*design.aperture)*2/design.iris_height
    radius = np.hypot(horizontal, vertical)
    source = np.asarray(Image.open(RAW/('cider.png' if design.her else 'spruce.png')).convert('RGB'), dtype=float)
    gem = sample(source, .5+horizontal*.46, .5-vertical*.46)
    ink = np.array([56., 19, 41] if design.her else [15., 28, 52])
    gem += ([18, 12, 8] if design.her else [5, 21, 15]) * smooth(.35, -.6, vertical)[..., None]
    gem += (ink-gem)*np.maximum(.68*smooth(.06, .79, vertical), smooth(.862, .963, radius))[..., None]
    gold = np.array([255., 224, 152] if design.her else [173., 255, 239])
    crescent = smooth(-.2, -.64, vertical)*smooth(.51, .73, radius)*smooth(.89, .8, radius)
    gem += (gold-gem)*crescent[..., None]*.52
    pupil = np.hypot(horizontal*1.06, vertical-.035)
    gem += (gold-gem)*(.62*smooth(.44, .4, pupil)*smooth(.4, -.4, vertical))[..., None]
    gem += (ink*.63-gem)*smooth(.394, .361, pupil)[..., None]
    white = [255., 248, 245]-smooth(.728, .86, band)[..., None]*[46, 49, 32]
    white -= smooth(.64, 1, abs(position))[..., None]*[6, 19, 16]
    return white+(gem-white)*smooth(1.015, .985, radius)[..., None]


def thresholds(design, row, col):
    """Nine nested masks at pi/8 steps. Signed normal distances to cheek curves and nose wedge."""
    height = (381-row[:, 0]-.5)/2.4
    east = col+.5-512
    cheek = np.exp(-((height+18)/(21 if design.her else 16))**2)
    brow = np.exp(-((height-design.eye-9)/14)**2)
    nose = np.exp(-((height-design.nose)/8)**2)
    chin = smooth(-55, -99, height)
    profile = [(435, 14, 12, 0), (296, 42, 19, 7), (161, 50, 24, 12),
               (14, 9, 11, 21), (-103, 18, 18, 24), (-242, 32, 15, 9), (-387, 17, 11, 0)]
    distances = [np.full_like(east, 116.)]
    for step, (center, radius, temple, tip) in enumerate(profile, 1):
        boundary = center+radius*cheek-temple*brow+tip*nose-58*chin
        normal = np.hypot(1, np.gradient(boundary))
        field = (boundary[:, None]-east)/normal[:, None]
        if step in (2, 3, 4):
            level = (height[:, None]-design.nose+3)*2.4
            reach = (14 if design.her else 17)+(step-2)*9
            wedge = np.maximum(abs(level+.16*(east-7))-.21*(east-3), east-reach)
            field = np.minimum(field, wedge)
        distances.append(np.minimum(field, distances[-1]))
    distances.append(np.full_like(east, -116.))
    progress = np.zeros_like(east)
    for frame, (near, far) in enumerate(zip(distances, distances[1:])):
        crossing = (near >= 0) & (far < 0)
        progress[crossing] = (frame+near[crossing]/(near[crossing]-far[crossing]))/8
    back = smooth(476, 506, abs(east))
    return np.clip((progress*(1-back)+.05*back)*255+.5, 1, 254)


def bake(who):
    design = Design(who)
    row, col = np.indices((1024, 1024))
    distance = design.width*.5*abs(np.sin((col+.5-512)/303))
    height = (381-row-.5)/2.4

    def wash(center, level, wide, tall):
        return np.exp(-((distance-center)/wide)**2-((height-level)/tall)**2)

    skin = np.array([255., 233, 218] if design.her else [255., 227, 210])
    paint = np.tile(skin, (1024, 1024, 1))
    rouge = read('rouge')
    cheek = design.eye-29
    decal = sample(rouge, .5+(distance-49)/78, .5-(height-cheek)/51)
    paint += (decal-rouge[:32].mean(axis=(0, 1)))*wash(49, cheek, 46, 29)[..., None]*(.73 if design.her else .42)
    for center, drop in ((56, 2), (59, 1.5), (38, -4)):
        paint += wash(center, cheek+drop, 1.32, .94)[..., None]*[20, 40, 33]
    paint -= wash(0, design.nose-1, 9, 5)[..., None]*[0, 27, 22]
    paint += wash(0, design.nose+1.7, 2.5, 1.28)[..., None]*[14, 44, 45]
    paint -= wash(0, design.mouth-1, 17, 5)[..., None]*[3, 25, 19]
    paint -= wash(1, design.mouth-8, 9, 2)[..., None]*[3, 16, 13]
    paint -= wash(43, design.eye+12, 25, 10)[..., None]*[7, 27, 24]
    paint -= wash(45, design.eye-10, 22, 6)[..., None]*[1, 14, 13]
    fringe = 60-20*wash(8, 39, 14, 47)-14*wash(62, 42, 22, 51)
    occlusion = (.11*wash(43, design.eye+11, 33, 11)+.16*smooth(60, 93, distance)
                 +.27*smooth(fringe-8, fringe+13, height)+.23*smooth(-71, -103, height))
    paint -= occlusion[..., None]*[32, 106, 96]
    data = np.stack([thresholds(design, row, col), 255*(1-occlusion), np.full_like(row, 32)], -1)
    paint[648:, 656:] = skin-smooth(675, 956, row[648:, 656:])[..., None]*[16, 61, 54]
    data[648:, 656:] = [65, 186, 32]
    paint[670:, :416] = insert(design)
    data[656:, :416] = [240, 255, 96]
    tiles = ['301826' if design.her else '1a1626', '6a313d' if design.her else '352537', 'c68280', 'f2ad9d',
             'fffdf8', 'fff3d0' if design.her else 'd9ffff', '632139', 'ec7883', 'fff7ed', 'fff6df',
             'fb897f', 'ea777e', 'b96066', 'ab4657', 'faf0da', 'd68680']
    for index, code in enumerate(tiles):
        left, top = 424+56*(index % 4), 670+76*(index//4)
        tile = np.s_[top:top+76, left:left+56]
        paint[tile] = list(bytes.fromhex(code))
        data[tile] = [232, 255, (128, 160, 128, 128, 96, 96, 192, 192, 192, 32, 32, 32, 32, 192, 96, 32)[index]]
    shade = np.array([.91, .70, .73])
    ramp = smooth(.425, .56, np.linspace(0, 1, 608))[:, None]
    paint[989:1024, 416:] = 255*(shade+(1-shade)*ramp)
    image(paint).save(RAW/f'{who}.png')
    image(data).save(f'public/characters/{who}/face_sdf.webp', lossless=True, method=6)
    print(who, 'R at left/center/right', data[380, [242, 512, 782], 0].astype(int))


if __name__ == '__main__':
    for character in ('her', 'him'):
        bake(character)
