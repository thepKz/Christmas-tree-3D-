"""Contact sheets. Crop only the supplied references to match eye and chin height."""
from pathlib import Path
from shutil import copyfile
import sys

from PIL import Image, ImageDraw, ImageFont


RAW = Path('assets-src/T-char-face/look')
OUT = Path(__file__).parent/'renders'/('round4' if '--round4' in sys.argv else 'look')
OUT.mkdir(exist_ok=True, parents=True)
FONT = ImageFont.truetype('segoeuib.ttf', 24)


def sheet(name, columns, cells, size):
    rows, remainder = divmod(len(cells), columns)
    assert remainder == 0
    stride = size+8
    board = Image.new('RGB', (stride*columns+8, (stride+46)*rows+8), '#091427')
    draw = ImageDraw.Draw(board)
    for index, (caption, file, crop) in enumerate(cells):
        left, top = 8+stride*(index % columns), 8+(stride+46)*(index//columns)
        with Image.open(file) as image:
            if crop:
                image = image.crop(crop)
            else:
                assert image.size == (1024, 1024)
            board.paste(image.resize((size, size), Image.Resampling.LANCZOS), (left, top+46))
        draw.text((left+8, top+19), caption, fill='#C3CCDE' if crop else '#F2D7A7', font=FONT, anchor='lm')
    board.save(OUT/(name+'.jpg'), quality=94, subsampling=0)
    print(name, board.size, len(cells), 'frames')


pair, lighting, detail, controls = [], [], [], []
for who, title, box in [('her', 'Em', (130, 92, 650, 612)), ('him', 'Anh', (28, 25, 722, 719))]:
    pair.append((title+'     Mẫu', Path(f'lanes/review/ref-{who}.jpg'), box))
    for turn in (0, 30):
        path = RAW/'final'/f'{who}-fit-{turn}-36-rest.jpg'
        copyfile(path, OUT/f'{who}-{turn}.jpg')
        pair.append((f'{title}     {turn}°', path, None))
        for angle in (36, 84, 132):
            lighting.append((f'{title}     {turn}°     Đèn {angle}°', RAW/'final'/f'{who}-skin-{turn}-{angle}-rest.jpg', None))
    for mode, level in [('final', 'LOD0'), ('low', 'LOD1')]:
        for turn, pose in [(0, 'rest'), (30, 'rest'), (0, 'half'), (0, 'laugh')]:
            label = f'{turn}°' if pose == 'rest' else ('Chớp 50%' if pose == 'half' else 'Cười')
            detail.append((f'{title}     {level}     {label}', RAW/mode/f'{who}-fit-{turn}-36-{pose}.jpg', None))
    for pose in ('smile', 'shy', 'surprised', 'pout', 'wink', 'A', 'I', 'U', 'E', 'O',
                 'angry', 'sad', 'blinkLeft', 'blinkRight', 'mixed'):
        controls.append((f'{title}     {pose}', RAW/'final'/f'{who}-fit-0-36-{pose}.jpg', None))

sheet('comparison', 3, pair, 610)
sheet('light', 3, lighting, 470)
sheet('detail', 4, detail, 375)
sheet('expressions', 5, controls, 310)
