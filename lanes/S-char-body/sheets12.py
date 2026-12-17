from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json
import sys

lane = Path(__file__).resolve().parent
round13 = 'r13' in sys.argv
source = lane.parents[1]/'assets-src/S-char-body'/('r13' if round13 else 'r12')
output = lane/'renders'/('round13' if round13 else 'round12')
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
if round13:
    for who,person in actors.items():
        sheet('blender-'+who,[(person+'    /    '+title,
            [(f'{prefix}{who}-{level}-{angle}.png',str(angle)+'°') for angle in [0,45,90,180]])
            for title,prefix,level in [('S12','before/',0),('S13 LOD 0','',0),('S13 LOD 1','',1)]],488,488)
    sheet('quarter',[(person+'    /    Blender',[(f'{who}-{level}-{angle}.png',f'LOD {level}    /    {angle}°')
        for level in [0,1] for angle in [-45,135]]) for who,person in actors.items()],420,420)
    sheet('compare',[(person+'    /    '+title,[(f'{folder}/{who}-{pose}.png',label)
        for pose,label in [('face0','0°'),('face90','90°'),('gust1','Gió')]])
        for who,person in actors.items() for title,folder in [('S12','before'),('S13','game')]],667,375,True)
else:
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
