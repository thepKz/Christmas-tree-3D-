from pathlib import Path
import json

from PIL import Image, ImageDraw, ImageFont, ImageOps


RAW = Path('assets-src/T-char-face/t11')
HERE = Path('lanes/T-char-face')
OUT = HERE/'renders/round11'
OUT.mkdir(exist_ok=True)
NAMES = {'her': 'Công Túa', 'him': 'Anh'}
ANGLES = (0, 30, 60, 90)
MOODS = ('neutral', 'smile', 'blink', 'shy', 'surprised')
GOLD = '#F2CF93'


def label(sheet, column, row, title, size=22, colour=GOLD):
    font = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', size)
    ImageDraw.Draw(sheet).text((column, row), title, fill=colour, font=font, anchor='lt')


def board(width, height, title):
    sheet = Image.new('RGB', (width, height), '#0B1628')
    label(sheet, 24, 19, title, 28, '#FFF2DF')
    label(sheet, width-136, 24, 'T11  /  05', 19)
    return sheet


def frame(role, name, run='new2'):
    picture = Image.open(RAW/run/f'{role}-{name}.png').convert('RGB')
    assert picture.size == (755, 889)
    return picture


def crop(role, name, run='new2'):
    return frame(role, name, run).crop((168, 211, 588, 631))


def target(role, angle):
    source = Image.open(HERE/'target'/f'{role}.webp').convert('RGB')
    start = 0 if not angle else 1024 if angle == 90 else 512
    face = source.crop((start, 0, start+512, 512))
    return ImageOps.mirror(face) if angle else face


def save(sheet, name):
    sheet.save(OUT/f'{name}.jpg', quality=94, subsampling=0)


def compare(role, light):
    name = 'Ánh trăng' if light == 'moon' else 'Đèn lồng'
    sheet = board(1382, 1860, f'{NAMES[role]}   /   {name}   /   755 × 889, cắt 1:1')
    for index, caption in enumerate(('Mẫu 05', 'T10', 'T11')):
        label(sheet, 78+430*index, 70, caption)
    for index, angle in enumerate(ANGLES):
        row = 109+430*index
        label(sheet, 19, row+13, f'{angle}°')
        sheet.paste(target(role, angle).resize((420, 420), Image.Resampling.LANCZOS), (78, row))
        for slot, run in enumerate(('now2', 'new2')):
            sheet.paste(crop(role, light+str(angle), run), (508+slot*430, row))
    label(sheet, 78, 1830, 'Mẫu chỉ có một góc ba phần tư, dùng chung cho hai hàng giữa.', 17)
    save(sheet, role+'-'+light)


def overlay():
    sheet = board(1340, 987, 'Chính diện   /   Căn ngang mắt và đáy cằm')
    for index, caption in enumerate(('Mẫu 05', 'T11', 'Chồng 50%')):
        label(sheet, 28+430*index, 68, caption)
    for index, role in enumerate(NAMES):
        center, eye, chin, screen_eye = (288, 226, 378, 434) if role == 'her' else (282, 218, 400, 420)
        scale = (590-screen_eye)/(chin-eye)
        sample = target(role, 0).crop((center-210, 0, center+210, 420))
        aligned = frame(role, 'moon0').transform((420, 420), Image.Transform.AFFINE,
            (scale, 0, 377.5-210*scale, 0, scale, screen_eye-eye*scale), Image.Resampling.BICUBIC)
        row = 104+430*index
        for slot, view in enumerate((sample, aligned, Image.blend(sample, aligned, .5))):
            column = 28+430*slot
            sheet.paste(view, (column, row))
            for guide in (eye, chin):
                for edge in (column-4, column+407):
                    ImageDraw.Draw(sheet).line((edge, row+guide, edge+16, row+guide), fill='#E9AA50', width=2)
    save(sheet, 'overlay')


def strip(name, title, labels, views, run='new2'):
    sheet = board(len(views)*430+32, 980, title)
    for slot, (caption, view) in enumerate(zip(labels, views)):
        column = 21+slot*430
        label(sheet, column, 68, caption)
        for index, role in enumerate(NAMES):
            sheet.paste(crop(role, view, run), (column, 104+430*index))
    save(sheet, name)


for run, count in [('now2', 16), ('new2', 26), ('new0', 16)]:
    lines = (RAW/f'{run}.log').read_text(encoding='utf-8-sig').splitlines()
    records = [json.loads(line.split(' ', 3)[3]) for line in lines if ' close ' in line]
    assert len(records) == count and 'Page/shader errors: 0' in lines
    assert all(record['gl'] == 0 and record['turn'] in ANGLES for record in records)
    print(run, len(records), 'OK')
for character in NAMES:
    frame(character, 'moon0').save(OUT/f'{character}-full.png')
    for lighting in ('moon', 'lamp'):
        compare(character, lighting)
overlay()
strip('expressions', 'Biểu cảm   /   Ánh trăng', ['Thư thái', 'Cười', 'Chớp mắt', 'Ngại ngùng', 'Ngạc nhiên'], MOODS)
strip('form', 'Kiểm tra hình khối   /   Tạm ẩn thân và tóc', [f'{angle}°' for angle in ANGLES],
      [f'head{angle}' for angle in ANGLES])
strip('low', 'Tier 0   /   Cận mặt', ['Trăng 0°', 'Đèn 0°', 'Trăng 60°', 'Đèn 90°'],
      ['moon0', 'lamp0', 'moon60', 'lamp90'], 'new0')
