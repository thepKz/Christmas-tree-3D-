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
    vertical = (height-(.094 if design.her else .046)*design.aperture)*2/design.iris_height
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
    gem = ink+brush*(.18 if design.her else .26)+silver[..., None]*(.35 if design.her else .53)
    gem += smooth(.11, -.72, vertical)[..., None]*[8, 8, 9]
    gem += (ink-gem)*np.maximum(.71*smooth(.04, .66, vertical), smooth(.808, .943, radius))[..., None]
    crescent = smooth(-.24, -.7, vertical)*smooth(.48, .68, radius)*smooth(.86, .78, radius)
    gem += crescent[..., None]*[26, 28, 33]
    pupil = np.hypot(horizontal*1.06, vertical-.035)
    gem += (ink*.52-gem)*smooth(.456, .38, pupil)[..., None]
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
               (14, 9, 11, -26), (-103, 18, 18, 24), (-242, 32, 15, 9), (-378, 17, 11, 0)]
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
    ridge = height[:, None]-design.nose
    flank = np.exp(-((abs(east)-29-.31*ridge)/21)**2-((ridge-14)/22)**2)
    progress -= (.21 if design.her else .24)*flank*np.tanh(east/14)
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
    bangs = smooth(-16, 14, penumbra)
    radius = 25 if design.her else 21
    slope = .94 if design.her else .83
    jawline = -100+slope*(np.hypot(distance, radius)-radius)+.008*np.maximum(distance-38, 0)**2
    jaw = smooth(16, -3, height-jawline)
    side = smooth(60, 91, distance)
    cavity = wash(design.center, design.eye+8, 25, 10)
    occlusion = np.clip((.49 if design.her else .43)*bangs+.52*jaw+.23*side+.13*cavity, 0, .92)
    tone = np.array([201., 151, 148] if design.her else [181., 139, 136])
    paint += (tone-skin)*occlusion[..., None]
    paint -= bangs[..., None]*[5, 9, 8]
    paint += pigment[..., None]*(.08+occlusion[..., None])*[7, 13, 11]
    return occlusion, pigment


def powder(design, across, height, paint, wash):
    distance = abs(across)
    cheek = design.eye-19
    if design.her:
        rouge = read('rouge')
        decal = sample(rouge, .5+(distance-46)/85, .5-(height-cheek)/51)
        paint += (decal-rouge[:32].mean(axis=(0, 1)))*wash(46, cheek, 28, 15)[..., None]*.33
    contour = wash(67, cheek-26, 19, 26)+.38*wash(55, design.mouth-8, 20, 17)
    paint -= contour[..., None]*[30, 43, 39]
    paint -= wash(49, cheek, 28, 15)[..., None]*([2, 30, 19] if design.her else [2, 21, 16])
    paint += wash(51, cheek+4, 13, 3)[..., None]*[6, 8, 9]
    position = (distance-design.center)*2/design.span
    lower = design.eye+design.tilt*position+design.aperture*design.arch(np.clip(position,-1,1), -1)
    under = height-lower
    reach = np.exp(-abs(position)**3)
    shadow = wash(design.center, design.eye+6, 25, 10)+.41*wash(54, design.eye+3, 9, 7)
    paint -= shadow[..., None]*([13, 40, 34] if design.her else [14, 23, 22])
    paint -= (reach*np.exp(-((under+.85)/1.75)**2))[..., None]*[26, 52, 47]
    paint -= (reach*np.exp(-((under+7.8)/2.2)**2))[..., None]*([16, 32, 26] if design.her else [9, 17, 16])
    glimmer = np.exp(-((position+.19)/.65)**2-((under+4.24)/1.94)**2)
    paint += glimmer[..., None]*([22, 39, 41] if design.her else [11, 19, 21])
    paint -= wash(17, design.eye-2, 4, 3)[..., None]*[6, 35, 32]
    if design.her:
        mark = np.hypot(across-54, height-design.eye+15.6)
        paint += ([54, 36, 38]-paint)*smooth(1.45, .67, mark)[..., None]


