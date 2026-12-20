"""Independently check the exported triangles and masks, including the fingers."""

import json
from pathlib import Path
from struct import unpack_from

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

buf = Path(".artifacts/sculpt/forma.glb").read_bytes()
magic, version, size, chunk = unpack_from("<4sIII", buf)
assert magic == b"glTF" and version == 2 and len(buf) == size
doc = json.loads(buf[20 : 20 + chunk])
primitive = doc["meshes"][0]["primitives"][0]


def read(index):
    item = doc["accessors"][index]
    view = doc["bufferViews"][item["bufferView"]]
    dtype = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[item["componentType"]]
    raw = memoryview(buf)[28 + chunk + view["byteOffset"] :]
    return np.frombuffer(raw[: view["byteLength"]], dtype=dtype).reshape(item["count"], -1)


attrs = {k: read(i) for k, i in primitive["attributes"].items()}
vertices = attrs["POSITION"]
faces = read(primitive["indices"]).reshape(-1, 3)
assert 1.74 < np.ptp(vertices[:, 1]) < 1.76
assert all(len(a) == len(vertices) and np.isfinite(a).all() for a in attrs.values())
assert np.allclose(np.linalg.norm(attrs["NORMAL"], axis=1), 1)
a, b, c = vertices[faces].transpose(1, 0, 2)
cross = np.cross(b - a, c - a)
assert np.linalg.norm(cross, axis=1).min() > 1e-9
assert (a * cross).sum() > 0
# Exactly two incident faces of opposite winding at every edge. The
# Euler characteristic catches unintended bridges, e.g. between fingers.
pairs = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
i, j = pairs.T
adj = coo_matrix((np.ones(len(pairs)), (i, j)), shape=(len(vertices),) * 2).tocsr()
assert (adj.data == 1).all() and (adj != adj.T).nnz == 0
assert connected_components(adj, directed=False)[0] == 1
assert len(vertices) - adj.nnz // 2 + len(faces) == 2
surface = attrs["_SURFACE"]
masks = np.hstack([attrs["_GROUPS_A"], attrs["_GROUPS_B"], surface[:, :2]])
assert ((masks > 220).sum(axis=0) > 100).all()
cloth = surface[:, 2] == 255
assert cloth.sum() > 1000 and not masks[cloth].any()
print(len(vertices), "vertices,", len(faces), "faces, closed oriented surface, 10 masks, opaque shorts")
