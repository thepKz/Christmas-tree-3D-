"""Contact sheets from game9.mjs r15 or r16 (before, default, motion)."""
from pathlib import Path
from sys import argv
from PIL import Image, ImageDraw, ImageFont

S16 = 'r16' in argv
ROOT = Path('assets-src/S-char-body')/('r16' if S16 else 'r15')
REVIEW = Path('lanes/review')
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
    pen.text((22,18),title,font=bold,fill=IVORY)
    top = 76
    for caption, shots in sections:
        pen.text((22,top+8),caption,font=small,fill=GOLD)
        top += 56
        for column,shot in enumerate(shots):
            canvas.paste(shot,(GAP+column*(width+GAP),top))
        top += max(shot.height for shot in shots)
    destination = REVIEW/f'r{46 if S16 else 45}-hair-{name}.jpg'
    canvas.save(destination,quality=93,subsampling=0,optimize=True)
    print(destination,canvas.size,destination.stat().st_size)


people = [('her','Em'),('him','Anh')]
angles = [0,30,60,90,180]
versions = [(OLD,'S15'),(NEW,'S16')] if S16 else [(OLD,'Trước'),(NEW,'Sau')]
if S16:
    plate('now-new','S16   /   Chân dung trong game   /   755 × 889',
          [(label+'     R44     /     S15     /     S16',
            [REVIEW/f'r44-hair-{role}-now.jpg', OLD/f'{role}-close0.png', NEW/f'{role}-close0.png'])
           for role,label in people],755)
else:
    plate('now-new','S15   /   Chân dung trong game   /   755 × 889',
          [(label+'     Trái: R44     Phải: S15', [REVIEW/f'r44-hair-{role}-now.jpg', NEW/f'{role}-close0.png'])
           for role,label in people],755)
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
