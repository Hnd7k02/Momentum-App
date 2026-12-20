"""Bake visibility, anatomical colour fields and a wearable cloth mask into glTF."""

import json
import struct
from pathlib import Path

import numpy as np
from anatomy import g, ramp
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene
from scipy.sparse import coo_matrix

OUT = Path(".artifacts/sculpt")
data = np.load(OUT / "mesh.npz")
v, f, n = (data[key] for key in data)
x, y, z = v.T
x = abs(x)
h = 536 - y
assert np.isfinite(n).all()


def visibility(v, f, n, samples=256):
    """Cosine-weighted visibility from deterministic, open hemisphere rays."""
    scene = EmbreeScene()
    TriangleMesh(scene, v.astype("f"), f.astype("i"))
    source = (v + 0.12 * n).astype("f")
    blocked = np.zeros(len(v))
    incident = np.zeros(len(v))
    for i in range(samples):
        a = i * 2.399963229728653
        b = (2 * i + 1) / samples - 1
        t = np.sqrt(1 - b * b)
        d = np.array([t * np.cos(a), b, t * np.sin(a)], "f")
        cos = n @ d
        ids = cos > 0
        origins = source[ids]
        occ = scene.run(origins, np.tile(d, (len(origins), 1)), query="OCCLUDED")
        # A studio canopy is brighter above the figure. Keep the bake
        # azimuth-independent so shadows are stable during rotation.
        intensity = cos[ids] * (1 + 0.74 * b)
        blocked[ids] += intensity * (occ != -1)
        incident[ids] += intensity
    lit = blocked / incident
    ij = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    link = coo_matrix((np.ones(len(ij)), ij.T), shape=(len(v), len(v))).tocsr()
    count = link.sum(axis=1).A1
    for _ in range(3):
        lit = 0.6 * lit + 0.4 * (link @ lit) / count
    return np.clip(1 - lit, 0.2, 1)


def inside(distance, width=1.35):
    return ramp(-width, width, distance)


def zones():
    # The same curved boundaries as in the viewer, sampled on the mesh for
    # ray picking and the default glTF colours in external applications.
    arm_axis = 71 + 0.26 * (h - 150)
    lateral = x - arm_axis
    underarm = 54.8 - 3.9 * g(h - 112, 14) + 3.45 * ramp(119, 141, h)
    clavicle = 103.1 - 0.17 * x - 0.0011 * (x - 26) ** 2 + 1.2 * g(x, 5)
    fold = (
        158.8
        - 0.0105 * (x - 21) ** 2
        - 1.82 * g(x, 6)
        - 3.15 * g(x - 51, 10)
        - 0.058 * np.maximum(0, 22 - z) ** 2
    )
    chest = inside(h - clavicle) * inside(fold - h) * inside(underarm - x) * inside(z - 1.2)
    cap = 143.6 + 0.48 * (x - 67) - 0.005 * (x - 69) ** 2 - 4.85 * g(z + 9, 7)
    shoulder = inside(cap - h) * inside(h - 92) * inside(x - underarm) * inside(x - 51 + 0.21 * (h - 96))
    front = inside(z + 14 - 0.049 * (h - 150) - 0.04 * lateral - 2.2 * g(h - 189, 14))
    elbow = 193.4 - 4.25 * np.sin(0.155 * lateral)
    upper = (
        inside(lateral + 18.3)
        * inside(h - 124)
        * inside(x - 55.8)
        * inside(elbow - h)
        * (1 - shoulder)
        * (1 - chest)
    )
    biceps = upper * front
    triceps = upper * (1 - front)
    forearms = inside(lateral + 18.3) * inside(h - elbow) * inside(267 - h)
    core = inside(z - 6) * inside(h - 159) * inside(42 - x) * inside(245 - h)
    back = inside(-z - 7) * inside(h - 93) * inside(53 - 0.135 * (h - 120) - x) * inside(242 - h)
    thigh = inside(h - 246) * inside(376 - h) * inside(63 - x)
    anterior = inside(z + 1 + 0.22 * (x - 34), 2)
    calves = inside(h - 398) * inside(471 - h) * inside(0 - z) * inside(68 - x)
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
    waist = 236.2 - 0.00335 * x * x
    hem = 320 - 3 * g(x - 54, 22)
    cloth = inside(h - waist, 0.82) * inside(hem - h, 0.82) * inside(68 - x)
    weights *= 1 - cloth[:, None]
    weights /= np.maximum(1, weights.sum(axis=1, keepdims=True))
    return weights, cloth


def glb(path, attributes, indices):
    doc = {
        "asset": {
            "version": "2.0",
            "generator": "Momentum / independent figure study III",
            "copyright": "Anatomical base: MakeHuman / MPFB2, CC0 1.0",
        },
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
    ao = visibility(v, f, n)
    neutral = np.array([0.635, 0.645, 0.684])
    color = np.tile(neutral, (len(v), 1))
    color += (weights[:, 0] + weights[:, 2])[:, None] * ([0.156, 0.79, 0.362] - neutral)
    color += weights[:, 1, None] * ([1, 0.588, 0.031] - neutral)
    color += (np.array([0.258, 0.259, 0.31]) - neutral) * cloth[:, None]
    color *= ao[:, None] ** 1.1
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
