import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageFilter

lane = Path(__file__).resolve().parent
repo = lane.parents[1]
folder = repo/'assets-src/AN-anim/frames'
before = '--baseline' in sys.argv
round5 = '--round5' in sys.argv
raw = '--raw' in sys.argv
round4 = before or '--round4' in sys.argv
baseline = folder/('baseline5' if round5 else 'baseline')
output = baseline if before else lane/('sheets5' if round5 else 'sheets4' if round4 else 'sheets3')
output.mkdir(exist_ok=True)
background = Image.open(repo/'public/textures/AN-anim/moon.webp').convert('RGB')
preview = []
takes = json.loads((folder/'takes.json').read_text())
for take, info in takes.items():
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
        scale = 2.4 if take=='liftSpin' else info['span']
        center = height*(.5+(.96 if take!='liftSpin' else 1.09)/scale)
        for side in (-1,1):
            foot = width*.5+side*.51*height/scale
            draw.ellipse((foot-height*.18,center-6,foot+height*.18,center+6),fill=(8,15,36,175))
        shadow = shadow.filter(ImageFilter.GaussianBlur(6))
        stage.paste(shadow,(0,0),shadow)
    sheet = Image.new('RGB',size)
    for index in range(8):
        sheet.paste(stage,(width*(index%4),height*(index//4)))
    sheet.paste(actor,(0,0),actor)
    if round5 and not raw:
        if not take.endswith('-him'):
            first = take
            previous = sheet
            continue
        assert take == first+'-him'
        titles = ('Em  /  S13','Anh  /  S13')
    else:
        sheet.save(folder/(take+'.webp'),quality=93,method=4)
    if before:
        sheet.save(output/(take+'.webp'),quality=93,method=4)
        continue
    if not round5 or raw:
        reference = baseline if round4 or round5 else lane/'sheets'
        first = take
        titles = ('V23  /  S13 before','V23  /  S13 round 5') if round5 else ('BEFORE','ROUND 4' if round4 else 'ROUND 3')
        previous = Image.open(reference/(first+'.webp')).convert('RGB')
    assert previous.size == sheet.size
    gutter, header = 24, 48
    comparison = Image.new('RGB',(4*width+gutter,4*height+header),'#09162B')
    labels = ImageDraw.Draw(comparison)
    for column, panel in enumerate((previous,sheet)):
        start = column*(2*width+gutter)
        label = take if column else first
        labels.text((start+16,13),f'{titles[column]}     /     {label}',fill='#EBC783' if column else '#C2D1EC',font_size=21)
        for index, frame in enumerate(takes[label]['moments']):
            left, top = width*(index%4), height*(index//4)
            frame_image = panel.crop((left,top,left+width,top+height))
            target = start+width*(index%2), header+height*(index//2)
            comparison.paste(frame_image,target)
            labels.text((target[0]+10,target[1]+8),f'{frame:03}',font_size=15,fill='#FFF2D7',stroke_width=1,stroke_fill='#09162B')
    name = 'raw-'+first if raw else first
    comparison.save(output/(name+'.webp'),quality=85,method=5)
    preview.append(sheet.crop((width*3,0,width*4,height)).resize((356,200) if width==667 else (200,200)))
if before:
    print('baseline',len(takes),'x 8')
    sys.exit()
strip = Image.new('RGB',(1068,200*((len(preview)+2)//3)),(5,14,30))
for index, image in enumerate(preview):
    strip.paste(image,((index%3)*356,index//3*200))
strip.save(folder/'check.jpg',quality=94)
print('sheets',len(preview),'x 8 pairs')
