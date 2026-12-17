"""Assemble unretouched 667 x 375 game passes and verify matched poses from the T9 GPU capture."""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SOURCE = Path('assets-src/T-char-face/t9')
OUT = Path(__file__).parent/'renders/round9'
ROLES = {'her': 'Công Túa', 'him': 'Anh'}
LIGHTS = {'moon': 'Trăng', 'lamp': 'Đèn đường', 'fire': 'Ánh lửa', 'dawn': 'Bình minh'}
FRAMES = {'her': [339, 341, 343, 346, 349, 370], 'him': [394, 396, 398, 402, 404, 414]}


def source(prefix, key):
    with Image.open(SOURCE/f'{prefix}1-{key}-667.webp') as image:
        assert image.size == (667, 375)
        return image.convert('RGB')


def sheet(filename, title, detail, rows):
    width, height = rows[0][0][1].size
    page = Image.new('RGB', (44+(width+8)*len(rows[0]), 111+(height+42)*len(rows)), '#0b1425')
    draw = ImageDraw.Draw(page)

    def label(left, top, text, size, color, bold=True):
        font = 'segoeuib' if bold else 'segoeui'
        draw.text((left, top), text, font=ImageFont.truetype(f'C:/Windows/Fonts/{font}.ttf', size), fill=color)

    label(26, 12, title, 32, '#fff2df')
    label(26, 58, detail, 19, '#b7c8e1', False)
    for row, cells in enumerate(rows):
        for col, (text, image) in enumerate(cells):
            left, top = 26+col*(width+8), 96+row*(height+42)
            label(left, top, text, 17, '#edc98a')
            page.paste(image, (left, top+30))
    page.save(OUT/filename, lossless=True, method=4)
    print(filename, page.size)


def compare():
    before, after = [json.loads((SOURCE/f'{run}1-moon.json').read_text()) for run in ('old', 'new')]
    details = []
    for role, name in ROLES.items():
        cells = []
        for camera, box, scale in [('follow', (288, 134, 332, 178), 7), ('close', (254, 132, 408, 286), 2)]:
            for prefix, version in [('old', 'T8'), ('new', 'T9')]:
                tile = source(prefix, f'{role}-moon-{camera}').crop(box)
                cells.append((f'{name}   /   {version}   /   ×{scale}', tile.resize((308, 308), Image.Resampling.NEAREST)))
        details.append(cells)
        for camera, lens in [('follow', 'Theo chân   /   59,5°'), ('close', 'Chân dung   /   43°')]:
            rows = []
            for light, label in LIGHTS.items():
                key = f'{role}-{light}-{camera}'
                for field in ['view', 'proj', 'now']:
                    assert before[key][field] == after[key][field], (key, field)
                for capture in [before, after]:
                    assert capture[key]['packet'][role+'2']['influences'][:2] == [0, 0]
                rows.append([(f'{label}   /   {version}', source(prefix, key))
                             for prefix, version in [('old', 'T8 trước'), ('new', 'T9 sau')]])
            sheet(f'{role}-{camera}.webp', f'{name}   /   {lens}',
                  '667 × 375 px     |     LOD1     |     Dựng GPU ngoại tuyến     |     Cùng camera, thời điểm và nguồn sáng', rows)
    sheet('details.webp', 'Chi tiết dưới trăng', 'Theo chân ×7 và chân dung ×2     |     Phóng điểm ảnh từ cùng khung 667 × 375 px, không nội suy', details)


def movement():
    acting = json.loads((SOURCE/'life1-acting.json').read_text())
    rows = []
    for role, frames in FRAMES.items():
        cells = []
        for frame in frames:
            key = f'{role}-acting-{frame}'
            eye = acting[key]['packet'][role+'4']
            assert eye['influences'][0] == eye['influences'][1] == acting[key]['packet'][role+'2']['influences'][0]
            assert abs(eye['uniformsCopy']['catchlight'] + eye['influences'][0] - 1) < 1e-6
            tile = source('life', key).crop((235, 93, 425, 274))
            name = 'Em' if role == 'her' else 'Anh'
            cells.append((f"{name}  /  {frame}  /  {eye['influences'][0]:.0%}", tile))
        rows.append(cells)
    sheet('blink.webp', 'Nhịp mắt', 'Khung hình ở 60 fps và độ khép mí     |     Cắt nguyên tỉ lệ từ 667 × 375 px     |     GPU ngoại tuyến', rows)
    rows = []
    for action, name in [('hug', 'Ôm'), ('kiss', 'Hôn má')]:
        cells = []
        for frame in [80, 165, 290]:
            key = f'her-{action}-{frame}'
            packet = acting[key]['packet']
            levels = [packet[role+'2']['uniformsCopy']['blush'] for role in ROLES]
            cells.append((f'{name}   /   {frame}      Má Em {levels[0]:.0%}      Má Anh {levels[1]:.0%}', source('life', key)))
        rows.append(cells)
    sheet('duet.webp', 'Sắc má', 'Khung hình ở 60 fps và trọng số lớp phấn     |     667 × 375 px     |     GPU ngoại tuyến', rows)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True, parents=True)
    compare()
    movement()
