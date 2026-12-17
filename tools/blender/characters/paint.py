"""Run 'python paint.py source' once. Review all original plates before baking."""
from concurrent.futures import ThreadPoolExecutor
from subprocess import run
import sys
from PIL import Image
import numpy as np
from rig import ROOT, SOURCE

PLATES = {
    'damask': 'Ivory brushed wool flannel jacquard, subtle pearl on warm ivory woven damask, exquisite small repeating symmetrical snow crystals in a fine elegant diagonal lattice of embroidered winter vines. Low contrast tone-on-tone, realistic soft fibres, subtle painterly variations. 6 motifs across.',
    'scarf': 'Wine red luxury merino scarf textile, tiny intricate braided vertical cables interleaved with stockinette stitches. One single narrow horizontal ornamental Nordic Fair Isle band of ivory eight-pointed snowflakes with tiny golden diamonds, crossing the whole image near the bottom. Real fine yarn fibres. No edges or fringe.',
    'strands': 'Hand painted anime hair texture sheet, entire image filled to all edges with long silky auburn chestnut hair locks flowing straight vertically top to bottom, many slender dark strands and golden copper painterly streaks on dark chocolate, a broken horizontal shimmering band of fine sharply tapered angular reflective strokes across the upper third. No parting, no head, no face, no background.',
    'indigo': 'Hand painted luxury anime hair texture atlas, seamless tileable, flat even lighting, no drop shadows, no text, NO head or face. Edge to edge, midnight indigo silk hair in parallel vertical ribbons, smooth long vertical blue black locks, fine individual hairline strokes running perfectly straight top to bottom, narrow luminous silver periwinkle angel ring of broken tapered brush strokes crossing horizontally at one third from the top, jewel blue reflections, soft value gradient, rich dark mass with delicate highlights. Premium fantasy character game albedo.',
}


def request(name):
    output = SOURCE / f'{name}.png'
    if not output.exists():
        prompt = 'Seamless tileable texture, square top-down scan, flat even lighting, no shadows, no text or objects. Premium fantasy RPG hand painted albedo. '+PLATES[name]
        run(['node', 'tools/gen-image.mjs', output, prompt, 'opaque', '1024x1024'], cwd=ROOT, check=True)


if __name__ == '__main__' and 'source' in sys.argv:
    SOURCE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(request, PLATES))
    review = Image.new('RGB', (512*len(PLATES), 512))
    for index, name in enumerate(PLATES):
        review.paste(Image.open(SOURCE / f'{name}.png').resize((512, 512)), (index*512, 0))
    review.save(SOURCE / 'plates.jpg', quality=96)


def bake(who):
    output = SOURCE / who
    output.mkdir(parents=True, exist_ok=True)
    atlas = Image.new('RGB', (1024, 1024))
    mask = Image.new('RGB', atlas.size)
    rng = np.random.default_rng(1712)
    rows, cols = np.mgrid[:496, :496]
    noise = rng.standard_normal(rows.shape)
    hair = 'strands' if who == 'her' else 'indigo'
    for index, name in enumerate(['damask', 'scarf', hair, 'grain']):
        if name != 'grain':
            image = Image.open(SOURCE / (name+'.png')).convert('RGB').resize((496, 496), Image.Resampling.LANCZOS)
            luma = np.array(image.convert('L'), float)
        if name == 'damask':
            value = (luma - luma.mean()) * 1.25 + 237
        elif name == 'scarf':
            if who == 'her':
                value = np.asarray(image, float)*[1.59, 1.45, 1.65]+[12, 12, 22]
            else:
                value = (luma-luma.mean())*2+180
        elif name == 'strands':
            value = np.sqrt(luma/52)*146 + 29 + 89*np.exp(-((rows-159)/13)**2)
        elif name == 'indigo':
            value = 37 + luma*1.85 + 29*np.exp(-((rows-159)/13)**2)
        else:
            value = 239 + 5*noise + 4*np.sin(cols*1.6+np.sin(rows*.5))
        if value.ndim == 2:
            value = np.repeat(value[..., None], 3, axis=2)
        left, top = 512*(index % 2), 512*(index // 2)
        atlas.paste(Image.fromarray(np.pad(value.clip(0,255).astype('uint8'), ((8,8),(8,8),(0,0)), 'edge')), (left,top))
        mask.paste((index*85, (198,225,96,142)[index], 0), (left,top,left+512,top+512))
    atlas.save(output/'paint.png')
    atlas.save(output/'paint.webp', quality=89, method=6)
    mask.save(output/'mask.webp', lossless=True)
    ramp = Image.new('RGB', (128,8))
    for kind in range(8):
        shade = [(144,125,156),(130,117,151),(169,116,103),(244,182,173),
                 (140,100,143),(236,172,168),(184,184,218),(151,108,146)][kind]
        for column in range(128):
            ramp.putpixel((column,kind), shade if column<50 else (218,201,218) if column<72 else (255,250,239))
    ramp.save(output/'ramp.webp', lossless=True)
    print(who, 'total WebP', sum(path.stat().st_size for path in output.glob('*.webp')))


if __name__ == '__main__' and 'source' not in sys.argv:
    for character in ['her', 'him']:
        bake(character)
