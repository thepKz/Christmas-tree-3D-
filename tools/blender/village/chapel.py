"""North chapel: a walkable nave, west gallery, leaded lights and candle stalls."""
from math import cos, sin, pi, tau

from mathutils import Matrix

from architecture import swag
from craft import (OAK, CHESTNUT, WALNUT, BRASS, GOLD, CREAM, STONE, SLATE, IRON, FIR,
                   LAMP, circle)
from rooms import (BERRY, BLUE, HONEY, PARCHMENT, FLAME, floorboards, carpet, candle, star,
                   portrait, entrance, tree)
from winter_rooms import glass, pendant


def rose_window(room):
    with room.at((0, -.118, 4.622)):
        disc = circle(64)
        glass(room, [(left*1.669, 0, up*1.669) for left, up in disc], 304,
              [(.5+.5*left, .5+.5*up) for left, up in disc])
        with room.at((0, 0, 0), tilt=pi/2):
            room.lathe((0, 0, 0), [(-.097, 1.967), (.067, 1.893), (.093, 1.791), (.182, 1.773),
                                   (.204, 1.701), (.141, 1.627), (-.046, 1.604)], PARCHMENT, 64, False)
            for radius, depth in [(1.585, .044), (1.715, .211), (1.83, .098)]:
                path = [(left, up, depth) for left, up in circle(64, radius)]
                room.wire(path+[path[0]], .022, BRASS)
            for index in range(24):
                with room.at((0, 0, 0), index*tau/24):
                    room.bead((0, 1.841, .095), .061 if index%2 else .041, GOLD)
        for side in (-1, 1):
            with room.at((side*2.467, -.069, .142)):
                room.cut([(-.321, -1.045), (0, -1.367), (.321, -1.045), (.321, 1.484), (-.321, 1.484)],
                         0, .021, BERRY)
                room.box((0, 0, 1.477), (.877, .083, .075), GOLD)
                for edge in (-1, 1):
                    room.trim((edge*.28, -.014, .239), (.017, .014, 2.376), HONEY)
                    room.bead((edge*.441, 0, 1.477), .072, BRASS)
                    room.bar((edge*.282, -.02, -.947), (0, -.02, -1.229), .019, GOLD)
                star(room, (0, -.02, .18), .242, GOLD, 8)
                for level in (-.424, .784):
                    star(room, (0, -.02, level), .091, CREAM, 6)
        room.light((0, -.698, .012), 377, 1.286, (.24, .543, 1.))
        room.light((0, -.441, -.88), 131, .772, (1., .284, .178))


def lancet(room):
    outline = [(-.541, 0), (.541, 0), (.541, 1.992), (.442, 2.372), (.259, 2.674), (0, 2.939),
               (-.259, 2.674), (-.442, 2.372), (-.541, 1.992)]
    room.cut([(across*1.175, height*1.055) for across, height in outline], -.04, .141, SLATE)
    glass(room, [(across, -.119, height) for across, height in outline], 304,
          [(.5+.51*across, .142+.253*height) for across, height in outline])
    for start, end in zip(outline, outline[1:]+outline[:1]):
        room.bar((start[0], -.136, start[1]), (end[0], -.136, end[1]), .071, HONEY)
    room.box((0, -.131, 1.407), (.049, .058, 2.814), BRASS)
    for level in (.594, 1.237, 1.923):
        room.box((0, -.136, level), (1.07, .061, .053), BRASS)
    room.box((0, -.134, -.059), (1.354, .315, .161), PARCHMENT)
    room.light((0, -.541, 1.268), 99, .848, (.229, .413, 1.))


def vault(room):
    for depth in (-3.391, -.724, 1.943, 4.61):
        with room.at((0, depth, 0)):
            for side in (-1, 1):
                with room.at((side*3.416, 0, 0)):
                    room.lathe((0, 0, 0), [(0, .329), (.246, .329), (.34, .272), (.414, .216),
                                            (3.74, .204), (3.981, .301), (4.147, .311)], STONE, 10, smooth=False)
                    for high in (.369, 3.838, 4.061):
                        room.lathe((0, 0, high), [(0, .296), (.053, .293)], BRASS, 10, False)
                for index in range(9):
                    wedge = [(side*(3.416+radius)*cos(step*pi/18), 4.125+(3.649+radius)*sin(step*pi/18))
                             for radius, step in [(-.192, index), (.192, index), (.192, index+1), (-.192, index+1)]]
                    room.cut(wedge[::side], 0, .326, PARCHMENT if index%2 else HONEY)
            room.box((0, 0, 7.922), (.429, .442, .791), OAK)
            for across in (-2.38, 2.38):
                room.bar((across, 0, 6.743), (across, 0, 9.29-abs(across)*.793), .149, CHESTNUT)
        if depth<4:
            for side in (-1, 1):
                with room.at((side*room.half, depth+1.334, 1.591), -side*pi/2):
                    lancet(room)
    room.box((0, 0, 9.185), (.243, room.depth, .234), GOLD)