def modelling(design, across, height, paint, wash):
    ridge = height-design.nose
    distance = abs(across)
    side = np.exp(-((distance-9-.15*ridge)/6.7)**2-((ridge-17)/22)**2)
    paint -= side[..., None]*[31, 46, 40]
    paint -= wash(0, design.nose, 14, 9)[..., None]*([5, 34, 25] if design.her else [8, 20, 17])
    paint -= wash(0, design.nose-6, 13, 3.6)[..., None]*[40, 59, 52]
    paint -= wash(15, design.nose-4, 2.4, 3.8)[..., None]*[18, 28, 28]
    nostril = np.exp(-((distance-8.25)/3.5)**2-((ridge+6.25-.27*(distance-8))/1.47)**2)
    paint -= nostril[..., None]*[97, 89, 76]
    paint += wash(11, design.nose-2, 3.4, 2.1)[..., None]*[14, 15, 16]
    paint += wash(0, design.nose+21, 3.2, 16)[..., None]*[12, 15, 18]
    paint += wash(0, design.nose+1, 4.8, 3.4)[..., None]*[18, 43, 45]
    paint -= wash(0, design.nose-15, 3.1, 6)[..., None]*[14, 24, 22]
    paint += wash(5, design.nose-16, 2.1, 6)[..., None]*[8, 11, 13]
    paint -= wash(0, design.mouth-design.lower_lip-2.5, 12, 3.1)[..., None]*[28, 44, 39]
    paint += wash(0, -81, 14, 8)[..., None]*[7, 9, 12]


def lacquer(design, across, height, paint):
    position = 2*abs(across)/design.lip_span
    bow = np.exp(-((position-.32)/.21)**2)
    roll = np.maximum(0, 1-position**2)**.675
    cupid = (.87 if design.her else .51)*bow-.27*np.exp(-(position/.19)**2)
    lip = height-design.mouth-cupid-(1.25 if design.her else .1)*position**2
    volume = roll*(1 if design.her else .73)
    top = lip-(5.3+2.1*np.exp(-((position-.32)/.24)**2))*volume
    bottom = lip+design.lower_lip*volume
    feather = smooth(1.7, -1.5, top)*smooth(-1.9, 2, bottom)*smooth(1.12, .86, position)
    petal = np.array([204., 69, 93] if design.her else [184., 92, 99])
    stain = .46+.54*np.exp(-((lip-.75)/4.5)**2)
    tint = petal+smooth(.6, -3, lip)[..., None]*[12, 28, 23]
    atlas = np.asarray(Image.open(RAW/'satin.png').convert('L'), dtype=float)
    grain = sample(atlas, .5+across/80, .5-lip/66)
    flecks = np.clip((grain-atlas.mean())/max(1., atlas.std()), -2, 2)
    tint += flecks[..., None]*3.1
    paint += (tint-paint)*(feather*stain)[..., None]
    paint -= (np.exp(-(lip/1.26)**2)*smooth(1.1, .82, position))[..., None]*[46, 50, 44]
    sparkle = 1.52*np.exp(-((across+3.4)/7.4)**2-((lip+design.lower_lip*.46*volume)/1.92)**2)
    sparkle += .92*np.exp(-((across-6.8)/2.9)**2-((lip+4.1*volume)/1.55)**2)
    sparkle += .48*np.exp(-((position-.28)/.18)**2-(top/1.05)**2)
    gloss = np.clip(sparkle*(1+.18*flecks)*(1 if design.her else .44), 0, 1)*roll
    paint += ([255, 241, 234]-paint)*(.85*gloss[..., None])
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
    occlusion, pigment = glaze(design, height, across, paint, skin, wash)
    powder(design, across, height, paint, wash)
    modelling(design, across, height, paint, wash)
    gloss = lacquer(design, across, height, paint)
    gloss += (.83 if design.her else .72)*wash(0, design.nose+1.7, 4.6, 2.9)
    warm = np.array([232., 201, 192])
    shade = np.array([201., 162, 160])
    field = thresholds(design, row, col)
    bias = 12*(occlusion+occlusion[:, ::-1])
    field = np.maximum(1, field-bias*(1-.38*smooth(194, 229, field)))
    data = np.stack([field, 255*(1-occlusion), 32+28*gloss], -1)
    paint[648:, 656:] = skin+(warm-skin)*smooth(663, 752, row[648:, 656:])[..., None]
    data[648:, 656:] = [65, 186, 32]
    cartilage(paint, skin)
    neck(paint, data, design, skin, pigment)
    paint[670:, :416] = insert(design)
    data[656:, :416] = [240, 255, 96]
    tiles = ['1b1219' if design.her else '241b23', '39252c' if design.her else '322635',
             '965759' if design.her else '895752', 'deaaa3',
             'fffcf7' if design.her else 'e8e6ef', 'b6b4c3', '742737' if design.her else '572f32',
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
