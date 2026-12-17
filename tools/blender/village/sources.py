"""Generate missing source art through the repository's astra-local bridge."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[3]
WORK = ROOT / 'assets-src/L-village-blender'
TILE = ('Photoreal scan, seamless tileable square albedo texture. Full frame surface, '
        'straight-on orthographic view, flat even lighting, no perspective, shadows, '
        'border, objects, seams at the image edges, watermark or text. ')
ART = {
    'oak': TILE + 'Hand-hewn alpine chalet oak, warm light honey brown, horizontal long grain, '
           'knot eyes, tool marks, delicate weather checking, subtle silvery worn edges, '
           'four wide horizontal boards tightly fitted. Museum quality architectural detail.',
    'ashlar': TILE + 'Wall of medium pale weathered hand-dressed alpine granite fieldstone '
              'laid in nine staggered horizontal courses, tightly fitted rectangular blocks '
              'of varying lengths, rounded chips, taupe, slate-grey and warm off-white, '
              'narrow recessed dark mortar. Rich variation, no vegetation.',
    'setts': TILE + 'Top down old European fan-pattern cobblestone paving, four overlapping '
             'fans of small tightly laid irregular individual granite cubes, worn and damp. '
             'Desaturated pewter, slate and blue grey; delicate dusting of icy white snow '
             'and fine frost between stones. Intricate and natural, no footprints.',
    'gesso': TILE + 'Cream ivory aged lime plaster, fine slightly distressed stucco with '
             'hand troweled strokes, subtle hairline cracks, sand grit and pale patina. '
             'No large stains. High key chalk white with tactile relief.',
    'hearth': ('Square texture of a single luminous leaded glass window seen from outside '
               'a cosy Alpine house on Christmas night. Front orthographic view. Edge to '
               'edge ONLY warm golden glass; NO frame, no crossbar, no sill, no exterior '
               'wall. Slender bronze lines make a small regular diamond lattice, about '
               'eight diamonds across. Beyond the lightly frosted antique rippled glass, '
               'an out of focus interior: floating amber and champagne candlelight bokeh, '
               'hints of burgundy curtains at the very edges, tiny Christmas fir garland '
               'at the top. Luminous honey gold centre fading to burnt amber corners. '
               'Cinematic, detailed and realistic. No figures, no text.'),
}


def generate(name, size='1024x1024'):
    destination = WORK / f'{name}.png'
    if not destination.exists():
        subprocess.run(['node', 'tools/gen-image.mjs', str(destination), ART[name],
                        'opaque', size], cwd=ROOT, check=True)


if __name__ == '__main__':
    WORK.mkdir(exist_ok=True, parents=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(generate, ART))
