"""Original, bilaterally symmetric sculpture. Coordinates in 536ths of height.
x goes right from the sternum, h down from the crown and z towards the viewer.
Each section gives height, axis x/z, transverse radius and sagittal radius.
"""

import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def g(x, r):
    return np.exp(-np.square(x / r))


def merge(a, b, k):
    return np.minimum(a, b) - 0.25 / k * np.square(np.maximum(0, k - np.abs(a - b)))


def loft(rows, h):
    rows = np.array(rows)
    return PchipInterpolator(rows[:, 0], rows[:, 1:])(h.clip(rows[0, 0], rows[-1, 0])).astype("f").T


def ellipse(x, h, z, cx, ch, cz, rx, rh, rz):
    return (np.sqrt(((x - cx) / rx) ** 2 + ((h - ch) / rh) ** 2 + ((z - cz) / rz) ** 2) - 1) * min(rx, rh, rz)


SKULL = [
    (0, 0, -2, 0.1, 0.2),
    (2, 0, -2, 9, 11),
    (6, 0, -2, 15.8, 18.2),
    (11, 0, -1, 20.2, 22.5),
    (20, 0, -1, 23.5, 26),
    (30, 0, 0.5, 24.3, 27.5),
    (40, 0, 1.5, 23.6, 25.5),
    (49, 0, 3, 22.2, 22.6),
    (57, 0, 6, 20.7, 17.6),
    (62, 0, 10, 18.6, 13.3),
    (67, 0, 15.4, 13.5, 7.8),
    (70, 0, 18, 8.8, 4.85),
    (71.4, 0, 18, 0.2, 0.2),
]
TRUNK = [
    (43, 0, -7, 12, 11),
    (56, 0, -5, 17, 14),
    (68, 0, -4, 17.8, 17),
    (78, 0, -4, 18.3, 17.9),
    (84, 0, -4, 24, 20.6),
    (90, 0, -4, 40, 25.8),
    (96, 0, -4, 57, 29),
    (107, 0, -3, 60, 33.6),
    (123, 0, -3, 58.8, 36.8),
    (139, 0, -2, 56.7, 37.1),
    (153, 0, -1, 54.4, 36.4),
    (164, 0, -1, 53, 34.9),
    (180, 0, -0.3, 47, 33.5),
    (196, 0, 1, 43, 31.5),
    (209, 0, 2, 42.1, 31.5),
    (222, 0, 2.4, 43.5, 32),
    (238, 0, 2, 47, 33),
    (253, 0, -1.5, 50, 35),
    (267, 0, -4, 50, 35),
    (277, 0, -4, 46, 31),
    (282, 0, -5, 37, 26),
    (287, 0, -4, 22, 19),
    (290, 0, -2, 10, 10),
    (292, 0, -2, 1, 1),
]
ARM = [
    (95, 59, -1, 1, 2),
    (99, 61, -0.6, 8, 11),
    (105, 64, -0.5, 14, 16),
    (116, 67, -1, 18.5, 21),
    (127, 68, -1, 19.1, 22.8),
    (140, 69, -2, 16.1, 19.6),
    (148, 71, -3, 15.5, 18.6),
    (163, 74, -4, 16.3, 20.2),
    (176, 78, -5, 15.2, 18.9),
    (188, 82, -6, 12.9, 15.2),
    (198, 85, -7, 11.4, 13),
    (203, 86, -6, 11.7, 13.2),
    (213, 89, -3, 12.8, 14.8),
    (221, 92, -0.6, 13, 14.8),
    (231, 96, 2, 12, 13.2),
    (244, 101, 5, 9, 11),
    (259, 105, 8, 6.9, 9.1),
    (267, 106.6, 9, 6.1, 9.4),
    (275, 108, 10, 6.8, 10.8),
    (285, 109, 11, 6.8, 12),
    (292, 109.5, 11, 5.9, 11.7),
    (296, 109.5, 11, 4.5, 10),
    (300, 110, 11, 0.2, 0.2),
]
LEG = [
    (238, 24, -5, 12, 15),
    (248, 24, -5, 23, 28),
    (264, 25, -4, 28, 35),
    (277, 26, -3, 30, 35),
    (293, 29, -1, 30, 33),
    (306, 31.2, 0.5, 28.9, 31.5),
    (320, 32, 1.5, 27.5, 29.7),
    (337, 34, 2, 25, 26.5),
    (354, 36, 3.4, 21.8, 22.2),
    (367, 38, 4.8, 18, 18.9),
    (379, 39, 5, 15.9, 16.8),
    (385, 39.6, 5, 16.3, 16.5),
    (395, 40.8, 3.1, 15.4, 15.4),
    (405, 42, -0.1, 16, 17),
    (421, 43.2, -4.6, 17.9, 20.6),
    (432, 44, -6, 17.7, 19.9),
    (447, 45, -6.8, 14.9, 16.7),
    (468, 46.4, -6.5, 10, 12.8),
    (487, 47, -6, 8.1, 11),
    (496, 47, -5, 8.6, 11.4),
    (502, 47, -4, 8.9, 11.9),
    (510, 47, -4, 8, 11),
    (517, 47, -4, 4, 6),
    (519, 47, -4, 0.1, 0.2),
]


