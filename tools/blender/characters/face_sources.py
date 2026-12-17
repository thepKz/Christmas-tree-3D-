"""Generate missing raw paintings only. Inspect before running face_paint.py."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess


RAW = Path('assets-src/T-char-face')
IRIS = ('Original single anime RPG iris texture. A SINGLE perfect circle filling 88 percent of a square white canvas. '
        'Front view orthographic flat graphic colours. No eyeball, eyelids, lashes, face, text or big white highlights. '
        'Only the one gemstone iris with a dark ink limbal ring and small perfectly centered dark round pupil. '
        'Intricate hand painted internal reflections, precise fine radial facets like snow crystals, tiny gold flecks, '
        'velvety dark at top and a bright crescent of colour refracting at bottom. Sophisticated, luminous. Palette: ')
PROMPTS = {
    'honey': IRIS + 'chestnut and cranberry going into orange apricot, honey amber and champagne at base.',
    'fjord': IRIS + 'navy indigo to deep teal and arctic blue turquoise with champagne glints at base.',
    'rouge': ('Original hand painted flat diffuse albedo texture sample for anime RPG rosy cheek blush. One horizontal '
              'soft elliptical patch of delicate vermilion rose blush fading smoothly into perfectly uniform pale peach '
              'ivory skin tone at all edges, three very fine short diagonal coral blush strokes and two tiny creamy '
              'freckles catching light, dreamy soft pastel airbrush wash with watercolor details. Front view flat '
              'colours swatch. No face parts, eyes, nose, mouth, chin, hair, text or borders, no shadows, no lighting. '
              'One patch only centered on solid pale peach, beauty game texture.'),
}


def generate(name):
    path = RAW / f'{name}.png'
    if not path.exists():
        subprocess.run(['node', 'tools/gen-image.mjs', path, PROMPTS[name], 'opaque', '1024x1024'], check=True)


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(generate, PROMPTS))
