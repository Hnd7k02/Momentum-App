"""Shorts as real cloth, and the muscle groups cut along smooth lines."""
import numpy as np, half
from brush import Clay, ramp, g
from scipy.interpolate import PchipInterpolator as Pc

def cut(V,f,att,field,tag,snap=.12):
    """Divide triangles where the field changes sign. att: dict of per-vertex arrays; tag: per-triangle labels."""
    F=field.copy(); a,b=F[f],None
    # a crossing close to a point moves onto the point
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); p,q=F[e[:,0]],F[e[:,1]]; x=p*q<0; t=np.zeros(len(e)); t[x]=p[x]/(p[x]-q[x])
    near=np.zeros(len(V),bool); near[e[x&(t<snap),0]]=True; near[e[x&(t>1-snap),1]]=True; F[near]=0
    s=np.sign(F)[f]; mix=(s.max(1)>0)&(s.min(1)<0)
    keep=~mix; T=f[mix]; S=s[mix]; L=tag[mix]
    out=[f[keep]]; lab=[tag[keep]]; n=len(V)
    pairs=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); signs=np.concatenate([S[:,0]*S[:,1],S[:,1]*S[:,2],S[:,2]*S[:,0]])
    k=np.sort(pairs,1); u,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel(); cross=np.zeros(len(u),bool); cross[inv[signs<0]]=True
    new=-np.ones(len(u),int); new[cross]=n+np.arange(cross.sum()); c=u[cross]; w=(F[c[:,0]]/(F[c[:,0]]-F[c[:,1]]))[:,None]
    mixv=lambda A: np.concatenate([A,(A[c[:,0]]*(1-w)+A[c[:,1]]*w) if A.ndim>1 else A[c[:,0]]*(1-w[:,0])+A[c[:,1]]*w[:,0]])
    V2=mixv(V); att={k_:mixv(v) for k_,v in att.items()}
    m=new[inv].reshape(3,-1).T     # point on edge 0-1, 1-2, 2-0
    for r in range(3):
        t=np.roll(T,-r,1); e_=np.roll(m,-r,1); z=np.roll(S,-r,1)
        one=(z[:,0]==0)&(e_[:,1]>=0)                            # through a corner
        out+=[np.column_stack([t[one,0],t[one,1],e_[one,1]]),np.column_stack([t[one,0],e_[one,1],t[one,2]])]; lab+=[L[one]]*2
        two=(e_[:,0]>=0)&(e_[:,2]>=0)                           # corner 0 alone on its side
        out+=[np.column_stack([t[two,0],e_[two,0],e_[two,2]]),np.column_stack([e_[two,0],t[two,1],t[two,2]]),np.column_stack([e_[two,0],t[two,2],e_[two,2]])]; lab+=[L[two]]*3
    f2=np.concatenate(out); l2=np.concatenate(lab); good=(f2[:,0]!=f2[:,1])&(f2[:,1]!=f2[:,2])&(f2[:,2]!=f2[:,0])
    return V2,f2[good],att,l2[good]

curve=lambda pts: (lambda P: Pc(P[:,0],P[:,1],extrapolate=True))(np.array(pts,float))
# where the cloth begins and ends, seen from the front and the back
WAIST_F=curve([(0,235.6),(15,234.9),(30,232.6),(43,229.4),(60,227)]); WAIST_B=curve([(0,233.5),(15,233),(30,231.3),(43,229),(60,227)])
HEM_F=curve([(0,322),(12,321),(28,319.8),(45,318.8),(62,317.6)]); HEM_B=curve([(0,323),(12,322.4),(28,322),(45,320.6),(62,317.6)])
def blend(z,a,b,lo=-6,hi=14): t=ramp(lo,hi,z); return a*(1-t)+b*t
def waist(P): x,h,z=P.T; return h-blend(z,WAIST_B(x),WAIST_F(x))
def hem(P): x,h,z=P.T; return blend(z,HEM_B(x),HEM_F(x))-h

def valley(V,on):
    """What the cloth does between the two halves of the seat: a soft valley, read from the slopes beside it."""
    rows=np.arange(233.,289.,2.); C=[]
    for r in rows:
        m=on&(np.abs(V[:,1]-r)<1.3)&(V[:,2]<4)&(V[:,0]>3.4)&(V[:,0]<17); x,w=V[m,0],-V[m,2]; b=(x/1.3).astype(int); X,Y=[],[]
        for k in np.unique(b): q=b==k; i=np.argmax(w[q]); X.append(x[q][i]); Y.append(w[q][i])
        X=np.array(X)/14; C.append(np.linalg.lstsq(np.column_stack([np.ones_like(X),X**2,X**4]),np.array(Y),rcond=None)[0] if len(X)>3 else C[-1])
    t=(rows-261)/28; co=[np.polyfit(t,np.array(C)[:,k],5) for k in range(3)]
    def H(u,v):
        t=(np.clip(v,233,288)-261)/28; q=np.asarray(u)/14; c0,c1,c2=(np.polyval(k,t) for k in co); z=c0+c1*q**2+c2*q**4; side=c0+c1+c2
        return side+(z-side)*(.38+.62*ramp(240,268,v))      # the band spans the furrow of the back
    return H