def sample(step):
    # Only evaluate a half volume, and only near the bounds of each part.
    axis = lambda a, b: np.arange(a, b, step, dtype="f")
    xs, hs, zs = axis(0, 131), axis(-4, 543), axis(-61, 73)
    field = np.full((len(xs), len(hs), len(zs)), 64, dtype="f")

    def layer(bounds, k, fn):
        a, b, c, d, e, f = bounds
        i, j, m = [slice(*np.searchsorted(v, [lo, hi])) for v, lo, hi in [(xs, a, b), (hs, c, d), (zs, e, f)]]
        x, h, z = xs[i, None, None], hs[None, j, None], zs[None, None, m]
        old = field[i, j, m]
        old[:] = merge(old, fn(x, h, z), k)

    def section(rows, x, h, z, power=2, detail=None):
        cx, cz, w, r = loft(rows, h.ravel())[:, None, :, None]
        dx = x - cx
        if detail:
            front, back = detail(x, h, dx)
            cz = cz + 0.5 * (front - back)
            r = r + 0.5 * (front + back)
        u, v = abs(dx / w), abs((z - cz) / r)
        radial = (
            np.sqrt(u * u + v * v)
            if np.isscalar(power) and power == 2
            else (u**power + v**power) ** (1 / power)
        )
        return np.maximum((radial - 1) * np.minimum(w, r), np.maximum(rows[0][0] - h, h - rows[-1][0]))

    def head(x, h, z):
        # Round crown, soft planes at the temples and a tapered, blank jaw.
        p = 2 + 0.22 * ramp(20, 49, h)
        return section(SKULL, x, h, z, p)

    layer((0, 68, 42, 296, -51, 50), 3, lambda x, h, z: section(TRUNK, x, h, z, 2.2, torso))
    layer((0, 34, -3, 78, -34, 34), 4, head)

    def ear(x, h, z):
        t = x - 22.8 - 0.135 * (45 - h)
        outer = ellipse(t, h, z, 0, 40, -0.5, 4.3, 8.35, 5.9)
        hollow = ellipse(t, h, z, 3.5, 39, 0, 3.7, 5.6, 4.1)
        fold = ellipse(t, h, z, 2.2, 41, 1.3, 1.65, 4.2, 1.55)
        return merge(-merge(-outer, hollow, 1.25), fold, 0.85)

    layer((17, 32, 29, 53, -12, 9), 1.5, ear)
    layer((38, 127, 93, 304, -34, 37), 6, lambda x, h, z: section(ARM, x, h, z, 2, arm))
    layer((0, 68, 235, 523, -49, 45), 8, lambda x, h, z: section(LEG, x, h, z, 2, leg))
    hands(layer)
    feet(layer)
    return np.concatenate((field[:0:-1], field)), np.array([-xs[-1], hs[0], zs[0]])


