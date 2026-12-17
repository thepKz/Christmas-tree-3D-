"""Compare the two hair versions, using the same face, cameras and key angles."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[2]
raw = root/'assets-src/S-char-body/r6'
out = Path(__file__).parent/'renders/look'
font = ImageFont.truetype('segoeui.ttf', 22)
angles = (0,30,60,90,180)


def sheet(path, rows, size):
    path.parent.mkdir(exist_ok=True,parents=True)
    height = size+42
    page = Image.new('RGB', ((size+4)*len(rows[0]), height*len(rows)), '#091324')
    draw = ImageDraw.Draw(page)
    for line, images in enumerate(rows):
        for column,(image,caption) in enumerate(images):
            left,top = column*(size+4),line*height
            draw.text((left+10,top+4),caption,font=font,fill='#ffe5b7')
            page.paste(image.resize((size,size),Image.Resampling.LANCZOS),(left,top+37))
    page.save(path,quality=94,subsampling=0)


def strip(who, stage, turns, key=36, part='head', crop=None):
    title = dict(before='Trước',after='Sau',low='LOD1',draft='Nháp')[stage]
    images = []
    for turn in turns:
        image = Image.open(raw/stage/f'{who}-{part}-{turn}-{key}.jpg')
        if crop:
            image = image.crop(crop)
        images.append((image,f'{title}   {turn}°    Ánh sáng {key}°'))
    return images


if 'draft' in sys.argv:
    sheet(raw/'draft.jpg',[strip(who,'draft',turns) for who in ('her','him')
          for turns in ((0,30,60),(90,180,-75))]+[strip('her','draft',(0,90,180),part='length')],406)
else:
    for who in ('her','him'):
        sheet(out/f'{who}-turns.jpg',[strip(who,stage,angles,key) for key in (36,84,132)
              for stage in ('before','after')],524)
        sheet(out/f'{who}-reference.jpg',[[(Image.open(root/f'lanes/review/ref-{who}.jpg'),'Mẫu gốc')]
              +strip(who,'after',(0,30),crop=(144,172,880,908))],736)
    sheet(out/'length.jpg',[strip('her',stage,(0,-60,90,180),part='length')
          for stage in ('before','after','low')],488)
    sheet(out/'lod1.jpg',[strip(who,'low',angles) for who in ('her','him')],424)
