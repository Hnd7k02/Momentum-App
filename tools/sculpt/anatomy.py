"""Sculpt the major forms on the unified surface before baking visibility."""

import fast_simplification
import numpy as np
from scipy.sparse import coo_matrix


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def g(x, r):
    return np.exp(-np.square(x / r))


def relax(v, f, mask, count):
    # Inverse edge length prevents uneven tessellation from pulling sharp details.
    ij = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    d = np.linalg.norm(v[ij[:, 0]] - v[ij[:, 1]], axis=1)
    A = coo_matrix((1 / np.maximum(0.05, d), ij.T), shape=(len(v),) * 2).tocsr()
    total = A.sum(axis=1).A
    v = v.copy()
    for i in range(count):
        v += mask[:, None] * (A @ v / total - v)
    return v


def normals_of(v, f):
    a, b, c = v[f].transpose(1, 0, 2)
    cross = np.cross(b - a, c - a)
    area = np.linalg.norm(cross, axis=1)
    unit = cross / area[:, None]
    normals = np.zeros_like(v)
    for i in range(3):
        dot = np.einsum("ij,ij->i", b - a, c - a)
        np.add.at(normals, f[:, i], unit * np.arctan2(area, dot)[:, None])
        a, b, c = b, c, a
    return normals / np.linalg.norm(normals, axis=1, keepdims=True)


