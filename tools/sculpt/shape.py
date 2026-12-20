"""Athletic study, modelled in 536ths of standing height. +Z faces forward.
The modelling coordinates use depth below the crown (h), the export uses Y up.
"""

import sys
from pathlib import Path

import numpy as np
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import binary_closing, gaussian_filter
from skimage.measure import marching_cubes

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "body"))
import bodylib as B
from anatomy import g, ramp, sculpt


def curve(t, *pairs):
    xp, yp = np.array(pairs).T
    return PchipInterpolator(xp, yp)(t.clip(xp[0], xp[-1]))


def template():
    """Pose the original MPFB2 CC0 cage. No application assets are used."""
    base = B.Base(B.DATA)
    macro = {"weight": 0.39, "muscle": 1.0, "proportions": 1.0}
    local = {
        s: 0.55
        for s in [
            "arms/l-lowerarm-muscle-incr",
            "arms/r-lowerarm-muscle-incr",
            "arms/measure-lowerarm-length-decr",
        ]
    }
    v, _ = B.shape(base, macro, local)
    detail = B.muscle_detail(base, macro, local, iterations=12, soften=2)
    v += 0.045 * np.tanh(detail * 2.3 / 0.045)
    pose = B.pose(
        base,
        v,
        arm=16.4,
        armfwd=-2.1,
        elbow=9,
        palm=6,
        wrist=0,
        fingers=20,
        spread=1.12,
        thumb=25,
        clavicle=3,
        leg=3.8,
        shin=1.8,
        toes=10,
    )
    body = B.body_only(base, pose.skin(), height=536)
    labels = np.ones(len(body.quads), dtype=int)
    v, f, *_ = B.subdivide(body.P, body.quads, labels, labels > 0)
    side, y, z = v.T
    x = abs(side)
    h = 536 - y
    # Lengthen the torso without moving the patella or sole out of register.
    h = curve(
        h,
        (0, 0),
        (68, 71),
        (95, 101),
        (135, 141),
        (187, 194),
        (216, 219),
        (270, 284),
        (308, 315),
        (376, 382),
        (423, 423),
        (500, 499),
        (536, 536),
    )
    arm = ramp(49, 60, x) * ramp(355, 324, h)
    z = z - 6.5 - 4 * g(h - 72, 40) - 2 * g(h - 207, 37)
    z += arm * (-3 * g(h - 183, 70) + 1.2)
    z -= 6 * g(h - 485, 78)
    # Rib basket, pelvic crest and upper trapezius.
    spine = (1 - arm) * ramp(291, 253, h)
    x = x * (1 + spine * (0.075 * g(h - 176, 24) - 0.046 * g(h - 222, 20) - 0.045 * g(h - 86, 14)))
    z += spine * (1.7 * g(h - 139, 32) - 2.2 * g(h - 211, 32))
    # A slightly opened elbow, taper at wrist and relaxed grip.
    axis = curve(h, (100, 61), (126, 67), (160, 74), (197, 85), (216, 91), (230, 94), (258, 105), (306, 104))
    x += arm * (
        (x - axis) * (0.07 * g(h - 163, 27) + 0.17 * g(h - 265, 16) - 0.11 * g(h - 205, 16))
        + 0.6 * g(h - 295, 43)
        - 2.7 * g(h - 220, 24)
    )
    z += arm * ((z + 3) * (0.16 * g(h - 164, 29) + 0.11 * g(h - 124, 17)) - 0.11 * (z - 14) * g(h - 219, 21))
    # Shift the weight onto the inside of the foot.
    x += (-3.9 * g(h - 395, 76) - 1.7 * g(h - 491, 65)) * ramp(327, 383, h)
    return np.column_stack([x * np.sign(side), h, z]).astype("f"), f.astype("i")


