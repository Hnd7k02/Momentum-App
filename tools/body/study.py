"""Pack approved Forma III for Momentum. Source sha and recipe in README.md."""

import json
import struct
import sys
from hashlib import sha256
from pathlib import Path

import fast_simplification
import numpy as np
from bodylib import COPYRIGHT, REGIONS, R, cut
from scipy.spatial import cKDTree

SOURCE = "919654ef4f46459ab6b8aab16d4e544e9ae21275d479510ce2d7a8e8ebf8a7fe"
UNIT = 1.75 / 536
SCALE = 0.875 / 32767


def read(path):
    data = Path(path).read_bytes()
    if sha256(data).hexdigest() != SOURCE:
        raise ValueError("Expected the approved study III export")
    size = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20 : 20 + size])
    primitive = doc["meshes"][0]["primitives"][0]

    def get(i, dtype, width):
        att = doc["accessors"][i]
        view = doc["bufferViews"][att["bufferView"]]
        return np.frombuffer(
            data,
            dtype,
            att["count"] * (1 if att["type"] == "SCALAR" else width),
            28 + size + view["byteOffset"],
        ).reshape(-1, width)

    a = primitive["attributes"]
    v = get(a["POSITION"], "<f4", 3).astype(float)
    v[:, 1] += 0.875
    return (
        v,
        get(primitive["indices"], "<u2", 3).astype("i"),
        get(a["NORMAL"], "<f4", 3),
        get(a["_SURFACE"], "B", 4)[:, 3],
    )


def transfer(points, v, f, normals, shade):
    """Transfer smooth normals and baked sky visibility from nearby source triangles."""
    faces = v[f]
    _, near = cKDTree(faces.mean(1)).query(points, k=12)
    a, b, c = faces[near].transpose(2, 0, 1, 3)
    u = b - a
    w = c - a
    d = points[:, None, :] - a

    def dot(x, y):
        return np.einsum("ijk,ijk->ij", x, y)

    uu, uw, ww, ud, wd = dot(u, u), dot(u, w), dot(w, w), dot(u, d), dot(w, d)
    det = uu * ww - uw * uw
    s = (ww * ud - uw * wd) / det
    t = (uu * wd - uw * ud) / det
    weights = np.maximum(0, np.stack([1 - s - t, s, t], axis=-1))
    weights /= weights.sum(axis=-1, keepdims=True)
    diff = np.einsum("ijk,ijkl->ijl", weights, faces[near]) - points[:, None, :]
    closest = (np.arange(len(points)), dot(diff, diff).argmin(1))
    tri = f[near[closest]]
    blend = weights[closest]
    n = np.einsum("ij,ijk->ik", blend, normals[tri])
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    print(
        "Surface deviation (mm), median / p99 / max",
        np.percentile(np.linalg.norm(diff[closest], axis=-1) * 1000, [50, 99, 100]),
    )
    return n, np.rint((shade[tri] * blend).sum(1)).astype("B")


def regions(v, f):
    # Divide at anatomical landmarks without moving the surface.
    labels = np.ones(len(f), dtype=int)

    def plane(x, h, z, radius, sign):
        nonlocal v, f, labels
        v, f, labels = cut(
            v,
            f,
            labels,
            np.array([x, 536 - h, z]) * UNIT,
            np.array([0.0, sign, 0.0]),
            radius * UNIT,
            0,
            snap=0.00046,
            margin=0.006,
        )

    plane(0, 80, 0, 56, 1)
    for side in (-1, 1):
        plane(109 * side, 263, 13, 36, -1)
        plane(45 * side, 503, 0, 33, -1)
        plane(39 * side, 377, 0, 35, -1)
    x, y, z = (v[f].mean(1) / UNIT).T
    x = np.abs(x)
    h = 536 - y

    def g(t, b):
        return np.exp(-((t / b) ** 2))

    def put(mask, name):
        labels[mask] = R[name]

    # Keep the anatomical regions under the cloth for focus and measurement.
    # The opaque waistband and cuffs are applied separately at draw and pick time.
    labels[:] = R["back"]
    front = z > 1
    put(
        front
        & (h < 159 - 0.0105 * (x - 21) ** 2 - 1.82 * g(x, 6) - 3.15 * g(x - 51, 10))
        & ((h >= 97.5) | ((x < 38) & (z > 8)) | (x < 17)),
        "chest",
    )
    put(front & (h >= 149) & (labels == R["back"]), "core")
    put((h >= 237) & ((h >= 260 - 0.013 * x * x) | (~front)), "hamstringsGlutes")
    put((h >= 260 - 0.013 * x * x) & (z > -1 - 0.22 * (x - 34)), "quadriceps")
    put(h >= 377, "calves")
    arm = (x > np.clip(71 + 0.26 * (h - 150) - 18.3, 55.8, 79)) & (h < 328)
    axis = 71 + 0.26 * (h - 150)
    put(arm, "triceps")
    put(arm & (z + 14 - 0.049 * (h - 150) - 0.04 * (x - axis) - 2.2 * g(h - 189, 14) > 0), "biceps")
    put(arm & (h >= 192.4 - 2.85 * np.sin(0.155 * (x - axis))), "forearms")
    put(
        (x > 54.8 - 3.9 * g(h - 112, 14))
        & (h < 143.6 + 0.48 * (x - 67) - 0.005 * (x - 69) ** 2 - 4.85 * g(z + 9, 7)),
        "shoulders",
    )
    put((h < 80) | (h >= 503) | (arm & (h >= 263)), "none")
    return v, f, labels


