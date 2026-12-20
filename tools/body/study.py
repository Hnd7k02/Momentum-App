"""Build a separate study from the exact audited WP4 mesh. Never installs it.

The transported front surface follows a convex, bilaterally symmetric mask.
Coordinates below are in mm on the 1750 mm body. The ear, mandible, crown,
neck and all non-head vertices retain their original positions. No triangles
or material groups are created or removed.
"""
from pathlib import Path
import hashlib
import struct
import json
import numpy as np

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
blend = norm[select] * (1. - w) / 127 + direction[select] * w
norm[select] = np.rint(blend * 127 / np.linalg.norm(blend, axis=1)[:, None])
# Lift only the old baked cavity shadows under the new surface.
shade[select, :3] = np.rint(shade[select, :3] * (1 - w) + np.median(shade[(y > 1660) & (y < 1700), 0]) * w)
out = ROOT / 'out' / 'study.glb'
out.parent.mkdir(exist_ok=True)
out.write_bytes(data)
print(out.name, len(data), 'bytes', select.sum(), 'vertices', digest(data))
if digest(data) != '0bf294f9b3eea048d374dfee0eeb5c405c857fbbbe9fc901ebc12f839c6c0553':
    raise SystemExit('Study digest changed. Compare the model and check the generator before review.')
