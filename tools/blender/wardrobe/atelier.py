"""blender -b --factory-startup --threads 4 --python-exit-code 1 -P tools/blender/wardrobe/atelier.py -- render"""
from pathlib import Path
import sys
import json
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
RAW = ROOT / 'assets-src/X-wardrobe'
sys.path[:0] = [str(HERE), str(HERE.parent/'characters')]
sys.dont_write_bytecode = True
from build import armature, assemble
from tailor import CLOTH, KNIT, GEM, GOLD
from couture import outfit, source_cut
from regalia import accessory, wing


def shader(texture):
    material = bpy.data.materials.new('Solstice')
    material.use_nodes = True
    nodes = material.node_tree.nodes
    link = material.node_tree.links.new
    bsdf = nodes['Principled BSDF']
    color = nodes.new('ShaderNodeAttribute')
    color.attribute_name = 'Color'
    finish = nodes.new('ShaderNodeAttribute')
    finish.attribute_name = 'Finish'
    separate = nodes.new('ShaderNodeSeparateXYZ')
    link(finish.outputs['Vector'],separate.inputs[0])
    link(separate.outputs[0],bsdf.inputs['Metallic'])
    fabric = nodes.new('ShaderNodeTexImage')
    fabric.image = bpy.data.images.load(str(ROOT/'public/wardrobe'/f'{texture}.webp'))
    mix = nodes.new('ShaderNodeMixRGB')
    mix.blend_type = 'MULTIPLY'
    link(separate.outputs[2],mix.inputs[0])
    link(color.outputs[0],mix.inputs[1])
    link(fabric.outputs[0],mix.inputs[2])
    link(mix.outputs[0],bsdf.inputs['Base Color'])
    link(mix.outputs[0],bsdf.inputs['Emission Color'])
    link(separate.outputs[1],bsdf.inputs['Emission Strength'])
    bsdf.inputs['Roughness'].default_value = .31
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = .0016
    link(separate.outputs[2],bump.inputs['Strength'])
    link(fabric.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],bsdf.inputs['Normal'])
    return material


def photograph(name, pair):
    scene = bpy.context.scene
    pieces = [item for item in scene.objects if item.type == 'MESH']
    if pair:
        for item in pieces:
            twin = item.copy()
            twin.scale.x = -1
            scene.collection.objects.link(twin)
    corners = [Vector(point) for item in pieces for point in item.bound_box]
    low,high = (Vector([select(point[index] for point in corners) for index in range(3)]) for select in (min,max))
    if pair:
        low.x = -high.x
    center = (high+low)*.5
    span = max(high-low)*1.12
    bpy.ops.object.camera_add(location=center+Vector((.34,-2.5,.23 if not pair else .11)))
    camera = scene.camera = bpy.context.object
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = span
    camera.rotation_euler = (center-camera.location).to_track_quat('-Z','Y').to_euler()
    for direction, power, hue in [((-.7,-1,1),50,(1,.86,.68)),((.92,-.7,.39),31,(.62,.79,1)),
                                  ((.21,.63,.86),85,(.45,.75,1)),((-.54,.51,-.23),34,(1,.45,.34))]:
        bpy.ops.object.light_add(type='AREA',location=center+Vector(direction))
        light = bpy.context.object
        light.rotation_euler = (center-light.location).to_track_quat('-Z','Y').to_euler()
        light.data.energy = power
        light.data.size = .82
        light.data.color = hue
    scene.world = bpy.data.worlds.new('Velvet')
    scene.world.color = (.18,.21,.32)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 10
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(RAW/f'{name}.png')
    bpy.ops.render.render(write_still=True)


def bake(name):
    RAW.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    pair = name in ('ice','gold','silk')
    if '-' in name:
        who, texture = name.split('-')
        model = outfit(who,texture)
        if name=='him-winter':
            texture = 'duffle'
    else:
        texture = 'plume' if pair or name in ('halo','crown','glasses') else 'wool' if name=='rose' else 'winter'
        model = wing(name) if pair else accessory(name)
    count = sum(part.count for part in model.parts.values()) * (2 if pair else 1)
    assert count <= (4000 if pair else 12000), (name,count)
    for label,part in model.parts.items():
        across,vertical = part.loops[0]
        start = .5 if across >= .5 else 0
        top = .5 if vertical >= .5 else 0
        part.loops = [((east-start-.01)/.48,(down-top-.01)/.48) for east,down in part.loops]
        if texture == 'wool':
            offset,span = (.638,.35) if part.surface[0][0]==KNIT else (.012,.60)
            part.loops = [(offset+span*east,down) for east,down in part.loops]
        elif texture in ('snow','lantern','star'):
            if label in ('Ruff','Mantle') and texture!='star':
                offset,span = 936,80
                part.surface = [(CLOTH,ink) for _,ink in part.surface]
            elif label in ('Lapels','Sash','Gauntlet','Mantle','Collar','Placket'):
                offset,span = (809,110) if label in ('Sash','Mantle','Gauntlet') else (828,72)
                part.surface = [(CLOTH,ink) for _,ink in part.surface]
            else:
                offset,span = 9,782
            part.loops = [(east,(offset+span*down)/1024) for east,down in part.loops]
        elif texture in ('winter','duffle'):
            width,height = {'Cuffs':(.5,.11),'Ermine':(2,.1),'Fly':(.15,1),'Sleeves':(.52,.78)}.get(label,(1,1))
            part.loops = [(east*width,down*height) for east,down in part.loops]
            if texture=='duffle':
                if label=='Scarf train':
                    part.loops = [(east+.25,(455+307*down/.94)/768) for east,down in part.loops]
                elif label=='Cable scarf':
                    part.loops = [(east*2,(456+300*down)/768) for east,down in part.loops]
                else:
                    part.loops = [(east,(6+434*down)/768) for east,down in part.loops]
    data = assemble(model,armature(model),shader(texture))
    for label, part in model.parts.items():
        if name=='ice' and label=='Remiges':
            for face in bpy.data.objects[label].data.polygons:
                face.use_smooth = False
        finish = bpy.data.objects[label].data.attributes['Finish']
        for index, (surface,ink) in enumerate(part.surface):
            finish.data[index].vector = (.78 if surface==GOLD else 0,2.9 if surface==GEM else 0,
                                        1 if surface in (CLOTH,KNIT) else 0)
    data['texture'] = texture
    data['triangles'] = count
    if '-' in name:
        data['wingDepth'] = model.wing_depth
        data['cuts'] = dict(source_cut(who,low) for low in [True,False])
        if who == 'her':
            data['bareCuts'] = dict(source_cut(who,low,True) for low in [True,False])
        if texture in ('winter','duffle','wool'):
            offset = 0
            for label,part in model.parts.items():
                if label=='Cable scarf':
                    start = offset
                offset += 3*part.count
                if label=='Scarf brooch':
                    data['scarfRange'] = [start,offset]
    (RAW/f'{name}.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
    print('ITEM',name,count,'tris',flush=True)
    if 'render' in sys.argv:
        photograph(name,pair)


catalogue = [who+'-'+style for who in ('her','him') for style in ('winter','snow','star','lantern','wool')]
catalogue += ['ice','gold','silk','halo','crown','berry','mist','muffs','rose','glasses']
if __name__ == '__main__':
    selected = set(sys.argv).intersection(catalogue)
    for item in catalogue:
        if not selected or item in selected:
            bake(item)
