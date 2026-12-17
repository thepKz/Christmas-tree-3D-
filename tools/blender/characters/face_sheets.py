"""Contact proofs. First two iterations are optional local archives."""
from pathlib import Path

from PIL import Image


RAW = Path('assets-src/T-char-face')
LANE = Path('lanes/T-char-face')
RENDERS = LANE/'renders'


def sheet(paths, columns, width, output):
    gallery = Image.new('RGB', (columns*width, width*(len(paths)//columns)), '#0B1930')
    for index, path in enumerate(paths):
        with Image.open(path) as frame:
            assert frame.size == (1024, 1024), path
            gallery.paste(frame.resize((width, width), Image.Resampling.LANCZOS),
                          (index % columns * width, index // columns * width))
    gallery.save(output, quality=94, subsampling=0)


comparisons = []
for who in ('her', 'him'):
    expressions = [RENDERS/f'{who}-{angle}-{pose}.jpg'
                   for angle in ('front', 'three', 'profile')
                   for pose in ('neutral', 'smile', 'blink', 'surprised', 'shy')]
    extras = [RENDERS/f'{who}-front-{key}.jpg' for key in ('A', 'I', 'U', 'E', 'O', 'angry', 'sad', 'wink')]
    extras += sorted(RENDERS.glob(f'{who}-light-*.jpg'))+[RENDERS/f'{who}-back-neutral.jpg']
    sheet(expressions, 5, 384, LANE/f'{who}-expressions.jpg')
    sheet(extras, 4, 368, LANE/f'{who}-controls.jpg')
    comparisons += [root/f'{who}-front-neutral.jpg' for root in [RAW/'proof', RAW/'fitting', RENDERS]]
if all(path.exists() for path in comparisons):
    sheet(comparisons, 3, 512, LANE/'iterations.jpg')
print('1024px frames:', len(list(RENDERS.glob('*.jpg'))))
