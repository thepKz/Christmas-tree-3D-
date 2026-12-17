"""Use the same astra-local masters as the Blender bake, never transcode lossy GLBs."""
from PIL import Image
from sources import WORK
from room_tiles import INLAY


def web(name, size, quality, crop=None):
    image = Image.open(WORK / (name+'.png')).convert('RGB')
    if crop:
        image = image.crop((INLAY, 1024-crop, INLAY+crop, 1024))
    image = image.resize((size, size), Image.Resampling.LANCZOS)
    image.save(WORK / (name+'.webp'), method=6, quality=quality)


if __name__ == '__main__':
    web('alpine', 768, 69)
    web('alpine_normal', 512, 64)
    web('response', 64, 88)
    web('light', 512, 72)
    web('paving', 512, 56)
    web('paving_normal', 384, 49)
    web('textiles', 1024, 36)
    web('inlay_02', 1024, 29)
    web('inlay_06', 288, 67, 288)
    web('inlay_08', 304, 70, 304)
    for number in range(1, 9):
        web(f'interior_{number:02}_lightmap', 1024, 39)
