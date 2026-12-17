"""Run from repo root. Keep the original Astra images out of public/ and git."""

import sys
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


WINTER = {
    'express': TILE + 'Old fashioned maroon crimson enamel tin toy train lithography. Fine warm golden '
        'filigree curls, Christmas poinsettia flowers, gold stars, tiny holly sprigs. Repeating horizontal '
        'scrollwork frieze, three identical wide rows stacked vertically. Mostly deep candy red. No vehicle.',
    'wool': TILE + 'Macro straight-on swatch of a burgundy wool hand knit Christmas scarf in real yarn. '
        'Clearly legible V stitches with visible fuzz. One single narrow horizontal band of repeating '
        'large cream Nordic eight-pointed snowflakes across the centre. Rich plain dark cherry red '
        'knitting above and below. No folds or perspective.',
    'cellophane': TILE + 'Jewel red fibrous translucent mulberry paper, mottled crimson vermilion '
        'fibres and sparse tiny gold foil flecks, traditional Vietnamese handmade lantern tissue, '
        'delicate embossed tone on tone lotus scrolls, saturated, very subtle decoration. No lantern.',
    'slate': TILE + 'Blue grey paper-mache crinkled and painted to look like irregular layered slate, '
        'dark cobalt indigo with smoky mauve patches and silver dry-brush on the ridges, tiny mineral '
        'flecks, exquisite storybook diorama craft. No grout, no masonry, no individual stones.',
}


def generate(name):
    target = ROOT / f'{name}.png'
    if not target.exists():
        prompt = WINTER[name] if name in WINTER else PROMPTS[name]
        run(['node', 'tools/gen-image.mjs', str(target), prompt,
             'transparent' if name in ('spray', 'snowy') else 'opaque', '1024x1024'], check=True)


if __name__ == '__main__':
    requests = [*WINTER, 'cedar', 'wine', 'tartan'] if '--winter' in sys.argv else PROMPTS
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(generate, requests))