def torso(x, h, dx):
    # Profile displacements applied before extracting the surface, in model units.
    # Sternocleidomastoid, clavicle and its shallow hollow.
    clavicle = 100 - 0.148 * x + 0.0015 * (x - 28) ** 2
    front = (
        2.6 * g(x - (16 - 0.36 * (h - 62)), 3.3) * g(h - 78, 16)
        - 1.75 * g(x, 5) * g(h - 99, 4)
        + 2.2 * g(h - clavicle, 2.8) * g(x - 26, 25)
        - 1.15 * g(h - clavicle + 5, 3.1) * g(x - 28, 16)
    )
    # Broad pec, rolled under its lower margin and separated at the sternum.
    lower = 158 - 0.010 * (x - 24) ** 2
    front += (
        (5.3 + 3.55 * g(h - 134, 19))
        * np.exp(-(abs((x - 26) / 32) ** 2.65))
        * ramp(95, 124, h)
        * ramp(lower + 4, lower - 8, h)
        * ramp(59, 47, x)
    )
    front -= 2.65 * g(x, 3.25) * g(h - 137, 20)
    front -= 1.5 * g(h - lower, 3) * g(x - 23, 23)
    # Rectus abdominis, obliques, linea alba, navel, iliac crest.
    for level, span, lift in [(167.7, 7.4, 3.65), (184, 7.8, 4.2), (202.3, 8.9, 3.8), (225, 13.6, 2.3)]:
        d = h - level - 0.011 * (x - 9) ** 2 + 0.16 * (x - 6)
        front += lift * np.exp(-(abs((x - 10.6) / 10.5) ** 2.6) - abs(d / span) ** 2.35)
    front -= 0.38 * g(x, 2.3) * g(h - 181, 29)
    front -= 1.9 * g(x, 1.65) * g(h - 216.5, 1.45)
    front += 2.7 * g(x - (34 - 0.25 * (h - 183)), 6.4) * g(h - 188, 23)
    front -= 1.05 * g(x - 22, 3.2) * g(h - 188, 25)
    for v in [157, 166, 175]:
        front += 1.5 * g(h - v + 0.7 * (x - 38), 3.84) * g(x - 38, 9)
    front -= 1.1 * g(h - (242 - 0.64 * x), 2.65) * g(x - 31, 11)
    # Trapezius, infraspinatus, lats and paired spinal columns.
    back = 3 * g(x - 10, 9) * g(h - 120, 41) + 4.2 * g(x - 35, 15) * g(h - 123, 16)
    back += 5 * g(x - (46 - 0.34 * (h - 142)), 11) * g(h - 150, 27)
    back += 1.9 * g(h - 146 + 0.43 * (x - 34), 7) * g(x - 36, 12) - 1.45 * g(
        h - 137 + 0.42 * (x - 34), 3.9
    ) * g(x - 34, 12)
    back -= 1.65 * g(h - 127 + 1.28 * (x - 21), 4.6) * g(x - 21, 18)
    back += 2.8 * g(h - 106 + 1.28 * (x - 21), 8.4) * g(x - 21, 17)
    back += 2.8 * g(x - 10, 7) * g(h - 193, 36) - 2.4 * g(x, 3.2) * g(h - 149, 64)
    back -= 1.45 * g(x - 21, 4) * g(h - 216, 7)
    back -= 3.6 * g(x, 4.2) * g(h - 264, 23)
    return front, back


def arm(x, h, dx):
    # The cap rolls from the clavicle around to the triceps.
    front = 3.5 * g(dx + 1, 13) * g(h - 122, 14) - 1.5 * g(h - 144 + 0.45 * dx, 4.8) * g(dx, 11)
    front += 4.2 * g(dx + 2, 10.3) * g(h - 169, 16.5) - 1.55 * g(dx, 9) * g(h - 198, 3.5)
    front += 2.5 * g(dx - 4 + 0.16 * (h - 218), 5) * g(h - 219, 19)
    back = (
        3.5 * g(dx - 1, 11) * g(h - 157, 22)
        + 1.9 * g(dx, 10) * g(h - 123, 12)
        + 1.7 * g(dx, 6) * g(h - 201, 4)
    )
    return front, back


def leg(x, h, dx):
    front = 4.8 * g(dx - 10 + 0.18 * (h - 332), 10) * g(h - 332, 30)
    front -= 1.6 * g(dx - 3 + 0.18 * (h - 332), 3.8) * g(h - 341, 19)
    front += 4.25 * g(dx + 9, 6.5) * g(h - 360, 13) + 4 * g(dx - 0.4, 7) * g(h - 383, 8.8)
    front += 2.5 * g(dx - 11, 5.9) * g(h - 352, 15) - 1.6 * g(dx - 9, 3.9) * g(h - 383, 8)
    front -= 1.1 * g(dx + 8, 3.9) * g(h - 382, 10)
    front -= 1.85 * g(dx, 10) * g(h - 373, 4.5)
    front += 2.35 * g(dx - 4, 4.2) * g(h - 427, 31)
    back = (
        2 * g(dx + 5, 10) * g(h - 340, 29)
        + 6.2 * g(dx + 2, 21) * g(h - 264, 27)
        - 1.6 * g(dx, 10) * g(h - 386, 5)
    )
    back += 2.85 * g(dx + 5, 8) * g(h - 419, 19)
    return front, back


