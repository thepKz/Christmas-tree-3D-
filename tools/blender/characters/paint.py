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
    'filigree': 'Seamless tileable straight silk hair albedo texture. Extreme macro scan of a single broad veil of perfectly combed soft black Asian hair. Hundreds of hair-thin parallel vertical fibres from edge to edge, subtle layered ribbons of dark graphite, charcoal black, cool slate lavender, jet black. Uniform density, flat even diffuse lighting, restrained painterly value variation. Flat texture fills the square, no part, no skin, no ends, no gloss hotspots, no shadows, no text, no border, no horizontal bands.',
}


def plate(name):
    return ROOT/'assets-src/S-char-body/r13/veil.png' if name=='filigree' else SOURCE/(name+'.png')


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
    fibres = np.clip((luma-luma.mean())/max(1,luma.std()),-1.8,2.5)
    flow = across+.017*np.sin(5*height+2*strip)+.008*np.cos(9*height+4*across)
    fine = np.sin(flow*84+strip)+.56*np.sin(flow*157+2*strip)
    thick = np.cos(flow*17+strip)+.56*np.sin(flow*39+strip)
    edge = np.abs(flow)+.026*thick+.032*fine-.034*fibres
    tips = height+.019*thick+.026*fine-.019*fibres+.035*across**2
    opacity = np.minimum((.952-edge)*10,(.983-tips)*15).clip(0,1)
    opacity *= np.clip((1-np.abs(across))*13,0,1)
    opacity = np.where((strip==0) | ((np.abs(across)<.73) & (height<.82)),1.,opacity)
    value = 151+53*height+22*np.sin(np.pi*height)+13*fibres+7*fine+6*thick
    tint = [1.,1.,1.075] if her else [1.04,1.,1.06]
    return value[...,None]*tint, np.rint(opacity*255).astype('uint8')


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
