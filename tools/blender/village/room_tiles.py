"""All offsets are in pixels from the bottom left of the common room atlas."""
BASE = 608
INLAY = 656
STREET = (0, 640, 768, 384)
KNIT = (656, 320, 320, 288)
BULB = (896, 832)


def atlas_uv(tile, across, up):
    left, bottom, width, height = tile
    return ((left+4+across*(width-8))/BASE, (bottom+4+up*(height-8))/BASE)
