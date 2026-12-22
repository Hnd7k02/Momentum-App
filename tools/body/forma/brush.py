"""Sculpting tools on the half body. Coordinates: x outwards, h down from the crown, z forward (536ths)."""
import numpy as np, half
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator as Pc

def ramp(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def g(t,w): return np.exp(-(t/w)**2)
def smax(a,b,r=.35):
    """The larger of two heights, rounded where they meet; nought with nought is nought."""
    return .5*(a+b+np.sqrt((a-b)**2+r*r))-.5*np.sqrt(r*r)

class Clay:
    def __init__(s,V,f,W):
        s.V,s.f,s.W=V.astype(float),f,W; s.mid=half.MID; s.D=np.zeros(len(V)); s.refresh()
        s.parts=dict(head=W[:,0],trunk=W[:,1],arm=W[:,2]+W[:,3],upper=W[:,2],lower=W[:,3],hand=W[:,4],leg=W[:,5]+W[:,6],thigh=W[:,5],shin=W[:,6],foot=W[:,7])
        s.body=s.parts['trunk']+s.parts['head']; s.limb=s.parts['arm']+s.parts['hand']
    def refresh(s):
        a,b,c=s.V[s.f].transpose(1,0,2); cr=np.cross(b-a,c-a)
        n=np.zeros_like(s.V)
        for i in range(3):
            for k in range(3): n[:,k]+=np.bincount(s.f[:,i],cr[:,k],len(s.V))
        n[s.mid,0]=0
        n/=np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True))
        # outwards: the crown's normal points to smaller h
        if n[np.argmin(s.V[:,1]),1]>0: n=-n
        s.N=n
    def at(s,x,h,face,where):
        """The surface point at (x,h) seen from the front or back, or at (z,h) from outside or inside."""
        V,N=s.V,s.N
        if face in 'fb':
            ok=(N[:,2]>.12) if face=='f' else (N[:,2]<-.12); d=(V[:,0]-x)**2+(V[:,1]-h)**2; ext=V[:,2]*(1 if face=='f' else -1)
        else:
            ok=(N[:,0]>.12) if face=='o' else (N[:,0]<-.12); d=(V[:,2]-x)**2+(V[:,1]-h)**2; ext=V[:,0]*(1 if face=='o' else -1)
        ok=ok&where; idx=np.flatnonzero(ok); dd=d[idx]; near=idx[dd<dd.min()+1.2]
        i=near[np.argmax(ext[near])]; return V[i],N[i]
    def line(s,pts,part,n=48):
        where=s.mask(part)>.35
        P=[];Nn=[];ws=[];hs=[]
        for p in pts:
            x,h,face,w,H=p; a,b=s.at(x,h,face,where); P.append(a);Nn.append(b);ws.append(np.broadcast_to(w,2));hs.append(H)
        P,Nn,ws,hs=map(np.array,(P,Nn,ws,hs)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
        t=np.linspace(0,L[-1],n)
        c=lambda y: Pc(L,y,axis=0)(t) if len(L)>2 else np.array([np.interp(t,L,q) for q in y.T]).T if y.ndim>1 else np.interp(t,L,y)
        N=c(Nn); return c(P),N/np.linalg.norm(N,axis=1,keepdims=True),c(ws),c(hs)
    def mask(s,part):
        if part is None: return np.ones(len(s.V))
        if part=='body': return s.body
        if part=='limb': return s.limb
        return sum(s.parts[p] for p in part.split('+'))
    def field(s,pts,part,reach=1.):
        """For the vertices near a stroke: index, q = distance over width, height, and along."""
        C,N,w,H=s.line(pts,part); wmax=w.max()*reach
        lo,hi=C.min(0)-wmax-2,C.max(0)+wmax+2
        idx=np.flatnonzero(((s.V>lo)&(s.V<hi)).all(1)&(s.mask(part)>.02))
        V=s.V[idx]; T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)
        _,j=cKDTree(C).query(V); d=V-C[j]; nn=np.einsum('ij,ij->i',d,N[j]); d=d-nn[:,None]*N[j]
        tt=np.einsum('ij,ij->i',d,T[j]); inside=(j>0)&(j<len(C)-1); d=np.where(inside[:,None],d-tt[:,None]*T[j],d)
        side=np.einsum('ij,ij->i',d,np.cross(N[j],T[j])); width=np.where(side>0,w[j,0],w[j,1])
        dist=np.linalg.norm(d,axis=1); ok=np.einsum('ij,ij->i',s.N[idx],N[j])
        soft=ramp(-.15,.35,ok)*ramp(1.6*wmax+6,wmax+3,np.abs(nn))*np.clip(s.mask(part)[idx]*1.6,0,1)
        return idx,dist/np.maximum(.2,width),H[j],soft,side
    def belly(s,pts,part=None,k=.8,r=.5,layer=None):
        """A muscle: a dome along a line, full in the middle and quick at its edges."""
        idx,q,H,soft,_=s.field(pts,part); y=H*np.clip(1-q*q,0,1)**k*soft
        t=s.D if layer is None else layer; t[idx]=smax(t[idx],y,r); return t
    def add(s,pts,part=None,layer=None):
        """A soft swelling or a furrow, added to what is there."""
        idx,q,H,soft,_=s.field(pts,part,2.4); t=s.D if layer is None else layer; t[idx]+=H*np.exp(-q*q)*soft; return t
    def block(s,x,h,rx,rh,H,rot=0,p=2.6,k=.62,face='f',part='trunk',r=.35,layer=None):
        """A plate of the abdomen: a rounded rectangle with a full surface."""
        X,Y=s.V[:,0]-x,s.V[:,1]-h
        if face=='o': X=s.V[:,2]-x
        a=np.radians(rot); u=(np.cos(a)*X+np.sin(a)*Y)/rx; v=(-np.sin(a)*X+np.cos(a)*Y)/rh
        n=s.N[:,2] if face=='f' else -s.N[:,2] if face=='b' else s.N[:,0]
        idx=np.flatnonzero((np.abs(u)<1.05)&(np.abs(v)<1.05)&(n>.05)&(s.mask(part)>.02))
        y=H*np.clip(1-np.abs(u[idx])**p-np.abs(v[idx])**p,0,1)**k*ramp(.05,.4,n[idx])*np.clip(s.mask(part)[idx]*1.6,0,1)
        t=s.D if layer is None else layer; t[idx]=smax(t[idx],y,r); return t
    def region(s,outline,H,part='trunk',face='f',k=.6,layer=None,r=.4,n=360):
        """A broad plate inside a closed outline of (x, h, rim width, height at the rim's end)."""
        o=np.array([tuple(p)+(k,) if len(p)==4 else p for p in outline],float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([o,o[:1]])[:,:2],axis=0),axis=1))]
        from scipy.interpolate import CubicSpline
        cs=CubicSpline(L,np.vstack([o,o[:1]]),bc_type='periodic'); t=np.linspace(0,L[-1],n,endpoint=False); c=cs(t)
        c[:,2]=np.interp(t,L,np.r_[o[:,2],o[0,2]]); c[:,3]=np.interp(t,L,np.r_[o[:,3],o[0,3]]); c[:,4]=np.interp(t,L,np.r_[o[:,4],o[0,4]])
        nz=s.N[:,2] if face=='f' else -s.N[:,2]
        X=s.V[:,0] ; Y=s.V[:,1]
        idx=np.flatnonzero((X>c[:,0].min())&(X<c[:,0].max())&(Y>c[:,1].min())&(Y<c[:,1].max())&(nz>.03)&(s.mask(part)>.02))
        from matplotlib.path import Path as MP
        P=np.column_stack([X[idx],Y[idx]]); ins=MP(c[:,:2]).contains_points(P); idx=idx[ins]; P=P[ins]
        # soft minimum of distance over rim width: no ridges along the middle
        dd,jj=cKDTree(c[:,:2]).query(P,k=60)
        best=np.full(len(P),0.); 
        q=np.zeros((len(P),)); 
        allq=np.empty((len(P),0))
        step=4; cc_=c[::step]
        d=np.sqrt(((P[:,None,:]-cc_[None,:,:2])**2).sum(2))/cc_[None,:,2]
        d[:,0]=np.minimum(d[:,0],9)
        beta=9.; m=d.min(1); q=m-np.log(np.exp(-beta*(d-m[:,None])).sum(1))/beta+np.log(3.)/beta
        q=np.clip(np.minimum(q,dd[:,0]/c[jj[:,0],2]+.0),0,1)
        far=1/(((P[:,None,:]-cc_[None,:,:2])**2).sum(2)+4)**1.5; far/=far.sum(1,keepdims=True); hw=far@cc_[:,3]; kk=far@cc_[:,4]
        y=(H if np.isscalar(H) else H(P[:,0],P[:,1]))*hw*(1-(1-q)**2)**kk*ramp(.03,.3,nz[idx])
        t=s.D if layer is None else layer; t[idx]=smax(t[idx],y,r); return t
    def guard(s):
        o=~s.mid; s.V[o,0]=np.maximum(s.V[o,0],.015)
    def push(s,vec,amount): s.V+=vec*amount[:,None]
    def apply(s,A,D=None,smooth=2):
        D=s.D if D is None else D
        s.V+=s.N*D[:,None]; s.D[:]=0; s.guard(); s.relax(A,smooth); s.refresh()
    def bonds(s):
        """Cotangent weights and areas: smoothing that does not depend on how the triangles lie."""
        if getattr(s,'K',None) is None:
            from scipy.sparse import coo_matrix
            f,V,n=s.f,s.V,len(s.V); I=[];J=[];X=[]; area=np.zeros(n)
            for k in range(3):
                i,j,o=f[:,k],f[:,(k+1)%3],f[:,(k+2)%3]; u,w=V[i]-V[o],V[j]-V[o]; cr=np.linalg.norm(np.cross(u,w),axis=1)
                cot=np.clip(np.einsum('ij,ij->i',u,w)/np.maximum(cr,1e-9),.06,4); I+=[i,j]; J+=[j,i]; X+=[cot,cot]; area+=np.bincount(i,cr/6,n)
            s.K=coo_matrix((np.concatenate(X),(np.concatenate(I),np.concatenate(J))),(n,n)).tocsr(); s.sum=np.asarray(s.K.sum(1)).ravel(); s.area=np.maximum(area,1e-3)
        return s.K,s.sum,s.area
    def calm(s,A,mask,sigma):
        """Smooth over a wide radius at once, in units of length: one implicit step of diffusion where the mask says so."""
        from scipy.sparse import diags
        from scipy.sparse.linalg import cg
        K,_,area=s.bonds(); idx=np.flatnonzero(mask>1e-3); grow=np.zeros(len(s.V),'f'); grow[idx]=1; ring=np.flatnonzero((A@grow+grow)>0)
        B=K[ring][:,ring]; m=np.where(mask[ring]>1e-3,mask[ring],0); a=np.sqrt(np.clip(m,1e-6,1)*(sigma*.45)**2)
        Wt=(diags(a)@B@diags(a)).tocsr()*.5; ar=area[ring]; M=diags(ar+np.asarray(Wt.sum(1)).ravel())-Wt; fixed=m<=0
        out=s.V[ring].copy(); pre=diags(1/M.diagonal())
        on=s.mid[ring]; hold=diags(on*1e5); Mx=M+hold; px=diags(1/Mx.diagonal())
        for k in range(3):
            # the middle line stays the middle
            x,info=cg(Mx if k==0 else M,ar*s.V[ring,k],x0=s.V[ring,k],rtol=1e-6,maxiter=600,M=px if k==0 else pre); out[:,k]=x
        out[fixed]=s.V[ring][fixed]; on=s.mid[ring]; out[on,0]=0; s.V[ring]=out; s.K=None; s.guard()
    def relax(s,A,n,mask=None,lam=.5):
        if half.DRAFT: n,lam=max(1,round(n/4)),(lam if n>=3 else lam*n/4)
        K,deg,_=s.bonds(); m=np.full(len(s.V),lam) if mask is None else mask*lam
        for _ in range(n):
            d=(K@s.V)/deg[:,None]-s.V; d[s.mid,0]=0; s.V+=d*m[:,None]
        s.guard()
