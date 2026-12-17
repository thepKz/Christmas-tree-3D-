"""Crop the reviewed Astra scans, reserving PLAIN in the atlas for vertex colours."""
from math import cos, pi, sin, tau

import numpy as np
from PIL import Image, ImageDraw

from textures import ROOT, photo, save


def atlas():
    panel = photo('express').resize((1024, 768), Image.Resampling.LANCZOS)
    panel = panel.crop((0, 256, 1024, 512))
    board = Image.new('RGB', (1024, 512), 'white')
    board.paste(panel, (0, 0))
    board.paste(photo('cedar').resize((486, 238)), (0, 266))
    board.paste(photo('tartan').resize((246, 240)), (495, 266))
    board.paste(photo('wine').resize((242, 174)), (764, 266))
    board.save(ROOT / 'carols.png')
    grain = photo('wool').resize((1024, 1024)).crop((0, 256, 1024, 768))
    yarn = Image.new('RGB', (1024, 1024), 'white')
    yarn.paste(grain.point(lambda val: val*1.19+3), (0, 0))
    yarn.paste(photo('tartan').resize((600, 488)), (0, 524))
    yarn.save(ROOT / 'stitches.png')
    slate = Image.new('RGB', (1024, 1024), 'white')
    slate.paste(photo('slate').resize((1024, 768)), (0, 0))
    slate.paste(photo('cedar').resize((710, 246)), (0, 778))
    slate.save(ROOT / 'cavern.png')


def illumination():
    vertical, horizontal = np.mgrid[-1:1:128j, -1:1:128j]
    heat = np.exp(-2.5*(horizontal**2 + vertical**2))
    save(np.stack((228+27*heat, 89+147*heat, 18+127*heat), axis=2), 'candle')
    frost = np.random.default_rng(1224).normal(235, 16, (384, 384))
    save(np.stack((frost, frost+4, frost+10), axis=2), 'ice')


def sanctuary():
    """Painted spill on the back of the grotto plus a strip for the high-intensity flames."""
    vertical, horizontal = np.mgrid[-1:1:512j, -1:1:512j]
    radius = np.hypot(horizontal*1.5, vertical+.05)
    angle = np.arctan2(horizontal, vertical+.05)
    beams = 1 + .05*np.sin(33*angle)+.044*np.sin(49*angle+.5)
    noise = np.random.default_rng(2512).normal(0, .014, radius.shape)
    heat = np.exp(-2.6*radius**2) * (beams+noise)
    glow = np.stack([52+150*heat, 14+129*heat, 19+41*heat],axis=2)
    glow[455:] = [255,196,96]
    glow[455:,:190] = [255,241,201]
    save(glow,'bethlehem')


def papercut():
    """Five pierced lotus petals. Lit paper instead of blended, overlapping faces."""
    red = np.array(photo('cellophane').resize((1024, 1024)))
    vertical, horizontal = np.mgrid[-1:1:1024j, -1:1:1024j]
    radius = np.sqrt(horizontal**2 + vertical**2)
    heat = np.exp(-12*radius**2)
    pixels = red * [.74,.82,.73] + np.stack([107*heat,134*heat+7,22*heat], axis=-1)
    paper = Image.fromarray(np.uint8(np.clip(pixels,0,255)))
    brush = ImageDraw.Draw(paper)
    amber, light = '#f0700c', '#fff2b3'
    for ray in range(5):
        angle = tau*ray/5

        def local(distance, across):
            return (512+distance*sin(angle)+across*cos(angle), 512-distance*cos(angle)+across*sin(angle))

        for side in (-1,1):
            brush.line([local(168,side*106),local(461,0)], amber, 3)
            for step in range(16):
                brush.circle(local(170+16*step,side*(94-5.3*step)), 4-step*.16, light)
            for size, shade in [(58,amber),(43,light),(24,amber)]:
                petal = [local(174+197*step/40,side*(5+size*sin(pi*step/40)**1.32)) for step in range(41)]
                brush.line(petal,shade,4)
            for step in range(9):
                brush.circle(local(206+step*13,side*13),3.8,light)
            for count in range(3):
                petal = [local(25+130*step/32,side*(9+count*16)*sin(pi*step/32)) for step in range(33)]
                brush.line(petal,light,5)
        brush.circle(local(391,0), 8, light)
        brush.circle(local(151,0), 7, light)
    for size in [66,106]:
        for angle in np.linspace(0,tau,40,endpoint=False):
            brush.circle((512+size*cos(angle),512+size*sin(angle)),3,light)
    paper.save(ROOT / 'paper.png')


if __name__ == '__main__':
    atlas()
    illumination()
    papercut()
    sanctuary()
