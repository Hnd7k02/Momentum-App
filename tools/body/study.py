"""Build a separate study from the exact audited WP4 mesh. Never installs it.

The transported front surface follows a convex, bilaterally symmetric mask.
Coordinates below are in mm on the 1750 mm body. The ear, crown,
neck and all non-head vertices retain their original positions. No triangles
or material groups are created or removed.
"""
from pathlib import Path
import hashlib
import struct
import argparse
import json
import numpy as np

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--contour', action='store_true', help='Build the second, rounded profile')
args = parser.parse_args()

ROOT = Path(__file__).resolve().parent
data = bytearray((ROOT / '../../public/models/momentum-body.glb').read_bytes())
digest = lambda b: hashlib.sha256(b).hexdigest()
assert digest(data) == json.loads((ROOT / 'digests.json').read_text())['momentum-body']['sha256']
size = struct.unpack_from('<I', data, 12)[0]
doc = json.loads(data[20:20 + size])
node = doc['nodes'][0]


def attribute(index, dtype, width):
    accessor = doc['accessors'][index]
    view = doc['bufferViews'][accessor['bufferView']]
    offset = 28 + size + view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    return np.ndarray((accessor['count'], width), dtype=dtype, buffer=data,
                      offset=offset, strides=(view['byteStride'], np.dtype(dtype).itemsize))


def smooth(lo, hi, x):
    u = np.clip((x - lo) / (hi - lo), 0., 1.)
    return u * u * (3. - 2. * u)


pos = attribute(0, '<u2', 3)
norm = attribute(1, 'i1', 3)
shade = attribute(2, 'u1', 4)
points = (pos * node['scale'] + node['translation']) * 1000
x, y, z = points.T
if args.contour:
    original = pos.copy()
    # Study 2. Rounded sections between the chin and forehead, with a wider
    # transition at the temples. Only alter the front, clear of the ears.
    def section(h):
        jaw = smooth(1517, 1608, h)
        radius = 47. + 22. * jaw - 4. * smooth(1660, 1708, h)
        depth = (157. - 0.00086 * (h - 1618.) ** 2
                 - 7.5 * smooth(1540, 1517, h)
                 - 9. * smooth(1670, 1718, h))
        return radius, depth - 72.

    def field(a, h, b):
        radius, length = section(h)
        return (np.abs(a) / radius) ** 2.28 + (np.maximum(b - 72., 0.) / length) ** 2.28

    # Project along radial lines in each section. Keep a little of the original
    # depth to separate the internal folds of the closed eye and mouth mesh.
    weight = smooth(1517, 1543, y) * smooth(1718, 1662, y) * smooth(78, 121, z)
    weight *= 1. - smooth(53, 67, abs(x)) * smooth(1604, 1572, y)
    select = weight > 0
    w = weight[select, None]
    a, h, b = points[select].T
    scale = field(a, h, b) ** (-1 / 2.28)
    delta = weight[select] * 0.81 * (scale - 1.)
    x[select] += a * delta
    z[select] += (b - 72.) * delta
    assert np.max(abs(points[select, 0])) < 71
    pos[select] = np.rint((points[select] / 1000 - node['translation']) / node['scale'])

    # Check the exported integer positions. A stronger projection collapsed
    # four small faces around the nose during 16-bit quantisation.
    def face_vectors(vertices, faces):
        u, v, t = vertices[faces].astype(np.float64).transpose(1, 0, 2)
        return np.cross(v - u, t - u)

    for primitive in doc['meshes'][0]['primitives']:
        accessor = doc['accessors'][primitive['indices']]
        view = doc['bufferViews'][accessor['bufferView']]
        offset = 28 + size + view['byteOffset'] + accessor.get('byteOffset', 0)
        faces = np.frombuffer(data, '<u2', count=accessor['count'], offset=offset).reshape(-1, 3)
        affected = faces[select[faces].any(axis=1)]
        if not len(affected):
            continue
        assert doc['materials'][primitive['material']]['name'] == 'none'
        dot = (face_vectors(original, affected) * face_vectors(pos, affected)).sum(axis=1)
        if np.any(dot <= 0):
            raise ValueError('An affected face is degenerate or turned at least 90 degrees')
        print(len(affected), 'neutral faces checked after quantisation')

    # The derivative of the same surface supplies both side and chin normals.
    # Use a central difference so all transitions follow the section profile.
    a, h, b = points[select].T
    e = 0.05
    direction = np.column_stack([
        field(a + e, h, b) - field(a - e, h, b),
        field(a, h + e, b) - field(a, h - e, b),
        field(a, h, b + e) - field(a, h, b - e),
    ])
    direction /= np.linalg.norm(direction, axis=1)[:, None]
else:
    # The curve of the forehead continues to the jaw. It fades into the temple
    # before the ear; its cross section narrows towards the mandible.
    top = smooth(1690, 1655, y)
    bottom = smooth(1517, 1548, y)
    temple = smooth(68, 37, np.abs(x))
    weight = top * bottom * temple * smooth(84, 125, z)
    front = 154.5 - 0.00095 * (y - 1615) ** 2 - 0.0061 * x ** 2
    # Keep depth order inside the lips and nostrils. The former cut at the eyes
    # stays closed and there is no second shell to flicker over the face.
    z += weight * 0.97 * (front - z)
    pos[:, 2] = np.rint((z / 1000 - node['translation'][2]) / node['scale'][2])
    direction = np.column_stack([0.0122 * x, 0.0019 * (y - 1615), np.ones_like(z)])
    direction /= np.linalg.norm(direction, axis=1)[:, None]
    select = weight > 0
    w = weight[select, None]
    direction = direction[select]
blend = norm[select] * (1. - w) / 127 + direction * w
norm[select] = np.rint(blend * 127 / np.linalg.norm(blend, axis=1)[:, None])
# Lift only the old baked cavity shadows under the new surface.
shade[select, :3] = np.rint(shade[select, :3] * (1 - w) + np.median(shade[(y > 1660) & (y < 1700), 0]) * w)
out = ROOT / 'out' / ('contour.glb' if args.contour else 'study.glb')
out.parent.mkdir(exist_ok=True)
out.write_bytes(data)
print(out.name, len(data), 'bytes', select.sum(), 'vertices', digest(data))
expected = ('f44bcc893005a57425e54bd39934b87123e4b972a3d155e2b6ded71dbde002da' if args.contour else
            '0bf294f9b3eea048d374dfee0eeb5c405c857fbbbe9fc901ebc12f839c6c0553')
if digest(data) != expected:
    raise SystemExit('Study digest changed. Compare the model and check the generator before review.')
