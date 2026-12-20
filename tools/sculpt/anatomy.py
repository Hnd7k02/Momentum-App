"""Sculpt the major forms on the unified surface before baking visibility."""

import fast_simplification
import numpy as np
from scipy.interpolate import RectBivariateSpline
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
    arms(x, h, z, nx, nz, front, back, dx, dz)
    legs(x, h, nx, front, back, dx, dz)
    shorts(x, h, nx, nz, front, back, dx, dz)
    jaw(x, h, front, dx, dz)
    # Avoid folding one side of the axillary crease across the other.
    free = 1 - ramp(43, 52, x) * ramp(68, 58, x) * ramp(116, 133, h) * ramp(166, 149, h) * ramp(21, 11, z)
    dx *= free
    dz *= free
    # Carry the pelvis slightly forward and align the knees below the
    # thigh. This moves both surfaces of the leg together, preserving depth.
    leg = ramp(309, 349, h)
    dx -= leg * (0.96 * g(h - 379, 31) + 0.65 * g(h - 423, 36))
    torso_or_leg = ramp(72, 59, x)
    dz += torso_or_leg * (6.25 * g(h - 258, 92) + 2.45 * g(h - 191, 41) + 6.1 * g(h - 355, 57))
    # Bring the navel and iliac crest up towards the costal arch.
    v[:, 1] += torso_or_leg * (1.85 * g(h - 216, 43) + 3.15 * g(h - 371, 46))
    # Raise the upper trapezius towards the ears. Angle the armhole
    # down from the clavicle, leaving the acromion below the neck.
    v[:, 1] += 3.25 * g(h - 91, 14) * g(x - 35, 19)
    v[:, 1] += 1.3 * g(x - 65, 17) * g(h - 105, 32)
    v[:, 1] -= 1.15 * g(h - 151, 38) * ramp(72, 32, x)
    v[:, 1] += 1.75 * g(h - 227, 52) * ramp(81, 51, x)
    v[:, 1] -= 1.4 * ramp(82, 100, x) * ramp(240, 286, h)
    v[:, 1] += 1.85 * g(h - 240, 29) * ramp(21, 48, x) * ramp(75, 57, x)
    dz -= 1.45 * g(h - 298, 51) * ramp(84, 59, x)
    v[:, 0] += dx * np.sign(side)
    v[:, 2] += dz
    v = relax(v, f, 0.22 + 0.45 * g(h - 68, 5) * g(x, 10), 3)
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
    dx = nx * (0.55 * g(h - 171, 24) * g(x - 50, 9) - 1.85 * g(h - 208, 22) * g(x - 43, 13))
    # The neck is narrower at mid-height than at its root. Carry its front
    # planes down to the sternal notch, with a raised clavicle either side.
    dx += 0.63 * g(h - 81, 13) * ramp(5, 15, x)
    neck = g(x - (14.0 - 0.39 * (h - 67)), 2.8) * g(h - 82, 19)
    ridge = 101.5 - 0.18 * x + 0.0017 * (x - 29) ** 2
    collar = 3.28 * g(h - ridge, 2.72) * g(x - 25, 24) - 1.15 * g(h - ridge + 4, 3.3) * g(x - 27, 17)
    dz += front * (3.1 * neck + collar - 1.65 * g(x, 5) * g(h - 101, 4))
    # Lay the upper-body forms over a continuous rib cage. Blend this
    # surface out at the flanks, leaving the underlying anatomy at the sides.
    cage = 31.15 + 0.8 * g(h - 166, 30) - 1.85 * g(h - 222, 25) - 0.0068 * x * x
    cage += 2.7 * g(x - 34, 15) * g(h - 139, 25) + 0.95 * g(x - 22, 16) * g(h - 220, 24)
    cage -= 14.3 * ramp(141, 89, h)
    # The upper margin blends into the clavicle, the underside rolls
    # back towards the rib cage. Vary the radius across the sternum.
    # Anterior surface, from the medial sternum to the front deltoid.
    # Depth at each pair of landmarks. Bicubic interpolation avoids a
    # string of hard bands across the clavicle and inferior margin.
    contours = RectBivariateSpline(
        [98, 108, 118, 127, 136, 143, 149, 154, 158, 163],
        [0, 6, 16, 25, 36, 44, 51, 57, 64, 71],
        [
            [15, 15, 13, 10, 6, 4, 4, 5, 5, 3],
            [22, 23, 23, 21, 18, 16, 15, 16, 17, 14],
            [30, 32, 34, 33, 28, 23, 20, 20, 23, 20],
            [34, 37, 39, 38, 34, 28, 23, 20, 23, 22],
            [36, 39, 41, 41, 37, 30, 23, 17, 21, 20],
            [36, 39, 41, 41, 37, 29, 21, 14, 18, 18],
            [34, 37, 39, 39, 35, 27, 18, 10, 17, 18],
            [33, 34, 35, 34, 30, 23, 15, 9, 15, 16],
            [33, 33, 32, 32, 28, 20, 14, 7, 13, 16],
            [34, 34, 33, 32, 27, 19, 12, 6, 11, 15],
        ],
    )
    chest = np.zeros_like(z)
    affected = (h > 98) & (h < 163) & (x < 71) & (z > 0)
    # The lower edge rolls upwards at the rib and the sternum.
    sweep = (0.011 * (x - 22) ** 2 + 0.8 * g(x, 6) - 2.35) * g(h - 149, 14) * ramp(57, 41, x)
    depth = contours.ev((h + sweep)[affected], x[affected])
    inner = 1.07 * g(x, 2.85) * g(h - 137, 22)
    detail = 1.13 * g(x - 31, 1.65) * g(h - 140, 1.75)
    chest[affected] = depth - inner[affected] + detail[affected] - z[affected]
    # Block planes of the rectus abdominis and the oblique costal ridges.
    core = 1.0 * g(h - 186, 31) * g(x - 12, 22)
    for level, height, lift in [(165.8, 7.95, 4.88), (182, 8.7, 5.12), (201.5, 9.6, 4.85), (226, 13, 1.8)]:
        d = h - level + 0.105 * (x - 11) - 0.004 * (x - 11) ** 2
        core += lift * np.exp(-(abs((x - 11.7) / 11.55) ** 2.48) - abs(d / height) ** 2.65)
    core -= 0.31 * g(x, 2.15) * g(h - 182, 30) + 2.90 * g(x, 1.9) * g(h - 216.95, 1.46)
    core += 5.22 * g(x - 30.6 + 0.29 * (h - 184), 7) * g(h - 188, 27)
    core -= 1.4 * g(x - 22.8, 4.65) * g(h - 182, 24)
    core += 1.95 * g(x - 34, 11) * g(h - 221 + 0.57 * (x - 33), 4)
    for rib in [156, 165, 174]:
        core += 2.2 * g(h - rib + 0.75 * (x - 39), 3.8) * g(x - 39, 11)
    patch = ramp(3, 17, z) * ramp(53, 39, x) * ramp(151, 163, h) * ramp(244, 228, h)
    dz += patch * (cage + core - z)
    upper = ramp(1, 16, z) * ramp(71, 58, x) * ramp(98, 110, h) * ramp(163, 155, h)
    dz += upper * (chest - dz)
    dz -= 1.83 * g(h + sweep - 156, 2.2) * g(x - 24, 23) * front
    dz += 1.45 * g(h - 144, 9.2) * g(x - 35, 9.5) * front
    return dx, dz


