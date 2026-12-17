"""Run from repo root. Keep the original Astra images out of public/ and git."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run


ROOT = Path('assets-src/H-blender')
TILE = ('Photoreal seamless tileable texture, flatbed scan, full bleed, top-down, even flat diffuse '
        'lighting. No shadows, gradients, creases, objects, ribbons, typography, text or border. ')
PROMPTS = {
    'wine': TILE + 'Fine matte burgundy red wine Christmas wrapping paper printed with a delicate repeating '
            'antique ivory engraving of pine sprigs, holly berries, tiny stars and jumping stags. Elegant '
            'Victorian toile de Jouy in just two inks, widely spaced with rich red negative space. '
            'Three small stags across the whole sheet, detailed fine hatched inkwork.',
    'tartan': TILE + 'Vintage Scottish Black Watch tartan printed wrapping paper. Deep bottle evergreen on '
              'deep spruce teal, midnight navy bands, thin double cranberry red and hairline champagne gold '
              'crossing stripes. Perfectly straight horizontal and vertical lines. Three large checks across. '
              'Subtle diagonal twill paper print detail. Crisp.',
    'foil': TILE + 'Champagne pale yellow gold foil luxury gift wrap, minute embossed tone on tone '
            'gold Art Nouveau scallop fans repeating geometric shell pattern on brushed gold. Eight fans '
            'across. Gold on gold only. Fine filigree and understated subtle metallic grain.',
    'kraft': TILE + 'Natural warm tan unbleached brown kraft wrapping paper with beautiful visible pulp '
             'fibres and flecks decorated with scattered metallic gold and warm white ink eight pointed '
             'Bethlehem stars, constellations, miniature starbursts and speckles of varying sizes. '
             'Sparse and sophisticated, five large stars across, lots of open brown paper.',
    'cedar': TILE + 'A single continuous face of honey chestnut cedar timber after staining. Realistic '
             'thin dark horizontal growth lines running left to right, weathered subtle longitudinal cracks '
             'and two small natural dark knots. No boards or divisions, continuous solid natural woodgrain.',
    'snowy': 'A single broad heavy fir bough, layered with drifts of soft fluffy REAL fresh powder snow, '
             'some patches of green fir needles exposed mostly at the edges. A photoreal cutout isolated '
             'on a fully transparent background. Flat single fan of foliage as viewed from directly above, '
             'woody stem starts bottom center pointing straight up toward the tip at top center, wide and '
             'lush triangular bough, with many side sprays drooping left and right, the entire branch '
             'in frame. One bough, not a tree. Bright even light, snow has shadow details, no decorations.',
    'spray': 'Botanical photograph. Exactly one natural blue spruce bough isolated on a fully transparent '
             'background. Viewed strictly from above, the broad dense flat fan of the entire branch extends '
             'from a short visible central woody stem at bottom center vertically up to its tapered leader '
             'at top center. Triangular feather-like silhouette, MANY layered side sprays fanning left and '
             'right, fine blue-green needles and lighter silvery tips, branches overlap. Full lush green, '
             'soft neutral diffuse light, entire branch visible edge to edge. No snow, no pinecones, no '
             'decorations, no text, no shadows, no background.'
}


def generate(name):
    target = ROOT / f'{name}.png'
    if not target.exists():
        run(['node', 'tools/gen-image.mjs', str(target), PROMPTS[name],
             'transparent' if name in ('spray', 'snowy') else 'opaque', '1024x1024'], check=True)


if __name__ == '__main__':
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(generate, PROMPTS))
