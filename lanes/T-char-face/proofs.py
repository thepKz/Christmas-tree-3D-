"""Assemble the comparison cards from unretouched Eevee renders."""
from pathlib import Path
from shutil import copyfile

from PIL import Image, ImageDraw, ImageFont


RAW = Path('assets-src/T-char-face/winter')
OUT = Path(__file__).resolve().parent/'renders/round2'
OUT.mkdir(parents=True, exist_ok=True)
TURNS = (0, 30, 60, 90)
FONT = ImageFont.truetype('segoeui.ttf', 24)
BOLD = ImageFont.truetype('segoeuib.ttf', 26)


def sheet(name, columns, tiles, size=450):
    padding, label = 10, 48
    rows = len(tiles)//columns
    assert rows*columns == len(tiles)
    board = Image.new('RGB', (columns*(size+padding)+padding, rows*(size+padding+label)+padding), '#081425')
    draw = ImageDraw.Draw(board)
    for index, (mode, file, caption) in enumerate(tiles):
        left = padding+(index % columns)*(size+padding)
        top = padding+(index//columns)*(size+padding+label)
        with Image.open(RAW/mode/(file+'.jpg')) as render:
            assert render.size == (1024, 1024)
            board.paste(render.resize((size, size), Image.Resampling.LANCZOS), (left, top+label))
        draw.text((left+8, top+19), caption, font=BOLD if mode == 'final' else FONT,
                  fill='#FFDB9D' if mode == 'final' else '#BABED1', anchor='lm')
    board.save(OUT/(name+'.jpg'), quality=93, subsampling=0)
    print(name, board.size, len(tiles), 'frames')


poses = ['smile', 'laugh', 'shy', 'surprised', 'pout', 'A', 'I', 'U', 'E', 'O',
         'angry', 'sad', 'wink', 'blinkLeft', 'blinkRight', 'quarter', 'half', 'three', 'blink', 'mixed']
labels = {'quarter': '25%', 'half': '50%', 'three': '75%', 'blink': '100%', 'mixed': '100% + smile + A'}
portraits, lods = [], []
for who, title in [('her', 'Em'), ('him', 'Anh')]:
    for mode, tag in [('before', 'Trước'), ('final', 'Sau')]:
        for turn in TURNS:
            stem = f'{who}-fit-{turn}-36-rest'
            portraits.append((mode, stem, f'{title}     {turn}°     {tag}'))
            if mode == 'final':
                copyfile(RAW/mode/(stem+'.jpg'), OUT/f'{who}-{turn}.jpg')
    angles = []
    for turn in TURNS:
        for mode, tag in [('before', 'Trước'), ('final', 'Sau')]:
            for light in (36, 84, 132):
                angles.append((mode, f'{who}-skin-{turn}-{light}-rest', f'{tag}     Góc {turn}°     Đèn {light}°'))
    sheet(who+'-light', 3, angles, 500)
    sheet(who+'-keys', 5, [('final', f'{who}-fit-0-36-{pose}', labels.get(pose, pose)) for pose in poses], 405)
    for mode, tag in [('final', 'Gốc'), ('low', 'LOD1')]:
        for pose in ('rest', 'smile', 'laugh', 'mixed'):
            lods.append((mode, f'{who}-fit-0-36-{pose}', f'{title}     {tag}     {labels.get(pose, pose)}'))
sheet('portraits', 4, portraits, 550)
sheet('detail', 4, lods, 420)
