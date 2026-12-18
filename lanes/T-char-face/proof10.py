"""Assemble capture10 PNGs. Only the concept is resized and turned to face the same way."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = Path(__file__).parent
RAW = Path('assets-src/T-char-face/t10')
OUT = HERE.parent/'review'
COLUMNS = (0, 30, 60, 90)
LIGHTS = {'moon': 'Ánh trăng', 'lamp': 'Đèn lồng'}
PEOPLE = {'her': 'Công Túa', 'him': 'Anh'}
FOIL = '#f5d4a5'
FROST = '#ecf3ff'


def sheet(title, width, height):
    canvas = Image.new('RGB', (width, height), '#0b1424')
    brush = ImageDraw.Draw(canvas)

    def label(left, top, text, size=24, color=FROST):
        font = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', size)
        brush.text((left, top), text, fill=color, font=font, anchor='lt')

    label(24, 23, title, 31)
    label(width-178, 28, 'T10   /   05', 21, FOIL)
    return canvas, label


def save(canvas, name):
    canvas.save(OUT/('r47-face-'+name+'.jpg'), quality=87 if name.startswith('follow-') else 92, subsampling=1, optimize=True)


def shot(phase, tier, role, name, size=None):
    source = RAW/(phase+str(tier))/(role+'-'+name+'.png')
    photo = Image.open(source).convert('RGB')
    assert photo.size == ((667, 375) if tier == 1 else (755, 889))
    if not size:
        return photo
    prefix = role+' close '+name+' '
    entries = (json.loads(line[len(prefix):]) for line in (RAW/(phase+'.log')).read_text().splitlines()
               if line.startswith(prefix))
    center = next(item['center'] for item in entries if item['tier'] == tier)
    width, height = size
    left = min(755-width, max(0, center[0]-width//2))
    top = center[1]-height//2-38
    return photo.crop((left, top, left+width, top+height))


def concept(role, index, size):
    source = Image.open(HERE/'target'/(role+'.webp'))
    frame = [0, 1, 1, 2][index]
    left = 512*frame
    reference = source.crop((left+10, 0 if role == 'her' else 20, left+502, 492 if role == 'her' else 512))
    if frame:
        reference = ImageOps.mirror(reference)
    return reference.resize((size, size), Image.Resampling.LANCZOS)


def portrait(role, light):
    canvas, label = sheet(PEOPLE[role]+'    /    '+LIGHTS[light]+'    /    755 × 889, cắt 1:1', 1464, 1994)
    for column, text in enumerate(('Mẫu 05', 'Trước', 'Sau')):
        label(90+column*454, 81, text, 24, FOIL)
    for index, angle in enumerate(COLUMNS):
        top = 130+index*462
        label(18, top+17, str(angle)+'°')
        canvas.paste(concept(role, index, 442), (90, top))
        for column, phase in enumerate(('now', 'new'), 1):
            canvas.paste(shot(phase, 2, role, light+str(angle), (442, 442)), (90+454*column, top))
    save(canvas, role+'-'+light)


def follow(role, light):
    canvas, label = sheet(PEOPLE[role]+'    /    '+LIGHTS[light]+'    /    Camera bám 667 × 375', 1852, 2074)
    for column, text in enumerate(('Mẫu 05', 'Trước', 'Sau')):
        label((90, 478, 1158)[column], 81, text, 24, FOIL)
    for index, angle in enumerate((*COLUMNS, 180)):
        top = 125+index*388
        label(18, top+12, str(angle)+'°')
        if angle != 180:
            canvas.paste(concept(role, index, 375), (90, top))
        else:
            label(90, top+12, 'Từ phía sau')
        for column, phase in enumerate(('now', 'new')):
            canvas.paste(shot(phase, 1, role, light+str(angle)), (478+680*column, top))
    save(canvas, 'follow-'+role+'-'+light)


def full_frames():
    canvas, label = sheet('Trong làng    /    755 × 889, nguyên khung', 1568, 1918)
    for column, role in enumerate(PEOPLE):
        left = 22+767*column
        label(left, 80, PEOPLE[role], 24, FOIL)
        for row, name in enumerate(('moon0', 'lamp30')):
            canvas.paste(shot('new', 2, role, name), (left, 114+901*row))
    save(canvas, 'full')


def expressions():
    canvas, label = sheet('Biểu cảm    /    Ánh trăng', 2216, 1056)
    for column, (pose, name) in enumerate([('neutral', 'Thư thái'), ('smile', 'Cười'), ('blink', 'Chớp mắt'),
                                           ('shy', 'Ngại ngùng'), ('surprised', 'Ngạc nhiên')]):
        left = 22+436*column
        label(left, 80, name, 24, FOIL)
        for row, role in enumerate(PEOPLE):
            canvas.paste(shot('new', 2, role, pose, (424, 452)), (left, 118+464*row))
    save(canvas, 'expressions')


if __name__ == '__main__':
    for person in PEOPLE:
        for lighting in LIGHTS:
            portrait(person, lighting)
            follow(person, lighting)
    expressions()
    full_frames()
