"""blender -b -t 2 --factory-startup --python tools/blender/villagers.py"""
from math import sin, cos, pi, tau
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
BODY, HEAD, LEG_L, LEG_R, BOOT_L, BOOT_R, ARM_L, ARM_R, CUFF_L, CUFF_R, HAND_L, HAND_R = range(12)
BOOK, CUP, LANTERN, BALL, SKATE_L, SKATE_R, LOCKS, POMPOM = range(12, 20)
WOOL, JACQUARD, TRIM, PELT, GOLD, PANTS, LEATHER, HAIR, FACE, INK, SNOW, FIRE, BERRY, TEA, CARROT, PAPER, ICE = range(17)


class Tailor:
    def __init__(self, far=False):
        self.far = far
        self.points, self.faces, self.uv, self.tags = [], [], [], []

    def vertex(self, point, uv, joint, dye):
        east, up, front = point
        self.points.append((east, -front, up))
        self.uv.append((uv[0], 1-uv[1]))
        self.tags.append((joint, dye, 0))
        return len(self.points)-1

    def stitch(self, rings, cap=True):
        for bottom, top in zip(rings, rings[1:]):
            for step in range(len(top)-1):
                self.faces.append((bottom[step], bottom[step+1], top[step+1], top[step]))
        if cap:
            self.faces.append(tuple(reversed(rings[0][:-1])))
            self.faces.append(tuple(rings[-1][:-1]))

    def loft(self, joint, dye, rows, sides=10, repeat=1, band=(0, 1)):
        sides = max(5, sides//2) if self.far else sides
        rings = []
        for high, width, depth, east, front in rows:
            vertical = (high-rows[0][0]) / (rows[-1][0]-rows[0][0])
            ring = []
            for step in range(sides+1):
                unit = step/sides
                angle = tau*(unit-.5)
                point = (east+sin(angle)*width, high, front+cos(angle)*depth)
                uv = ((unit-.5)*repeat+.25, band[1]+(band[0]-band[1])*vertical)
                ring.append(self.vertex(point, uv, joint, dye))
            rings.append(ring)
        self.stitch(rings)

    def band(self, joint, dye, center, radius, height, sides=10, **kwargs):
        east, up, front = center
        width, depth = radius
        self.loft(joint, dye, [(level, width, depth, east, front)
                               for level in (up-height/2, up+height/2)], sides, **kwargs)

    def oval(self, joint, dye, center, scale, sides=8, steps=4):
        east, up, front = center
        width, height, depth = scale
        steps = max(2, steps//2) if self.far else steps
        rows = []
        for step in range(steps+1):
            angle = 2.78*(step/steps-.5)
            rows.append((up+height*sin(angle), width*cos(angle), depth*cos(angle), east, front))
        self.loft(joint, dye, rows, sides)

    def wire(self, joint, dye, start, end, radius, sides=5, taper=1):
        axis = (Vector(end)-Vector(start)).normalized()
        roll = axis.orthogonal().normalized()
        across = roll.cross(axis)
        rings = []
        for point, width in ((start, radius), (end, radius*taper)):
            ring = []
            for step in range(sides+1):
                angle = tau*step/sides
                offset = roll*cos(angle)+across*sin(angle)
                ring.append(self.vertex(Vector(point)+width*offset, (0, 0), joint, dye))
            rings.append(ring)
        self.stitch(rings)

    def slab(self, joint, dye, center, size, yaw=0, tilt=0):
        east, up, front = center
        width, height, depth = size
        rings = []
        for level in (-.5,.5):
            ring = []
            for along, across in ((-.5,.5),(.5,.5),(.5,-.5),(-.5,-.5)):
                reach = across*depth*cos(yaw)-along*width*sin(yaw)
                point = (east+along*width*cos(yaw)+across*depth*sin(yaw),
                         up+level*height*cos(tilt)-reach*sin(tilt),
                         front+level*height*sin(tilt)+reach*cos(tilt))
                ring.append(self.vertex(point, (along+.5, .5-level), joint, dye))
            rings.append(ring+[ring[0]])
        self.stitch(rings)

    def finish(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        assert not mesh.validate()
        mesh.update()
        tex = mesh.uv_layers.new(name='Stitch')
        for loop in mesh.loops:
            tex.data[loop.index].uv = self.uv[loop.vertex_index]
        dress = mesh.attributes.new('_dress', 'FLOAT_VECTOR', 'POINT')
        for index, tag in enumerate(self.tags):
            dress.data[index].vector = tag
        for face in mesh.polygons:
            face.use_smooth = len(face.vertices) == 4
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.calc_loop_triangles()
        print(name, len(mesh.loop_triangles), 'triangles')


def portrait(sew):
    sew.loft(HEAD, FACE, [(1.49,.018,.034,0,.042),(1.511,.054,.067,0,.027),
                          (1.553,.085,.086,0,.016),(1.592,.091,.093,0,.009),
                          (1.653,.093,.09,0,0),(1.708,.064,.072,0,0),(1.72,.022,.035,0,0)], 20)
    sew.loft(HEAD, HAIR, [(1.498,.083,.057,0,-.047),(1.532,.098,.081,0,-.033),
                          (1.626,.106,.095,0,-.021),(1.694,.095,.098,0,-.013)], 14)
    sew.loft(LOCKS, HAIR, [(1.31,.086,.043,0,-.133),(1.42,.112,.055,0,-.104),
                           (1.56,.094,.065,0,-.053)], 12)
    for side in (-1, 1):
        sew.wire(HEAD, HAIR, (.088*side,1.666,.065),(.092*side,1.493,.062),.028,7,.068)
        if not sew.far:
            sew.oval(HEAD, FACE, (.09*side,1.564,.018),(.017,.027,.017))
            sew.oval(HEAD, GOLD, (.099*side,1.534,.032),(.007,.012,.007),6,3)
            for index in range(3):
                east = side*(.06-.018*index)
                sew.wire(LOCKS, HAIR, (east,1.54,-.087),
                         (east*1.9,1.254+.053*index,-.17),.034,6,.15)
    for index in range(-3,4):
        east = index*.023
        high = (1.572,1.594,1.612,1.588,1.604,1.591,1.562)[index+3]
        depth = .112-.022*(index/3)**2
        drift = -.012 if index < -1 else .011
        sew.loft(HEAD, HAIR, [(high,.001,.002,east+drift,depth),
                              (high+.018,.012,.009,east,depth),
                              (1.637,.022,.014,east-.005,depth-.006),
                              (1.661,.018,.012,east-.008,depth-.015)], 7)
    for side in (-1,1):
        sew.loft(LOCKS, HAIR, [(1.269,.004,.006,side*.139,.092),
                               (1.371,.028,.029,side*.148,.098),
                               (1.487,.031,.045,side*.099,.037),
                               (1.59,.017,.036,side*.098,.025)], 8)
    sew.loft(HEAD, WOOL, [(1.65,.121,.123,0,0),(1.682,.135,.133,-.005,-.012),
                          (1.736,.109,.107,-.011,-.019),(1.765,.05,.065,-.027,-.024)], 16)
    sew.band(HEAD, JACQUARD, (0,1.659,.001),(.129,.129),.052,18,repeat=3,band=(.76,.96))
    sew.oval(POMPOM, PELT, (-.036,1.783,-.026),(.048,.051,.047),10,5)
    if not sew.far:
        sew.band(HEAD, PELT, (0,1.636,.001),(.13,.13),.009,18)
        for index in range(10):
            angle = tau*index/10
            sew.wire(HEAD, TRIM, (.135*sin(angle)-.005,1.685,.133*cos(angle)-.012),
                     (.106*sin(angle)-.011,1.736,.103*cos(angle)-.019),.003,4)
        sew.oval(HEAD,GOLD, (.087,1.655,.098),(.019,.018,.009),8,3)
        sew.oval(HEAD,BERRY, (.087,1.655,.107),(.009,.01,.005),6,3)


def coat(sew):
    sew.loft(BODY, WOOL, [(.652,.224,.167,0,0),(.87,.194,.154,0,0),
                          (1.065,.151,.123,0,0),(1.292,.19,.14,0,0),
                          (1.355,.206,.122,0,0),(1.413,.109,.098,0,0)], 16)
    sew.band(BODY, PELT, (0,.655,0),(.23,.173),.04,16)
    sew.loft(BODY, JACQUARD, [(.675,.227,.171,0,0),(.77,.214,.164,0,0)],16,3,(.53,.9))
    sew.band(BODY, LEATHER, (0,1.045,0),(.164,.131),.049,16)
    sew.slab(BODY,GOLD,(0,1.045,.136),(.072,.05,.013))
    sew.slab(BODY,LEATHER,(0,1.045,.145),(.051,.032,.007))
    sew.band(BODY, FACE, (0,1.458,0),(.053,.057),.13)
    sew.loft(BODY, TRIM, [(1.364,.141,.128,0,0),(1.415,.148,.137,0,0),
                          (1.5,.103,.102,0,0)],14)
    sew.band(BODY,JACQUARD,(0,1.436,0),(.144,.134),.045,14,repeat=3,band=(.76,.96))
    sew.slab(BODY,TRIM,(-.093,1.216,-.128),(.093,.393,.038),.21,.079)
    sew.slab(BODY,TRIM,(.105,1.325,.107),(.075,.23,.043),.58,-.16)
    sew.slab(BODY,GOLD,(.11,1.243,.128),(.077,.011,.043),.58,-.16)
    if sew.far:
        return
    for high, front in ((1.145,.137),(1.236,.143),(1.319,.14)):
        sew.wire(BODY, LEATHER, (-.084,high,front-.011),(.084,high,front-.011),.009)
        sew.wire(BODY, GOLD, (-.034,high,front),(.034,high,front),.012,7,.69)
        for side in (-1,1):
            sew.oval(BODY,GOLD,(.083*side,high,front-.014),(.013,.013,.009),6,3)
    for side in (-1,1):
        sew.wire(BODY, TRIM, (.111*side,.887,.135),(.166*side,.954,.068),.015)
        sew.wire(BODY, GOLD, (.111*side,.89,.149),(.166*side,.957,.082),.004)
    for step in range(7):
        sew.wire(BODY,TRIM,(-.138+.014*step,1.035,-.142),(-.137+.014*step,.984,-.16),.005,4)


def limbs(sew):
    for index, side in enumerate((-1,1)):
        sew.loft(LEG_L+index, PANTS, [(-.748,.052,.055,0,0),(-.379,.067,.072,0,0),
                                       (-.016,.083,.082,0,0)],8)
        sew.loft(BOOT_L+index, LEATHER, [(-.126,.066,.118,0,.048),(-.075,.068,.121,0,.051),
                                         (0,.062,.083,0,0),(.139,.073,.078,0,0)],10)
        sew.band(BOOT_L+index,INK,(0,-.129,.048),(.069,.123),.029)
        sew.band(BOOT_L+index,PELT,(0,.139,0),(.077,.081),.049)
        sew.slab(SKATE_L+index,ICE,(0,-.177,.041),(.017,.025,.283))
        for front in (-.036,.123):
            sew.slab(SKATE_L+index,ICE,(0,-.159,front),(.022,.039,.038))
        sew.loft(ARM_L+index, WOOL, [(-.304,.064,.065,0,0),(-.028,.079,.084,0,0),
                                     (.034,.061,.066,0,0),(.06,.024,.036,0,0)],10)
        sew.loft(CUFF_L+index, WOOL,[(-.266,.065,.066,0,0),(-.168,.069,.073,0,0),
                                     (-.013,.068,.07,0,0),(.044,.038,.037,0,0)],10)
        sew.band(CUFF_L+index, PELT,(0,-.251,0),(.072,.074),.053)
        sew.oval(HAND_L+index, TRIM,(0,0,0),(.054,.085,.056))
        if not sew.far:
            sew.band(CUFF_L+index,JACQUARD,(0,-.185,0),(.072,.076),.082,12,repeat=2,band=(.76,.96))
            sew.oval(HAND_L+index,TRIM,(-side*.044,0,.024),(.024,.043,.027),6,3)
            sew.band(BOOT_L+index,TRIM,(0,.069,0),(.072,.082),.027)
            sew.slab(BOOT_L+index,GOLD,(side*.034,.069,.07),(.031,.025,.012),side*.47)
            for high in (-.022,.013):
                sew.wire(BOOT_L+index,GOLD,(-.028,high,.083),(.028,high+.016,.083),.004,4)


def props(sew):
    sew.oval(BALL,SNOW,(0,0,0),(.087,.085,.088),10,6)
    for side in (-1,1):
        angle = side*.43
        sew.slab(BOOK,BERRY,(side*.09,0,-.04),(.205,.244,.015),angle)
        sew.slab(BOOK,PAPER,(side*.081,.001,-.059),(.197,.225,.03),angle)
        if not sew.far:
            for high in (-.101,.101):
                sew.slab(BOOK,GOLD,(side*.09,high,-.03),(.176,.006,.005),angle)
            sew.slab(BOOK,GOLD,(side*.093,0,-.03),(.065,.008,.006),angle)
            sew.slab(BOOK,GOLD,(side*.093,0,-.029),(.008,.075,.006),angle)
    sew.band(BOOK,GOLD,(0,0,0),(.012,.013),.246,6)
    sew.loft(CUP,BERRY,[(-.071,.057,.057,0,0),(.067,.076,.076,0,0),(.077,.069,.069,0,0)],12)
    sew.band(CUP,GOLD,(0,.071,0),(.078,.078),.011,12)
    sew.band(CUP,TEA,(0,.079,0),(.065,.065),.006,12)
    sew.band(CUP,JACQUARD,(0,0,0),(.071,.071),.065,12,repeat=1,band=(.54,.76))
    if not sew.far:
        for step in range(6):
            first, last = pi*step/6, pi*(step+1)/6
            sew.wire(CUP,GOLD,(.06+.057*sin(first),.044*cos(first),0),
                     (.06+.057*sin(last),.044*cos(last),0),.012)
        for east, front in ((-.02,.017),(.012,-.014),(.019,.026)):
            sew.slab(CUP,PELT,(east,.09,front),(.027,.021,.023),east*27)
        sew.wire(CUP,TEA,(-.024,.08,-.027),(-.05,.141,-.036),.01)
    sew.loft(LANTERN,GOLD,[(-.368,.092,.092,0,0),(-.342,.108,.108,0,0),
                            (-.317,.092,.092,0,0),(-.127,.092,.092,0,0),
                            (-.123,.116,.116,0,0),(-.079,.055,.055,0,0)],6)
    sew.band(LANTERN,FIRE,(0,-.223,0),(.095,.095),.19,6)
    for side in (-1,1):
        sew.wire(LANTERN,LEATHER,(0,0,0),(side*.067,-.105,0),.01)
    if not sew.far:
        for step in range(6):
            angle = tau*step/6
            east, front = .096*sin(angle),.096*cos(angle)
            sew.wire(LANTERN,GOLD,(east,-.333,front),(east,-.11,front),.008,4)
        sew.oval(LANTERN,BERRY,(0,-.377,0),(.028,.034,.028),6,3)


def snowman():
    sew = Tailor()
    for high, radius in ((.241,.32),(.611,.237),(.918,.193)):
        sew.oval(BODY,SNOW,(0,high,0),(radius,radius,radius),14,9)
    sew.band(BODY,BERRY,(0,.76,0),(.207,.207),.096,14)
    sew.band(BODY,JACQUARD,(0,.758,0),(.209,.209),.068,14,repeat=3,band=(.76,.96))
    sew.slab(BODY,JACQUARD,(-.087,.602,.23),(.098,.305,.045),-.28,-.08)
    sew.wire(BODY,CARROT,(0,.91,.169),(.03,.944,.361),.045,9,.04)
    for high, front in ((.599,.229),(.452,.241),(.295,.315)):
        sew.oval(BODY,INK,(0,high,front),(.023,.024,.022),7)
    for side in (-1,1):
        sew.oval(BODY,INK,(side*.072,.965,.167),(.021,.027,.018))
        sew.oval(BODY,SNOW,(side*.069,.972,.182),(.007,.007,.006),6,3)
        sew.oval(BODY,BERRY,(side*.185,.961,0),(.061,.093,.084),10,6)
        sew.wire(BODY,LEATHER,(side*.173,.563,0),(side*.49,.78,0),.022,6,.53)
        sew.wire(BODY,LEATHER,(side*.37,.703,0),(side*.395,.827,0),.014,5,.5)
        for step in range(3):
            sew.oval(BODY,INK,(side*(.016+step*.032),.853+step*step*.006,.179-.003*step),(.009,.009,.009),6,3)
    for step in range(10):
        first, last = pi*step/10,pi*(step+1)/10
        sew.wire(BODY,GOLD,(.19*cos(first),.967+.16*sin(first),0),
                 (.19*cos(last),.967+.16*sin(last),0),.015)
    for index in range(5):
        sew.oval(BODY,SNOW,(-.317+.127*(index%3),.064+.1*(index//3),.27+.054*(index%2)),(.081,.08,.083))
    sew.finish('Snowfriend')


bpy.ops.wm.read_factory_settings(use_empty=True)
for simplified in (False,True):
    pattern = Tailor(simplified)
    portrait(pattern)
    coat(pattern)
    limbs(pattern)
    props(pattern)
    pattern.finish('Distant' if simplified else 'Festive')
snowman()
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/textures/village/villagers.glb'),
                          export_attributes=True, export_materials='NONE', export_animations=False)
