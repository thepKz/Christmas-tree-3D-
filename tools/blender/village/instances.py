"""Blender pass over the same batches as build.py and bake_rooms.py, without rebaking.
Record per-material triangle ranges before the glTF exporter joins each batch.
"""
import json
from functools import wraps
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import architecture, chapel, church, houses, keepsakes, market, rooms, winter_rooms
from sources import WORK


class Parts:
    def __init__(self):
        self.records = []
        self.active = False

    def track(self, module, function, key, origin=None):
        draw = getattr(module, function)

        @wraps(draw)
        def measure(piece, *args, **kwargs):
            if self.active:
                return draw(piece, *args, **kwargs)
            name = key(*args, **kwargs) if callable(key) else key
            if not name:
                return draw(piece, *args, **kwargs)
            frame = piece.frame.copy()
            if origin is not None:
                frame @= Matrix.Translation(args[origin])
            starts = {material: len(part.faces) for material, part in piece.parts.items()}
            self.active = True
            draw(piece, *args, **kwargs)
            self.active = False
            ranges = {}
            for material, part in piece.parts.items():
                start = starts.get(material, 0)
                if len(part.faces) > start:
                    first = sum(len(face)-2 for face in part.faces[:start])
                    count = sum(len(face)-2 for face in part.faces[start:])
                    ranges[material] = (first, count)
            self.records.append((piece, name, frame, ranges))

        setattr(module, function, measure)

    def manifest(self, piece, room=False):
        axis = Matrix.Rotation(-1.5707963267948966, 4, 'X')
        if not room:
            axes = list(zip(*(point for part in piece.parts.values() for point in part.points)))
            base = Vector([(min(axis)+max(axis))/2 for axis in axes[:2]] + [min(axes[2])])
        result = []
        for owner, name, frame, ranges in self.records:
            if owner is not piece:
                continue
            local = frame.copy()
            if not room:
                local.translation -= base
            matrix = axis @ local @ axis.transposed()
            result.append(dict(name=name, matrix=[round(value, 7) for column in matrix.col for value in column],
                               ranges=ranges))
        self.records.clear()
        return result


def inventory():
    parts = Parts()
    records = {}
    for module in (rooms, winter_rooms, chapel):
        parts.track(module, 'tree', 'fir')
    for module in (rooms, winter_rooms):
        parts.track(module, 'hearth', 'mantel_stockings_garland')
    parts.track(rooms, 'provisions', 'kitchen_mugs')
    parts.track(rooms, 'table', 'cocoa_mugs')
    parts.track(rooms, 'wreath', lambda pos, radius: 'door_wreath' if radius == .32 else None, 0)
    parts.track(keepsakes, 'volumes', lambda pos, colours: 'books' if colours[0] == rooms.PINE else None, 0)
    parts.track(chapel, 'pew', 'pew')
    for number in range(1, 9):
        room = rooms.Room(number, bpy.data.materials.new)
        rooms.layout(room)
        records[room.name] = parts.manifest(room, room=True)
    parts.track(houses, 'window', lambda width, height, accent=None:
                None if accent else f'window_{width:.4f}_{height}')
    parts.track(houses, 'lantern', 'lantern', 0)
    parts.track(architecture, 'wreath', lambda pos, radius: 'wreath' if radius == .275 else None, 0)
    parts.track(church, 'rose', 'rose')
    parts.track(church, 'lancet', lambda width, height: f'lancet_{width}')
    parts.track(church, 'pier', lambda high: f'pier_{high}')
    parts.track(market, 'swag', lambda width, dip, count: 'stall_garland' if count == 12 else None)
    for module in (houses, church, market):
        for piece in module.build():
            records[piece.name+'_body'] = parts.manifest(piece)
    return records


if __name__ == '__main__':
    (WORK/'instances.json').write_text(json.dumps(inventory()))
