"""Preserve the 2k lightmap, full UV precision and local spaces in the web models."""
import json
from struct import unpack_from
import sys

from package import gltf
from sources import ROOT, WORK


def manifest(path):
    data = path.read_bytes()
    assert data[:4]==b'glTF'
    length = unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20+length])


def pack(label):
    name = 'interior_'+label
    stage = WORK / (name+'-webp.glb')
    pending = WORK / (name+'-packed.glb')
    decoded = WORK / (name+'-decoded.glb')
    original = label in ('01', '04', '07')
    gltf('webp', WORK / (name+'.glb'), stage, '--quality', '68' if original else '12')
    gltf('meshopt', stage, pending, '--level', 'high', '--quantize-texcoord', '14',
         '--quantize-position', '15', '--quantize-normal', '10')
    doc = manifest(pending)
    total = sum(doc['bufferViews'][image['bufferView']]['byteLength'] for image in doc['images'])
    size = pending.stat().st_size
    visible = [prim for node in doc['nodes'] if 'mesh' in node and not node['name'].startswith('col_')
               for prim in doc['meshes'][node['mesh']]['primitives']]
    triangles = sum(doc['accessors'][prim['indices']]['count']//3 for prim in visible)
    print('PACKED', name, size, 'bytes', total, 'texture bytes', triangles, 'triangles', len(visible), 'draws', flush=True)
    assert size <= (2_000_000 if original else 1_200_000) and triangles <= 60_000
    assert all(image['mimeType']=='image/webp' for image in doc['images']) and len(doc['images'])==2
    gi = next(prim for prim in visible if doc['materials'][prim['material']]['name']=='room_gi')
    assert 'TEXCOORD_1' in gi['attributes'] and doc['materials'][gi['material']]['emissiveTexture']['texCoord']==1
    gltf('copy', pending, decoded)
    gltf('validate', decoded)
    pending.replace(ROOT / 'public/models/village' / (name+'.glb'))


if __name__=='__main__':
    labels = sys.argv[1:] or ['01', '04', '07']
    for label in labels:
        pack(label)
    directory = ROOT / 'public/models/village'
    total = 0
    for model in directory.glob('*.glb'):
        doc = manifest(model)
        total += sum(doc['bufferViews'][image['bufferView']]['byteLength'] for image in doc['images'])
    print('TEXTURES', total, flush=True)
    assert total <= 2_500_000