def pack(path, v, n, ao, f, labels):
    # Shared integer positions, signed unit normals, and monochrome COLOR_0.
    blob = bytearray()
    views = []
    accessors = []
    primitives = []

    def attr(a, component, kind, stride=None, **extra):
        view = dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes, target=34962 if stride else 34963)
        if stride:
            view["byteStride"] = stride
        views.append(view)
        blob.extend(a.tobytes())
        blob.extend(bytes(-len(blob) % 4))
        accessors.append(
            dict(bufferView=len(views) - 1, componentType=component, type=kind, count=len(a), **extra)
        )
        return len(accessors) - 1

    attr(np.pad(v, ((0, 0), (0, 1))), 5122, "VEC3", 8, min=v.min(0).tolist(), max=v.max(0).tolist())
    attr(np.pad(np.rint(n * 127).astype("b"), ((0, 0), (0, 1))), 5120, "VEC3", 4, normalized=True)
    attr(np.repeat(ao[:, None], 4, axis=1), 5121, "VEC3", 4, normalized=True)
    for i, name in enumerate(REGIONS):
        tris = f[labels == i]
        print(name, len(tris))
        idx = attr(tris.ravel().astype("<u2"), 5123, "SCALAR")
        primitives.append(dict(attributes=dict(POSITION=0, NORMAL=1, COLOR_0=2), indices=idx, material=i))
    ext = ["KHR_mesh_quantization"]
    doc = dict(
        asset=dict(
            version="2.0", copyright=COPYRIGHT, generator="Momentum Forma III", extras=dict(study=SOURCE)
        ),
        extensionsRequired=ext,
        extensionsUsed=ext,
        scene=0,
        scenes=[dict(nodes=[0])],
        nodes=[dict(mesh=0, translation=[0, 0.875, 0], scale=[SCALE] * 3)],
        meshes=[dict(primitives=primitives)],
        materials=[dict(name=n) for n in REGIONS],
        buffers=[dict(byteLength=len(blob))],
        bufferViews=views,
        accessors=accessors,
    )
    js = json.dumps(doc, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    data = (
        struct.pack("<4sIII4s", b"glTF", 2, 28 + len(js) + len(blob), len(js), b"JSON")
        + js
        + struct.pack("<I4s", len(blob), b"BIN\0")
        + blob
    )
    Path(path).write_bytes(data)
    print(len(data), sha256(data).hexdigest())


def main(source, out):
    v, f, n, shade = read(source)
    p, t = fast_simplification.simplify(v / UNIT, f, target_count=48800, agg=4)
    p, t, labels = regions(p * UNIT, t)
    q = np.rint((p - [0, 0.875, 0]) / SCALE)
    assert abs(q).max() <= 32767
    actual = q * SCALE + [0, 0.875, 0]
    normals, ao = transfer(actual, v, f, n, shade)
    pack(out, q.astype("<i2"), normals, ao, t, labels)


if __name__ == "__main__":
    main(*sys.argv[1:])