def sample(step):
    """Integrate oriented intersections along Z, with fractional end voxels.
    Signed counts retain overlapping surfaces at the shoulder and groin.
    """
    v, f = template()
    scene = EmbreeScene()
    TriangleMesh(scene, v, f)
    xs, hs, zs = (np.arange(a, b, step, dtype="f") for a, b in [(0, 132), (-4, 542), (-53, 76)])
    field = np.zeros((len(xs) * len(hs), len(zs)), dtype="f")
    ii = np.arange(len(field))
    at = np.column_stack(
        [xs[ii // len(hs)] + 0.0001, hs[ii % len(hs)] + 0.0001, np.full(len(ii), zs[0], dtype="f")]
    )
    while len(ii):
        ray = np.zeros_like(at)
        ray[:, 2] = 1
        hits = scene.run(at, ray, output=1)
        ok = hits["primID"] >= 0
        ii = ii[ok]
        at = at[ok]
        at[:, 2] += hits["tfar"][ok]
        depth = (at[:, 2] - zs[0]) / step
        j = depth.astype(int)
        winding = np.sign(hits["Ng"][ok, 2])
        field[ii, j] += winding * (1 + j - depth)
        field[ii, j + 1] += winding * (depth - j)
        at[:, 2] += 0.001
    field = np.cumsum(field, axis=1, out=field).reshape((len(xs), len(hs), len(zs)))
    np.clip(field, 0, 1, out=field)
    # Remove the template's face. Keep the neck root and construct the ears with the new head.
    x, h, z = xs[:, None, None], hs[None, :, None], zs[None, None, :]
    head = field[: int(33 / step), : int(109 / step)]
    xx, hh = x[: len(head)], h[:, : head.shape[1]]
    keep = (hh >= 46) & (z < 5 + 0.185 * (hh - 46)) | (hh >= 86)
    head *= keep
    # Join the jaw to an uninterrupted throat rather than inheriting a
    # section of the base head. Run the tendon into the collar.
    width = 17.2 + 1.4 * g(hh - 55, 9) + 5.45 * ramp(71, 93, hh)
    neck = (
        np.sqrt((xx / width) ** 2 + ((z + 1.6 + 3.4 * ramp(61, 104, hh) - 1.1 * g(hh - 72, 9)) / 18.8) ** 2)
        - 1
    ) * 17.7
    neck = np.maximum(neck, np.maximum(44 - hh, hh - 103))
    head[:] = np.maximum(head, np.maximum(skull(xx, hh, z, step), ramp(step, -step, neck)))
    # Acromion merges into a full deltoid over the shoulder joint. The
    # surface descends towards the outside of the arm, away from the axilla.
    part = field[int(38 / step) : int(96 / step), int(91 / step) : int(164 / step)]
    u = x[int(38 / step) : int(96 / step)]
    d = h[:, int(91 / step) : int(164 / step)]
    cap = (
        ((u - 65.75 - 0.194 * (d - 121)) / 19.55) ** 2
        + ((d - 122 + 0.045 * z) / 24.3) ** 2
        + ((z + 2.15) / 23.15) ** 2
    )
    part[:] = np.maximum(part, ramp(1.05, 0.95, cap))
    # Close the shorts over the groin; fabric bridges the hip crease.
    part = field[: int(35 / step), int(242 / step) : int(298 / step)]
    u = x[: len(part)]
    d = h[:, int(242 / step) : int(298 / step)]
    panel = (u / 28) ** 2 + ((d - 263) / 22.7) ** 2 + ((z - 1) / 20.5) ** 2
    part[:] = np.maximum(part, ramp(1.05, 0.95, panel))
    tips = field[int(25 / step) : int(90 / step), int(523 / step) :, int(69 / step) :]
    tips[:] = np.maximum(tips, binary_closing(tips > 0.5, iterations=int(1.6 / step)))
    gaussian_filter(field, 0.66 / step, output=field)
    return np.concatenate((field[:0:-1], field)), np.array([-xs[-1], hs[0], zs[0]])


def skull(x, h, z, step):
    # A continuous domed brow and subtly squared chin, angled back towards the ear.
    # Taper the temples and bring the jaw forward, then cut the lower face
    # with a bevel running from behind the ear to the tip of the chin.
    jaw = ramp(32, 71, h)
    a = 25.1 - 5.85 * jaw
    mid = 5.6 + 2.28 * jaw
    p = 2.06 + 0.51 * jaw
    root = np.maximum(0.001, 1 - (np.minimum(h - 28.2, 0) / 28.2) ** 2) ** 0.5
    radius = np.maximum(0.001, root)
    face = (((x / a) ** p + (abs(z - mid) / (28.4 - 5.4 * jaw)) ** p) ** (1 / p) - radius) * 23
    base = h - 70.5 + 0.25 * (28 - z) + 0.010 * x * x
    chin = np.maximum(face, base) + np.maximum(0, 8.7 - abs(face - base)) ** 2 / 34.8
    rear = (np.sqrt((x / 24.45) ** 2 + ((h - 31) / 27.2) ** 2 + ((z - 4.2) / 29.35) ** 2) - 1) * 23
    blend = np.minimum(chin, rear) - np.maximum(0, 4 - abs(chin - rear)) ** 2 / 16
    # The helix tilts away from the skull, enclosing a recessed concha.
    u = x - 24.5 + 0.184 * (h - 40) + 0.235 * (z - 8)
    t = h - 39.2 - 0.36 * (z - 8)
    # An elongated helix and a lower lobe, with a small inner antihelix.
    outer = (np.sqrt((u / 4.65) ** 2 + (t / 8.5) ** 2 + ((z - 8) / 6.55) ** 2) - 1) * 4.65
    hollow = (np.sqrt(((u - 3.95) / 5.2) ** 2 + ((t + 0.78) / 5.7) ** 2 + ((z - 8) / 4.05) ** 2) - 1) * 4
    ear = np.maximum(-hollow, outer)
    inner = (
        np.sqrt(((u - 1.85) / 1.58) ** 2 + ((t + 0.76) / 3.8) ** 2 + ((z - 6.35 - 0.22 * t) / 1.7) ** 2) - 1
    ) * 1.65
    tragus = (
        np.sqrt(((u - 2.45) / 1.62) ** 2 + ((t - 1.05) / 1.82) ** 2 + ((z - 11.1) / 2.35) ** 2) - 1
    ) * 1.8
    ear = np.minimum(ear, np.minimum(inner, tragus))
    return ramp(step, -step, np.maximum(-h, np.minimum(blend, ear)))


def build(step=0.52):
    import fast_simplification
    from scipy.sparse import coo_matrix

    volume, offset = sample(step)
    verts, faces, *_ = marching_cubes(volume, 0.5, allow_degenerate=False)
    del volume
    verts = verts * step + offset
    # Symmetric fairing takes away voxel facets before reducing the triangle count.
    ij = np.concatenate((faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]))
    links = coo_matrix((np.ones(len(ij), dtype="f"), ij.T), shape=(len(verts),) * 2).tocsr()
    total = links.sum(axis=1).A
    for _ in range(5):
        verts += 0.62 * ((links @ verts) / total - verts)
    del links
    verts, faces = fast_simplification.simplify(verts, faces, target_count=128000, agg=4)
    verts[:, 1] = 536 - verts[:, 1]
    # Winding and smooth area-weighted normals in the exported y-up system.
    a, b, c = verts[faces].transpose(1, 0, 2)
    n = np.cross(b - a, c - a)
    if (a * n).sum() < 0:
        faces = faces[:, ::-1].copy()
    return sculpt(verts, faces)


if __name__ == "__main__":
    np.savez(".artifacts/sculpt/mesh.npz", *build(float(sys.argv[1]) if len(sys.argv) > 1 else 0.52))
