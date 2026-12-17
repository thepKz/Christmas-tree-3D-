"""Keep root pivots and anchor empties. Check imports against the shipped bytes, not source."""
from shutil import which
from subprocess import run
import sys
from sources import ROOT, WORK


def gltf(*args):
    run([which('npx'), '--yes', '@gltf-transform/cli@4', *args], check=True, cwd=ROOT)


def pack(name):
    public = ROOT / 'public/models/village'
    public.mkdir(parents=True, exist_ok=True)
    output = public / f'{name}.glb'
    stage = WORK / f'{name}-weld.glb'
    pending = WORK / f'{name}-packed.glb'
    decoded = WORK / f'{name}-decoded.glb'
    gltf('optimize', WORK / f'{name}.glb', stage, '--compress', 'false', '--texture-compress', 'webp',
         '--texture-size', '1024', '--flatten', 'false', '--instance', 'false', '--join', 'false',
         '--simplify', 'false', '--prune', 'false', '--palette', 'false')
    gltf('meshopt', stage, pending, '--level', 'high', '--quantize-texcoord', '10',
         '--quantize-position', '13', '--quantize-normal', '8')
    size = pending.stat().st_size
    print('PACKED', name, size, flush=True)
    assert size <= 1_500_000, name
    pending.replace(output)
    gltf('copy', output, decoded)
    gltf('validate', decoded)


if __name__ == '__main__':
    for asset in sys.argv[1:] or ['houses', 'church', 'market', 'plaza']:
        pack(asset)
