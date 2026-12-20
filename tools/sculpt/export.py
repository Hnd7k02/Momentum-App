"""Bake visibility, anatomical colour fields and a wearable cloth mask into glTF."""

import json
import struct
from pathlib import Path

import numpy as np
from scipy.ndimage import maximum_filter
from scipy.sparse import coo_matrix
from shape import ARM, g, loft, ramp

OUT = Path(".artifacts/sculpt")
data = np.load(OUT / "mesh.npz")
v, f, n = (data[key] for key in data)
x, y, z = v.T
x = abs(x)
h = 536 - y
assert np.isfinite(n).all()


def visibility(samples=96):
    # Integrate a hemisphere of orthographic depth samples per vertex.
    # The result stays fixed on the sculpture, even when it turns.
    lit = np.zeros(len(v))
    for i in range(samples):
        a = 2 * np.pi * 0.618033989 * i
        b = (2 * i + 1) / samples - 1
        t = np.sqrt(1 - b * b)
        d = np.array([np.cos(a) * t, b, np.sin(a) * t])
        u = np.array([-np.sin(a), 0, np.cos(a)])
        q = np.cross(u, d)
        col, row = np.rint(v @ np.array([u, q]).T / 1.15).astype(int).T
        col -= col.min()
        row -= row.min()
        depth = v @ d
        pixels = np.full((row.max() + 1, col.max() + 1), -1e3, dtype="f")
        np.maximum.at(pixels, (row, col), depth)
        length = maximum_filter(pixels, 3)[row, col] - depth
        lit += np.maximum(n @ d, 0) * ramp(2.6, 6, length)
    ij = np.concatenate((f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]))
    link = coo_matrix((np.ones(len(ij)), ij.T), shape=(len(v), len(v))).tocsr()
    degrees = link.sum(axis=1).A1
    for i in range(6):
        lit = 0.5 * (lit + link @ lit / degrees)
    return (1 - 2.35 * lit / samples).clip(0.45, 1)


def inside(distance, width=1.35):
    return ramp(-width, width, distance)


def zones():
    # Distances are in the same units as the lofts in shape.py.
    ax, az, aw, _ = loft(ARM, h)
    lateral = x - ax
    limb = inside(x - (ax - aw) - 1.6) * inside(h - 95) * inside(266 - h)
    front = inside(z - az - 0.32 * lateral, 2)
    cap = inside(140.5 + 3.7 * np.sin((lateral + 8) * 0.17) - h) * inside(x - 53 + 0.09 * (h - 108))
    shoulder = cap * inside(h - 96) * inside(x - 50)
    biceps = limb * front * inside(197 - 4 * np.sin(lateral * 0.21) - h) * (1 - cap) * inside(h - 120)
    triceps = limb * inside(196 - h) * (1 - front) * (1 - cap) * inside(h - 120)
    forearms = limb * (1 - inside(197 - h))
    lower = 159 - 0.015 * (x - 25) ** 2 + 2 * g(x - 32, 13) - 5 * g(x, 6)
    chest = (
        inside(h - (103 - 0.146 * x)) * inside(lower - h) * inside(z - 7) * inside(54 + 0.065 * (h - 115) - x)
    )
    chest *= inside(1.0 + x - 0.7 * g(h - 140, 18), 1.25)
    core = inside(z - 6) * inside(h - 159) * inside(42 - x) * inside(245 - h)
    back = inside(-z - 7) * inside(h - 93) * inside(57 - 0.16 * (h - 120) - x) * inside(242 - h)
    thigh = inside(h - 246) * inside(376 - h) * inside(63 - x)
    anterior = inside(z + 1 + 0.22 * (x - 34), 2)
    calves = inside(h - 398) * inside(471 - h) * inside(4 - z) * inside(68 - x)
    # Grass, amber and graphite are separate from the strength data of the app.
    weights = np.stack(
        [
            chest,
            shoulder,
            biceps,
            triceps,
            forearms,
            core,
            back,
            thigh * anterior,
            thigh * (1 - anterior),
            calves,
        ],
        1,
    )
    waist = 239 - 0.0023 * x * x
    hem = 320 - 3 * g(x - 54, 22)
    cloth = inside(h - waist, 0.82) * inside(hem - h, 0.82) * inside(68 - x)
    weights *= 1 - cloth[:, None]
    weights /= np.maximum(1, weights.sum(axis=1, keepdims=True))
    return weights, cloth


def glb(path, attributes, indices):
    doc = {
        "asset": {"version": "2.0", "generator": "Momentum / independent figure study"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "Forma"}],
        "meshes": [],
        "bufferViews": [],
        "accessors": [],
        "materials": [
            {"name": "Satin", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.65}}
        ],
    }
    blob = bytearray()

    def accessor(a, role):
        a = np.ascontiguousarray(a)
        size = a.shape[1] if a.ndim == 2 else 1
        index = len(doc["accessors"])
        doc["bufferViews"].append(
            {
                "buffer": 0,
                "byteOffset": len(blob),
                "byteLength": a.nbytes,
                "target": 34963 if role == "index" else 34962,
            }
        )
        item = {
            "bufferView": index,
            "count": len(a),
            "type": "SCALAR" if size == 1 else "VEC" + str(size),
            "componentType": {"f": 5126, "B": 5121, "I": 5125, "H": 5123}[a.dtype.char],
        }
        if role == "POSITION":
            item.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        if a.dtype.char == "B":
            item["normalized"] = True
        doc["accessors"].append(item)
        blob.extend(a.tobytes())
        blob.extend(bytes(-len(blob) % 4))
        return index

    primitive = {
        "attributes": {k: accessor(arr, k) for k, arr in attributes.items()},
        "indices": accessor(indices.ravel().astype("<u2" if len(v) < 65536 else "<u4"), "index"),
        "material": 0,
    }
    doc["meshes"].append({"primitives": [primitive]})
    doc["buffers"] = [{"byteLength": len(blob)}]
    body = json.dumps(doc, separators=(",", ":")).encode()
    body += b" " * (-len(body) % 4)
    path.write_bytes(
        struct.pack("<4s4I", b"glTF", 2, 28 + len(body) + len(blob), len(body), 0x4E4F534A)
        + body
        + struct.pack("<2I", len(blob), 0x004E4942)
        + blob
    )
    print(path, len(blob))


def byte(a):
    return np.rint(np.clip(a, 0, 1) * 255).astype("B")


if __name__ == "__main__":
    # Vertex colours keep the reference palette when opened in other viewers.
    weights, cloth = zones()
    ao = visibility()
    neutral = np.array([0.78, 0.77, 0.84])
    color = np.tile(neutral, (len(v), 1))
    color += (weights[:, 0] + weights[:, 2])[:, None] * ([0.108, 0.78, 0.40] - neutral)
    color += weights[:, 1, None] * ([1, 0.545, 0.067] - neutral)
    color += (np.array([0.252, 0.246, 0.297]) - neutral) * cloth[:, None]
    color *= ao[:, None] ** 1.6
    rgba = np.column_stack([color, np.ones(len(v))])
    glb(
        OUT / "forma.glb",
        {
            "POSITION": ((v - [0, 268, 0]) * 1.75 / 536).astype("f"),
            "NORMAL": n.astype("f"),
            "COLOR_0": byte(rgba),
            "_GROUPS_A": byte(weights[:, :4]),
            "_GROUPS_B": byte(weights[:, 4:8]),
            "_SURFACE": byte(np.column_stack([weights[:, 8:], cloth, ao])),
        },
        f,
    )