def arms(x, h, z, nx, nz, front, back, dx, dz):
    # The deltoid caps the joint above the two heads of the biceps.
    shoulder = ramp(47, 61, x) * g(h - 126, 19)
    dx += shoulder * (0.89 * nx + 0.32)
    dz += shoulder * (0.95 * nz + 2.15)
    lateral = x - (74 + 0.28 * (h - 150))
    arm = ramp(-19, -12, lateral) * ramp(129, 149, h) * ramp(198, 181, h)
    dz += arm * (5.85 * g(lateral + 1, 11) * front - 2.1 * g(lateral - 3, 10) * back)
    dx += arm * nx * 0.25 * g(h - 165, 19)
    dx += 1.3 * g(h - 216, 22) * g(x - 92, 19) * nx
    # A continuous taper from the elbow to the radial and ulnar styloids.
    limb = ramp(65, 80, x) * ramp(155, 201, h)
    dx += limb * (2.1 * nx * g(h - 233, 24) + 0.48 * nx * g(h - 258, 14) + 1.35 * g(h - 240, 25))
    dz += limb * (2.95 * nz * g(h - 228, 22) + 5.75 * ramp(196, 273, h))
    dz += arm * 0.55
    dx -= g(h - 158, 31) * ramp(67, 84, x) * 1.0
    dx += ramp(220, 270, h) * ramp(69, 93, x) * 0.93
    # Let the fingers close progressively around a relaxed palm.
    hand = ramp(270, 295, h) * ramp(84, 100, x)
    dz -= hand * (z - 14) * 0.22
    dx += hand * (x - 111) * 0.105
    dx -= ramp(271, 316, h) * ramp(83, 100, x) * (z - 11) * 0.21
    dx -= ramp(288, 315, h) * ramp(83, 100, x) * 0.66
    dz -= ramp(52, 70, x) * 3.3 * g(h - 154, 34)
    dz += ramp(57, 76, x) * 4.45 * g(h - 201, 27)
    dx += limb * 3.25 * g(h - 216, 21)
    dx -= 0.65 * ramp(57, 78, x) * g(h - 160, 30)
    dz += 2.8 * g(h - 220, 24) * g(x - 94, 13) * nz
    # Bring the elbow just inside the widest point of the upper arm.
    dx -= 0.85 * g(x - 89, 23) * g(h - 199, 14)
    # Tilt the clavicle towards a rounded anterior shoulder and soften
    # the vertical valley over the joint, which catches the rim light.
    dz += 1.12 * g(x - 53, 6.1) * g(h - 115, 16) * front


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
        1.35 * g(x - 41 - 0.13 * (h - 412), 4) * g(h - 431, 36) + 2.2 * g(x - 53, 7) * g(h - 423, 24)
    )
    dx -= 1.1 * g(h - 355, 23) * g(x - 17, 9)
    dx += 0.85 * g(h - 350, 27) * g(x - 53, 9)
    dx += 1.1 * g(h - 390, 15) * g(x - 41, 20)
    dx += 0.5 * g(h - 474, 52) * ramp(27, 43, x)
    dz += 2.55 * front * g(h - 352, 17) * g(x - 25, 6)
    dz -= 1.5 * front * g(h - 323, 8) * g(x - 35, 23)
    # Align the knee over the foot and carry the lower medial quadriceps
    # sweep into the patella. Bring the Achilles tendon under the hip.
    dx += 1.35 * g(h - 372, 36) + 3.8 * g(h - 366, 23) * g(x - 16, 10)
    dx += 0.75 * g(h - 410, 17) * g(x - 57, 15)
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
    relief += 0.7 * g(h - 277 + 0.43 * x, 2.3) * g(x - 18, 12) * front
    relief -= 0.94 * g(h - 280 + 0.43 * x, 2.8) * g(x - 16, 12) * front
    lateral = ramp(42, 55, x) * g(h - 278, 30)
    dx += cloth * (relief * nx + 1.25 * lateral)
    dz += cloth * (
        relief * nz - 4.8 * back * g(x, 6) * g(h - 251, 21) + 1.7 * front * g(x - 16, 9) * g(h - 265, 17)
    )
    # Soft drape of the front panel, with tension towards the inner seam.
    dz += cloth * front * (7.65 * g(x, 15.75) * g(h - 274, 17) - 0.65 * g(x - 16, 4.5) * g(h - 274, 11))
    for level in [273, 280]:
        dz += cloth * front * 0.53 * g(x - 17, 12) * g(h - level + 0.50 * x, 1.85)


def jaw(x, h, front, dx, dz):
    # Tilt the forehead slightly to project the jaw in profile.
    dz += ramp(90, 59, h) * (2.8 + 0.056 * (40 - h))
    dx -= (0.9 * g(h - 24, 21) + 0.62 * g(h - 51, 8) + 1.3 * g(h - 65, 6)) * ramp(8, 21, x)
    dz += 1.65 * g(h - 30, 14) * front * g(x, 17)
    dz += 0.68 * front * g(h - 40, 8) * g(x - 14, 5) - 2.3 * ramp(95, 66, h)
