"""Run at the project root. Inspect the paintings before baking."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess


RAW = Path('assets-src/T-char-face/look')
IRIS = ('Original, delicate semi-realistic anime illustration, iris albedo texture. SINGLE perfectly round iris, '
        'diameter 90 percent of the canvas, dead center, front view on plain white, no perspective. '
        'Black limbal rim, nearly black upper third, subtle diffused lighter lower crescent. '
        'Round black pupil exactly centered, 34 percent of iris diameter. Matte, no catchlight, no text, '
        'no face, no lashes or eyelid, no eyeball, no objects or border. Only the flat iris design. ')
PAINTINGS = {
    'sumi': IRIS + 'Sumi ink, soft charcoal black and pearl grey, translucent pools layered like smoke '
                   'in glass, fine irregular fibers, softly feathered radial brushwork, muted and calm.',
    'slate': IRIS + 'Cool graphite and silvery grey with a muted violet cast. Modern TV anime cel painting, '
                    'two tones of broken angular graphite reflections with fine strokes along a dusk grey arc.',
}


def paint(name):
    path = RAW/f'{name}.png'
    if not path.exists():
        subprocess.run(['node', 'tools/gen-image.mjs', path, PAINTINGS[name], 'opaque', '1024x1024'], check=True)


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=2) as workers:
        list(workers.map(paint, PAINTINGS))
