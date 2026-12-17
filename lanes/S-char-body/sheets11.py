from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

source = Path('assets-src/S-char-body/r11')
output = Path(__file__).parent/'renders/round11'
output.mkdir(parents=True,exist_ok=True)
themes = {'snow':'Tuyết Tinh','lantern':'Đèn Lồng','star':'Đêm Sao'}
angles = {0:'Chính diện',45:'Góc 45°',180:'Sau lưng'}


def sheet(name, title, rows, blender=False):
    width,height = (880,440) if blender else (667,375)
    canvas = Image.new('RGB',(56+3*width,124+3*(height+46)),'#091428')
    draw = ImageDraw.Draw(canvas)
    heading = ImageFont.truetype('C:/Windows/Fonts/cambria.ttc',42)
    caption = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf',24)
    body = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',21)
    draw.text((20,17),title,fill='#fff2d7',font=heading)
    stamp = 'Blender    /    Cycles' if blender else '667 × 375    /    Tier 1'
    draw.text((canvas.width-20,29),'S11    /    '+stamp,fill='#ebc783',font=body,anchor='ra')
    for column,(theme,label) in enumerate(themes.items()):
        left = 20+column*(width+8)
        draw.text((left,79),label,fill='#ebc783',font=caption)
        for row,(view,description) in enumerate(rows.items()):
            top = 157+row*(height+46)
            if not column:
                draw.text((left,top-34),description,fill='#bcd0ea',font=body)
            if blender:
                for index,role in enumerate(['her','him']):
                    frame = Image.open(source/f'{role}-{theme}-{view}.png').convert('RGBA')
                    frame = frame.resize((height,height),Image.Resampling.LANCZOS)
                    glow = Image.radial_gradient('L').resize(frame.size)
                    tile = ImageOps.colorize(glow,'#415578','#101d34')
                    tile.paste(frame,mask=frame)
                    canvas.paste(tile,(left+index*height,top))
            else:
                frame = Image.open(source/'game'/f'{theme}-{view}.png')
                assert frame.size==(width,height), frame.filename
                canvas.paste(frame,(left,top))
    canvas.save(output/f'{name}.jpg',quality=93,subsampling=0,optimize=True)
    print(name,canvas.size)


if 'blender' in sys.argv:
    sheet('blender','Lễ phục mùa đông     /     Em và Anh',angles,True)
    for theme in themes:
        image = Image.open(f'assets-src/X-wardrobe/him-{theme}.png').convert('RGBA')
        image.resize((288,288),Image.Resampling.LANCZOS).save(f'public/wardrobe/thumbs/him-{theme}.webp',quality=88,method=6)
    print('WebP bytes:',sum(item.stat().st_size for item in Path('public/wardrobe').rglob('*.webp')))
if 'game' in sys.argv:
    sheet('game','Trong làng     /     Em và Anh',angles)
    sheet('detail','Trang phục của Anh',{'detail':'Cận cảnh','ui':'Tủ đồ','hud':'Dạo làng'})
