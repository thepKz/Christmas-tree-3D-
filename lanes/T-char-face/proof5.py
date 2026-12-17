from pathlib import Path
import json
import sys

from PIL import Image


def collect(folder):
    data = json.loads((folder / 'data.json').read_text(encoding='utf8'))
    assert (data['width'], data['height']) == (667, 375)
    out = Path(__file__).parent / 'renders' / 'round5'
    out.mkdir(parents=True, exist_ok=True)
    groups = {'pair': ['hug', 'hands', 'dance', 'sit'], 'santa': ['santa', 'santa-him'],
              'portrait': ['portrait', 'portrait-him'], 'chat': ['chat']}
    for group, names in groups.items():
        labels = []
        for name in names:
            sequence = sorted((key for key in data['shots'] if key.rsplit('-', 1)[0] == name),
                              key=lambda key: int(key.rsplit('-', 1)[1]))
            assert len(sequence) == (6 if name == 'chat' else 3), sequence
            labels.extend(sequence)
        sheet = Image.new('RGB', (667*3, 375*(len(labels)//3)))
        for index, label in enumerate(labels):
            shot = data['shots'][label]
            if group in {'pair', 'santa'}:
                assert len(shot['eyes']) == 4 and not any(eye['hits'] for eye in shot['eyes']), label
            with Image.open(folder / f'v-{label}-667.webp') as frame:
                assert frame.size == (667, 375)
                sheet.paste(frame, (667*(index%3), 375*(index//3)))
        path = out / (group+'.webp')
        sheet.save(path, lossless=True, method=4)
        with Image.open(path) as result:
            assert result.convert('RGB').tobytes() == sheet.tobytes()
        print(path.name, len(labels), sheet.size, path.stat().st_size)


if __name__ == '__main__':
    collect(Path(sys.argv[1]))