def pew(room, key):
    room.block(key, 0, 0, 1.962, .612, 1.079)
    room.box((0, .039, .404), (1.912, .473, .084), OAK)
    room.fabric((0, .042, .472), (1.744, .421, .085), BERRY, .042)
    with room.at((0, -.214, .653), tilt=.127):
        room.box((0, 0, 0), (1.849, .088, .643), WALNUT)
        room.box((0, -.011, .349), (1.97, .143, .075), HONEY)
        room.box((0, -.087, .316), (1.801, .03, .022), BRASS)
        for index in (-1, 0, 1):
            room.trim((index*.567, -.051, .046), (.543, .033, .442), OAK)
            room.trim((index*.567, -.074, .046), (.463, .023, .366), CHESTNUT)
            star(room, (index*.567, -.091, .049), .09, BRASS, 8)
        room.box((0, -.114, -.169), (1.744, .169, .049), OAK)
        room.box((0, -.194, -.109), (1.744, .044, .102), HONEY)
        for across in (-.462, .42):
            room.box((across, -.12, -.016), (.192, .049, .239), FIR)
            room.box((across, -.12, .103), (.182, .038, .012), CREAM)
            room.trim((across, -.147, .043), (.027, .011, .08), GOLD)
            room.trim((across, -.148, .058), (.067, .012, .019), GOLD)
    for side in (-1, 1):
        with room.at((side*.927, 0, 0), -side*pi/2):
            room.cut([(-.293, 0), (.287, 0), (.25, .687), (.135, .724), (-.115, .82),
                      (-.184, 1.041), (-.293, 1.046)], 0, .099, OAK)
            room.bead((-.226, 0, 1.062), .081, BRASS, 8)
            room.box((0, 0, .069), (.638, .138, .131), WALNUT)


def gallery(room):
    room.box((0, -.947, 3.542), (7.31, 1.936, .243), CHESTNUT)
    room.box((0, -1.907, 3.568), (7.296, .158, .243), HONEY)
    room.box((0, -1.901, 4.547), (7.29, .134, .099), OAK)
    room.box((0, -1.911, 4.498), (7.292, .121, .033), BRASS)
    for index in range(-15, 16):
        room.lathe((index*.226, -1.898, 3.623), [(0, .077), (.126, .043), (.266, .064), (.719, .035),
                                                  (.913, .058)], OAK, 6)
    for side in (-1, 1):
        with room.at((side*1.743, -2.01, 4.529)):
            swag(room, 3.279, .48, 20)
        room.block('pillar_'+str(side), side*2.368, -1.693, .506, .492, 3.48)
        room.box((side*2.368, -1.693, 1.738), (.329, .344, 3.475), OAK)
        for high in (.2, 3.273):
            room.box((side*2.368, -1.693, high), (.43, .416, .197), BRASS)
        for index in range(11):
            height = 1.293+abs(index-6)*.248
            across = side*(.139+.193*index)
            room.lathe((across, -.53, 3.666), [(0, .076), (height, .076)], GOLD, 10)
            room.lathe((across, -.53, 3.617+height), [(0, .088), (.054, .088)], BRASS, 10)
            room.trim((across, -.608, 4.727), (.088, .023, .103), IRON)
    star(room, (0, -2.081, 4.047), .398, LAMP, 8)
    room.light((0, -1.348, 5.394), 214, .847)


