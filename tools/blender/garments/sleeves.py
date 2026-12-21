"""Repair faceted, saw-toothed sleeves on a reduced VRoid garment shell.

Root cause (21/12): the shipped her model is VRoid's polygon-reduced export (her-lite2.vrm). The reduction left the
hoodie sleeves with jagged under-edges and flat facets already in the REST pose (see lanes/review/r80-*), so every
pose inherited them. The full export (her.vrm) is smooth but carries 31k hair triangles, too heavy for phones, and the
repainted face/eyes live on the reduced model's atlas. So we keep the reduced model and smooth only the sleeve
vertices, offline, in rest pose.

Output: a little-endian float32 table, 9 floats per entry: original position (glTF space, metres), corrected position,
corrected normal. The runtime (src/character/vrm/garments.ts) matches entries by original position, so vertex order,
duplicates at UV seams and meshopt quantization do not matter.

Usage: blender -b --factory-startup --python sleeves.py -- <source.vrm> <out.bin> [preview.png]
"""
import bpy, bmesh, sys, struct, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
preview = argv[2] if len(argv) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
glb = out + '.src.glb'
import shutil; shutil.copyfile(src, glb)
bpy.ops.import_scene.gltf(filepath=glb)
body = next(o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('Body'))
names = {g.index: g.name for g in body.vertex_groups}
ARM = ('UpperArm', 'LowerArm')
HAND = ('Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little')

def arm_share(v):
    arm = hand = total = 0.0
    for g in v.groups:
        n = names[g.group]; total += g.weight
        if any(k in n for k in ARM): arm += g.weight
        if any(k in n for k in HAND): hand += g.weight
    return (arm / total if total else 0), (hand / total if total else 0)

mesh = body.data
share = [arm_share(v) for v in mesh.vertices]
# Work on a welded copy: VRoid splits vertices along UV seams, which would otherwise read as open edges inside
# the sleeve. Welding is only for the neighbourhood; results are written back by position.
bm = bmesh.new(); bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
bm.verts.ensure_lookup_table()
key = lambda co: (round(co.x * 2000), round(co.y * 2000), round(co.z * 2000))
first = {}
for v in mesh.vertices: first.setdefault(key(v.co), v.index)
welded_share = [share[first.get(key(v.co), 0)] for v in bm.verts]
# sleeve = mostly arm-weighted, not hand
strength = [max(0.0, min(1.0, (a - .3) / .35)) * (1.0 - min(1.0, h / .3)) for a, h in welded_share]
rim = [v for v in bm.verts if v.is_boundary and strength[v.index] > 0]
# fade out within 4 cm of the cuff opening so the sleeve still meets the wrist where it did
for v in bm.verts:
    if strength[v.index] <= 0 or not rim: continue
    d = min((v.co - r.co).length for r in rim)
    strength[v.index] *= min(1.0, d / .04)
picked = [v.index for v in bm.verts if strength[v.index] > 0]
print('SLEEVE VERTS', len(picked), 'of', len(bm.verts))
orig = [v.co.copy() for v in bm.verts]
pos = orig[:]
for it in range(20):  # Taubin smoothing: shrink then inflate, keeps the volume of the sleeve
    for lam in (.5, -.53):
        nxt = pos[:]
        for i in picked:
            v = bm.verts[i]
            ring = [pos[e.other_vert(v).index] for e in v.link_edges]
            c = sum(ring, Vector()) / len(ring)
            nxt[i] = pos[i] + (c - pos[i]) * lam * strength[i]
        pos = nxt
CAP = .018  # never move a sleeve vertex more than 18 mm
for i in picked:
    d = pos[i] - orig[i]
    if d.length > CAP: pos[i] = orig[i] + d.normalized() * CAP
moved = [i for i in picked if (pos[i] - orig[i]).length > 2e-4]
print('MOVED', len(moved), 'max mm', round(max((pos[i] - orig[i]).length for i in moved) * 1000, 2) if moved else 0)
for i in moved: bm.verts[i].co = pos[i]
bm.normal_update()
normals = {i: bm.verts[i].normal.copy() for i in moved}
# write back onto the unwelded mesh for the preview
lut = {key(orig[i]): (pos[i], normals[i]) for i in moved}
for v in mesh.vertices:
    hit = lut.get(key(v.co))
    if hit: v.co = hit[0]
mesh.update()
# Blender (x, y, z) = glTF (x, -z, y)  ->  glTF = (x, z, -y)
def g(v): return (v.x, v.z, -v.y)
with open(out, 'wb') as f:
    for i in moved:
        f.write(struct.pack('<9f', *g(orig[i]), *g(pos[i]), *g(normals[i])))
print('WROTE', out, len(moved), 'entries')
if preview:
    for o in bpy.data.objects:
        if o.type == 'MESH' and o != body: o.hide_render = True
    for p in body.data.polygons: p.use_smooth = True
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'SINGLE'; sc.display.shading.show_cavity = True
    sc.render.resolution_x = 700; sc.render.resolution_y = 900
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = .55
    cam.location = (.45, -3, 1.33); cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.filepath = preview; bpy.ops.render.render(write_still=True)
