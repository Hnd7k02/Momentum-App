"""The right half of the body as triangles of even size."""
import numpy as np, body0, cc
from scipy.sparse import coo_matrix

def split(V,f,A,L):
    """Halve every edge longer than L. Conforming; A are attributes per vertex."""
    e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1)
    u,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.ravel().reshape(3,-1).T
    long=np.linalg.norm(V[u[:,0]]-V[u[:,1]],axis=1)>L
    if not long.any(): return V,f,A,False
    new=-np.ones(len(u),int); new[long]=len(V)+np.arange(long.sum())
    mid=u[long]; V2=np.concatenate([V,(V[mid[:,0]]+V[mid[:,1]])/2]); A2=np.concatenate([A,(A[mid[:,0]]+A[mid[:,1]])/2])
    m=new[inv]; k=(m>=0).sum(1); out=[f[k==0]]
    def roll(sel,shift):
        return np.roll(f[sel],-shift,1),np.roll(m[sel],-shift,1)
    # one edge: rotate it to the first place
    for s in range(3):
        sel=(k==1)&(m[:,s]>=0); t,n=roll(sel,s)
        out+= [np.column_stack([t[:,0],n[:,0],t[:,2]]),np.column_stack([n[:,0],t[:,1],t[:,2]])]
        sel=(k==2)&(m[:,s]<0); t,n=roll(sel,s)     # edge 0-1 stays whole
        a=np.linalg.norm(V2[n[:,1]]-V2[t[:,0]],axis=1)<np.linalg.norm(V2[n[:,2]]-V2[t[:,1]],axis=1)
        out.append(np.column_stack([n[:,2],n[:,1],t[:,2]]))
        q=a; out+=[np.column_stack([t[q,0],t[q,1],n[q,1]]),np.column_stack([t[q,0],n[q,1],n[q,2]])]
        q=~a; out+=[np.column_stack([t[q,0],t[q,1],n[q,2]]),np.column_stack([t[q,1],n[q,1],n[q,2]])]
    t,n=f[k==3],m[k==3]
    out+=[np.column_stack([t[:,0],n[:,0],n[:,2]]),np.column_stack([t[:,1],n[:,1],n[:,0]]),np.column_stack([t[:,2],n[:,2],n[:,1]]),n]
    return V2,np.concatenate(out),A2,True

def make(L=.95,levels=3):
    V,q,W,F=body0.make(levels)
    q=q[body0.make.right]; used=np.unique(q); re=-np.ones(len(V),int); re[used]=np.arange(len(used))
    V=V[used]; W=np.column_stack([W[used],F[used]]); q=re[q]
    a=np.linalg.norm(V[q[:,0]]-V[q[:,2]],axis=1)<np.linalg.norm(V[q[:,1]]-V[q[:,3]],axis=1)
    f=np.concatenate([q[a][:,[0,1,2]],q[a][:,[0,2,3]],q[~a][:,[0,1,3]],q[~a][:,[1,2,3]]])
    more=True
    while more: V,f,W,more=split(V,f,W,L)
    # h points down, so turn the winding outside
    return V,f,W

import os
DRAFT=bool(os.environ.get('DRAFT'))
MID=None
def load():
    global MID
    d=np.load('out/half_d.npz' if DRAFT else 'out/half.npz'); V=d['V'].astype(float); f=d['f'].astype(int)
    e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1); u,k=np.unique(e,axis=0,return_counts=True)
    MID=np.zeros(len(V),bool); MID[u[k==1].ravel()]=True; assert np.abs(V[MID,0]).max()<1.2,np.abs(V[MID,0]).max(); V[MID,0]=0; return V,f,d['W']
def adjacency(n,f):
    i=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); 
    A=coo_matrix((np.ones(2*len(i),'f'),(np.r_[i[:,0],i[:,1]],np.r_[i[:,1],i[:,0]])),(n,n)).tocsr(); A.data[:]=1
    return A
def mirror(V,f,on=None):
    n=len(V); on=MID if on is None else on; re=np.arange(n); off=np.flatnonzero(~on); re[off]=n+np.arange(len(off))
    V2=np.concatenate([V,V[off]*[-1,1,1]]); f2=np.concatenate([f,re[f][:,::-1]]); return V2,f2,np.r_[np.arange(n),off]
if __name__=='__main__':
    import time; t=time.time(); V,f,W=make(1.8,2) if DRAFT else make(); print(V.shape,f.shape,time.time()-t)
    e=np.linalg.norm(V[f[:,0]]-V[f[:,1]],axis=1); print(np.percentile(e,[5,50,95,100]))
    np.savez('out/half_d.npz' if DRAFT else 'out/half.npz',V=V.astype('f'),f=f.astype('i4'),W=W.astype('f')); print(time.time()-t)
