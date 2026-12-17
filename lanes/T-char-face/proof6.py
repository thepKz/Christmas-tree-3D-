"""Compose the GPU captures at fixed scales. No retouching, relighting or reconstruction."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SOURCE = Path('assets-src/T-char-face/t6')
DEST = Path(__file__).parent/'renders/round6'
DEST.mkdir(parents=True, exist_ok=True)
FONT = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 23)
BOLD = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 24)


def frame(version, who, angle, studio=True):
    actor = 'portrait' if who == 'her' else 'him'
    tag, width, height = ('HD', 1280, 1280) if studio else ('', 667, 375)
    image = Image.open(SOURCE/f'{version}{tag}1-{actor}-{angle}-{width}.webp')
    assert image.size == (width, height)
    return image.convert('RGB')


def title(board, left, top, text, strong=False):
    ImageDraw.Draw(board).text((left+12, top+10), text, font=BOLD if strong else FONT,
                                fill='#ffd597' if strong else '#e4e6ef')


def comparison(who):
    board = Image.new('RGB', (2584, 1384), '#111827')
    role = 'Em' if who == 'her' else 'Anh'
    art = Image.open(f'lanes/review/ref-{who}.jpg').convert('RGB')
    center, eyes, chin, screen, length = (396, 347, 537, 640, 464) if who == 'her' else (378, 357, 619, 695, 470)
    scale = (chin-eyes)/length
    top = eyes-screen*scale
    box = center-640*scale, top, center+640*scale, top+1280*scale
    image = art.transform((640,640), Image.Transform.EXTENT, box, Image.Resampling.BICUBIC)
    title(board, 0, 0, role+'   /   Ảnh tham chiếu', True)
    board.paste(image,(0,52))
    title(board, 0, 692, 'Chi tiết ảnh gốc')
    detail = (420,292,550,422) if who == 'her' else (387,233,577,423)
    board.paste(art.crop(detail).resize((640,640), Image.Resampling.LANCZOS),(0,744))
    for row, version in enumerate(('T5','T6')):
        for column, angle in enumerate((0,30,60), 1):
            left, top = column*648, row*692
            title(board,left,top,f'{version}     /     {angle}°',row == 1)
            board.paste(frame(version,who,angle).resize((640,640),Image.Resampling.LANCZOS),(left,top+52))
    board.save(DEST/f'{who}.jpg', quality=96, subsampling=0)


def village(who):
    board = Image.new('RGB', (1342, 4*427), '#111827')
    for row, angle in enumerate(('live',0,30,60)):
        name = 'Máy trong game' if angle == 'live' else f'{angle}°'
        for column, version in enumerate(('T5','T6')):
            left, top = 675*column, 427*row
            title(board,left,top,f'{version}     /     {name}',column == 1)
            board.paste(frame(version,who,angle,False),(left,top+52))
    path = DEST/f'{who}-667.webp'
    board.save(path, lossless=True)
    assert Image.open(path).convert('RGB').tobytes() == board.tobytes()


for character in ('her','him'):
    comparison(character)
    village(character)
    print(character, 'six portraits, eight full village frames')


def contact(name, rows):
    board = Image.new('RGB', (1548, sum(row[1]+52 for row in rows)), '#111827')
    top = 0
    for label, height, images in rows:
        title(board,0,top,label,True)
        for index, image in enumerate(images):
            board.paste(image.resize((516,height), Image.Resampling.LANCZOS), (516*index,top+52))
        top += 52+height
    board.save(DEST/name,quality=95,subsampling=0)


contact('fit.jpg', [(f'Bản thử riêng với locks-r6.patch    /    {role}    /    0°, 30°, 60°', 516,
                     [frame('fit7',who,yaw) for yaw in (0,30,60)])
                    for who,role in (('her','Em'),('him','Anh'))])
contact('tiers.jpg', [(f'Tier {tier}    /    Cận mặt và ôm', 290,
                       [Image.open(SOURCE/f'tier{tier}-{tag}-667.webp')
                        for tag in ('portrait-live','him-live','hug-105')]) for tier in (0,2)])
