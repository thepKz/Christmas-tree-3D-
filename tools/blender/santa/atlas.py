from pathlib import Path
import numpy as np
from PIL import Image

raw = Path('assets-src/Y-santa')
distribution = Path('public/models/santa')
distribution.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(2412)


def sample(name):
    source = Image.open(raw / f'{name}.png').convert('RGB')
    return np.asarray(source.resize((512, 512), Image.Resampling.LANCZOS), float)


def gradient(base, modulation):
    return np.array(base) * modulation[..., None]


def atlas():
    velvet = sample('velvet') * [1.76, 1.6, 1.7] + [38, 11, 17]
    fleece = sample('fleece') * [1.09, 1.11, 1.15] - 6
    wood = sample('inlay')
    paper = Image.open(raw / 'paper.png').convert('RGB').resize((160, 160), Image.Resampling.LANCZOS)
    wood[:160, :160] = np.asarray(paper) * [1.32, 1.04, 1.09]
    detail = np.empty_like(wood)
    vertical, across = (np.indices((256, 256)) - 128) / 128
    grain = rng.normal(size=vertical.shape)
    radius = np.hypot(vertical, across)
    detail[:256, :256] = gradient([238, 227, 226], 1 + .042 * grain + .024 * np.cos(155 * vertical))
    detail[:256, 256:] = gradient([255, 203, 109], .98 + .021 * grain + .05 * np.sin(17 * vertical + 9 * across))
    detail[256:, :256] = gradient([255, 227, 211], 1 + .009 * grain)
    rosy = np.exp(-4 * radius**2)
    detail[256:, :256] += rosy[..., None] * np.array([25, -103, -76])
    detail[256:, 256:] = gradient([253, 253, 255], .99 - .06 * radius + .01 * grain)
    pixels = np.vstack((np.hstack((velvet, fleece)), np.hstack((wood, detail))))
    colour = Image.fromarray(pixels.clip(0, 255).astype('uint8'))
    colour.save(distribution / 'noel.webp', quality=90, method=6)
    colour.save(raw / 'noel.png')


atlas()
