"""Coordinator pass. Chin, eye line and mouth are locked by faceGuide in skeleton.json and the T11
landmark test, so this pass only narrows his upper cheeks, refines the bridge and slims the back of the skull.
 (Opus, 18/12): pull the head shape toward the painted anime targets
(lanes/T-char-face/target/*.webp). Runs on the built face objects before export and moves
the basis and every shape key by the same smooth delta, so morphs, weights, UVs and paint stay valid.
All heights are offsets from the eye line, in metres."""
import math
from mathutils import Vector

PARAMS = {
    # him: V jaw, narrower lower cheeks, defined bridge, bigger eyes, wider neck
    'him': dict(chin=-.116, mouth=-.078, tip=-.046, bridge_top=-.001, brow=.024, cheek_top=-.021,
                jaw_taper=0., chin_fwd=0., chin_down=0., nose_w=.009, bridge_fwd=0., tip_fwd=0.,
                eye_x=.041, eye_r=.032, eye_sx=1.0, eye_sz=1.0, jaw_lift=0., cheek=0., neck=0.,
                lower_k=1., upper_cheek=0., back=.10),
    # her: softer V, bigger eyes, small refined bridge
    'her': dict(chin=-.112, mouth=-.077, tip=-.046, bridge_top=-.002, brow=.024, cheek_top=-.020,
                jaw_taper=0., chin_fwd=0., chin_down=0., nose_w=.008, bridge_fwd=.003, tip_fwd=.002,
                eye_x=.041, eye_r=.034, eye_sx=1.0, eye_sz=1.0, jaw_lift=0., cheek=.05, neck=0.,
                lower_k=1., upper_cheek=.03, back=.10),
}


def _smooth(t):
    t = max(0., min(1., t))
    return t*t*(3-2*t)


def _band(z, lo, hi, soft):
    if z < lo:
        return _smooth(1-(lo-z)/soft)
    if z > hi:
        return _smooth(1-(z-hi)/soft)
    return 1.


def delta(p, P, level):
    x, y, z = p.x, p.y, p.z
    chin, mouth, tip, top = level+P['chin'], level+P['mouth'], level+P['tip'], level+P['bridge_top']
    d = Vector((0., 0., 0.))
    front = _smooth((-y-.02)/.06)
    jt = P['jaw_taper']*_band(z, chin, mouth+.01, .03)*_smooth((mouth+.02-z)/.05)
    d.x -= x*jt
    c = math.exp(-((x/.022)**2))*_band(z, chin-.01, chin+.012, .012)*front
    d.y -= P['chin_fwd']*c
    d.z -= P['chin_down']*c
    n = math.exp(-((x/P['nose_w'])**2))*front
    nb = _band(z, tip, top, .012)
    ramp = _smooth((top-z)/(top-tip))
    d.y -= n*nb*(P['bridge_fwd']+P['tip_fwd']*ramp)
    for ex in (P['eye_x'], -P['eye_x']):
        r = math.sqrt((x-ex)**2+((z-level)*1.3)**2)
        w = _smooth(1-r/P['eye_r'])*front
        d.x += (x-ex)*(P['eye_sx']-1)*w
        d.z += (z-level)*(P['eye_sz']-1)*w
    uj = (_smooth((mouth-z)/.03)*_smooth((y+.095)/.05)*_smooth(-y/.05)*_band(z, chin-.03, chin+.03, .02))
    d.z += P['jaw_lift']*uj
    ch = _band(z, mouth, level+P['cheek_top'], .025)*_smooth((abs(x)-.03)/.04)
    d.x -= x*P['cheek']*ch
    d.x += x*P['neck']*_smooth((chin-.015-z)/.03)
    # research lane 23 (4.4): eye-to-chin is too long; compress the lower face toward the eye line
    k, neck_bottom = P['lower_k'], level-.166
    if z < level:
        if z >= chin:
            d.z += (1-k)*(level-z)*_smooth((level-z)/.02)
        else:
            d.z += (1-k)*(level-chin)*_smooth((z-neck_bottom)/(chin-neck_bottom))
    # cheek width at the eye/cheek band toward 150-154 mm (lane 23 width envelope)
    cb = _band(z, level+P['cheek_top']-.02, level, .035)*_smooth((abs(x)-.03)/.06)*front
    d.x -= x*P['upper_cheek']*cb
    # skull too deep front-to-back (221-230 mm): pull the back of the head in
    d.y -= max(y, 0.)*P['back']*_smooth((z-chin)/.05)
    return d


def reshape(who, objects, level):
    P = PARAMS[who]
    for obj in objects:
        if obj.type != 'MESH':
            continue
        M = obj.matrix_world
        R = M.inverted().to_3x3()
        mesh = obj.data
        moves = [R@delta(M@v.co, P, level) for v in mesh.vertices]
        if mesh.shape_keys:
            for block in mesh.shape_keys.key_blocks:
                for i, move in enumerate(moves):
                    block.data[i].co += move
        for i, move in enumerate(moves):
            mesh.vertices[i].co += move
        mesh.update()
        print('reshape', who, obj.name, len(moves), flush=True)
