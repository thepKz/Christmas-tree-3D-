"""Source paintings, a textile and wood atlas and room-specific inlays."""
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


MINIATURES = {
    'nocturne': ('Full bleed luminous storybook painting, leading motif a huge luminous warm ivory full moon '
                 'surrounded by two very fine halo rings, centered at 49 percent width, 43 percent height. '
                 'The moon is about one third of image width. Dense gold stars, deep indigo night sky, '
                 'a delicate turquoise aurora. Snowy peaks and fir tips along bottom edge only. No lettering, '
                 'no border, no buildings, no characters, no window.'),
    'rose': ('Orthogonal front view, symmetrical circular stained glass Gothic rose window. Perfect circle '
             'exactly filling the square touching four edges on a plain black ground. Twelve radiating lobes '
             'around a large incandescent eight pointed Christmas star in pale amber. Sublime backlit '
             'jewel colours of ruby, turquoise, cobalt and gold, fine black leadwork, translucent hammered '
             'glass. No frame, no architecture, no text, no perspective, no people.'),
    'bindings': ('Flat texture map of eight luxurious Victorian antique book spines, each exactly the same '
                 'width and height, perfectly vertical, side by side with no gaps, full bleed edge to edge. '
                 'Spines fill the full height. Exquisite gold tooling filigree raised ribs, tiny stamped '
                 'snowflakes, crescent moon, stars. Oxblood, emerald green, sapphire blue, honey brown leather, '
                 'alternating. Orthographic view, even light, no text or letters. No shelves, no background.'),
}


def inset_atlases(canvas):
    """Reserve dense texels for the room-specific art. Pad the small tiles for mipmaps."""
    for label, subject, size in [('02', 'bindings', 224), ('03', None, 0), ('05', None, 0),
                                 ('06', 'nocturne', 288), ('08', 'rose', 304)]:
        result = Image.new('RGB', (1024, 1024), 'white')
        result.paste(canvas.resize((416, 416), Image.Resampling.LANCZOS), (0, 608))
        if subject:
            image = Image.open(WORK / (subject + '.png')).convert('RGB')
            if subject == 'nocturne':
                image = ImageOps.fit(image, (size, size), Image.Resampling.LANCZOS)
            result.paste(image.resize((size, size), Image.Resampling.LANCZOS), (512, 1024-size))
        result.save(WORK / ('inlay_' + label + '.png'))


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
    if '--miniatures' in sys.argv:
        inset_atlases(canvas)
    else:
        canvas.save(WORK / 'textiles.png')


if __name__ == '__main__':
    if '--atlas' in sys.argv:
        atlas()
    else:
        ART.update(ILLUSTRATIONS)
        ART.update(MINIATURES)
        with ThreadPoolExecutor(max_workers=3) as pool:
            names = MINIATURES if '--miniatures' in sys.argv else [*ILLUSTRATIONS, 'oak', 'ashlar', 'gesso']
            list(pool.map(generate, names))
