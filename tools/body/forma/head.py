"""Replace the face by one calm surface: a radial function through skull, cheeks, jaw and a few profile points."""
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
from scipy.interpolate import RBFInterpolator

C=np.array([0.,36.,16.])   # x, h, z
# half of the face: (x, h, z)
FACE=[(0,20,45.8),(0,27,46.9),(0,34,46.9),(0,42,46.3),(0,50,45.3),(0,57,44.2),(0,62,43.1),(0,66,41.2),(0,68.9,38.2),(0,70.4,34.0),(0,71.2,30.0),
 (6,26,45.9),(6,36,45.8),(6,46,44.9),(6,55,43.6),(6,61.5,42.1),(6,65.4,40.2),(6,68.3,37.2),(6,69.9,33.0),(6,70.8,29.0),
 (11,24,43.2),(11,32,43.5),(11,41,43.0),(11,50,41.8),(11,57,40.1),(11,61.8,38.1),(11,65.3,35.0),(11,67.4,31.0),(11,68.6,26.5),
 (15.5,27,39.1),(15.5,36,39.2),(15.5,45,38.0),(15.5,53,35.9),(15.5,58.6,33.0),(15.3,62.2,29.6),(15.0,64.6,25.6),
 (19.3,33,33.2),(19.2,42,32.0),(18.7,50,29.4),(18.0,56.0,26.4),(17.4,59.6,22.6)]

def dirs(p):
    d=p-C; r=np.linalg.norm(d,axis=1); return d/r[:,None],r

def replace(P,quads,w):
    """P in x, h, z. Returns new positions."""
    x,h,z=P.T; ax=np.abs(x)
    head=w[:,0]>0.5
    F=(w[:,0]>0.3)&(ax<20.2)&(z>12)&(h>19)&((h<63)|(z>19.5+0.62*(h-63)))&(h<74)
    # neighbours
    e=np.concatenate([quads[:,[c,(c+1)%4]] for c in range(4)]); e=np.unique(np.sort(e,1),axis=0)
    n=len(P); A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr()
    L=diags(np.asarray(A.sum(1)).ravel())-A
    fi=np.flatnonzero(F); oi=np.flatnonzero(~F)
    lu=splu(L[fi][:,fi].tocsc()); film=lu.solve(-(L[fi][:,oi]@P[oi]))
    # outer head surface as data
    data=head&~F&(ax<22.5)&(h<72)&~((ax>19)&(z>2)&(z<17)&(h>28)&(h<56))
    keep=data&(h<56)
    pts=P[keep]; pts=pts[::2]
    face=np.array(FACE,float); face=np.concatenate([face,face[face[:,0]>0]*[-1,1,1]])
    X=np.concatenate([pts,face]); d,r=dirs(X)
    s=np.r_[np.full(len(pts),2e-4),np.full(len(face),4e-4)]
    f=RBFInterpolator(d,r,kernel='thin_plate_spline',smoothing=s,degree=1)
    out=P.copy()
    dd,_=dirs(film); out[fi]=C+dd*f(dd)[:,None]
    # carry the skull itself onto the same calm surface, except ears and neck
    sk=np.flatnonzero(data&(h<60)); dk,_=dirs(P[sk]); out[sk]=C+dk*f(dk)[:,None]
    return out,F