def hands(layer):
    # Thumb wraps forward. Each finger has its own root, joint and rounded tip.
    def digit(rows, width):
        def distance(x, h, z):
            a, b = loft(rows, h.ravel())[:, None, :, None]
            radius = width * (1 - 0.21 * ramp(rows[0][0], rows[-1][0], h))
            end = np.maximum(0, np.maximum(rows[0][0] - h, h - rows[-1][0]))
            return np.sqrt((x - a) ** 2 + (z - b) ** 2 + end**2) - radius

        layer((88, 122, 269, 326, -10, 33), 1.1, distance)

    digit([(277, 104, 15), (285, 102, 21), (292, 100, 23), (298, 98, 22), (302, 97.8, 21)], 3.45)
    for i, (base, length) in enumerate([(19.1, 19), (13.7, 22), (8.2, 20), (2.9, 16)]):
        digit(
            [
                (289, 108.1 + 0.72 * i, base),
                (297, 109 + 0.9 * i, base + 0.94 - 0.64 * i),
                (295 + 0.58 * length, 108 + 0.8 * i, base + 1.7 - 1.19 * i),
                (295 + length, 99.5 + 0.65 * i, base + 2.2 - 1.55 * i),
            ],
            3.08 - 0.095 * i,
        )


def feet(layer):
    # A raised arch over the sole and a slight outward turn.
    def foot(x, h, z):
        dx = x - 47 - 0.20 * (z + 5)
        block = ellipse(dx, h, z, 0, 517.6, -5, 10.9, 14.2, 15.2)
        block = merge(block, ellipse(dx, h, z, 0, 525, 11, 11.5, 9.2, 24), 5)
        block = merge(block, ellipse(dx, h, z, 0, 519, 7, 9, 12, 14), 4)
        block = merge(block, ellipse(dx, h, z, 0, 529, 29, 13.8, 7.15, 11), 3)
        ankle = ellipse(abs(x - 47), h, z, 7.8, 497, -4, 2.15, 4.1, 3.7)
        return merge(block, ankle, 2)

    layer((30, 72, 487, 542, -29, 48), 4, foot)
    for i, (dx, length, width) in enumerate(
        [(-9, 12, 4), (-2.4, 11, 2.9), (3, 10, 2.7), (7.8, 8, 2.5), (12.1, 6, 2.2)]
    ):
        layer(
            (32, 78, 520, 541, 22, 54),
            0.9,
            lambda x, h, z, dx=dx, i=i, length=length, width=width: ellipse(
                x, h, z, 55 + dx, 531, 33, width, 5.2 - 0.18 * i, length
            ),
        )


def build(step=0.57):
    import fast_simplification
    from scipy.sparse import coo_matrix

    volume, offset = sample(step)
    verts, faces, *_ = marching_cubes(volume, 0, allow_degenerate=False)
    del volume
    verts = verts * step + offset
    # Symmetric fairing takes away voxel facets before reducing the triangle count.
    ij = np.concatenate((faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]))
    links = coo_matrix((np.ones(len(ij), dtype="f"), ij.T), shape=(len(verts),) * 2).tocsr()
    total = links.sum(axis=1).A
    for _ in range(8):
        verts += 0.62 * ((links @ verts) / total - verts)
    del links
    verts, faces = fast_simplification.simplify(verts, faces, target_count=128000, agg=4)
    verts[:, 1] = 536 - verts[:, 1]
    # Winding and smooth area-weighted normals in the exported y-up system.
    a, b, c = verts[faces].transpose(1, 0, 2)
    n = np.cross(b - a, c - a)
    if (a * n).sum() < 0:
        faces = faces[:, ::-1].copy()
        n = -n
    normals = np.zeros_like(verts)
    for i in range(3):
        np.add.at(normals, faces[:, i], n)
    normals /= np.linalg.norm(normals, axis=1)[:, None]
    print(len(verts), "points", len(faces), "triangles", flush=True)
    return verts, faces, normals


if __name__ == "__main__":
    import sys

    np.savez(".artifacts/sculpt/mesh.npz", *build(float(sys.argv[1]) if len(sys.argv) > 1 else 0.57))
