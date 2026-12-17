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
    vertical = (height-.154*design.aperture)*2/design.iris_height
    radius = np.hypot(horizontal, vertical)
    source = np.asarray(Image.open(RAW/('sumi.png' if design.her else 'graphite.png')).convert('RGB'), dtype=float)
    ink = np.array([18., 15, 20] if design.her else [29., 26, 32])
    brush = sample(source, .5+horizontal*.45, .5-vertical*.45)
    if not design.her:
        brush = .28*brush+.72*brush.mean(axis=-1, keepdims=True)
    gem = ink+brush*(.44 if design.her else .54)
    gem += smooth(.11, -.72, vertical)[..., None]*[8, 8, 9]
    gem += (ink-gem)*np.maximum(.71*smooth(.04, .66, vertical), smooth(.808, .943, radius))[..., None]
    crescent = smooth(-.24, -.7, vertical)*smooth(.48, .68, radius)*smooth(.86, .78, radius)
    gem += crescent[..., None]*[20, 21, 24]
    pupil = np.hypot(horizontal*1.11, vertical-.035)
    gem += (ink*.55-gem)*smooth(.415, .349, pupil)[..., None]
    white = [249., 243, 241]-smooth(.58, .77, band)[..., None]*[42, 47, 42]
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


def neck(paint, data, design, skin, pigment):
    """Neck island below the ears. V follows distance down from the rig pivot in mm."""
    row, col = np.indices((229, 368))
    drop = 80+(row+744.5-784)/2
    across = (col+656.5-832)/3.45
    edge = abs(across)
    contour = (120 if design.her else 136)-.83*np.hypot(across-2, 4)
    cool = np.array([188., 165, 172])
    shade = np.array([202., 156, 151]) if design.her else cool
    feather = 4.5 if design.her else 1.8
    shadow = smooth(contour+feather, contour-feather, drop)
    core = smooth(115, 94, drop)
    turn = smooth(24, 46, edge)
    tendon = np.exp(-((edge-34+.29*(drop-117))/2.3)**2)*smooth(144, 116, drop)
    tone = .10+.84*shadow+.28*turn+.27*core+.24*tendon
    tone += pigment[744:973, 656:]*.08
    paint[744:973, 656:] = skin+(shade-skin)*tone[..., None]
    data[744:973, 656:, 1] = 255-62*tone


def glaze(design, height, across, paint, skin, wash):
    """Keep the painted cast shadow on the hair side, even when R is sampled in reverse."""
    source = np.asarray(Image.open(RAW/'veil.png').convert('RGB').resize((1024, 1024)), dtype=float)
    pigment = np.clip((source[..., 1].mean()-source[..., 1])/60, -.9, .9)
    distance = abs(across)
    if design.her:
        locks = [(-88, -18), (-68, -4), (-46, -1), (-41, -4), (-31, 1), (-22, -2),
                 (-11, 2), (1, 2), (12, 7), (23, 22), (37, 55), (59, 30), (75, 4), (88, -15)]
    else:
        locks = [(-90, 18), (-78, -7), (-60, 22), (-53, 11), (-43, 42), (-25, 12),
                 (-15, 1), (-12, 22), (3, -4), (14, -10), (18, 23), (32, 7),
                 (36, 44), (60, 39), (80, -4), (87, 18)]
    fringe = np.interp(across, *zip(*locks))
    penumbra = height-fringe+pigment*2
    bangs = .72*smooth(-11, 7, penumbra)+.28*smooth(-3, 1, penumbra)
    radius = 8 if design.her else 4.5
    slope = .81 if design.her else .62
    jawline = -100+slope*(np.hypot(distance, radius)-radius)+.008*np.maximum(distance-38, 0)**2
    jaw = smooth(16, -3, height-jawline)
    side = smooth(60, 91, distance)
    cavity = wash(design.center, design.eye+8, 25, 10)
    occlusion = np.clip(.48*bangs+.33*jaw+.16*side+.13*cavity, 0, .92)
    tone = np.array([201., 151, 148] if design.her else [181., 139, 136])
    paint += (tone-skin)*occlusion[..., None]
    paint += pigment[..., None]*(.08+occlusion[..., None])*[7, 13, 11]
    return occlusion, pigment


