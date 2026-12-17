from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from subprocess import run
from PIL import Image

raw = Path('assets-src/Y-santa')
raw.mkdir(parents=True, exist_ok=True)
prompts = {
    'paper': 'Seamless tileable top-down Christmas wrapping paper albedo, square 1:1 edge-to-edge. Opulent fairytale hand-printed antique champagne gold foil eight-pointed Christmas stars, paired miniature evergreen holly sprigs with coral berries and gold hearts set in a loose diamond repeat on rich luminous cranberry-red paper. Medium bold clean motifs spaced so only 5 stars across width. Clean high contrast art nouveau engraving with filigree and tiny gold dots on crimson, magical cosy collector Christmas wrapping. Flat even lighting, no shadows, no ribbons, no text, no border or perspective, no folds.',
    'velvet': 'Luxury deep garnet crimson velvet damask with small, repeating, subtle tone-on-tone woven baroque fern and eight pointed snowflake motifs, short brushed nap, tiny copper thread accents, 9 motifs across.',
    'fleece': 'Alpine winter silver white long reindeer fur, fine flowing strands cascading from top to bottom, softly clumped into wavy locks with warm porcelain highlights and cool pale pearl shadows. Full frame, no animal.',
    'inlay': 'Antique Venetian vermilion stained walnut wood panel, fine horizontal wood grain, exquisite swirling symmetrical gilded acanthus arabesque scroll filigree and eight point gold star marquetry, 3 horizontal repeating bands, hand-painted engraved highlights, Christmas sleigh side.'
}


def generate(name):
    target = raw / f'{name}.png'
    if not target.exists():
        prompt = prompts[name]
        if name != 'paper':
            prompt += ' Seamless tileable albedo texture, hyper-detailed, top-down, flat even lighting, no shadows, no text, no border, edge to edge, no objects, photorealistic.'
        run(['node', 'tools/gen-image.mjs', target, prompt, 'opaque', '1024x1024'], check=True)
    return Image.open(target).convert('RGB').resize((480, 480))


sheet = Image.new('RGB', (480 * len(prompts), 480))
with ThreadPoolExecutor(3) as pool:
    for column, sample in enumerate(pool.map(generate, prompts)):
        sheet.paste(sample, (480 * column, 0))
sheet.save(raw / 'review.png')
