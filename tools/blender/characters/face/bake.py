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
    along = np.clip(position, -1, 1)
    upper, lower = design.arch(along, 1), design.arch(along, -1)
    height = design.aperture*(lower+(upper-lower)*band)+design.tilt*along
    horizontal = (position+.021)*design.span/design.iris_width
    vertical = (height-.215*design.aperture)*2/design.iris_height
    radius = np.hypot(horizontal, vertical)
    source = np.asarray(Image.open(RAW/('sumi.png' if design.her else 'slate.png')).convert('RGB'), dtype=float)
    ink = np.array([18., 15, 20] if design.her else [29., 26, 32])
    brush = sample(source, .5+horizontal*.45, .5-vertical*.45)
    if not design.her:
        brush = .28*brush+.72*brush.mean(axis=-1, keepdims=True)
    gem = ink+brush*(.40 if design.her else .52)
    gem += (ink-gem)*np.maximum(.71*smooth(.04, .66, vertical), smooth(.808, .943, radius))[..., None]
    crescent = smooth(-.24, -.7, vertical)*smooth(.48, .68, radius)*smooth(.86, .78, radius)
    gem += crescent[..., None]*[16, 17, 20]
    pupil = np.hypot(horizontal*1.06, vertical-.035)
    gem += (ink*.55-gem)*smooth(.415, .349, pupil)[..., None]
    white = [249., 243, 241]-smooth(.625, .82, band)[..., None]*[47, 48, 38]
    white -= smooth(.58, 1, abs(position))[..., None]*[10, 22, 18]
    return white+(gem-white)*smooth(1.015, .985, radius)[..., None]


def thresholds(design, row, col):
    """Nine nested masks at pi/8 steps. Signed normal distances to cheek curves and nose wedge."""
    height = (381-row[:, 0]-.5)/2.4
    east = col+.5-512
    cheek = np.exp(-((height+13)/(23 if design.her else 17))**2)
    brow = np.exp(-((height-design.eye-9)/14)**2)
    nose = np.exp(-((height-design.nose)/7)**2)
    chin = smooth(-60, -103, height)
    profile = [(435, 14, 12, 0), (296, 42, 19, 7), (161, 50, 24, 12),
               (14, 9, 11, -26), (-103, 18, 18, 24), (-242, 32, 15, 9), (-387, 17, 11, 0)]
    distances = [np.full_like(east, 116.)]
    for step, (center, radius, temple, tip) in enumerate(profile, 1):
        boundary = center+radius*cheek-temple*brow+tip*nose-58*chin
        normal = np.hypot(1, np.gradient(boundary))
        field = (boundary[:, None]-east)/normal[:, None]
        if step in (2, 3):
            level = (height[:, None]-design.nose+3)*2.4
            reach = (10 if design.her else 14)+(step-2)*6
            wedge = np.maximum(abs(level+.13*(east-6))-.25*(east-2), east-reach)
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
    across = design.width*.5*np.sin((col+.5-512)/303)
    distance = abs(across)
    height = (381-row-.5)/2.4

    def wash(center, level, wide, tall):
        return np.exp(-((distance-center)/wide)**2-((height-level)/tall)**2)

    skin = np.array([255., 243, 236] if design.her else [246., 231, 223])
    paint = np.tile(skin, (1024, 1024, 1))
    if design.her:
        rouge = read('rouge')
        cheek = design.eye-15
        decal = sample(rouge, .5+(distance-45)/89, .5-(height-cheek)/32)
        paint += (decal-rouge[:32].mean(axis=(0, 1)))*wash(45, cheek, 26, 7)[..., None]*.32
        mark = np.hypot(across-54, height-cheek+.6)
        paint += ([54, 36, 38]-paint)*smooth(1.45, .67, mark)[..., None]
        lip = height-design.mouth
        arch = np.maximum(0, 1-(distance/17)**2)
        bow = arch*(3.35+1.15*np.exp(-((distance-6)/4)**2))
        petal = smooth(-.5, 1.1, lip)*smooth(bow+1, bow-1.3, lip)*arch
        paint -= petal[..., None]*[11, 39, 32]
        paint -= (smooth(-7.2*arch, -3.2*arch+.1, lip)*smooth(2, 0, lip)*arch)[..., None]*[5, 31, 25]
        paint -= wash(1, design.mouth-7, 9.2, 1.2)[..., None]*[16, 25, 21]
    ridge = height-design.nose-1.45
    edge = across+.085*ridge
    nose = smooth(-1.7, .9, edge)*smooth(9, 3, edge+.66*abs(ridge))
    paint -= nose[..., None]*([18, 32, 27] if design.her else [25, 33, 30])
    paint -= wash(1, design.nose-3, 5.8, 2.6)[..., None]*[7, 13, 11]
    paint += wash(0, design.nose+1, 1.9, 1.4)[..., None]*[5, 8, 8]
    paint -= wash(design.center, design.eye+8, 24, 7)[..., None]*[9, 19, 17]
    paint -= wash(design.center, design.eye-8, 19, 3.3)[..., None]*[6, 17, 15]
    fringe = 60-20*wash(8, 39, 14, 47)-14*wash(62, 42, 22, 51)
    occlusion = (.11*wash(43, design.eye+11, 33, 11)+.16*smooth(60, 93, distance)
                 +.27*smooth(fringe-8, fringe+13, height)+.23*smooth(-71, -103, height))
    warm = np.array([232., 201, 192])
    shade = np.array([201., 162, 160])
    shadow = warm if design.her else np.array([214., 193, 192])
    paint += (shadow-skin)*np.minimum(1., 2.1*occlusion[..., None])
    data = np.stack([thresholds(design, row, col), 255*(1-occlusion), np.full_like(row, 32)], -1)
    paint[648:, 656:] = skin+(shadow-skin)*smooth(675, 870, row[648:, 656:])[..., None]
    paint[648:, 656:] += ((shade if design.her else [174, 155, 158])-shadow)*smooth(870, 912, row[648:, 656:])[..., None]
    data[648:, 656:] = [65, 186, 32]
    paint[670:, :416] = insert(design)
    data[656:, :416] = [240, 255, 96]
    tiles = ['160f17' if design.her else '211b26', '38232a' if design.her else '292332', 'ac7773', 'deaaa3',
             'fffcf7' if design.her else 'd5d3dd', 'adb3bd', '845057' if design.her else '502f33',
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
