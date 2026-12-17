"""Source paintings for the three rooms, then one shared textile and wood atlas."""
from concurrent.futures import ThreadPoolExecutor
import sys

from PIL import Image, ImageOps
from sources import ART, TILE, WORK, generate

ILLUSTRATIONS = {
    'train': ('Landscape gouache Christmas postcard painting, scarlet red antique steam train with a plume of white '
              'smoke crossing a snowy mountain viaduct at blue hour, glowing brass lanterns, little dark fir trees, '
              'shooting stars, full moon, alpine lake, deep luminous midnight blue, nostalgic and cosy. '
              'Vintage picture book illustration. Full bleed, no text, no frame.'),
    'kilim': ('Square, edge to edge intricate antique alpine folk art handwoven wool rug, orthographic top '
              'down, gorgeous burgundy red field with a large eight pointed cream and saffron snowflake '
              'medallion and tiny leaping ivory reindeer in pairs, snowflakes, dark forest green spruce '
              'motifs, rich nested gold geometric woven borders just inside all four edges. Symmetrical, '
              'beautifully aged, crisp details, even light. No perspective, no background, no text.'),
    'winter': ('Edge to edge gouache postcard illustration of two tiny lovers in wool coats from behind '
               'walking hand in hand towards a warmly illuminated alpine village under a giant golden '
               'full moon. Deep indigo sky, shooting stars, teal aurora, snow falling, twinkling fairy '
               'lights, fir trees, luminous warm windows, vintage fairytale storybook. No writing or borders.'),
    'paper': TILE + 'Small repeating pattern of ochre gold eight pointed little stars, pine cones and alpine '
              'edelweiss on cream ivory wallpaper. Fine lines in the style of a heritage woodblock print. '
              'Subtle, muted, delicate, spaced out with lots of negative space, 6-8 repeats across. No text.',
}


def atlas():
    canvas = Image.new('RGB', (1024, 1024))
    for name, left, top, size in [('oak', 0, 0, 512), ('kilim', 512, 0, 512), ('paper', 0, 512, 512),
                                  ('winter', 512, 512, 256), ('ashlar', 768, 512, 256), ('gesso', 512, 768, 256)]:
        image = Image.open(WORK / (name + '.png')).convert('RGB')
        if name in ('oak', 'ashlar', 'gesso'):
            image = ImageOps.colorize(ImageOps.autocontrast(image.convert('L'), 1), '#6e594f', '#fff9f1')
        canvas.paste(image.resize((size, size), Image.Resampling.LANCZOS), (left, top))
    canvas.paste('white', (768, 768, 1024, 1024))
    train = Image.open(WORK / 'train.png').convert('RGB')
    canvas.paste(train.resize((204, 204), Image.Resampling.LANCZOS), (768, 820))
    canvas.save(WORK / 'textiles.png')


if __name__ == '__main__':
    if '--atlas' in sys.argv:
        atlas()
    else:
        ART.update(ILLUSTRATIONS)
        with ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(generate, [*ILLUSTRATIONS, 'oak', 'ashlar', 'gesso']))
