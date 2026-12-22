"""Where the base was closed over eyes and mouth hundreds of points lie in one knot: the face is laid anew, from the brow to the neck, over one even form."""
import numpy as np, half, forms
from scipy.optimize import least_squares
from scipy.interpolate import PchipInterpolator as Pc
from regraph import lay,heal,tilted,open_up
def fit(u,v,w,deg):
    cu,cv=u.mean(),v.mean(); B=lambda u,v: np.column_stack([((u-cu)/8)**i*((v-cv)/8)**j for i in range(2*deg+1) for j in range(2*deg+1-i)]); c=np.linalg.lstsq(B(u,v),w,rcond=None)[0]; return lambda u,v: B(np.asarray(u,float),np.asarray(v,float))@c
def face(V,W):
    """Half width, depth and fullness of the face from row to row, read from the sculpt and made even."""
    x,h,z=V.T; hd=W[:,0]>.5; rows=np.arange(12,62.1,2.); out=[]
    for r in rows:
        m=hd&(np.abs(h-r)<.9)&(z>17)&((x-10.5)**2+(h-40)**2>6**2)&(x<21); X,Z=x[m],z[m]; w=1/(1+np.bincount((X*2).astype(int),minlength=60)[(X*2).astype(int)])
        f=lambda q: (14+q[1]*np.clip(1-(X/q[0])**q[2],1e-6,1)**(1/q[2])-Z)*np.sqrt(w)*(X<.9*q[0])
        out.append(least_squares(f,[22,30,2.4],bounds=([17,24,1.8],[30,36,3.4])).x)
    out=np.array(out); t=(rows-36)/26; c=[np.polyfit(t,out[:,k],4) for k in range(3)]; s=np.array([np.polyval(q,t) for q in c]).T; print('rows',np.abs(s-out).max(0).round(2),s[[0,6,12,18,25]].round(1).tolist())
    # below the last row the jaw goes on as it was drawn
    a0,b0=np.interp(60,[56,61],[18.9,18.3]),np.interp(60,[57,63],[30.1,28.7]); A=np.interp(60,rows,s[:,0]); B=np.interp(60,rows,s[:,1]); lo=np.array([64,68,72,80]); 
    ja=np.interp(lo,[61,66,71,80],[18.3,17.2,15.6,12]); jb=np.interp(lo,[57,63,68,72,80],[30.1,28.7,27.2,25.8,23]); R=np.r_[rows,lo]; wt=np.r_[np.ones(len(rows)),np.full(len(lo),.8)]; sc=lambda h:(np.asarray(h,float)-46)/34; ca=np.polyfit(sc(R),np.r_[s[:,0],ja*A/a0],6,w=wt); cb=np.polyfit(sc(R),np.r_[s[:,1],jb*B/b0],6,w=wt); pa=lambda h: np.polyval(ca,sc(h)); pb=lambda h: np.polyval(cb,sc(h)); print('smooth',[(int(q),round(float(pa(q)),1),round(float(pb(q)),1)) for q in (20,30,40,50,60,66,70,76,80)]); pp=lambda h: np.interp(h,rows,s[:,2])
    return lambda P: (lambda x,h,z: (((x/pa(np.clip(h,12,80)))**pp(h)+(np.maximum(z-14,0)/pb(np.clip(h,12,80)))**pp(h))**(1/pp(h))-1)*np.where(z>14,22,19))(np.abs(P[:,0]),P[:,1],P[:,2])
def head(V,f,W,step=None):
    step=step or (1.1 if half.DRAFT else .7); mid=half.MID.copy(); ax=tilted(45); u,v,w=ax[0](V); x,h,z=V.T; k=3.0; S=face(V,W)
    plane=lambda P: (P[:,1]-70.4+.34*(38-P[:,2]))*.947
    both=lambda P: (lambda s,g_: .5*(s+g_+np.sqrt((s-g_)**2+k*k)))(S(P)+0.,plane(P))
    nk=(x<15)&(h>80)&(h<93)&(z>5)&(W[:,0]+W[:,1]>.5)
    U=lambda u,v: np.column_stack([np.ones_like(u),(v-42)/10,(u/14)**2,(u/14)**4,(u/14)**2*(v-42)/10]); cn=np.linalg.lstsq(U(u[nk],v[nk]),w[nk],rcond=None)[0]; N=lambda u,v: U(u,v)@cn
    def H(u,v):
        u,v=np.asarray(u,float),np.asarray(v,float); lo,hi=np.full(len(u),22.),np.full(len(u),95.)
        for _ in range(30):
            m=(lo+hi)/2; out=both(ax[1](u,v,m))>0; hi=np.where(out,m,hi); lo=np.where(out,lo,m)
        a,b=(lo+hi)/2,N(u,v); b=np.where(v<20,-50,b); return .5*(a+b+np.sqrt((a-b)**2+2.6**2))
    ru=lambda v: np.interp(v,[-20,-6,8,18,28,44],[16,17.5,17.5,15.6,14.2,14]); shape=lambda u,v: (1-((np.abs(u)/ru(v))**5+(np.abs(v-15.4)/27.2)**5)**.2)*14
    V,f,W,mid,r,_=open_up(V,f,W,mid,ax,shape,(z>6)&(h<96)&(h>12)&(x<20)&(W[:,0]+W[:,1]>.5)); V,f,W,mid,_,_=lay(V,f,W,mid,r,ax,H,step,log='face',around=(V[:,2]>4)&(V[:,0]<21)&(W[:,0]+W[:,1]>.5)); half.MID=mid; V=heal(V,f,W,lay.border,1.6,3)
    # the angle of the jaw, seen from the side
    x,h,z=V.T; hd=W[:,0]+W[:,1]>.5; r2=((z-14.5)/6)**2+((h-55.5)/6)**2; nr=hd&(x>12)&(r2>1.0)&(r2<2.6)&~((h<51)&(z<11)); G=fit(z[nr],h[nr],x[nr],1); print('jaw off by',np.abs(G(z[nr],h[nr])-x[nr]).max().round(2))
    from regraph import SIDE,oval
    V,f,W,mid,r,_=open_up(V,f,W,mid,SIDE,oval(14.5,6,55.5,6,2.4),hd&(x>12)); V,f,W,mid,_,_=lay(V,f,W,mid,r,SIDE,G,step,log='jaw',around=(V[:,0]>12)&(W[:,0]+W[:,1]>.5),band=3.); half.MID=mid; V=heal(V,f,W,lay.border,1.6,3); return V,f,W