def clothe(c):
    """A shell of cloth over the hips. Returns V, f, W, cloth per triangle, and the points of its edge."""
    V,f,W=c.V,c.f,c.W; hand=(W[:,2]+W[:,3]+W[:,4])>.5
    body=np.where(hand,-9.,np.minimum(waist(V),hem(V)))
    V,f,att,_=cut(V,f,dict(W=W),body,np.zeros(len(f),int)); W=att['W']
    half.MID=np.abs(V[:,0])<1e-7; hand=(W[:,2]+W[:,3]+W[:,4])>.5
    ce=V[f].mean(1); on=(np.minimum(waist(ce),hem(ce))>0)&~hand[f].any(1); inside=np.zeros(len(V),bool); inside[f[on].ravel()]=True
    edge=np.zeros(len(V),bool); edge[f[~on].ravel()]=True; edge&=inside
    # the edge lies on its curve to the point
    top=edge&(V[:,1]<275)
    for _ in range(2): V[top,1]-=waist(V[top]); lowe=edge&~top; V[lowe,1]+=hem(V[lowe])
    A=half.adjacency(len(V),f); k=Clay(V,f,W); w,b=waist(V),hem(V); d=np.where(inside,np.minimum(np.maximum(w,0),np.maximum(b,0)),0); d[edge]=0
    # the cloth spans the hollows of the skin and never lies beneath it
    skin=V.copy(); S=Clay(V.copy(),f,W); m=inside*ramp(0,7,d); S.calm(A,m,17); lift=np.einsum('ij,ij->i',S.V-skin,k.N); lift=.5*(lift+np.sqrt(lift**2+.5))-.35; lift=np.clip(lift,0,7)*m
    C=Clay(V.copy(),f,W); C.D=lift; C.apply(A,smooth=0); C.K=None; C.relax(A,10,m); C.refresh()
    x,h,z=C.V.T; r=inside.astype(float)
    # a soft front and a few folds that run from the crotch and the hip
    C.block(0,264,14.5,21,2.7,p=2.1,k=1.1,part='trunk+leg',r=.6); C.D*=r; C.apply(A,smooth=0); C.relax(A,12,m); C.refresh()
    for pts in ([(9,281,'f',1.5,0.105),(17,274,'f',1.9,0.525),(27,266,'f',2.2,0.42),(38,259,'f',2.6,0.07)],[(12,289,'f',1.6,0.07),(21,284,'f',1.9,0.49),(33,279,'f',2.4,0.385),(46,275,'f',2.8,0.07)],
                [(14,299,'f',1.6,0.07),(24,296,'f',2.0,0.35),(37,293,'f',2.6,0.245),(49,291,'f',3,0.035)],[(7,274,'f',1.4,0.07),(13,264,'f',1.7,0.315),(22,253,'f',2.2,0.245),(31,246,'f',2.6,0.035)],
                [(20,313,'f',1.8,0.035),(33,309,'f',2.2,0.28),(47,310,'f',2.6,0.07)],
                [(5,283,'b',1.5,0.07),(14,281,'b',1.9,0.525),(27,283,'b',2.4,0.42),(42,279,'b',3,0.07)],[(9,293,'b',1.6,0.07),(20,292,'b',2,0.42),(33,293,'b',2.6,0.28),(47,289,'b',3,0.035)],[(14,307,'b',1.8,0.035),(28,305,'b',2.2,0.28),(44,306,'b',2.8,0.07)]):
        C.add(pts,'trunk+leg')
    C.D*=r*ramp(8,13,w)*ramp(1,6,b); C.apply(A,smooth=0); C.refresh()
    # its thickness, with a rounded lip at both ends; the seams are drawn by the surface itself
    LIP=.8; t=LIP+(1.15-LIP)*np.sqrt(np.clip(1-(1-np.clip(d/.7,0,1))**2,0,1))
    P=C.V+C.N*(t*inside)[:,None]; P[half.MID,0]=0
    H=valley(P,inside&(d>.8)); q=inside&(P[:,2]<-6)&(P[:,0]<14)&(P[:,1]<243); u=P[q,0]; a_=-P[q,2]; b_=H(u,P[q,1])-.55*np.exp(-d[q]/.8); P[q,2]=-(a_+(np.maximum(a_,b_)-a_)*ramp(14,9,u))
    # the skin gives a little under the band
    press=(~inside)*(.22*np.exp(-np.maximum(0,-w)/2.6)*(w<0)*(w>-9)+.25*np.exp(-np.maximum(0,-b)/2.2)*(b<0)*(b>-8))*(~hand); skin=skin-k.N*press[:,None]
    # two copies of the edge: the skin's and the cloth's, and a wall between them
    n=len(V); Vn=np.where(inside[:,None],P,skin); ei=np.flatnonzero(edge); up=n+np.arange(len(ei)); re=np.arange(n); re[ei]=up
    low=n+len(ei)+np.arange(len(ei)); base=skin[ei]-k.N[ei]*press[ei,None]; lip=P[ei]
    Vn[ei]=skin[ei]; Vn=np.vstack([Vn,lip,skin[ei]-k.N[ei]*.03]); f2=f.copy(); f2[on]=re[f[on]]; Wn=np.vstack([W,W[ei],W[ei]])
    E=np.concatenate([f[on][:,[0,1]],f[on][:,[1,2]],f[on][:,[2,0]]]); E=E[edge[E].all(1)]
    key=lambda q: np.sort(q,1)@[1,n]; o=np.concatenate([f[~on][:,[0,1]],f[~on][:,[1,2]],f[~on][:,[2,0]]]); E=E[np.isin(key(E),key(o))]
    lo=np.zeros(n,int); lo[ei]=low; a,b_=E.T; wall=np.concatenate([np.column_stack([re[b_],re[a],lo[a]]),np.column_stack([re[b_],lo[a],lo[b_]])])
    F=np.concatenate([f2,wall]); cloth=np.r_[on,np.ones(len(wall),bool)]; pin=np.zeros(len(Vn),bool); pin[ei]=pin[up]=pin[low]=True
    mid=np.r_[half.MID,half.MID[ei],half.MID[ei]]; Vn[mid,0]=0
    # between the halves of the seat the skin folds deep into the body: the cloth does not
    from regraph import lay,heal,BACK,oval,open_up
    tag=cloth.astype(int); lay.border=None
    Vn=np.column_stack([Vn,pin]); Vn_,F,Wx,mid,reg,tag=open_up(Vn[:,:3],F,np.column_stack([Wn,pin]),mid,BACK,oval(0,13.5,261.5,22.5,5),(Vn[:,2]<8)&(Vn[:,0]<16)&~pin,tag)
    Vn_,F,Wx,mid,ex,_=lay(Vn_,F,Wx,mid,reg&(tag==1),BACK,H,.9 if not half.DRAFT else 1.6,dict(cloth=(tag==1,True)),log='seat'); cloth=ex['cloth']; half.MID=mid
    pin=Wx[:,-1]>.99; Wn=Wx[:,:-1]; rim=lay.border; Vn_=heal(Vn_,F,Wn,rim[rim[:,1]>240],3,7)
    return Vn_,F,Wn,cloth,pin

