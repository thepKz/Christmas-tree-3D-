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
    'filigree': 'Macro texture of a single perfectly brushed silk hair lock, filling the entire square. Vertical flow top to bottom, extremely delicate calligraphic wisps grouped into broad soft airbrushed curves, muted warm brown monochrome, very low contrast and smooth. No hard streaks, no stripes, no shine band, no parting, no face, no edges.',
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


def silk(luma, rows, cols, her):
    across, height = cols/495, rows/495
    fibres = np.clip((luma-luma.mean())/max(1,luma.std()),-2,2)
    flow = across+.004*np.sin(7*height+11*across)
    brush = .5+.24*np.sin(74*flow)+.15*np.cos(198*flow)+.11*np.sin(353*flow)
    offset = height-.32+.006*np.sin(56*flow)+.003*fibres
    width = .016+.024*brush
    ring = np.exp(-(offset/width)**2)*(.42+.58*brush)
    ring += .23*np.exp(-((offset+.053)/.008)**2)*brush**2
    value = 142+31*np.sin(np.pi*height)+40*height**3+4*fibres+12*(brush-.5)
    shine = [61,75,108] if her else [82,72,105]
    return value[...,None]+ring[...,None]*shine, np.rint(ring*255).astype('uint8')


def bake(who):
    output = SOURCE / who
    output.mkdir(parents=True, exist_ok=True)
    atlas = Image.new('RGB', (1024, 1024))
    mask = Image.new('RGB', atlas.size)
    rng = np.random.default_rng(1712)
    rows, cols = np.mgrid[:496, :496]
    noise = rng.standard_normal(rows.shape)
    for index, name in enumerate(['damask', 'scarf', 'filigree', 'grain']):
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
        elif name == 'filigree':
            value, band = silk(luma, rows, cols, who=='her')
        else:
            value = 239 + 5*noise + 4*np.sin(cols*1.6+np.sin(rows*.5))
        if value.ndim == 2:
            value = np.repeat(value[..., None], 3, axis=2)
        left, top = 512*(index % 2), 512*(index // 2)
        atlas.paste(Image.fromarray(np.pad(value.clip(0,255).astype('uint8'), ((8,8),(8,8),(0,0)), 'edge')), (left,top))
        mask.paste((index*85, (198,225,96,142)[index], 0), (left,top,left+512,top+512))
        if name=='filigree':
            mask.paste((170,96,255), (left+8,top+8,left+504,top+504), Image.fromarray(band))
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
