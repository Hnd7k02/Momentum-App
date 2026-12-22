import numpy as np, base as M, head, cc, fit, time
def make(levels=3):
    b,body,w=M.cage(); P=body.P*[1,-1,1]+[0,536,0]
    # The two halves meet on one line of the cage; that line is the middle.
    q0=body.quads; right=P[q0][:,:,0].mean(1)>0
    e=np.sort(np.concatenate([q0[right][:,[c,(c+1)%4]] for c in range(4)]),1); u,k=np.unique(e,axis=0,return_counts=True)
    mid=np.unique(u[k==1]); print('middle',len(mid),np.abs(P[mid,0]).max()); P[mid,0]=0
    Q,F=head.replace(P,body.quads,w); Q[mid,0]=0
    S_,q=cc.refine(body.quads,len(P),levels)
    V=S_@Q; W=S_@w
    V=fit.warp(V,W)
    make.right=right[np.arange(len(q))%len(q0)]
    return V,q,W,(S_@F.astype(float))