def chancel(room):
    room.block('chancel', 0, -.782, 6.185, 1.671, 1.456)
    for index in range(3):
        room.box((0, -.708+index*.096, .049+.098*index), (6.149-.29*index, 1.639-index*.193, .098),
                 STONE if index==1 else PARCHMENT)
    room.box((0, -.659, .72), (2.343, .678, .863), WALNUT)
    room.box((0, -.662, 1.191), (2.528, .815, .114), HONEY)
    room.trim((0, -1.001, .709), (2.197, .059, .694), BERRY)
    for side in (-1, 1):
        room.trim((side*.961, -1.041, .708), (.088, .038, .688), GOLD)
        portrait(room, 'vesper' if side<0 else 'carol', (side*2.289, -.084, 2.129), 1.279)
        for index in range(4):
            candle(room, (side*(.521+.182*index), -.659, 1.253), .237+.112*index)
        room.light((side*.921, -1.022, 1.768), 37, .271)
    star(room, (0, -1.05, .705), .289, GOLD, 8)
    room.box((0, -.247, 2.014), (.112, .155, 1.469), GOLD)
    room.box((0, -.25, 2.227), (.832, .157, .121), GOLD)
    with room.at((2.291, -.827, .294)):
        room.lathe((0, 0, 0), [(0, .339), (.117, .341), (.236, .148), (.648, .085),
                               (.769, .287), (.959, .427), (1.021, .389)], BRASS, 16)
        room.anchor('fire_hearth', (0, 0, 1.031))
        for index, (across, depth) in enumerate(circle(9, .188)):
            room.lathe((across, depth, 1.011), [(0, .119), (.122, .075), (.256+.058*(index%3), .008)],
                       FLAME if index%2 else LAMP, 6)
        room.light((0, -.117, 1.357), 31, .344)


def nave(room):
    floorboards(room)
    half, back = room.half, room.back
    for side in (-1, 1):
        with room.at((0, side*back, 0), 0 if side==1 else pi):
            room.block('rear' if side==1 else 'front', 0, .014, room.width+.3, .29)
            for across in (-half/2, half/2):
                room.face([(across-half/2, 0, 0), (across+half/2, 0, 0), (across+half/2, 0, 6.37),
                           (across-half/2, 0, 6.37)], STONE)
            room.face([(-half, 0, 6.37), (half, 0, 6.37), (0, 0, 9.29)], STONE)
        with room.at((side*half, 0, 0), -side*pi/2):
            room.block('east' if side==1 else 'west', 0, .014, room.depth+.3, .29)
            for panel in range(4):
                start = panel*back/2-back
                room.face([(start, 0, 0), (start+back/2, 0, 0), (start+back/2, 0, 6.37), (start, 0, 6.37)], STONE)
            room.box((0, -.035, .531), (room.depth, .109, 1.073), WALNUT)
            room.box((0, -.097, 1.092), (room.depth, .147, .088), HONEY)
        room.face([(0, -back, 9.29), (0, back, 9.29), (side*half, back, 6.37),
                   (side*half, -back, 6.37)][::side], BLUE)
    room.finish_name = 'joinery'
    with room.at((0, -back, 0), pi):
        with room.at((0, 0, 0)):
            room.frame = room.frame @ Matrix.Diagonal((.97/.62, 1., 1.29, 1.))
            entrance(room)
        room.box((0, -.157, 1.149), (.054, .096, 2.314), BRASS)
        room.box((-.713, -.143, 1.102), (.155, .063, .402), BRASS)
        room.bead((-.713, -.232, 1.161), .089, GOLD, 12)
        gallery(room)
    with room.at((0, back, 0)):
        rose_window(room)
        chancel(room)
    vault(room)
    with room.at((-2.178, 3.277, 0)):
        tree(room)
    for side in (-1, 1):
        for index in range(4):
            with room.at((side*1.939, -2.497+1.348*index, 0)):
                pew(room, f'pew_{side}_{index}')
        for index in range(3):
            depth = -2.069+index*2.667
            with room.at((side*3.276, depth, 0), -side*pi/2):
                room.block(f'votive_{side}_{index}', 0, 0, 1.193, .447, 1.192)
                room.box((0, .023, .527), (1.118, .388, 1.062), WALNUT)
                room.box((0, -.02, 1.064), (1.173, .427, .094), HONEY)
                for count in range(-2, 3):
                    candle(room, (count*.213, -.051, 1.114), .161+.094*((count+3)%3))
                room.light((0, -.151, 1.574), 27, .289)
        room.box((side*1.534, 0, 6.972), (.102, room.depth, .123), CHESTNUT)
        for depth in (-2.119, 1.04, 3.56):
            pendant(room, (side*1.534, depth, 6.925), 3.587)
    with room.at((0, -.216, 0)):
        carpet(room, 1.537, 8.819)
    room.light((0, 1.893, 3.413), 232, 1.23, (.99, .623, .437))
