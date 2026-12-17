from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

lane = Path(__file__).parent
revision = 8 if '--round8' in sys.argv else 7
source = lane.parents[1]/f'assets-src/S-char-body/r{revision}'
output = lane/f'renders/round{revision}'
output.mkdir(exist_ok=True,parents=True)
navy, foil, ink = '#18243a', '#f7d699', '#dde9fb'
roles = {'her':'Em','him':'Anh'}


def text(sheet, pos, value, size=30, color=ink, bold=False):
    font = ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib' if bold else 'segoeui')+'.ttf',size)
    ImageDraw.Draw(sheet).text(pos,value,color,font,anchor='mm')


def still(who, label):
    return Image.open(source/f'{who}-{label}.png').convert('RGBA')


def save(image, name):
    image.save(output/f'{name}.jpg',quality=94,subsampling=0,optimize=True)


def chart():
    sheet = Image.new('RGB',(3000,2160),navy)
    draw = ImageDraw.Draw(sheet)
    base = 2000
    for tick in range(19):
        height = base-tick*100
        draw.line((65,height,2935,height),'#455773' if tick%5==0 else '#273853',2)
    draw.rectangle((1456,base-1000,1544,base),foil)
    for tick in range(101):
        height = base-10*tick
        length = 36 if tick%10==0 else 25 if tick%5==0 else 12
        draw.line((1456,height,1456+length,height),navy,3)
        if tick%10==0:
            text(sheet,(1402,height),str(tick),27)
    text(sheet,(1500,930),'1 m',42,foil,True)
    text(sheet,(1500,2080),'cm',28)
    for who,center in [('her',730),('him',2270)]:
        body = still(who,'scale')
        bounds = body.getbbox()
        assert body.size==(1600,2000)
        millimeters = 1700 if who=='her' else 1800
        assert abs(1950-bounds[3])<=2 and abs(1950-bounds[1]-millimeters)<=2, bounds
        print(who,'top/sole px',bounds[1],bounds[3],'ortho 2 m / 2000 px')
        top = base-millimeters
        draw.line((center-560,top,center+560,top),foil,3)
        sheet.paste(body,(center-800,base-1950),body)
        text(sheet,(center,top-70),roles[who]+'   '+('1,70 m' if who=='her' else '1,80 m'),54,foil,True)
        text(sheet,(center,2080),'7,5 đầu     /     '+('226,7' if who=='her' else '240')+' mm mỗi đầu',35)
    save(sheet,'height')


def comparison(who):
    sheet = Image.new('RGB',(2860,2130),navy)
    for name,center,caption in [('front',1460,'Chính diện'),('side',2450,'Nghiêng 90°')]:
        body = still(who,name)
        sheet.paste(body,(center-body.width//2,110),body)
        text(sheet,(center,77),caption,42,foil,True)
    text(sheet,(438,77),roles[who]+'     /     Ảnh mẫu',42,foil,True)
    ref = Image.open(lane.parent/'review'/f'ref-{who}.jpg').convert('RGB')
    sheet.paste(ref.resize((800,800),Image.Resampling.LANCZOS),(38,161))
    text(sheet,(438,1100),'Chân dung 0°',38,foil,True)
    face = still(who,'face0')
    if revision == 8 and who == 'him':
        inset = round(face.width*(1-.339/.39)/2)
        face = face.crop((inset,inset,face.width-inset,face.height-inset))
    face = face.resize((800,800),Image.Resampling.LANCZOS)
    sheet.paste(face,(38,1210),face)
    save(sheet,who+'-compare')


def poses():
    clips = ['Idle_01','Walk_Forward','Run_Forward','Jump_Air','Hug','Sit_Idle','Wave','Photo_Pose']
    sheet = Image.new('RGB',(4000,1500),navy)
    for index,clip in enumerate(clips):
        text(sheet,(250+500*index,56),clip,37,foil,True)
        for row,who in enumerate(roles):
            body = still(who,clip).resize((496,667),Image.Resampling.LANCZOS)
            sheet.paste(body,(500*index,90+680*row),body)
    save(sheet,'motion')


def closeups():
    if revision == 8:
        for who in roles:
            sheet = Image.new('RGB',(3840,1640),'#d4dae6')
            for index,angle in enumerate([0,30,90,-90,180]):
                text(sheet,(384+768*index,45),str(angle)+'°',38,navy,True)
                for row,prefix in enumerate(['','low-']):
                    face = still(prefix+who,'face'+str(angle)).resize((768,768),Image.Resampling.LANCZOS)
                    sheet.paste(face,(768*index,86+768*row),face)
            save(sheet,who+'-turns')
        sheet = Image.new('RGB',(2880,1250),'#d4dae6')
        for index,(prefix,angle) in enumerate([('',0),('',180),('low-',0),('low-',180)]):
            text(sheet,(360+720*index,45),('LOD1' if prefix else 'LOD0')+'   /   '+str(angle)+'°',36,navy,True)
            ends = still(prefix+'her','ends'+str(angle))
            sheet.paste(ends,(720*index,90),ends)
        save(sheet,'her-ends')
        return
    sheet = Image.new('RGB',(3200,2220),navy)
    for index,angle in enumerate([0,30,90]):
        text(sheet,(540+1060*index,60),str(angle)+'°',40,foil,True)
        for row,who in enumerate(roles):
            face = still(who,'face'+str(angle))
            sheet.paste(face,(28+1060*index,115+1040*row),face)
    save(sheet,'portraits')


def wardrobe():
    sheet = Image.new('RGB',(1648,1440),navy)
    for index,style in enumerate(['winter','snow','star','lantern']):
        for row,who in enumerate(roles):
            image = Image.open(source/f'{who}-{style}.jpg')
            assert image.size == (1334,750)
            sheet.paste(image.crop((30,20,442,740)),(index*412,row*720))
    save(sheet,'wardrobe')


chart()
for character in roles:
    comparison(character)
poses()
closeups()
wardrobe()
