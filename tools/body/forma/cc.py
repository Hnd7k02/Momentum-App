"""Catmull-Clark as a linear operator on a quad mesh, vectorised."""
import numpy as np
from scipy.sparse import coo_matrix, csr_matrix, diags, vstack


def step(quads, n):
    """Sparse S with P_fine = S @ P, and the fine quads."""
    m = len(quads)
    e = np.concatenate([quads[:, [c, (c + 1) % 4]] for c in range(4)])
    key = np.sort(e, 1)
    uniq, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    inv = inv.ravel()
    ne = len(uniq)
    fe = inv.reshape(4, m).T
    F = coo_matrix((np.full(4 * m, 0.25), (np.repeat(np.arange(m), 4), quads.ravel())), (m, n)).tocsr()
    M = coo_matrix((np.full(2 * ne, 0.5), (np.repeat(np.arange(ne), 2), uniq.ravel())), (ne, n)).tocsr()
    EF = coo_matrix((np.ones(4 * m), (fe.T.ravel(), np.tile(np.arange(m), 4))), (ne, m)).tocsr()
    inner = cnt == 2
    Eav = diags(np.where(inner, 0.5, 1.0)) @ M + diags(np.where(inner, 0.25, 0.0)) @ EF @ F
    VF = coo_matrix((np.ones(4 * m), (quads.ravel(), np.repeat(np.arange(m), 4))), (n, m)).tocsr()
    VE = coo_matrix((np.ones(2 * ne), (uniq.ravel(), np.repeat(np.arange(ne), 2))), (n, ne)).tocsr()
    k = np.maximum(1, np.asarray(VF.sum(1)).ravel())
    ke = np.asarray(VE.sum(1)).ravel()
    border = np.zeros(n, bool)
    border[uniq[~inner].ravel()] = True
    I = diags(np.ones(n)).tocsr()
    Vp = diags(1 / k**2) @ VF @ F + diags(2 / (k * np.maximum(1, ke))) @ VE @ M + diags((k - 3) / k) @ I
    # border curve: 1/8 6/8 1/8
    be = uniq[~inner]
    B = coo_matrix((np.ones(2 * len(be)), (be.ravel(), be[:, ::-1].ravel())), (n, n)).tocsr()
    Bp = 0.125 * B + 0.75 * I
    pick = diags(border.astype(float))
    Vp = pick @ Bp + (I - pick) @ Vp
    S = vstack([Vp, Eav, F]).tocsr()
    q = np.empty((4 * m, 4), int)
    f = n + ne + np.arange(m)
    for c in range(4):
        q[c * m:(c + 1) * m] = np.column_stack([quads[:, c], n + fe[:, c], f, n + fe[:, (c + 3) % 4]])
    return S, q


def refine(quads, n, levels):
    S = diags(np.ones(n)).tocsr()
    for _ in range(levels):
        A, quads = step(quads, S.shape[0])
        S = A @ S
    return S, quads


def tris(q):
    return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
