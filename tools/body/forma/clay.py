"""A small ray caster: clay or the app's studio light, for judging the sculpt."""
import numpy as np
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene
from PIL import Image


def normals(v, f):
    a, b, c = v[f].transpose(1, 0, 2)
    cr = np.cross(b - a, c - a)
    n = np.zeros_like(v)
    for i in range(3):
        n += np.column_stack([np.bincount(f[:, i], cr[:, k], len(v)) for k in range(3)])
    return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))


def rot(az, el=0):
    a, e = np.radians([az, el])
    ry = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    rx = np.array([[1, 0, 0], [0, np.cos(e), -np.sin(e)], [0, np.sin(e), np.cos(e)]])
    return rx @ ry


def cast(v, f, az, el, center, height, size, fov=13.0):
    """Turn the body by az, then look along -Z. Returns prim, uv, mask at size (w,h)."""
    w, h = size
    r = rot(az, el)
    p = (v - center) @ r.T
    d = height / 2 / np.tan(np.radians(fov) / 2)
    scene = EmbreeScene()
    TriangleMesh(scene, p.astype("f"), f.astype("i"))
    ys, xs = np.mgrid[0:h, 0:w]
    px = (xs.ravel() + 0.5 - w / 2) / h * height
    py = (h / 2 - ys.ravel() - 0.5) / h * height
    dirs = np.column_stack([px, py, np.full(w * h, -d)]).astype("f")
    dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    org = np.zeros_like(dirs)
    org[:, 2] = d
    hit = scene.run(org, dirs, output=1)
    ok = hit["primID"] >= 0
    return hit, ok, -dirs, r, p, scene


def occlusion(scene, pts, nrm, reach, samples=48, bias=0.15):
    lit = np.zeros(len(pts))
    tot = np.zeros(len(pts))
    src = (pts + bias * nrm).astype("f")
    rng = np.random.default_rng(1)
    spin = rng.random(len(pts)) * 2 * np.pi
    for i in range(samples):
        # cosine weighted around each normal, turned differently for every point
        b = np.sqrt((i + .5) / samples); t = np.sqrt(1 - b * b); a = i * 2.399963229728653 + spin
        if i == 0:
            up = np.where(np.abs(nrm[:, 1:2]) < .9, [[0., 1., 0.]], [[1., 0., 0.]]); tx = np.cross(up, nrm); tx /= np.linalg.norm(tx, axis=1, keepdims=True); ty = np.cross(nrm, tx)
        dirs = (tx * np.cos(a)[:, None] + ty * np.sin(a)[:, None]) * t + nrm * b
        o = scene.run(src, dirs.astype("f"), query="OCCLUDED")
        lit += o == -1
    return lit / samples
    for i in range(0):
        d = c = ids = None
        o = scene.run(src[ids], np.tile(d, (len(ids), 1)).astype("f"), query="DISTANCE") if False else scene.run(src[ids], np.tile(d, (len(ids), 1)).astype("f"), query="OCCLUDED")
        lit[ids] += c[ids] * (o == -1)
        tot[ids] += c[ids]
    return lit / np.maximum(1e-9, tot)


def render(v, f, n=None, az=0, el=0, center=(0, 268, 0), height=560, size=(420, 900), shade=None, ao=None, bg=(0.27, 0.21, 0.80), samples=40, tint=None):
    v = np.asarray(v, float)
    if n is None:
        n = normals(v, f)
    hit, ok, eye, r, p, scene = cast(v, f, az, el, np.array(center, float), height, size)
    prim = hit["primID"][ok]
    u, w = hit["u"][ok], hit["v"][ok]
    b = np.column_stack([1 - u - w, u, w])
    tri = f[prim]
    nn = np.einsum("ij,ijk->ik", b, (n @ r.T)[tri])
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    pp = np.einsum("ij,ijk->ik", b, p[tri])
    wp = np.einsum("ij,ijk->ik", b, v[tri])
    a = np.einsum("ij,ij->i", b, ao[tri]) if ao is not None else occlusion(scene, pp, nn, 0, samples)
    img = np.empty((size[0] * size[1], 3))
    img[:] = bg
    col = shade(nn, eye[ok], a, wp) if shade else clay(nn, eye[ok], a, wp)
    if tint is not None:
        col = tint(col, wp, prim)
    img[ok] = col
    return np.clip(img, 0, 1).reshape(size[1], size[0], 3)


def lamp(n, l, w):
    l = np.array(l, float)
    d = n @ (l / np.linalg.norm(l))
    return 0.5 * (d + np.sqrt(d * d + w * w))


def clay(n, v, ao, p):
    k = lamp(n, (-0.51, 0.975, 0.625), 0.32)
    fill = lamp(n, (0.81, 0.23, 0.54), 0.4)
    sky = lamp(n, (0.12, 0.93, -0.49), 0.06)
    fr = 1 - np.clip(np.einsum("ij,ij->i", n, v), 0, 1)
    side = lamp(n, (0.68, 0.62, -0.59), 0.15) + 0.8 * lamp(n, (-0.75, 0.35, -0.53), 0.12)
    L = 0.08 + 0.76 * k + 0.2 * fill + 0.19 * sky
    c = 0.62 * L * ao**1.2 + 0.6 * fr**2.3 * ao * side
    s = np.maximum(0, n @ (np.array([-0.29, 0.3, 0.9]) / np.linalg.norm([-0.29, 0.3, 0.9]))) ** 12
    c = c + 0.07 * s * ao
    c = np.where(c > 0.7, 0.7 + (c - 0.7) / (1 + 2.6 * (c - 0.7)), c)
    g = np.clip(c, 0, 1) ** (1 / 2.2)
    return np.column_stack([g * 0.985, g * 0.988, g * 1.01])


def save(img, path):
    Image.fromarray((np.clip(img, 0, 1) * 255).round().astype("u1")).save(path)


def row(imgs, path):
    h = max(i.shape[0] for i in imgs)
    save(np.concatenate([np.pad(i, ((0, h - i.shape[0]), (0, 0), (0, 0))) for i in imgs], 1), path)
