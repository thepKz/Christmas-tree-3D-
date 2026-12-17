"""Offline authoring preview using the same armature, pose samples and SDF as the audit."""
from math import cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'tools/blender'))
from audit import FORMAL, POSES, RAW, ROOT, base, fit, frame, retopology, undress
from build import apply_pose, armature, assemble
from face import portraits
import face_build
from face.winter_face import WinterFace
from rig import face_height
from studio import camera_setup, textile, toon


def portrait(model, rig):
    face_build.RAW = RAW
    material, texture = face_build.base_material(model.who)
    control = portraits.light(model.who, material, texture, False)
    control.default_value = 32/180
    rest = WinterFace(model.who, model.low)
    for name, part in [('Face', rest.head), ('eye_over', rest.overlay)]:
        retopology(part)
        obj = face_build.build_part(name, part, {}, rig, 0., material)
        for vertices in (obj.data.vertices, obj.data.shape_keys.key_blocks[0].data):
            for vertex in vertices:
                vertex.co.z = face_height(model.guide, vertex.co.z)
        obj.data.update()
        if name == 'Face':
            portraits.transfer(obj, rest)


def tailoring(model, costume):
    import atelier
    from unittest.mock import patch

    garment = atelier.outfit(model.who, costume)
    fit(garment, costume)
    with patch.object(atelier, 'RAW', RAW), patch.object(atelier, 'outfit', return_value=garment):
        atelier.bake(f'{model.who}-{costume}')
    model.parts = undress(model)
    center = Vector((0, 0, 1.1))
    for offset, power, color in [((-.7,-1,1), 32, (1,.83,.65)), ((.92,-.7,.39), 17, (.65,.78,1)),
                                 ((.21,.63,.86), 40, (.45,.75,1)), ((-.54,.51,-.23), 17, (1,.45,.34))]:
        bpy.ops.object.light_add(type='AREA', location=center+Vector(offset))
        light = bpy.context.object
        light.rotation_euler = (center-light.location).to_track_quat('-Z','Y').to_euler()
        light.data.energy, light.data.size, light.data.color = power, .82, color
    return bpy.data.objects[model.who]


def shoot(who, draft, costume='base'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    model = base(who, False)
    fit(model)
    for label in ('Face', 'eye_over'):
        del model.parts[label]
    rig = armature(model) if costume=='base' else tailoring(model, costume)
    portrait(model, rig)
    paint = ROOT / f'public/textures/MO-model/{who}.webp'
    assemble(model, rig, textile(toon(), paint))
    camera = camera_setup()
    scene = bpy.context.scene
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.eevee.taa_render_samples = 4 if draft else 12
    scene.render.resolution_percentage = 55 if draft else 100

    def snap(label, angle, center, span, width=640, height=1024):
        scene.render.resolution_x, scene.render.resolution_y = width, height
        target = Vector((0, 0, center))
        camera.location = target + Vector((sin(radians(angle))*5, -cos(radians(angle))*5, 0 if label=='height' else .12))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale = span
        scene.render.filepath = str(RAW / f'{who}-{label}.png')
        bpy.ops.render.render(write_still=True)

    def poses(prefix, lean_angle):
        for (clip,time), angle, center, span in zip(POSES, (0,62,-60,50,lean_angle),
                                                    (1.08,.73,.68,.91,.91), (2.41,1.97,2.05,2.08,2.12)):
            apply_pose(rig, frame(model, clip, time, costume))
            snap(prefix+clip, angle, center, span, 800)

    if costume != 'base':
        apply_pose(rig, frame(model, 'Idle_01', .12, costume))
        snap(f'{costume}-detail', 165 if costume=='star' else 9, model.hip+.06, 1.13, 1024, 1024)
        poses(f'{costume}-', 24)
        return

    hat = [obj for obj in scene.objects if obj.name in ('Beret','Hat band','Hat piping','Beret stem')]
    for piece in hat:
        piece.hide_render = True
    heights = [vertex.co.z for obj in scene.objects if obj.type=='MESH' and not obj.hide_render for vertex in obj.data.vertices]
    print('Rest height', who, round(max(heights)-min(heights),5), 'm; sole', round(min(heights),5), flush=True)
    snap('height', 0, .95, 2.1, 850, 1260)
    for piece in hat:
        piece.hide_render = False
    apply_pose(rig, frame(model, 'Idle_01', .12))
    for angle in (0, 30, 60, 90):
        snap(f'face{angle}', angle, model.guide['eyeLine'], .435 if model.her else .344, 1024, 1024)
    for angle in (0, 30, 90, 180):
        snap(f'view{angle}', angle, .91, 2.05)
    poses('', 73)


if __name__ == '__main__':
    for character in ('her','him'):
        for style in FORMAL if 'formal' in sys.argv else ('base',):
            shoot(character, 'draft' in sys.argv, style)
