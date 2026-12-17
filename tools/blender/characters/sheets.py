"""Contact prints from the actual 1024px Eevee renders."""
from PIL import Image, ImageOps
from rig import RENDERS, SOURCE


def sheet(folder, names, path, width):
    frames = [Image.open(folder/name) for name in names]
    assert all(frame.height==1024 for frame in frames)
    panels = [ImageOps.contain(frame,(width,1024),Image.Resampling.LANCZOS) for frame in frames]
    output = Image.new('RGB',(sum(panel.width for panel in panels),panels[0].height),panels[0].getpixel((0,0)))
    left = 0
    for panel in panels:
        output.paste(panel,(left,0))
        left += panel.width
    output.save(path,quality=94,subsampling=0)


for who in ('her','him'):
    sheet(SOURCE/who,[f'{who}-pose{step}.jpg' for step in range(5)],RENDERS/f'{who}-poses.jpg',838)
    sheet(RENDERS,[f'{who}-{view}.jpg' for view in ('front','quarter','side','back')],SOURCE/f'{who}-review.jpg',440)
    with Image.open(RENDERS/f'{who}-poses.jpg') as poses:
        poses.thumbnail((1690,620))
        poses.save(SOURCE/f'{who}-pose-review.jpg',quality=95)
