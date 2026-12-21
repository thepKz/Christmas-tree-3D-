"""Garment detail geometry for the VRoid characters.

VRoid garments are single smooth shells: lapels, buttons, pockets, ribbed cuffs and hems exist only as paint. This
script authors those parts as real geometry on top of the shell (in the model's rest pose), transfers skin weights and
UVs from the garment shell, and exports one skinned .glb per character. The game binds it to the VRM skeleton by
bone name, so it moves with the body. Nothing in the VRM itself is modified.

  blender -b --factory-startup --python tools/blender/garments/build.py -- <who> <source.vrm> <out.glb>
"""
import bpy, bmesh, sys, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

who, src, out = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
import shutil, tempfile, os
tmp = os.path.join(tempfile.gettempdir(), f'garment-src-{who}.glb')
shutil.copyfile(src, tmp)
bpy.ops.import_scene.gltf(filepath=tmp)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name.startswith('Icosphere'):
        bpy.data.objects.remove(o)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = next(o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('Body'))
deps = bpy.context.evaluated_depsgraph_get()
bm_body = bmesh.new(); bm_body.from_object(body, deps); bm_body.transform(body.matrix_world)
tree = BVHTree.FromBMesh(bm_body)
parts = []

def cast(origin, direction):
    hit, normal, _, _ = tree.ray_cast(Vector(origin), Vector(direction).normalized())
    return hit, normal

def front(x, z):
    hit, normal = cast((x, -1.0, z), (0, 1, 0))
    return hit, normal

def back(x, z):
    hit, normal = cast((x, 1.0, z), (0, -1, 0))
    return hit, normal

def new_object(name, bm, material=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if material: me.materials.append(material)
    parts.append(ob); return ob

def inside(poly, x, z):
    c = False
    for i in range(len(poly)):
        x1, z1 = poly[i]; x2, z2 = poly[i - 1]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c

def nearest_on_outline(poly, x, z):
    best, bx, bz = 9e9, x, z
    for k in range(len(poly)):
        (x1, z1), (x2, z2) = poly[k], poly[(k + 1) % len(poly)]
        dx, dz = x2 - x1, z2 - z1
        t = max(0, min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz or 1)))
        px, pz = x1 + dx * t, z1 + dz * t
        d = (px - x) ** 2 + (pz - z) ** 2
        if d < best: best, bx, bz = d, px, pz
    return bx, bz

def patch(name, poly, lift=.004, thick=.006, step=.005, material=None, bulge=0.0):
    """A cloth panel that follows the shell surface inside a front-view outline, with real thickness.
    Quad grid clipped to the outline, boundary vertices snapped onto the outline (clean edges), then projected."""
    xs = [p[0] for p in poly]; zs = [p[1] for p in poly]
    x0, x1, z0, z1 = min(xs) - step, max(xs) + step, min(zs) - step, max(zs) + step
    nx = int((x1 - x0) / step) + 1; nz = int((z1 - z0) / step) + 1
    bm = bmesh.new(); grid = {}
    def vert(i, j):
        if (i, j) not in grid: grid[i, j] = bm.verts.new((x0 + i * step, 0, z0 + j * step))
        return grid[i, j]
    for i in range(nx):
        for j in range(nz):
            cx, cz = x0 + (i + .5) * step, z0 + (j + .5) * step
            if inside(poly, cx, cz):
                bm.faces.new([vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)])
    bm.verts.ensure_lookup_table()
    boundary = {v for e in bm.edges if e.is_boundary for v in e.verts}
    for v in boundary:
        bx, bz = nearest_on_outline(poly, v.co.x, v.co.z); v.co.x, v.co.z = bx, bz
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=step * .35)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-5)
    cx, cz = (max(xs) + min(xs)) / 2, (max(zs) + min(zs)) / 2
    hx, hz = (max(xs) - min(xs)) / 2 or 1, (max(zs) - min(zs)) / 2 or 1
    for v in bm.verts:
        x, z = v.co.x, v.co.z
        hit, normal = front(x, z)
        if hit is None or hit.y > -.02 or normal.y > -.15:  # missed, or hit the neck/collar side: fall back to below
            for dz in (.005, .01, .02, .03, .045):
                hit, normal = front(x, z - dz)
                if hit is not None and hit.y < -.02 and normal.y < -.15: break
            else:
                hit, normal = Vector((x, -.1, z)), Vector((0, -1, 0))
        u, w = (x - cx) / hx, (z - cz) / hz
        dome = bulge * max(0, 1 - u * u) * max(0, 1 - w * w)
        v.co = hit + normal * (lift + dome)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_object(name, bm, material)
    sol = ob.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = thick; sol.offset = -1; sol.use_rim = True
    sol.use_even_offset = True
    return ob

