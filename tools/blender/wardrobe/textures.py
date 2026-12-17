"""Compress the inspected astra-local sources, then package the Blender photographs."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps
import sys

RAW = Path('assets-src/X-wardrobe')
WEB = Path('public/wardrobe')
WEB.mkdir(parents=True, exist_ok=True)
def wool():
    twill = Image.open(RAW/'wool.png').convert('L').resize((640,1024),Image.Resampling.LANCZOS)
    ribs = Image.open(RAW/'rib.png').convert('L').resize((384,1024),Image.Resampling.LANCZOS)
    atlas = Image.new('L',(1024,1024))
    atlas.paste(ImageOps.autocontrast(twill,cutoff=1).point(lambda shade: 115+shade*.54))
    atlas.paste(ImageOps.autocontrast(ribs,cutoff=1).point(lambda shade: 124+shade*.51),(640,0))
    atlas.convert('RGB').save(WEB/'wool.webp',quality=82,method=6)

if 'wool' in sys.argv:
    wool()
elif 'proof' not in sys.argv:
    wool()
    for name in ['winter', 'snow', 'star', 'lantern', 'plume']:
        image = Image.open(RAW / f'{name}.png').convert('RGB')
        image = ImageOps.fit(image, (1024, 1024), Image.Resampling.LANCZOS)
        image.save(WEB / f'{name}.webp', quality=83, method=6)
    backdrop = Image.open(RAW / 'solstice.png').convert('RGB')
    backdrop.thumbnail((1024,1024),Image.Resampling.LANCZOS)
    backdrop.save(WEB / 'solstice.webp',quality=90,method=6)
else:
    proof = Path('lanes/X-wardrobe/renders')
    proof.mkdir(exist_ok=True)
    thumbs = WEB / 'thumbs'
    thumbs.mkdir(exist_ok=True)
    for section, names in {
        'outfits': [who+'-'+style for who in ['her','him'] for style in ['winter','snow','star','lantern','wool']],
        'regalia': ['ice','gold','silk','halo','crown','berry','mist','muffs','rose','glasses']
    }.items():
        sheet = Image.new('RGB', (2560, 1160), '#060d20')
        for index,name in enumerate(names):
            photo = Image.open(RAW / f'{name}.png').convert('RGBA')
            photo.resize((288,288), Image.Resampling.LANCZOS).save(thumbs / f'{name}.webp',quality=88,method=6)
            coordinates = (512*(index%5), 580*(index//5))
            card = Image.radial_gradient('L').resize((512,580)).point(lambda value: 255-min(255,value*1.28))
            card = ImageOps.colorize(card, '#060d20', '#37537c')
            image = photo.resize((512,512), Image.Resampling.LANCZOS)
            glow = image.getchannel('A').filter(ImageFilter.GaussianBlur(14)).point(lambda value: value*.28)
            card.paste('#98c9fa',(0,30,512,542),glow)
            card.paste(image,(0,30),image)
            sheet.paste(card,coordinates)
        sheet.save(proof / f'{section}.jpg',quality=94,subsampling=0)
print('WebP bytes:',sum(item.stat().st_size for item in WEB.rglob('*.webp')))