def bake(who):
    design = Design(who)
    row, col = np.indices((1024, 1024))
    across = design.width*.5*np.sin((col+.5-512)/303)
    distance = abs(across)
    height = (381-row-.5)/2.4

    def wash(center, level, wide, tall):
        return np.exp(-((distance-center)/wide)**2-((height-level)/tall)**2)

    skin = np.array([255., 245, 237] if design.her else [246., 229, 219])
    paint = np.tile(skin, (1024, 1024, 1))
    if design.her:
        rouge = read('rouge')
        cheek = design.eye-15
        decal = sample(rouge, .5+(distance-45)/89, .5-(height-cheek)/32)
        paint += (decal-rouge[:32].mean(axis=(0, 1)))*wash(45, cheek, 26, 7)[..., None]*.32
        mark = np.hypot(across-54, height-cheek+.6)
        paint += ([54, 36, 38]-paint)*smooth(1.45, .67, mark)[..., None]
        lip = height-design.mouth
        arch = np.maximum(0, 1-(distance/(.54*design.lip_span))**2)
        bow = arch*(4.55+1.85*np.exp(-((distance-6)/4.5)**2))
        petal = smooth(-.7, 1, lip)*smooth(bow+1.35, bow-1.7, lip)*arch
        paint -= petal[..., None]*[6, 37, 26]
        lower = smooth(-10*arch-1, -6.6*arch, lip)*smooth(2, 0, lip)*arch
        paint -= lower[..., None]*[2, 31, 23]
        paint -= wash(1, design.mouth-9.3, 9.4, 1.4)[..., None]*[18, 32, 26]
        shine = np.exp(-((across+2)/6)**2-((lip+4)/1.35)**2)
        paint += shine[..., None]*[4, 25, 24]
        paint -= wash(49, cheek-.9, 25, 8.2)[..., None]*[2, 12, 10]
        paint -= wash(0, design.nose, 8.5, 6.8)[..., None]*[3, 16, 12]
    else:
        paint -= wash(5, design.mouth-2, 9.7, 1.4)[..., None]*[5, 10, 8]
    ridge = height-design.nose-1.45
    edge = across+.085*ridge
    if design.her:
        nose = smooth(-1.2, .49, edge)*smooth(13.5, 7, edge+.73*abs(ridge-4))
        paint -= nose[..., None]*[18, 32, 27]
    else:
        plane = abs(ridge-6)+1.29*abs(edge-1)
        nose = smooth(1.3, .62, edge)*smooth(8.5, 6.9, plane)
        paint -= nose[..., None]*[67, 83, 75]
    paint -= wash(1, design.nose-3, 5.8, 2.6)[..., None]*[7, 13, 11]
    paint += wash(0, design.nose+1, 1.9, 1.4)[..., None]*[5, 8, 8]
    paint -= wash(design.center, design.eye+8, 24, 7)[..., None]*[9, 19, 17]
    paint -= wash(design.center, design.eye-8, 19, 2.6)[..., None]*[6, 17, 15]
    occlusion, pigment = glaze(design, height, across, paint, skin, wash)
    warm = np.array([232., 201, 192])
    shade = np.array([201., 162, 160])
    field = thresholds(design, row, col)
    bias = 12*(occlusion+occlusion[:, ::-1])
    field = np.maximum(1, field-bias*(1-.38*smooth(194, 229, field)))
    data = np.stack([field, 255*(1-occlusion), np.full_like(row, 32)], -1)
    paint[648:, 656:] = skin+(warm-skin)*smooth(663, 752, row[648:, 656:])[..., None]
    data[648:, 656:] = [65, 186, 32]
    neck(paint, data, design, skin, pigment)
    paint[670:, :416] = insert(design)
    data[656:, :416] = [240, 255, 96]
    tiles = ['160f17' if design.her else '211b26', '38232a' if design.her else '292332',
             'ac7773' if design.her else '785958', 'deaaa3',
             'fffcf7' if design.her else 'e8e6ef', 'b6b4c3', '784653' if design.her else '442932',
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
