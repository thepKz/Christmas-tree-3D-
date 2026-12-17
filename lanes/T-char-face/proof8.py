"""Assemble studio turntables and unscaled GPU captures from assets-src/T-char-face/t8."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


SOURCE = Path('assets-src/T-char-face/t8')
OUT = Path(__file__).parent/'renders/round8'
ROLES = [('her', 'Công Túa', 'portrait'), ('him', 'Anh', 'him')]
ANGLES = (0, 30, 60, 90)


def sheet(file, title, subtitle, rows, size):
    width, height = size
    page = Image.new('RGB', (44+len(rows[0])*(width+8), 118+len(rows)*(height+44)), '#0b1425')
    draw = ImageDraw.Draw(page)

    def line(left, top, words, scale, color, bold=True):
        font = 'segoeuib' if bold else 'segoeui'
        draw.text((left, top), words, font=ImageFont.truetype(f'C:/Windows/Fonts/{font}.ttf', scale), fill=color)

    line(26, 12, title, 36, '#fff2df')
    line(26, 60, subtitle, 21, '#b7c8e1', False)
    for row, cells in enumerate(rows):
        for column, (label, path) in enumerate(cells):
            left = 26+column*(width+8)
            top = 102+row*(height+44)
            line(left, top, label, 20, '#edc98a')
            with Image.open(SOURCE/path) as image:
                if path.endswith('.webp'):
                    assert image.size == size == (667, 375)
                tile = image if image.size == size else image.resize(size, Image.Resampling.LANCZOS)
                page.paste(tile, (left, top+35))
    page.save(OUT/file, quality=94, subsampling=0, optimize=True)
    print(file, page.size)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True, parents=True)
    for who, name, actor in ROLES:
        looks = [('T8', 'look'), ('T8  Hình khối', 'new'), ('T7  Trước', 'old')]
        rows = [[(f'{label}   /   {angle}°', f'{prefix}-{who}-{angle}-rest.png') for angle in ANGLES]
                for label, prefix in looks]
        sheet(f'{who}.jpg', name+'   /   Chân dung',
              'Blender Eevee    |    Hai hàng dưới tách tóc, cùng máy và ánh sáng để đối chiếu đường nét.',
              rows, (516, 516))
        rows = [[(f'{label}   /   {angle}°', f'{prefix}1-{actor}-{angle}-667.webp')
                 for label, prefix in [('T7  Trước', 'oldNear'), ('T8  Sau', 't8Near')]] for angle in ANGLES]
        sheet(f'{who}-667.jpg', name+'   /   Trong làng',
              '667 × 375 px    |    LOD1    |    Shader game, dựng GPU ngoại tuyến    |    Cận cảnh 26°',
              rows, (667, 375))
    rows = [[(f'{name}   /   {label}', f't81-{actor}-{view}-667.webp')
             for label, view in [('Máy chân dung', 'live'), ('Góc 30°', '30')]] for _, name, actor in ROLES]
    rows.append([('Công Túa   /   Tầm chơi', 't81-front-60-667.webp'), ('Anh   /   Tầm chơi', 't81-front-him-60-667.webp')])
    sheet('play.jpg', 'T8   /   Máy trong làng', '667 × 375 px    |    LOD1    |    Dựng GPU ngoại tuyến, không HUD',
          rows, (667, 375))
    faces = [('smile', 'Cười'), ('shy', 'Ngại'), ('blink', 'Nhắm mắt'), ('laugh', 'Cười lớn'), ('surprised', 'Ngạc nhiên')]
    rows = [[(f'{name}   /   {label}', f'acting-{who}-0-{pose}.png') for pose, label in states]
            for who, name, _ in ROLES for states in (faces, [(sound, sound) for sound in 'AIUEO'])]
    sheet('acting.jpg', 'T8   /   Biểu cảm và khẩu hình', 'Blender Eevee    |    Dựng từ các khóa trên GLB đã xuất',
          rows, (356, 356))
    lights = [('gold', 'Ánh vàng'), ('moon', 'Ánh lạnh'), ('warm', 'Ấm 45°'), ('cool', 'Lạnh −45°'), ('back', 'Ngược sáng')]
    rows = [[(f'{name}   /   {label}', f'{light}-{who}.png') for light, label in lights] for who, name, _ in ROLES]
    sheet('light.jpg', 'T8   /   Ánh sáng', 'Blender Eevee    |    Tách tóc, tắt bloom, giữ nguyên màu trên GLB',
          rows, (382, 382))