def ring(name, axis_point, axis, radius_fn, width, segments=48, rings=4, rib=0.0, ribs=0, thick=.007, material=None):
    """A band around a limb or the torso: radius follows the shell (raycast inward), optional knit ribs."""
    axis = Vector(axis).normalized()
    ref = Vector((0, 0, 1)) if abs(axis.z) < .9 else Vector((1, 0, 0))
    e1 = axis.cross(ref).normalized(); e2 = axis.cross(e1).normalized()
    bm = bmesh.new(); rows = []
    for r in range(rings + 1):
        t = (r / rings - .5) * width; centre = Vector(axis_point) + axis * t
        row = []
        for s in range(segments):
            a = 2 * math.pi * s / segments; d = e1 * math.cos(a) + e2 * math.sin(a)
            hit, normal = cast(centre + d * .6, -d)
            base = (hit - centre).length if hit else radius_fn
            rr = base + .004 + (rib * (.5 + .5 * math.cos(a * ribs)) if ribs else 0)
            row.append(bm.verts.new(centre + d * rr))
        rows.append(row)
    for r in range(rings):
        for s in range(segments):
            bm.faces.new([rows[r][s], rows[r][(s + 1) % segments], rows[r + 1][(s + 1) % segments], rows[r + 1][s]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_object(name, bm, material)
    sol = ob.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = thick; sol.offset = -1; sol.use_rim = True
    return ob

def button(name, x, z, radius=.013, height=.006, material=None):
    hit, normal = front(x, z)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=radius, radius2=radius * .85, depth=height)
    for v in bm.verts:  # slight dome
        if v.co.z > 0: v.co.z += height * .35 * (1 - (v.co.xy.length / radius) ** 2)
    rot = Vector((0, 0, 1)).rotation_difference(normal).to_matrix().to_4x4()
    bm.transform(rot); bmesh.ops.translate(bm, verts=bm.verts, vec=hit + normal * (height * .5 + .004))
    return new_object(name, bm, material)

def slab_axis(x):
    """Sleeve centre and direction in the rest T-pose: centroid of shell vertices near x."""
    pts = [body.matrix_world @ v.co for v in body.data.vertices if abs((body.matrix_world @ v.co).x - x) < .008]
    c = sum(pts, Vector()) / len(pts)
    return c

def slab_axis_z(z):
    pts = [body.matrix_world @ v.co for v in body.data.vertices if abs((body.matrix_world @ v.co).z - z) < .01
           and abs((body.matrix_world @ v.co).x) < .3]
    return sum(pts, Vector()) / len(pts)

shell = body.data.materials[0]

if who == 'him':
    # Lapels: notched, follow the painted lapel lines, real 6 mm cloth with a rolled edge.
    for s in (1, -1):
        poly = [(s * .012, 1.300), (s * .060, 1.330), (s * .118, 1.428), (s * .100, 1.442), (s * .122, 1.462),
                (s * .084, 1.470), (s * .040, 1.450)]
        patch(f'Lapel{"L" if s > 0 else "R"}', poly, lift=.005, thick=.006, material=shell, bulge=.004)
    for s in (1, -1):  # pocket flaps
        poly = [(s * .065, 1.040), (s * .150, 1.020), (s * .152, .990), (s * .067, 1.010)]
        patch(f'Flap{"L" if s > 0 else "R"}', poly, lift=.004, thick=.005, step=.005, material=shell)
    for i, (x, z) in enumerate(((.058, 1.2975), (.059, 1.166), (.064, 1.034))):
        for s in (1, -1):
            button(f'Button{i}{"L" if s > 0 else "R"}', s * x, z, material=shell)
    for s in (1, -1):  # turned-back cuffs
        c = slab_axis(s * .53)
        ring(f'Cuff{"L" if s > 0 else "R"}', c, (1, 0, 0), .05, .045, thick=.006, material=shell)
else:
    # Kangaroo pocket: raised panel with its own thickness and two slanted openings left as the panel's side edges.
    poly = [(-.150, .935), (.150, .935), (.150, 1.000), (.110, 1.095), (-.110, 1.095), (-.150, 1.000)]
    patch('Pocket', poly, lift=.006, thick=.007, step=.008, material=shell, bulge=.006)
    for s in (1, -1):  # ribbed cuffs
        c = slab_axis(s * .505)
        ring(f'Cuff{"L" if s > 0 else "R"}', c, (1, 0, 0), .05, .055, rings=5, rib=.0022, ribs=28, thick=.006,
             material=shell)
    # ribbed hem band: find the hem height on the centre front, then wrap a rib band around the torso there
    z = 1.0
    while front(0, z - .005)[0] is not None and front(0, z - .005)[0].y < -.05 and z > .6: z -= .005
    torso = slab_axis_z(z + .03)
    ring('Hem', torso, (0, 0, 1), .2, .05, segments=96, rings=4, rib=.0025, ribs=90, thick=.007, material=shell)
    print('HEM', z)

# skin + UVs from the shell, then bind to the armature
for ob in parts:
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    ob.data.uv_layers.new(name='UVMap')
    for g in body.vertex_groups: ob.vertex_groups.new(name=g.name)
    dt = ob.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = body
    dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}; dt.vert_mapping = 'POLYINTERP_NEAREST'
    dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
    dt.use_loop_data = True; dt.data_types_loops = {'UV'}; dt.loop_mapping = 'POLYINTERP_NEAREST'
    bpy.ops.object.modifier_apply(modifier='dt')
    for g in list(ob.vertex_groups):
        if not any(g.index in [x.group for x in v.groups] for v in ob.data.vertices): ob.vertex_groups.remove(g)
    ob.parent = arm; ob.matrix_parent_inverse = arm.matrix_world.inverted()
    am = ob.modifiers.new('arm', 'ARMATURE'); am.object = arm
    for p in ob.data.polygons: p.use_smooth = True

bpy.ops.object.select_all(action='DESELECT')
detail = parts[0]
for ob in parts: ob.select_set(True)
bpy.context.view_layer.objects.active = detail
bpy.ops.object.join(); detail.name = 'GarmentDetail'
bpy.ops.object.select_all(action='DESELECT')
detail.select_set(True); arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_format='GLB', export_skins=True,
                          export_animations=False, export_morph=False, export_materials='NONE')
print('PARTS', len(detail.data.vertices), 'verts', len(detail.data.polygons), 'faces')