ARM=np.array([(110,68,6),(120,69.1,6.2),(130,70.8,5.6),(140,72,3.4),(150,74.2,3.2),(160,75.7,4.6),(170,77.2,6.2),(180,80.6,7.3),(190,85.2,7.9),(200,88.7,7.8),(210,91.3,7.9),(220,93.2,8.7),(230,96.3,9.9),(240,100.4,12),(250,104.7,15),(260,108.8,18.4),(280,117,25)],float)
AX,AZ=Pc(ARM[:,0],ARM[:,1]),Pc(ARM[:,0],ARM[:,2])
CHEST_TOP=curve([(0,104.4),(3,103.4),(8,101.6),(14,100.3),(22,99.3),(32,98.1),(42,96.4),(51,94.6),(60,93)])
CHEST_LOW=curve([(0,151.4),(3,153.2),(7,156.4),(13,159.8),(20,161.6),(28,161.7),(36,160),(44,156),(51,150),(56,143.4),(59,138),(64,130)])
SHOULDER_F=curve([(88,48.2),(96,50),(104,51.6),(114,53.4),(124,55),(133,56.2),(140,57.2),(150,58.4)])
SHOULDER_B=curve([(88,48.2),(96,49.4),(102,51),(110,54.5),(118,58),(127,60.4),(137,61.6),(148,62)])
DELTOID_LOW=curve([(-180,139),(-135,139.4),(-90,141.5),(-55,147),(-28,152),(-8,153.6),(12,152.6),(38,149),(65,145),(90,141.6),(135,139.4),(180,139)])
ELBOW=curve([(-180,195),(-135,191.5),(-90,188.6),(-45,188),(0,189.2),(45,192),(90,195),(135,196.6),(180,195)])
SIDE=curve([(120,6),(141,3),(160,.5),(185,-1.5),(210,-4),(236,-7),(260,-9)])
KNEE_F=curve([(20,376),(26,375),(31,370.5),(36,366.6),(41,365.4),(46,366.4),(51,369),(56,371),(62,371.5)]); KNEE_B=curve([(18,371),(30,369.5),(40,368),(50,369.5),(60,371)])
CALF_F=curve([(22,386),(28,390),(34,394.5),(42,396.5),(50,393.5),(57,389),(64,386)]); CALF_B=curve([(22,386),(32,388.4),(42,389),(52,388.2),(62,386)])
ANKLE=curve([(-20,492),(0,489),(20,485.5)])
def low(*a): return np.minimum.reduce([np.asarray(q,float) for q in a])
def groups(V,W):
    """One signed field per muscle group, painted one over the other in this order."""
    x,h,z=V.T; hh=np.clip(h,110,280); u,v=x-AX(hh),z-AZ(hh); phi=np.degrees(np.arctan2(v,u))
    limb=W[:,2]+W[:,3]+W[:,4]; trunk=1-limb; reach=(limb-.5)*30
    arm=np.where(h>150,reach,np.minimum(30,x-np.where(z>AZ(hh),SHOULDER_F(h),SHOULDER_B(h))))
    front=z-SIDE(np.clip(h,120,260))
    # the hood ends on the ridge of the shoulder: from the front it stays bare
    back=low(-z+1.5+.0*x+4*ramp(100,120,h),h-83-.12*np.minimum(x,40),250-h)
    outside=low(h-DELTOID_LOW(phi)-0,arm)
    cap=low(DELTOID_LOW(phi)-h,x-np.where(z>AZ(hh)-6,SHOULDER_F(h),SHOULDER_B(h)),limb*60-.5,(h-90))
    elbow=ELBOW(phi)-h; split=v+1.2-.9*ramp(150,190,h)
    d=np.array([.318,.937,.139]); wrist=258.-(h+(x-108.4)*d[0]/d[1]+(z-18)*d[2]/d[1])
    legz=np.interp(h,[290,320,350,380,410,440,470,500],[11,12.3,10,6,-2,-1,1,3]); quad=z+.5+.16*(x-34)-.35*(legz-10)
    return [('back',low(back,trunk*60-20)),('core',low(front,h-CHEST_LOW(np.minimum(x,62)),260-h,trunk*60-20)),
      ('chest',low(front,h-CHEST_TOP(x),CHEST_LOW(np.minimum(x,62))-h,SHOULDER_F(h)-x)),
      ('hamstringsGlutes',low(h-300,-quad,KNEE_B(x)-h,trunk*60-20)),('quadriceps',low(h-300,quad,np.where(z>4,KNEE_F(x),KNEE_F(x)*ramp(-6,4,z)+KNEE_B(x)*(1-ramp(-6,4,z)))-h,trunk*60-20)),
      ('calves',low(h-(CALF_B(x)+(CALF_F(x)-CALF_B(x))*ramp(-8,8,z)),ANKLE(z)-h,trunk*60-20)),
      ('triceps',low(outside,elbow,-split)),('biceps',low(outside,elbow,split)),('forearms',low(-elbow,wrist,reach)),('shoulders',cap)]
NAMES=['none','chest','back','shoulders','biceps','triceps','core','quadriceps','hamstringsGlutes','calves','forearms']
def divide(V,f,W,cloth,pin):
    lab=np.where(cloth,100,0); keep=np.isin(np.arange(len(f)),np.flatnonzero(cloth))
    # the cloth is left whole: only skin is divided
    sk=f[~cloth]; tag=np.zeros(len(sk),int); att=dict(W=W,p=pin.astype(float))
    for k in range(10):
        F=groups(V,att['W'])[k][1]; F=np.where(att['p']>.99,np.where(np.abs(F)<.12,.12,F),F)
        V,sk,att,tag=cut(V,sk,att,F,tag)
    G=groups(V[sk].mean(1),att['W'][sk].mean(1))
    for name,F in G: tag[F>0]=NAMES.index(name)
    return V,np.concatenate([sk,f[cloth]]),att['W'],np.r_[tag,np.full(cloth.sum(),100)],att['p']>.99
