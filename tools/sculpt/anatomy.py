"""Sculpt the major forms on the unified surface before baking visibility."""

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
    normals = np.zeros_like(v)
    for i in range(3):
        np.add.at(normals, f[:, i], cross)
    return normals / np.linalg.norm(normals, axis=1, keepdims=True)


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
    side, y, z = v.T
    x = abs(side)
    h = 536 - y
    nx, _ny, nz = normals_of(v, f).T
    nx *= np.sign(side)
    front = ramp(-0.1, 0.55, nz)
    back = ramp(0.06, -0.63, nz)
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
    dz += front * (1.65 * neck + collar - 1.65 * g(x, 5) * g(h - 101, 4))
    # Shape two continuous pecs with a broad upper insertion, a short
    # central cleavage and a rolled, rounded lower edge.
    fold = 159.3 - 0.012 * (x - 23) ** 2 - 3.7 * g(x, 6)
    body = np.exp(-(abs((x - 26) / 29) ** 3.1))
    chest = (6.4 + 3.7 * g(h - 129, 21)) * body * ramp(97, 129, h) * ramp(fold + 2, fold - 14, h)
    chest -= g(x, 3.5) * (2.35 * g(h - 142, 17) + 1.1 * g(h - 128, 16))
    chest -= 1.6 * g(h - fold, 2.8) * g(x - 25, 22)
    chest -= 0.45 * g(x - 32, 6) * g(h - 146, 6)
    chest -= 2.5 * g(x - 51.5 + 0.055 * (h - 122), 3.8) * g(h - 122, 14)
    dz += chest * ramp(3, 19, z) * ramp(61, 51, x)
    # Rectus blocks flank the linea alba. Broader forms follow the
    # costal arch towards the obliques and iliac crest.
    core = 2.5 * g(h - 189, 30) * g(x - 12, 21)
    for center, height, width in [(165.8, 7.1, 3.25), (182, 8.0, 4.4), (201, 8.25, 4.25), (227, 16, 1.7)]:
        d = h - center + 0.17 * (x - 10) - 0.005 * (x - 10) ** 2
        core += width * np.exp(-(abs((x - 11.3) / 11.7) ** 2.75) - abs(d / height) ** 2.6)
    core += 0.85 * g(x, 3.1) * g(h - 185, 31)
    core -= 1.3 * g(x, 2.2) * g(h - 217, 1.6)
    core += 4.7 * g(x - 32 + 0.29 * (h - 184), 8.4) * g(h - 188, 24)
    core += 2.3 * g(x - 34, 10) * g(h - 219 + 0.57 * (x - 33), 4.7)
    for rib in [155, 165, 175]:
        core += 2.2 * g(h - rib + 0.73 * (x - 39), 4.3) * g(x - 40, 9)
    dz += core * ramp(1, 16, z) * ramp(51, 43, x)
    # Cap of the shoulder and heads of the biceps, not a straight tube.
    shoulder = ramp(47, 61, x) * g(h - 126, 19)
    dx += shoulder * (1.0 * nx + 0.7)
    dz += shoulder * (2.3 * nz + 1.6)
    lateral = x - (74 + 0.28 * (h - 150))
    arm = ramp(-19, -12, lateral) * ramp(129, 149, h) * ramp(198, 181, h)
    dz += arm * (4.5 * g(lateral + 1, 12) * front - 2.1 * g(lateral - 3, 10) * back)
    dx += arm * nx * 2.15 * g(h - 165, 19)
    dx += 2.05 * g(h - 215, 15) * g(x - 92, 19) * nx
    dz += 1.6 * g(h - 220, 24) * g(x - 94, 13) * nz
    # Quads: the outer sweep peaks above the lower medial teardrop.
    thigh = ramp(310, 330, h) * ramp(388, 370, h)
    dx += thigh * (1.6 * g(h - 341, 25) * nx - 1.1 * g(h - 365, 12))
    dz += (
        front
        * thigh
        * (3.4 * g(x - 37 + 0.21 * (h - 346), 9) * g(h - 343, 33) + 2.9 * g(x - 25, 7) * g(h - 364, 12))
    )
    dz += 3.05 * front * g(h - 382, 7) * g(x - 40, 7) - 1.65 * front * g(h - 374, 3.8) * g(x - 41, 6)
    dx -= 1.7 * nx * g(h - 388, 10)
    dx += 0.9 * g(h - 376, 19)
    dz -= 1.7 * front * g(h - 360, 13) * g(x - 31, 3.2)
    # Calf: separate gastrocnemius heads at unequal heights, fading
    # into a narrow Achilles tendon, tibial crest on the front plane.
    medial = g(h - 429, 21) * g(x - 37 - 0.08 * (h - 430), 8)
    outer = g(h - 416, 20) * g(x - 54 + 0.08 * (h - 416), 8.5)
    dz -= back * (3.7 * medial + 2.9 * outer + 1.9 * g(x - 47, 4) * g(h - 475, 26))
    dx += nx * (1.35 * outer + 2.55 * medial - 1.25 * g(h - 461, 15))
    dx += 0.75 * g(h - 412, 16) * ramp(48, 60, x)
    dz += front * (
        2.05 * g(x - 41 - 0.13 * (h - 412), 4) * g(h - 431, 36) + 1.55 * g(x - 53, 7) * g(h - 423, 24)
    )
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
    v[:, 0] += dx * np.sign(side)
    v[:, 2] += dz
    v = relax(v, f, np.full(len(x), 0.27), 2)
    normals = normals_of(v, f)
    normals = relax(normals, f, np.full(len(v), 0.32), 1)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    return v, f, normals
