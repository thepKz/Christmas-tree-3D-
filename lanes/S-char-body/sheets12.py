from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json

lane = Path(__file__).resolve().parent
source = lane.parents[1]/'assets-src/S-char-body/r12'
output = lane/'renders/round12'
output.mkdir(exist_ok=True, parents=True)
font = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',21)
heading = ImageFont.truetype('C:/Windows/Fonts/seguisb.ttf',25)


def sheet(name, rows, width, height, game=False):
    gap = 10
    canvas = Image.new('RGB', ((width+gap)*len(rows[0][1])+gap,(height+66)*len(rows)+gap), '#101828')
    draw = ImageDraw.Draw(canvas)
    for index,(title,files) in enumerate(rows):
        top = index*(height+66)
        draw.text((gap,top+12),title,fill='#F6E0B8',font=heading)
        for column,(file,label) in enumerate(files):
            left = gap+column*(width+gap)
            image = Image.open(source/file).convert('RGB')
            if game:
                assert image.size==(667,375),file
            else:
                image = image.resize((width,height),Image.Resampling.LANCZOS)
            canvas.paste(image,(left,top+56))
            draw.text((left+width-5,top+19),label,font=font,anchor='rt',fill='#CFDDF0')
    canvas.save(output/(name+'.jpg'),quality=93,subsampling=0,optimize=True)


actors = {'her':'Em','him':'Anh'}
angles = [0,30,60,90]
for level in [0,1]:
    sheet('blender-lod'+str(level),[(person+'    /    Blender    /    LOD '+str(level),
        [(f'{who}-{level}-{angle}.png',str(angle)+'°') for angle in angles])
        for who,person in actors.items()],540,540)
sheet('back',[(person+'    /    Blender',[(f'{who}-{level}-{angle}.png',f'LOD {level}    /    {angle}°')
    for level in [0,1] for angle in [-55,180]]) for who,person in actors.items()],420,420)
sheet('game',[(person+'    /    667 × 375',[(f'game/{who}-face{angle}.png',str(angle)+'°')
    for angle in angles]) for who,person in actors.items()],667,375,True)
for who,person in actors.items():
    data = json.loads((source/'game'/(who+'.json')).read_text())
    rows = []
    for prefix,title in [('walk','Đi bộ'),('run','Chạy'),('turn','Quay 180°'),('jump','Nhảy'),('gust','Gió')]:
        moments = [row for row in data['log'] if row['label'].startswith(prefix)]
        files = []
        for slot,row in enumerate(moments):
            label = str(slot+1)
            if prefix=='turn': label = str(round(abs(row['yaw']-moments[0]['yaw'])*180/3.14159265,1))+'°'
            elif prefix=='jump': label = ['Rời đất','Trên không','Tiếp đất'][slot]
            elif prefix=='gust': label = 'uWind = '+str(row['wind'])
            files.append(('game/'+who+'-'+row['label']+'.png',label))
        rows.append((person+'    /    '+title,files))
    sheet(who,rows,667,375,True)
sheet('hud',[('Dạo làng',[(f'game/{who}-hud.png',person) for who,person in actors.items()])],667,375,True)
