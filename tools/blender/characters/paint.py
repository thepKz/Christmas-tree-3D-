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
    'filigree': 'Seamless tileable top down PBR texture, macro flat albedo of straight jet black silky hair, hundreds of extremely fine parallel vertical hair fibers from the top edge to the bottom edge, distinct hairline threads, cool slate lavender filament highlights interspersed in the dark strands, subtle groups of individual strands. Uniform density throughout. Perfectly vertical. Flat even lighting, no shadows, no curves, no hairline, no ends, no text, no people, no border, full bleed square.',
}


def plate(name):
    return ROOT/'assets-src/S-char-body/r12/silk.png' if name=='filigree' else SOURCE/(name+'.png')


def request(name):
    output = plate(name)
    output.parent.mkdir(parents=True,exist_ok=True)
    if not output.exists():
        prompt = 'Seamless tileable texture, square top-down scan, flat even lighting, no shadows, no text or objects. Premium fantasy RPG hand painted albedo. '+PLATES[name]
        if name=='filigree':
            prompt = PLATES[name]
        run(['node', 'tools/gen-image.mjs', output, prompt, 'opaque', '1024x1024'], cwd=ROOT, check=True)


if __name__ == '__main__' and 'source' in sys.argv:
    SOURCE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(request, PLATES))
    review = Image.new('RGB', (512*len(PLATES), 512))
    for index, name in enumerate(PLATES):
        review.paste(Image.open(plate(name)).resize((512, 512)), (index*512, 0))
    review.save(SOURCE / 'plates.jpg', quality=96)


def silk(luma, rows, cols, her):
    height = rows/495
    strip = cols//124
    across = 2*(cols%124)/123-1
    fibres = np.clip((luma-luma.mean())/max(1,luma.std()),-1.6,2.6)
    drift = np.sin(6*height+2*strip)*.037 + .014*np.cos(13*height+4*across)
    flow = across+drift
    fine = np.sin(flow*104+strip)+.61*np.sin(flow*179+2*strip)
    thick = np.cos(flow*21+strip)+.6*np.sin(flow*46+strip)
    root = .86-.058*strip
    gap = np.abs(flow)-root+.24*height**4
    edge = gap+.10*thick+.10*fine-.065*fibres
    opacity = np.clip(.5-edge*5,0,1)
    core = np.where(strip<2,.53,.24)*(1-height**7)
    opacity = np.where(np.abs(across)<core,1.,opacity)
    opacity *= np.clip((1-np.abs(across))*11,0,1)
    value = 153+33*np.sin(np.pi*height)+19*height+18*fibres+11*fine+9*thick
    glint = np.exp(-((height-.32+.009*thick+.004*fine)/.052)**2)
    shine = [36,49,84] if her else [55,49,80]
    return value[...,None]+glint[...,None]*shine, np.rint(opacity*255).astype('uint8')


def bake(who):
    output = SOURCE / who
    output.mkdir(parents=True, exist_ok=True)
    atlas = Image.new('RGBA', (1024, 1024), (0,0,0,255))
    mask = Image.new('RGB', atlas.size)
    rng = np.random.default_rng(1712)
    rows, cols = np.mgrid[:496, :496]
    noise = rng.standard_normal(rows.shape)
    for index, name in enumerate(['damask', 'scarf', 'filigree', 'grain']):
        if name != 'grain':
            image = Image.open(plate(name)).convert('RGB').resize((496, 496), Image.Resampling.LANCZOS)
            luma = np.array(image.convert('L'), float)
        if name == 'damask':
            value = (luma - luma.mean()) * 1.25 + 237
        elif name == 'scarf':
            if who == 'her':
                value = np.asarray(image, float)*[1.59, 1.45, 1.65]+[12, 12, 22]
            else:
                value = (luma-luma.mean())*2+180
        elif name == 'filigree':
            value, opacity = silk(luma, rows, cols, who=='her')
        else:
            value = 239 + 5*noise + 4*np.sin(cols*1.6+np.sin(rows*.5))
        if value.ndim == 2:
            value = np.repeat(value[..., None], 3, axis=2)
        left, top = 512*(index % 2), 512*(index // 2)
        atlas.paste(Image.fromarray(np.pad(value.clip(0,255).astype('uint8'), ((8,8),(8,8),(0,0)), 'edge')), (left,top))
        mask.paste((index*85, (198,225,96,142)[index], 0), (left,top,left+512,top+512))
        if name=='filigree':
            alpha = atlas.getchannel('A')
            alpha.paste(Image.fromarray(opacity),(left+8,top+8))
            atlas.putalpha(alpha)
            mask.paste((170,96,255), (left+8,top+8,left+504,top+504), Image.fromarray(opacity))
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
