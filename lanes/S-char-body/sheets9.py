from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

source = Path('assets-src/S-char-body/r9')
output = Path('lanes/S-char-body/renders/round9')
output.mkdir(exist_ok=True,parents=True)
styles = {'winter':'Đông ấm','snow':'Tuyết Tinh','star':'Đêm Sao','lantern':'Đèn Lồng','wool':'Dạ đêm'}
people = {'her':'Em','him':'Anh'}
views = {0:'Chính diện',45:'Góc 45°',180:'Sau lưng'}


def font(name,size):
    return ImageFont.truetype('C:/Windows/Fonts/'+name,size)


def board(label, title, columns, rows, width, height, game=False):
    step = width+10
    canvas = Image.new('RGB',(step*len(columns)+38,117+(height+45)*len(rows)),'#0b1529')
    draw = ImageDraw.Draw(canvas)
    draw.text((24,20),title,font=font('cambria.ttc',38),fill='#fff1d3')
    draw.text((canvas.width-30,31),'S09    /    667 × 375    /    Tier 1' if game else 'S09    /    Blender    /    Cycles',
              font=font('segoeui.ttf',21),fill='#f1c985',anchor='ra')
    for column,caption in enumerate(columns.values()):
        draw.text((24+step*column,80),caption,font=font('segoeuib.ttf',24),fill='#ead194')
    for row,caption in enumerate(rows.values()):
        draw.text((24,117+(height+45)*row),caption,font=font('segoeui.ttf',20),fill='#accbe2')
    for row,key in enumerate(rows):
        for column,style in enumerate(columns):
            pos = (24+step*column,151+(height+45)*row)
            if label in people:
                stem = f'{label}-{style}-{key}'
            else:
                stem = f'{key}-{style}-{label}'
            if game:
                frame = Image.open(source/'game'/f'{stem}.png').convert('RGB')
                assert frame.size==(667,375), stem
                canvas.paste(frame,pos)
            else:
                frame = Image.open(source/f'{stem}.png').convert('RGBA')
                frame.thumbnail((width,height),Image.Resampling.LANCZOS)
                glow = Image.radial_gradient('L').resize((width,height))
                card = ImageOps.colorize(glow,'#415578','#101d34')
                card.paste(frame,(0,0),frame)
                canvas.paste(card,pos)
    name = ('game-' if game else 'blender-')+label
    canvas.save(output/f'{name}.jpg',quality=93,subsampling=0,optimize=True)
    print(name,canvas.size)


def details():
    sheet = Image.new('RGB',(1788,616),'#101d34')
    draw = ImageDraw.Draw(sheet)
    draw.text((20,16),'Chi tiết trang phục',font=font('cambria.ttc',37),fill='#fff1d3')
    draw.text((1764,26),'Blender    /    1:1',anchor='ra',font=font('segoeui.ttf',21),fill='#f1c985')
    crops = [('her-winter-0',364,279),('her-snow-45',372,189),('her-star-180',358,545),
             ('her-lantern-0',387,410),('her-wool-0',390,393),('him-winter-0',376,313),
             ('him-snow-0',373,200),('him-star-180',382,155),('him-lantern-45',360,317),('him-wool-180',388,348)]
    for index,(name,east,down) in enumerate(crops):
        column = index%5
        if index<5:
            draw.text((24+350*column,71),list(styles.values())[column],font=font('segoeuib.ttf',23),fill='#ead194')
        tile = Image.open(source/(name+'.png')).convert('RGBA').crop((east-170,down-120,east+170,down+120))
        sheet.paste(tile,(24+350*column,109+250*(index//5)),tile)
    sheet.save(output/'details.jpg',quality=94,subsampling=0,optimize=True)


if 'blender' in sys.argv:
    details()
    for role,who in people.items():
        board(role,'Trang phục của '+who,styles,views,512,512)
        for style in styles:
            stem = f'{role}-{style}'
            image = Image.open('assets-src/X-wardrobe/'+stem+'.png').convert('RGBA')
            image.resize((288,288),Image.Resampling.LANCZOS).save('public/wardrobe/thumbs/'+stem+'.webp',quality=88,method=6)
    print('WebP bytes:',sum(item.stat().st_size for item in Path('public/wardrobe').rglob('*.webp')))
if 'game' in sys.argv:
    for role,who in people.items():
        board(role,'Trong làng   /   '+who,styles,views,667,375,True)
    board('wing','Gá cánh khi mở',styles,people,667,375,True)
    board('ui','Tủ đồ trên điện thoại',styles,people,667,375,True)
