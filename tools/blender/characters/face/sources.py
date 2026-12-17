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
    'mica': IRIS + 'Hand-painted winter graphite, silver mica. Widely spaced long tapered dark charcoal '
                   'spokes, breaking into small groups of pearly light silver filaments. A distinct scalloped '
                   'mid-grey ring around the pupil. Delicate lower arc of pale grey fibres and lacunae, '
                   'like reflected snow. Strong value contrast, desaturated, soft black outer border.',
    'pearl': IRIS + 'Smoked silver and charcoal. A single delicate ring of extremely fine tapered radial '
                    'fibres like pearlescent threads, interrupted by dark lacunae and faint cloudy arcs. '
                    'Luminous lower silver fibres, dark grey upper half, monochrome, no specular spots.',
    'satin': 'Seamless tileable macro material texture of fine rose satin lip tint, a flat continuous field of '
             'muted pink red lip pigment with natural extremely fine faint mostly vertical vermilion creases, '
             'delicate irregular broken translucent peach streaks. Entire square covered in one uniform color '
             'material. Orthographic top-down, professionally cross polarized flat diffuse albedo, no shadows, '
             'no light spots, no objects, NO FACE, no mouth, no lettering, no border.',
    'sumi': IRIS + 'Sumi ink, soft charcoal black and pearl grey, translucent pools layered like smoke '
                   'in glass, fine irregular fibers, softly feathered radial brushwork, muted and calm.',
    'graphite': IRIS + 'Smoky graphite grey with a whisper of violet. Modern hand inked animation cel. '
                       'Velvet black upper pool melts into smoky mid-grey with a faceted silver crescent '
                       'at the bottom, fine tapered shard shapes and quiet broken radial drybrush strokes.',
    'veil': 'Hand-painted shading texture for a porcelain skin shader. A single full-bleed abstract wash of '
            'dilute rose, peach and warm ivory gouache, long fine wisps of burnt rose and muted mauve pigment '
            'sweeping diagonally down from the top left. Translucent overlapping anime brush strokes, pale '
            'feathered transitions, subtle pigment blooms. Flat scan, no paper edges, no objects, no faces, '
            'no eyes, no text, no dots, no splashes. Seamless tileable color field, flat even light.',
}


def paint(name):
    path = RAW/f'{name}.png'
    if not path.exists():
        subprocess.run(['node', 'tools/gen-image.mjs', path, PAINTINGS[name], 'opaque', '1024x1024'], check=True)


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=2) as workers:
        list(workers.map(paint, PAINTINGS))
