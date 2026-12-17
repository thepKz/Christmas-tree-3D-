"""Arrange identical Eevee camera setups for comparing silhouettes and colourways."""
from PIL import Image
from sources import WORK, ROOT

for asset, item, across in [('houses', 'house', 4), ('market', 'stall', 2)]:
    shots = [Image.open(WORK / f'{item}_{index:02d}.png') for index in range(1, 2*across+1)]
    width, height = shots[0].size
    board = Image.new('RGB', (across*(width+3)-3, height*2+3), '#05081a')
    for index, shot in enumerate(shots):
        board.paste(shot, (index%across*(width+3), index//across*(height+3)))
    board.save(ROOT / 'lanes/L-village-blender' / f'preview-{asset}.png')
