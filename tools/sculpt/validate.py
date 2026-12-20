"""Independently check the exported triangles and masks, including the fingers."""

import itertools
import json
from pathlib import Path
from struct import unpack_from

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree


def collisions(v, f):
    # Find non-coplanar edge penetrations through triangle interiors.
    # Circumscribed balls exclude all distant pairs before narrow-phase checks.
    v = v.astype("d")
    pairs = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    pairs = pairs[pairs[:, 0] < pairs[:, 1]]
    box = v[f].mean(1)
    r = np.linalg.norm(v[f] - box[:, None], axis=2).max(1)
    e = v[pairs].mean(1)
    size = np.linalg.norm(e - v[pairs[:, 0]], axis=1)
    bounds = np.geomspace(1.25, max(2.5, r.max()), max(2, int(np.ceil(np.log2(r.max() / 1.25))) + 1))
    bounds = np.insert(bounds, 0, 0)
    results = []
    for lo, hi in itertools.pairwise(bounds):
        ids = np.where((r > lo) & (r <= hi))[0]
        if len(ids) == 0:
            continue
        tree = cKDTree(box[ids])
        for offset in range(0, len(pairs), 20000):
            ix = np.arange(offset, min(len(pairs), offset + 20000))
            cand = tree.query_ball_point(e[ix], hi + size[ix])
            if not any(cand):
                continue
            i = np.repeat(ix, [len(c) for c in cand])
            j = ids[np.concatenate(cand).astype(int)]
            p, q = pairs[i].T
            yes = ((f[j] != p[:, None]) & (f[j] != q[:, None])).all(axis=1)
            j = j[yes]
            a, b, c = v[f[j]].transpose(1, 0, 2)
            start = v[p[yes]]
            d = v[q[yes]] - start
            # Möller–Trumbore with barycentric coordinates strictly inside
            # the triangle and the hit strictly within the edge segment.
            h = np.cross(d, c - a)
            det = np.einsum("ij,ij->i", h, b - a)
            inv = (np.abs(det) > 1e-10) / np.where(det == 0, 1.0, det)
            u = np.einsum("ij,ij->i", start - a, h) * inv
            k = np.cross(start - a, b - a)
            w = np.einsum("ij,ij->i", d, k) * inv
            t = np.einsum("ij,ij->i", c - a, k) * inv
            matched = (u > 0) & (w > 0) & (u + w < 1) & (t > 0) & (t < 1)
            if matched.any():
                results.extend(j[matched].tolist())
    return np.unique(np.array(results, dtype=int))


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
# A closed surface can still fold back through itself in an armpit.
assert (np.einsum("ij,ij->i", cross, attrs["NORMAL"][faces].mean(1)) > 0).all()
cuts = collisions(vertices * (536 / 1.75), faces)
assert not len(cuts), f"{len(cuts)} triangles pierced by unrelated edges"
surface = attrs["_SURFACE"]
masks = np.hstack([attrs["_GROUPS_A"], attrs["_GROUPS_B"], surface[:, :2]])
assert ((masks > 220).sum(axis=0) > 100).all()
cloth = surface[:, 2] == 255
assert cloth.sum() > 1000 and not masks[cloth].any()
print(
    len(vertices),
    "vertices,",
    len(faces),
    "faces, closed oriented surface, no edge penetrations, 10 masks, opaque shorts",
)
