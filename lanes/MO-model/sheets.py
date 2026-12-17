"""Compose the transparent Blender plates; no re-painting of the models."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

LANE = Path(__file__).resolve().parent
RAW = LANE.parents[1] / 'assets-src/MO-model'
OUT = LANE / 'renders'
(OUT / 'look').mkdir(parents=True, exist_ok=True)
GOLD = '#EBC783'
WHITE = '#FFF2D7'
MUTED = '#c5d6df'
NAMES = {'her': 'Công Túa', 'him': 'Anh'}
POSES = [('Arms','Giơ tay'),('Squat','Ngồi xổm'),('Sit_Idle','Ngồi'),('Hug','Ôm'),('Kiss','Nghiêng hôn')]


def plate(width, height):
    vertical, across = np.ogrid[-1:1:height*1j, -1:1:width*1j]
    tone = np.exp(-((vertical-.18)*1.36)**2-.9*across**2)[:,:,None]
    color = [9,20,39]+tone*[52,68,75]
    return Image.fromarray(color.astype('uint8'))


def label(image, position, text, size, color=MUTED, face='segoeui', anchor='lm'):
    font = ImageFont.truetype(f'C:/Windows/Fonts/{face}.ttf',size)
    ImageDraw.Draw(image).text(position,text,font=font,fill=color,anchor=anchor)


def heading(image, title, note):
    label(image,(64,65),title,49,WHITE,'georgia' if title in NAMES.values() else 'segoeui')
    label(image,(image.width-64,69),note,23,GOLD,anchor='rm')
    ImageDraw.Draw(image).line((64,119,image.width-64,119),fill='#667280',width=1)


def asset(who, name):
    return Image.open(RAW/f'{who}-{name}.png').convert('RGBA')


def print_model(image, figure, center, baseline, size):
    crop = figure.crop(figure.getbbox())
    crop = ImageOps.contain(crop,size,Image.Resampling.LANCZOS)
    shadow = Image.new('RGBA',(crop.width+100,100))
    ImageDraw.Draw(shadow).ellipse((45,38,crop.width+55,62),fill=(3,13,25,190))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    image.paste(shadow,(center-shadow.width//2,baseline-51),shadow)
    image.paste(crop,(center-crop.width//2,baseline-crop.height),crop)


def formal(who):
    board = plate(2770,2160)
    heading(board, NAMES[who], 'LỄ PHỤC MÙA ĐÔNG    /    THỬ DÁNG')
    for column, (_, title) in enumerate(POSES):
        label(board, (875+column*410,178), title, 31, WHITE, anchor='mm')
    for row, (style, name) in enumerate([('snow','Tuyết Tinh'),('lantern','Đèn Lồng'),('star','Đêm Sao')]):
        top = 178+row*650
        label(board, (340,top), name, 36, GOLD, anchor='mm')
        detail = asset(who,style+'-detail').resize((590,590),Image.Resampling.LANCZOS)
        board.paste(detail,(45,top+30),detail)
        for column,(shot,_) in enumerate(POSES):
            print_model(board,asset(who,style+'-'+shot),875+column*410,top+575,(397,535))
        if row < 2:
            ImageDraw.Draw(board).line((660,top+620,2706,top+620),fill='#667280')
    board.save(OUT/f'{who}-formal.webp',quality=94)


def contact(who, index, is_pose):
    board = plate(2300,1260)
    shots = POSES if is_pose else [
        (f'view{angle}',f'{angle}°') for angle in (0,30,90,180)]
    heading(board,NAMES[who],f'0{index}    /    '+('BIÊN ĐỘ CHUYỂN ĐỘNG' if is_pose else 'CÁC GÓC NHÌN'))
    step = (board.width-80)//len(shots)
    for slot,(shot,title) in enumerate(shots):
        middle = 40+step*slot+step//2
        print_model(board,asset(who,shot),middle,1100,(step-20,922))
        label(board,(middle,1180),title,32,WHITE,anchor='mm')
    board.save(OUT / (who+('-poses.webp' if is_pose else '-turntable.webp')),quality=94)


def compare(who):
    board = plate(3576,920)
    heading(board,NAMES[who],'CHÂN DUNG    /    ÁNH TRĂNG')
    for slot,title in enumerate(('Ảnh tham chiếu','Chính diện 0°','Góc nghiêng 30°','Góc nghiêng 60°','Nhìn ngang 90°')):
        left = 64+slot*692
        if not slot:
            reference = Image.open(LANE.parent / f'review/ref-{who}.jpg')
            board.paste(reference.resize((680,680),Image.Resampling.LANCZOS),(left,145))
        else:
            subject = asset(who,f'face{(slot-1)*30}').resize((680,680),Image.Resampling.LANCZOS)
            board.paste(subject,(left,145),subject)
        label(board,(left+340,865),title,26,WHITE,anchor='mm')
    board.save(OUT/'look'/f'{who}.webp',quality=95)


def heights():
    chart = plate(2020,1480)
    heading(chart,'Tỉ lệ nhân vật','TƯ THẾ NGHỈ    /    ĐI GIÀY, KHÔNG MŨ')
    draw = ImageDraw.Draw(chart)
    for step in range(19):
        level = 1340-step*60
        draw.line((65,level,1955,level),fill='#8194a6' if step in (0,10,17,18) else '#42566a')
    for step in range(101):
        level = 1340-step*6
        draw.line((985,level,1035 if step%10==0 else 1004,level),fill=GOLD,width=2)
    draw.line((985,740,985,1340),fill=GOLD,width=2)
    label(chart,(1055,717),'1 m',25,GOLD)
    for who,center,height in [('her',510,'1,70 m'),('him',1510,'1,80 m')]:
        figure = asset(who,'height')
        assert figure.size==(850,1260)
        chart.paste(figure,(center-425,140),figure)
        label(chart,(center,1400),NAMES[who]+'     /     '+height,34,WHITE,anchor='mm')
    chart.save(OUT/'height.webp',quality=93)


if __name__ == '__main__':
    if 'formal' in sys.argv:
        for who in NAMES:
            formal(who)
        sys.exit(0)
    preview = plate(667,375)
    for index, who in enumerate(NAMES,1):
        contact(who,index,False)
        contact(who,index,True)
        compare(who)
        print_model(preview,asset(who,'view0'),245 if who=='her' else 431,355,(200,319 if who=='her' else 329))
    preview.save(OUT/'studio-667x375.webp',quality=94)
    heights()
    summary = Image.new('RGB',(1560,1640),'#0b1930')
    for slot, who in enumerate(NAMES):
        for top, path in [(0,OUT/f'{who}-turntable.webp'),(430,OUT/f'{who}-poses.webp'),(860,OUT/f'look/{who}.webp')]:
            summary.paste(ImageOps.contain(Image.open(path),(775,428)),(slot*780,top))
    summary.paste(ImageOps.contain(Image.open(OUT/'height.webp'),(770,446)),(55,1194))
    summary.paste(preview,(820,1210))
    summary.save(RAW/'review.jpg',quality=94)
