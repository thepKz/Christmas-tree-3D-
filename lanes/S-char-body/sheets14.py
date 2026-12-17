from pathlib import Path
from math import degrees
import json
from PIL import Image, ImageDraw, ImageFont

lane = Path(__file__).resolve().parent
raw = lane.parents[1]/'assets-src/S-char-body/r14'
output = lane/'renders/round14'
output.mkdir(parents=True, exist_ok=True)
heading = ImageFont.truetype('C:/Windows/Fonts/seguisb.ttf', 21)
caption = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 18)
roles = {'him': 'Anh', 'her': 'Em'}
versions = [('before', 'S13'), ('game', 'S14')]
lights = {'moon': 'Trăng', 'lamp': 'Đèn', 'fire': 'Lửa'}


def shot(folder, role, key):
    with Image.open(raw/folder/f'{role}-{key}.png') as source:
        assert source.size == (667, 375), key
        return source.convert('RGB')


def portrait(folder, role, key):
    return shot(folder, role, key).crop((139, 0, 529, 375))


def sheet(name, columns, rows):
    width, height = rows[0][1][0].size
    gap = 8
    margin = 164
    canvas = Image.new('RGB', (margin + (width+gap)*len(columns), 48 + (height+gap)*len(rows)), '#0b1425')
    pen = ImageDraw.Draw(canvas)
    pen.text((16, 24), 'S14    /    T8', fill='#eac788', font=heading, anchor='lm')
    for index, label in enumerate(columns):
        pen.text((margin+(width+gap)*index+width//2, 24), label, fill='#e7efff', font=caption, anchor='mm')
    for row, (labels, images) in enumerate(rows):
        top = 48 + row*(height+gap)
        assert len(images) == len(columns)
        pen.text((16, top+height//2-14), labels[0], fill='#fff0d9', font=heading, anchor='lm')
        pen.text((16, top+height//2+14), labels[1], fill='#b8cbe7', font=caption, anchor='lm')
        for index, image in enumerate(images):
            assert image.size == (width, height)
            canvas.paste(image, (margin+index*(width+gap), top))
    canvas.save(output/(name+'.jpg'), quality=94, optimize=True, subsampling=0)


def angles(name, camera, views, stages, read):
    sheet(name, [f'{angle}°' for angle in views], [((person, label),
          [read(folder, role, f'{camera}{angle}') for angle in views])
          for role, person in roles.items() for folder, label in stages])


angles('compare', 'studio', [0, -45, 90], versions, portrait)
angles('studio', 'studio', [0, 45, 90, 180], [('game', 'Studio')], portrait)
angles('game', 'face', [0, 30, 60, 90], [('game', '667 × 375')], shot)
angles('tiers', 'studio', [0, 60, 90], [('tier0', 'Tier 0'), ('game', 'Tier 1'), ('tier2', 'Tier 2')], portrait)
sheet('lights', list(lights.values()), [(('Anh', label+'    /    60°'),
      [portrait(folder, 'him', light+'-close') for light in lights]) for folder, label in versions])
sheet('play', ['0°', '60°', '150°'], [((label, version+'    /    ×4'), [
      shot(folder, 'him', light+str(angle)).crop((291, 83, 377, 153)).resize((344, 280), Image.Resampling.NEAREST)
      for angle in (0, 60, 150)]) for light, label in lights.items() for folder, version in versions])
sheet('hud', list(roles.values()), [(('Dạo làng', '667 × 375'), [shot('game', role, 'hud') for role in roles])])
for role, person in roles.items():
    records = json.loads((raw/'game'/f'{role}.json').read_text())['log']
    rows = []
    for key, title in [('walk', 'Đi bộ'), ('turn', 'Quay'), ('gust', 'Gió')]:
        frames = [entry for entry in records if entry['label'].startswith(key)]
        rows.append(((person, title), [shot('game', role, frame['label']) for frame in frames]))
        if key == 'turn':
            print(role, 'yaw change', [round(degrees(abs(frame['yaw']-frames[0]['yaw'])), 2) for frame in frames])
        if key == 'gust':
            print(role, 'wind and hair_left_2 x mm', [(frame['wind'], frame['joints'][0][0]) for frame in frames])
    sheet(role, ['Đầu', 'Giữa', 'Cuối'], rows)
