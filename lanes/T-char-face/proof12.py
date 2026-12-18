from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


work = Path('assets-src/T-char-face/t12')
out = Path(__file__).parent / 'renders/round12'
out.mkdir(parents=True, exist_ok=True)
title = ImageFont.truetype('segoeuib.ttf', 23)
label = ImageFont.truetype('segoeui.ttf', 20)
pair = {'her': 'Công Túa', 'him': 'Anh'}


def shot(who, name, before=False):
    directory = work / 'base' if before else work
    return Image.open(directory / f'{who}-{name}.png').convert('RGB')


def sheet(filename, rows):
    width = sum(image.width + 4 for image in rows[0][1]) - 4
    height = sum(55 + images[0].height for caption, images in rows)
    page = Image.new('RGB', (width, height), '#0b152a')
    draw = ImageDraw.Draw(page)
    top = 0
    for caption, images in rows:
        draw.text((20, top + 27), caption, '#ffefd6', font=title, anchor='lm')
        if len(images) == 2:
            draw.text((width - 19, top + 27), 'Trước      /      Sau', '#ebc783', font=label, anchor='rm')
        left = 0
        top += 55
        for image in images:
            page.paste(image, (left, top))
            left += image.width + 4
        top += images[0].height
    page.save(out / f'{filename}.webp', quality=95, method=5)


play, lights, acting, orbit, atlas = [], [], [], [], []
for who, name in pair.items():
    def compare(view):
        return [shot(who, view, before) for before in (True, False)]

    sheet(who, [(f'{name} dưới trăng', compare('after-close-moon')),
                ('Cận mặt', [frame.crop((0, 240, 755, 614)) for frame in compare('neutral')])])
    play.append((f'{name} dưới đèn   /   667 × 375', compare('after-play-lamp')))
    for light, caption in [('lamp', 'Đèn'), ('fire', 'Lửa')]:
        lights.append((f'{name}   /   {caption}', [frame.crop((130, 15, 625, 570))
                                                for frame in compare(f'after-close-{light}')]))
    acting.append((f'{name}   /   Nghỉ, ngượng, cười, ngạc nhiên, chớp mắt',
                   [shot(who, mood).crop((126, 170, 626, 670)).resize((360, 360), Image.Resampling.LANCZOS)
                    for mood in ['neutral', 'shy', 'happy', 'surprised', 'blink']]))
    orbit.append((f'{name}   /   Tóc và áo', [shot(who, angle).resize((378, 445), Image.Resampling.LANCZOS)
                                             for angle in ['turn-0.79', 'turn0.97', 'turn2.84', 'walk-front']]))
    face = Image.open(work / f'{who}-final0.png')
    body = Image.open(work / f'{who}-final3.png')
    grid = Image.new('RGB', (1200, 424), '#e8d9d2')
    for tile, position in [(face.crop((106, 1646, 410, 1950)), (20, 60)),
                           (face.crop((1034, 301, 1534, 469)), (332, 30)),
                           (face.crop((1034, 1255, 1534, 1465)), (332, 187))]:
        grid.paste(tile, position, tile)
    cloth = body.crop((80, 300, 430, 485)) if who == 'her' else body.crop((40, 558, 215, 651)).resize((350, 185))
    grid.paste(cloth, (840, 229), cloth)
    grid.paste(face.crop((337, 620, 687, 822)), (840, 12))
    atlas.append((name + '   /   Atlas sau nén WebP', [grid]))

for filename, rows in [('play', play), ('lights', lights), ('expressions', acting), ('orbit', orbit), ('atlas', atlas)]:
    sheet(filename, rows)