def subdivide(v, f):
    edges = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    links, mid = np.unique(np.sort(edges, axis=1), axis=0, return_inverse=True)
    a, b, c = f.T
    ab, bc, ca = (mid.ravel() + len(v)).reshape(3, -1)
    f = np.hstack([[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]).T.copy()
    v = np.vstack((v, v[links].mean(1)))
    v = relax(v, f, np.full(len(v), 0.45), 3)
    return v, f


def sculpt(v, f):
    x, y, z = v.T
    x = abs(x)
    h = 536 - y
    # Calm the small bumps in the cage. Leave fingertips, ears and ankles alone.
    smooth = ramp(74, 100, h) * ramp(350, 320, h) * ramp(70, 46, x)
    amount = (
        0.05
        + 0.54 * smooth
        + 0.45 * g(h - 67, 10)
        + 0.26 * g(h - 132, 31) * g(x - 68, 16)
        + 0.08 * g(h - 386, 17)
    )
    v = relax(v, f, amount, 15)
    v, f = subdivide(v, f)
    side, y, z = v.T
    x = abs(side)
    h = 536 - y
    nx, _ny, nz = normals_of(v, f).T
    nx *= np.sign(side)
    front = ramp(-0.1, 0.55, nz)
    back = ramp(0.06, -0.63, nz)
    dx, dz = torso(x, h, z, nx, front, back)
    arms(x, h, nx, nz, front, back, dx, dz)
    legs(x, h, nx, front, back, dx, dz)
    shorts(x, h, nx, nz, front, back, dx, dz)
    jaw(x, h, front, dx, dz)
    # Avoid folding one side of the axillary crease across the other.
    free = 1 - ramp(43, 52, x) * ramp(68, 58, x) * ramp(111, 133, h) * ramp(166, 149, h)
    dx *= free
    dz *= free
    v[:, 0] += dx * np.sign(side)
    v[:, 2] += dz
    v = relax(v, f, np.full(len(x), 0.21), 2)
    v, f = fast_simplification.simplify(v, f, target_count=128000, agg=4)
    normals = normals_of(v, f)
    normals = relax(normals, f, np.full(len(v), 0.45), 2)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    return v, f, normals


def torso(x, h, z, nx, front, back):
    trunk = ramp(58, 46, x) * ramp(82, 97, h) * ramp(250, 232, h)
    # Spinal groove, paired scapulae and latissimus masses. No engraved lines.
    rear = 1.6 * g(x - 30, 18) * g(h - 133, 21) + 3.2 * g(x - 31, 15) * g(h - 163, 31)
    rear += 1.6 * g(x - 9, 10) * g(h - 181, 37) - 1.55 * g(x, 4.5) * g(h - 153, 52)
    rear -= 1.1 * g(h - 221, 7) * g(x - 12, 6)
    dz = -rear * back * trunk
    dx = nx * (1.5 * g(h - 171, 24) * g(x - 50, 9) - 2.4 * g(h - 208, 22) * g(x - 43, 13))
    # The neck is narrower at mid-height than at its root. Carry its front
    # planes down to the sternal notch, with a raised clavicle either side.
    dx += 0.18 * g(h - 78, 14) * ramp(5, 15, x)
    neck = g(x - (14.5 - 0.38 * (h - 67)), 3.1) * g(h - 82, 19)
    ridge = 101.5 - 0.18 * x + 0.0017 * (x - 29) ** 2
    collar = 1.85 * g(h - ridge, 2.85) * g(x - 25, 24) - 1.15 * g(h - ridge + 4, 3.3) * g(x - 27, 17)
    dz += front * (2.0 * neck + collar - 1.65 * g(x, 5) * g(h - 101, 4))
    # Lay the upper-body forms over a continuous rib cage. Blend this
    # surface out at the flanks, leaving the underlying anatomy at the sides.
    cage = 31.4 + 1.15 * g(h - 161, 32) - 1.45 * g(h - 212, 26) - 0.0069 * x**2
    cage += 3.2 * g(x - 35, 15) * g(h - 146, 26) + 1.05 * g(x - 22, 16) * g(h - 222, 25)
    cage -= 14 * ramp(133, 93, h)
    fold = 158.9 - 0.009 * (x - 22) ** 2 - 2.25 * g(x, 6)
    # Convex upper chest tapers into the collar and tucks into a short fold.
    pec = np.exp(-(np.abs((x - 24) / 29) ** 2.75))
    chest = (7.5 + 2.35 * g(h - 132, 16)) * pec * ramp(95, 127, h) * ramp(fold + 2, fold - 16, h)
    chest -= 1.42 * g(x, 3.45) * g(h - 140, 18)
    chest -= 1.05 * g(h - fold, 2.55) * g(x - 24, 19)
    chest -= 1.25 * g(x - 50.8 + 0.08 * (h - 122), 4.1) * g(h - 121, 14)
    chest += 0.52 * g(x - 29, 2.1) * g(h - 143, 2.1)
    # Block planes of the rectus abdominis and the oblique costal ridges.
    core = 1.15 * g(h - 186, 31) * g(x - 12, 22)
    for level, height, lift in [(165, 7.45, 3.1), (182, 8.1, 3.8), (201, 9.0, 3.65), (226, 13, 1.8)]:
        d = h - level + 0.105 * (x - 11) - 0.004 * (x - 11) ** 2
        core += lift * np.exp(-(abs((x - 10.6) / 11.1) ** 2.65) - abs(d / height) ** 2.8)
    core -= 0.6 * g(x, 2.15) * g(h - 182, 30) + 3.45 * g(x, 1.85) * g(h - 216, 1.7)
    core += 4.0 * g(x - 32 + 0.29 * (h - 184), 7) * g(h - 188, 24)
    core += 1.95 * g(x - 34, 11) * g(h - 221 + 0.57 * (x - 33), 4)
    for rib in [156, 165, 174]:
        core += 1.9 * g(h - rib + 0.75 * (x - 39), 3.8) * g(x - 40, 10)
    patch = ramp(3, 17, z) * ramp(53, 39, x) * ramp(99, 117, h) * ramp(244, 228, h)
    dz += patch * (cage + chest + core - z)
    dz += front * 1.3 * g(h - 107, 10) * g(x - 39, 13)
    dz -= front * 1.25 * g(h - 138, 12) * g(x - 53, 5)
    return dx, dz


def arms(x, h, nx, nz, front, back, dx, dz):
    # The deltoid caps the joint above the two heads of the biceps.
    shoulder = ramp(47, 61, x) * g(h - 126, 19)
    dx += shoulder * (nx + 0.7)
    dz += shoulder * (1.55 * nz + 1.6)
    lateral = x - (74 + 0.28 * (h - 150))
    arm = ramp(-19, -12, lateral) * ramp(129, 149, h) * ramp(198, 181, h)
    dz += arm * (5.2 * g(lateral + 1, 12) * front - 2.1 * g(lateral - 3, 10) * back)
    dx += arm * nx * 0.95 * g(h - 165, 19)
    dx += 1.25 * g(h - 215, 15) * g(x - 92, 19) * nx
    dz += 2.8 * g(h - 220, 24) * g(x - 94, 13) * nz
    # Bring the elbow just inside the widest point of the upper arm.
    dx -= 0.85 * g(x - 89, 23) * g(h - 199, 14)
    # Tilt the clavicle towards a rounded anterior shoulder and soften
    # the vertical valley over the joint, which catches the rim light.
    dz += 2.1 * g(x - 56, 5.25) * g(h - 117, 14) * front


def legs(x, h, nx, front, back, dx, dz):
    # Quads: the outer sweep peaks above the lower medial teardrop.
    thigh = ramp(310, 330, h) * ramp(388, 370, h)
    dx += thigh * (1.6 * g(h - 341, 25) * nx - 1.1 * g(h - 365, 12))
    dz += (
        front
        * thigh
        * (4.35 * g(x - 37 + 0.21 * (h - 346), 9) * g(h - 343, 33) + 3.4 * g(x - 25, 7) * g(h - 364, 12))
    )
    dz += 2.7 * front * g(h - 382, 7) * g(x - 40, 7) - 1.05 * front * g(h - 374, 3.8) * g(x - 41, 6)
    dx -= 1.2 * nx * g(h - 388, 10)
    dx += 0.9 * g(h - 376, 19)
    dz -= 1.15 * front * g(h - 360, 13) * g(x - 31, 3.2)
    # Calf: separate gastrocnemius heads at unequal heights, fading
    # into a narrow Achilles tendon, tibial crest on the front plane.
    medial = g(h - 429, 21) * g(x - 37 - 0.08 * (h - 430), 8)
    outer = g(h - 416, 20) * g(x - 54 + 0.08 * (h - 416), 8.5)
    dz -= back * (3.7 * medial + 2.9 * outer + 1.9 * g(x - 47, 4) * g(h - 475, 26))
    dx += nx * (1.65 * outer + 2.0 * medial - 1.25 * g(h - 461, 15))
    dx += 0.75 * g(h - 412, 16) * ramp(48, 60, x)
    dz += front * (
        1.35 * g(x - 41 - 0.13 * (h - 412), 4) * g(h - 431, 36) + 1.55 * g(x - 53, 7) * g(h - 423, 24)
    )
    dx -= 1.1 * g(h - 355, 23) * g(x - 17, 9)
    dx += 0.85 * g(h - 350, 27) * g(x - 53, 9)
    dx += 1.1 * g(h - 390, 15) * g(x - 41, 20)
    dx += 0.5 * g(h - 474, 52) * ramp(27, 43, x)
    dz += 2.55 * front * g(h - 352, 17) * g(x - 25, 6)
    dz -= 1.5 * front * g(h - 323, 8) * g(x - 35, 23)
    # Align the knee over the foot and carry the lower medial quadriceps
    # sweep into the patella. Bring the Achilles tendon under the hip.
    dx += 1.6 * g(h - 372, 36) + 3.8 * g(h - 366, 23) * g(x - 16, 10)
    dx += 1.2 * g(h - 410, 17) * g(x - 57, 15)
    dx += 1.45 * g(h - 417, 12) * g(x - 29, 7)
    dz += 5.9 * ramp(377, 438, h) - 1.5 * g(h - 383, 24)
    dz += 1.2 * front * g(x - 44, 7) * g(h - 382, 11)
    dz -= 1.25 * front * g(x - 34, 4.5) * g(h - 384, 9)
    dz -= 1.7 * front * g(x - 49, 5) * g(h - 375, 10)
    dz -= 1.3 * back * g(x - 51, 6) * g(h - 414, 15)
    dz += 1.8 * back * g(x - 44 + 0.1 * (h - 424), 3.8) * g(h - 433, 20)


def shorts(x, h, nx, nz, front, back, dx, dz):
    # Compression shorts, with the raised waistband and cuff carried
    # in the actual silhouette as well as in the material.
    waist = h - 239 + 0.0023 * x * x
    cuff = 320 - 3 * g(x - 54, 22) - h
    cloth = ramp(72, 63, x) * ramp(-1.6, 1.6, waist) * ramp(-1.6, 1.6, cuff)
    relief = 0.68 + 0.45 * g(waist - 2, 4) + 0.44 * g(cuff - 2, 2) - 0.34 * g(waist - 8.8, 1.35)
    relief += 0.52 * g(h - 277 + 0.43 * x, 2.3) * g(x - 18, 12) * front
    relief -= 0.64 * g(h - 280 + 0.43 * x, 2.8) * g(x - 16, 12) * front
    dx += cloth * relief * nx
    dz += cloth * (
        relief * nz - 3.6 * back * g(x, 6) * g(h - 251, 21) + 1.7 * front * g(x - 16, 9) * g(h - 265, 17)
    )
    # Soft drape of the front panel, with tension towards the inner seam.
    dz += cloth * front * (5.95 * g(x, 14) * g(h - 274, 17) - 0.9 * g(x - 16, 4.5) * g(h - 274, 11))
    for level in [273, 280]:
        dz += cloth * front * 0.47 * g(x - 17, 10) * g(h - level + 0.50 * x, 1.85)


def jaw(x, h, front, dx, dz):
    # Tilt the forehead slightly to project the jaw in profile.
    dz += ramp(90, 59, h) * (2.9 - 0.029 * (40 - h))
    dx -= (0.75 * g(h - 49, 9) + 1.45 * g(h - 64, 7)) * ramp(8, 21, x)
    dz += 0.9 * g(h - 29, 11) * front * g(x, 17)
    dz += 0.56 * front * g(h - 40, 6) * g(x - 14, 5)
