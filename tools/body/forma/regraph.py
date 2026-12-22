"""Lay a stretch of surface anew: cut it out, and fill it with even triangles over a smooth height field."""
import numpy as np
from scipy.spatial import Delaunay, cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from matplotlib.path import Path

def loop_of(f,sel,n):
    """The border of the chosen triangles as directed edges that belong to them once."""
    e=np.concatenate([f[sel][:,[0,1]],f[sel][:,[1,2]],f[sel][:,[2,0]]]); k=np.sort(e,1)@[1,n]; u,first,cnt=np.unique(k,return_index=True,return_counts=True); return e[first[cnt==1]]

def lay(V,f,W,mid,region,axes,height,step=.55,extra=None,log='',around=None,band=5.):
    """region: bool per triangle. axes(P)->(u,v,w) and back(u,v,w)->P; height(u,v)->w. mid: points on the middle line (u=0).
    Returns the new V,f,W,mid, and which triangles are new. extra: dict of per-triangle arrays carried along (one value for the patch)."""
    n=len(V); to,back=axes
    # only the largest connected piece
    from scipy.sparse.csgraph import connected_components
    idx=np.flatnonzero(region); t=f[idx]; m=coo_matrix((np.ones(3*len(t)),(t.ravel(),np.roll(t,1,1).ravel())),(n,n)); _,lab=connected_components(m,False); c=lab[t[:,0]]; big=np.bincount(c).argmax(); region=np.zeros(len(f),bool); region[idx[c==big]]=True
    E=loop_of(f,region,n); onmid=mid[E].all(1); E=E[~onmid]
    nxt=dict(zip(E[:,0],E[:,1])); assert len(nxt)==len(E),(log,'border forks',len(E)-len(nxt))
    starts=set(E[:,0])-set(E[:,1]); assert len(starts)<=1,(log,'open ends',starts)
    s=starts.pop() if starts else E[0,0]; path=[s]
    while path[-1] in nxt and (len(path)==1 or path[-1]!=s): path.append(nxt[path[-1]])
    closed=path[-1]==s; path=path[:-1] if closed else path; assert len(path)==len(E)+(0 if closed else 1),(log,'pieces',len(path),len(E))
    path=np.array(path); B=np.column_stack(to(V[path])); pts=[B]; poly=B[:,:2]
    if not closed:
        # along the middle from the end of the border back to its beginning
        a,b=B[-1],B[0]; k=max(1,int(round(abs(b[1]-a[1])/step))); vv=np.linspace(a[1],b[1],k+1)[1:-1]; M=np.column_stack([np.zeros(len(vv)),vv,height(np.zeros(len(vv)),vv)]); pts.append(M); poly=np.vstack([B[:,:2],M[:,:2]])
    else: M=np.zeros((0,3))
    lo,hi=poly.min(0),poly.max(0); gu=np.arange(lo[0],hi[0]+step,step); gv=np.arange(lo[1],hi[1]+step,step*.866); U,Vv=np.meshgrid(gu,gv); U[1::2]+=step/2; g=np.column_stack([U.ravel(),Vv.ravel()])
    P=Path(np.vstack([poly,poly[:1]])); g=g[P.contains_points(g)]; d,_=cKDTree(np.vstack([poly,(poly+np.roll(poly,-1,0))/2])).query(g); g=g[d>step*.78]
    I=np.column_stack([g,height(g[:,0],g[:,1])]); allp=np.vstack([B,M,I]); T=Delaunay(allp[:,:2]).simplices; T=T[P.contains_points(allp[T][:,:,:2].mean(1))]
    a=allp[T]; ar=(a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,1,1]-a[:,0,1])*(a[:,2,0]-a[:,0,0]); T=T[np.abs(ar)>1e-9]; ar=ar[np.abs(ar)>1e-9]; T[ar<0]=T[ar<0][:,::-1]
    # each edge of the border must be there, once
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); N=len(allp); have=dict(zip(*np.unique(np.sort(e,1)@[1,N],return_counts=True)))
    need=[(i,i+1) for i in range(len(path)-1)]+([(len(path)-1,0)] if closed else []); miss=[q for q in need if have.get(min(q)+max(q)*N,0)!=1]
    # the turn of the new triangles follows the old ones
    flip=((e==[need[0][0],need[0][1]]).all(1)).any()
    if not flip: T=T[:,::-1]
    # what the field misses at the border runs on into the piece, in height and in slope: a thin plate bent as little as possible
    fix=len(B); N=len(allp)
    from scipy.interpolate import RBFInterpolator
    gone=np.zeros(n,bool); gone[f[region].ravel()]=True; dist,_=cKDTree(V[path]).query(V); ring=(~gone)&(dist<band)&(around if around is not None else True); q=np.column_stack(to(V[ring])); r=q[:,2]-height(q[:,0],q[:,1])
    pick=np.unique(np.round(q[:,:2]/.8).astype(int),axis=0,return_index=True)[1]; pick=pick[::max(1,len(pick)//700)]
    c=np.vstack([q[pick],np.column_stack([q[pick][:,0]*-1,q[pick][:,1:]])]) if not closed else q[pick]; rr=np.r_[r[pick],r[pick]] if not closed else r[pick]; c,i=np.unique(np.round(c[:,:2],4),axis=0,return_index=True); rr=rr[i]
    bend=RBFInterpolator(c,rr,kernel='thin_plate_spline',smoothing=.3); allp[fix:,2]+=bend(allp[fix:,:2])
    new=np.column_stack([allp[fix:]]) ; Pn=back(new[:,0],new[:,1],new[:,2]); _,j=cKDTree(V[path]).query(Pn); ids=np.r_[path,n+np.arange(len(Pn))]
    V2=np.vstack([V,Pn]); W2=np.vstack([W,W[path][j]]); mid2=np.r_[mid,np.arange(len(Pn))<len(M)]; V2[mid2,0]=0
    f2=np.vstack([f[~region],ids[T]]); out={k:np.r_[v[~region],np.full(len(T),val)] for k,(v,val) in (extra or {}).items()}
    print(log,'laid',region.sum(),'->',len(T),'border',len(path),'missing',len(miss),'closed',closed)
    lay.border=V[path].copy()
    # points nobody uses any more
    used=np.zeros(len(V2),bool); used[f2.ravel()]=True; re=np.cumsum(used)-1
    return V2[used],re[f2],W2[used],mid2[used],out,used
def heal(V,f,W,border,reach,sigma):
    """The seam around a new piece disappears: calm the skin on both sides of it."""
    import half; from brush import Clay
    d,_=cKDTree(border).query(V); A=half.adjacency(len(V),f); m=np.exp(-(d/reach)**2)
    # twice, and back by what the second pass took: a round form stays round
    c=Clay(V.copy(),f,W); c.calm(A,m,sigma); one=c.V.copy(); c.calm(A,m,sigma); out=2*one-c.V; out[half.MID,0]=0; return out
def oval(a,ra,b,rb,p=5): return lambda u,v: (1-((np.abs(u-a)/ra)**p+(np.abs(v-b)/rb)**p)**(1/p))*min(ra,rb)
def open_up(V,f,W,mid,axes,shape,where,extra=None):
    """Cut the triangles along the outline first, so that the hole has a smooth border."""
    from parts import cut
    u,v,_=axes[0](V); F=np.where(where,shape(u,v),-9.); tag=np.zeros(len(f),int) if extra is None else extra; hold=np.zeros(len(V)); 
    V2,f2,att,t2=cut(V,f,dict(W=W,m=mid.astype(float),w=where.astype(float)),F,tag,snap=.2); u,v,_=axes[0](V2); G=np.where(att['w']>.5,shape(u,v),-9.)
    mid2=np.abs(V2[:,0])<1e-7; inside=(G[f2].min(1)>-.35)&(shape(*axes[0](V2[f2].mean(1))[:2])>0)&(att['w'][f2].min(1)>.5); return V2,f2,att['W'],mid2,inside,t2
FRONT=(lambda P:(P[:,0],P[:,1],P[:,2]),lambda u,v,w:np.column_stack([u,v,w]))
BACK=(lambda P:(P[:,0],P[:,1],-P[:,2]),lambda u,v,w:np.column_stack([u,v,-w]))
def tilted(deg):
    a=np.radians(deg); s,c=np.sin(a),np.cos(a)
    return (lambda P:(P[:,0],c*P[:,1]-s*P[:,2],s*P[:,1]+c*P[:,2]),lambda u,v,w:np.column_stack([u,c*v+s*w,-s*v+c*w]))
SIDE=(lambda P:(P[:,2],P[:,1],P[:,0]),lambda u,v,w:np.column_stack([w,v,u]))
