"""Run at the project root. Inspect the paintings before baking."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess


RAW = Path('assets-src/T-char-face/winter')
IRIS = ('Original hand-painted anime RPG iris albedo. A SINGLE perfectly circular jewel iris, '
        'diameter 90 percent of the canvas, dead center, front view on plain white, no perspective. '
        'Painted broken crystal facets in the style of translucent gouache, broad brush strokes like '
        'winter petals emerging radially, dark velvet upper third and a luminous lower crescent. '
        'Small round dark pupil exactly centered. No big white reflections or specular spots, no text, '
        'no face, no lashes or eyelid, no eyeball, no objects or border. Only the flat iris design. ')
PAINTINGS = {
    'cider': IRIS + 'Mulled cranberry, pomegranate garnet, honey amber and warm champagne gold, '
                    'a little scatter of tiny golden sparks near the base like lights in a Christmas tree.',
    'spruce': IRIS + 'Midnight ink blue, deep evergreen teal with glacial turquoise and a hint of moonlit '
                     'mint at the base, delicate shards refracting in the lower crescent like frosted glass.',
}


def paint(name):
    path = RAW/f'{name}.png'
    if not path.exists():
        subprocess.run(['node', 'tools/gen-image.mjs', path, PAINTINGS[name], 'opaque', '1024x1024'], check=True)


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=2) as workers:
        list(workers.map(paint, PAINTINGS))
