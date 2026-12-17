"""Pack opaque surfaces and derive tangent-space normals from the approved scans."""
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from sources import WORK


def scan(name, size, colour, contrast):
    source = Image.open(WORK / f'{name}.png').convert('RGB').resize((size, size), Image.Resampling.LANCZOS)
    pixels = np.asarray(source, dtype=float) / 255
    grey = pixels.mean(2, keepdims=True)
    tone = (grey - grey.mean()) * contrast + (pixels - grey) * colour
    return Image.fromarray(np.clip(215 + 255 * tone, 0, 255).astype('uint8'))


def relief(source, name, strength):
    grey = np.asarray(source.convert('L').filter(ImageFilter.GaussianBlur(1)), dtype=float) / 255
    vertical, horizontal = np.gradient(grey * strength)
    vectors = np.stack([-horizontal, vertical, np.ones_like(grey)], axis=-1)
    vectors /= np.linalg.norm(vectors, axis=-1, keepdims=True)
    Image.fromarray(((vectors + 1) * 127.5).astype('uint8')).save(WORK / f'{name}_normal.png')


def pack():
    atlas = Image.new('RGB', (1024, 1024), 'white')
    atlas.paste(scan('oak', 512, .14, 1.55), (0, 0))
    atlas.paste(scan('ashlar', 512, .55, 1.45), (512, 0))
    plaster = scan('gesso', 512, .12, 2.35)
    atlas.paste(plaster, (0, 512))
    snow = ImageOps.colorize(plaster.convert('L'), '#8dabc6', '#ffffff')
    atlas.paste(snow.resize((256, 256)), (512, 512))
    atlas.resize((768, 768), Image.Resampling.LANCZOS).save(WORK / 'alpine.png')
    relief(atlas.resize((512, 512)), 'alpine', 4.5)
    response = Image.new('RGB', (64, 64), (255, 201, 0))
    response.paste((255, 154, 0), (0, 0, 32, 32))
    response.paste((255, 95, 222), (48, 32, 64, 48))
    response.paste((255, 73, 94), (32, 48, 48, 64))
    response.save(WORK / 'response.png')
    glass = Image.new('RGB', (512, 512), '#fff4d5')
    amber = Image.open(WORK / 'hearth.png').convert('RGB').resize((384, 384), Image.Resampling.LANCZOS)
    glass.paste(amber, (0, 128))
    for left, colour in [(0, '#ee364c'), (144, '#1baceb'), (288, '#a034a6')]:
        pane = ImageOps.colorize(amber.convert('L'), '#140e24', colour)
        glass.paste(pane.resize((128, 128)), (left, 0))
    glass.save(WORK / 'light.png')
    stone = Image.open(WORK / 'setts.png').convert('RGB').resize((512, 512), Image.Resampling.LANCZOS)
    edges = ImageOps.mirror(stone)
    pavement = Image.new('RGB', (1024, 1024))
    for row in range(2):
        for col, block in enumerate((stone, edges)):
            pavement.paste(ImageOps.flip(block) if row else block, (col*512, row*512))
    pavement.save(WORK / 'paving.png')
    relief(pavement, 'paving', 4.8)


if __name__ == '__main__':
    pack()
