"""Contact sheets from game9.mjs r15 to r18 (before, default, motion)."""
from pathlib import Path
from sys import argv
from PIL import Image, ImageDraw, ImageFont

ROUND = next((version for version in (18,17,16) if f'r{version}' in argv),15)
S16 = ROUND==16
ROOT = Path('assets-src/S-char-body')/f'r{ROUND}'
REVIEW = Path('lanes/S-char-body/renders')/f'round{ROUND}' if ROUND>=17 else Path('lanes/review')
REVIEW.mkdir(exist_ok=True)
NEW, OLD = ROOT/'tier2', ROOT/'before'
GAP = 12
DARK, IVORY, GOLD = '#0b1424', '#fff4de', '#edc990'


def plate(name, title, rows, width):
    columns = len(rows[0][1])
    height = 76
    sections = []
    for caption, paths in rows:
        shots = []
        for path in paths:
            with Image.open(path) as original:
                shots.append(original.convert('RGB').resize((width,round(original.height*width/original.width)),
                                                           Image.Resampling.LANCZOS))
        sections.append((caption, shots))
        height += 56+max(shot.height for shot in shots)
    canvas = Image.new('RGB',(columns*(width+GAP)+GAP,height+GAP),DARK)
    pen = ImageDraw.Draw(canvas)
    bold = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf',34)
    small = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',24)
    for column,heading in enumerate(title if isinstance(title,tuple) else (title,)):
        pen.text((22+column*(width+GAP),18),heading,font=bold,fill=IVORY)
    top = 76
    for caption, shots in sections:
        pen.text((22,top+8),caption,font=small,fill=GOLD)
        top += 56
        for column,shot in enumerate(shots):
            canvas.paste(shot,(GAP+column*(width+GAP),top))
        top += max(shot.height for shot in shots)
    prefix = f's{ROUND}' if ROUND>=17 else 'r46' if S16 else 'r45'
    destination = REVIEW/f'{prefix}-hair-{name}.jpg'
    canvas.save(destination,quality=93,subsampling=0,optimize=True)
    print(destination,canvas.size,destination.stat().st_size)


people = [('her','Em'),('him','Anh')]
angles = [0,30,60,90,180]
versions = [(OLD,'S15'),(NEW,'S16')] if S16 else [(OLD,'Trước'),(NEW,'Sau')]
if ROUND>=17:
    versions = [(OLD,'r49'),(NEW,f'S{ROUND}')]
    for role,label in people:
        source = Path('lanes/T-char-face/target')/(role+'.webp')
        with Image.open(source) as image:
            assert image.size==(1536,512)
            samples = [image.crop((left,0,left+512,512)).convert('RGB') for left in (0,512,1024)]
        for angle,index in zip(angles,[0,1,1,2,None]):
            swatch = Image.new('RGB',(755,889),'#131e30')
            pen = ImageDraw.Draw(swatch)
            small = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',24)
            if index is not None:
                tile = samples[index]
                if index:
                    tile = tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                swatch.paste(tile,(121,171))
                note = ['Chính diện','Mẫu ba phần tư, lật ngang','Mẫu nghiêng, lật ngang'][index]
            else:
                note = 'Tranh gốc không có góc sau'
            pen.text((377,740 if index is not None else 445),note,font=small,fill=IVORY,anchor='mm')
            swatch.save(ROOT/f'{role}-target{angle}.png')
        plate(role,(label+'   /   TARGET','r49',f'S{ROUND}'),
              [(f'{angle}°      755 × 889',[ROOT/f'{role}-target{angle}.png',OLD/f'{role}-close{angle}.png',
                                           NEW/f'{role}-close{angle}.png']) for angle in angles],755)
elif S16:
    plate('now-new','S16   /   Chân dung trong game   /   755 × 889',
          [(label+'     R44     /     S15     /     S16',
            [REVIEW/f'r44-hair-{role}-now.jpg', OLD/f'{role}-close0.png', NEW/f'{role}-close0.png'])
           for role,label in people],755)
else:
    plate('now-new','S15   /   Chân dung trong game   /   755 × 889',
          [(label+'     Trái: R44     Phải: S15', [REVIEW/f'r44-hair-{role}-now.jpg', NEW/f'{role}-close0.png'])
           for role,label in people],755)
if ROUND<17:
    for role,label in people:
        plate(role,label+'   /   Cận cảnh     0°     30°     60°     90°     180°',
              [(version,[folder/f'{role}-close{angle}.png' for angle in angles]) for folder,version in versions],550)
plate('follow','Camera đi bộ   /   667 × 375     0°     30°     60°     90°     180°',
      [(label+'      '+version,[folder/f'{role}-follow{angle}.png' for angle in angles])
       for role,label in people for folder,version in versions],540)
plate('silhouette','Hình khối tóc   /   Chính diện, nghiêng, sau',
      [(label,[NEW/f'{role}-mask{index}.png' for index in range(3)]) for role,label in people],480)
plate('motion','Chuyển động   /   Đông ấm',
      [(label+'     Đi, chạy, xoay nửa vòng, nhảy',
        [NEW/f'{role}-{action}.png' for action in ('walk1','run1','turn1','turn2','jump1')]) for role,label in people]+
      [('Ôm và hôn má',[NEW/f'{action}.png' for action in ('hug0','hug1','hug2','kiss1','kiss2')])],510)
