"""Source paintings, a textile and wood atlas and room-specific inlays."""
from concurrent.futures import ThreadPoolExecutor
import sys

from PIL import Image, ImageOps
from sources import ART, TILE, WORK, generate
from room_tiles import BASE, INLAY, STREET, KNIT, BULB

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
    shared = Image.new('RGB', (1024, 1024), 'white')
    shared.paste(canvas.resize((BASE, BASE), Image.Resampling.LANCZOS), (0, 1024-BASE))
    for source, (left, bottom, width, height) in [('street', STREET), ('knit', KNIT)]:
        image = Image.open(WORK / 'r6' / (source+'.png')).convert('RGB')
        if source == 'street':
            image = image.point(lambda value: value*.805)
        else:
            image = image.crop((0, 0, image.width*3//5, image.height*3//5))
        shared.paste(ImageOps.fit(image, (width, height), Image.Resampling.LANCZOS), (left, 1024-bottom-height))
    across, down = BULB[0], 1024-BULB[1]
    shared.paste('#ffca7a', (across-64, down-64, across+64, down+64))
    shared.save(WORK / 'textiles.png')
    for label, subject, size in [('02', 'bindings', 224), ('06', 'nocturne', 288), ('08', 'rose', 304)]:
        result = shared.copy()
        image = Image.open(WORK / (subject + '.png')).convert('RGB')
        if subject == 'nocturne':
            image = ImageOps.fit(image, (size, size), Image.Resampling.LANCZOS)
        result.paste(image.resize((size, size), Image.Resampling.LANCZOS), (INLAY, 1024-size))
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
    inset_atlases(canvas)


if __name__ == '__main__':
    if '--atlas' in sys.argv:
        atlas()
    elif '--winter' in sys.argv:
        ART['r6/street'] = ('An uninterrupted close view across a narrow snowy pedestrian street at Christmas night, '
                            'wide panoramic gorgeous hand-painted animated movie background. From 1.6m eye level looking '
                            'straight across to intricately detailed timber alpine houses with snow covered roofs, '
                            'many amber lit windows draped with pine garlands and red bows, a single street lantern '
                            'left of center, snowy firs and a winding path of blue snow. Luminous midnight cobalt, '
                            'lilac and teal aurora sky with stars in the top third. Golden light reflecting on snow below. '
                            'Magical intimate atmosphere with individual snowflakes, crisp edges, rich textures. Full bleed. '
                            'No text, no people or animals, no foreground window glass, no frame or borders, no vignette.')
        ART['r6/knit'] = ('Seamless tileable texture, orthographic top down flat sample of a beautiful hand knitted '
                          'Nordic Fair Isle blanket. Cranberry burgundy yarn background with small rows of ivory and '
                          'gold eight pointed snowflakes, spruce trees and tiny hearts, thin forest green stripes, '
                          'Christmas heirloom, impeccable realistic knit loops sharply in focus. Pattern repeat 5 times '
                          'across. Fabric fills square, even flat illumination, no perspective, no wrinkles, no shading, '
                          'no borders, no text.')
        generate('r6/street', '1536x1024')
        generate('r6/knit')
    else:
        ART.update(ILLUSTRATIONS)
        ART.update(MINIATURES)
        with ThreadPoolExecutor(max_workers=3) as pool:
            names = MINIATURES if '--miniatures' in sys.argv else [*ILLUSTRATIONS, 'oak', 'ashlar', 'gesso']
            list(pool.map(generate, names))
