import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageFilter

lane = Path(__file__).resolve().parent
repo = lane.parents[1]
folder = repo/'assets-src/AN-anim/frames'
output = lane/'sheets'
output.mkdir(exist_ok=True)
background = Image.open(repo/'public/textures/AN-anim/moon.webp').convert('RGB')
preview = []
for take, info in json.loads((folder/'takes.json').read_text()).items():
    source = Image.open(folder/(take+'.png')).convert('RGBA')
    close = take in ('hug','cheek','forehead','backHug')
    if take.startswith('cam-'):
        clean = Image.new('RGBA',(4000,1124))
        for index in range(8):
            left,top = (index%4)*1112+56,(index//4)*626+32
            clean.paste(source.crop((left,top,left+1000,top+562)),((index%4)*1000,(index//4)*562))
        source = clean
        close = True
    elif close:
        tile = source.height//4
        clean = Image.new('RGBA',(source.width,tile*2))
        for row in range(2):
            top = tile//2 + 2*tile*row
            clean.paste(source.crop((0,top,source.width,top+tile)),(0,tile*row))
        source = clean
    width,height = (667,375) if source.width>2400 else (348,348)
    size = width*4,height*2
    actor = source.resize(size,Image.Resampling.LANCZOS)
    stage = ImageOps.fit(background,(width,height))
    if close:
        stage = ImageOps.fit(background.crop((65,44,817,363)),(width,height)).filter(ImageFilter.GaussianBlur(4))
    else:
        shadow = Image.new('RGBA',stage.size)
        draw = ImageDraw.Draw(shadow)
        center = height*.934
        for side in (-1,1):
            foot = width*.5+side*.22*height
            draw.ellipse((foot-height*.18,center-6,foot+height*.18,center+6),fill=(8,15,36,175))
        shadow = shadow.filter(ImageFilter.GaussianBlur(6))
        stage.paste(shadow,(0,0),shadow)
    sheet = Image.new('RGB',size)
    for index in range(8):
        sheet.paste(stage,(width*(index%4),height*(index//4)))
    sheet.paste(actor,(0,0),actor)
    sheet.save(output/(take+'.webp'),quality=87,method=5)
    preview.append(sheet.crop((width*3,0,width*4,height)).resize((356,200) if width==667 else (200,200)))
strip = Image.new('RGB',(1068,200*((len(preview)+2)//3)),(5,14,30))
for index, image in enumerate(preview):
    strip.paste(image,((index%3)*356,index//3*200))
strip.save(folder/'check.jpg',quality=94)
print('sheets',len(preview),'x 8')
