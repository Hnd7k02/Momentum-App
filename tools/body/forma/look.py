"""The studio light of the app, first in numpy. The shader is this file in GLSL."""
import numpy as np, clay, half, time
from scipy.sparse import csr_matrix
def unit(a): a=np.array(a,float); return a/np.linalg.norm(a)
def soft(n,l,w): d=n@unit(l); return .5*(d+np.sqrt(d*d+w*w))
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
GREY=np.array([.655,.655,.700]); MINT=np.array([.175,.80,.41]); AMBER=np.array([1.02,.47,.055]); CLOTH=np.array([.215,.215,.25])
def shade(n,v,ao,cav,albedo,cloth=0.,tinted=0.):
    k=soft(n,(-.46,.80,.72),.22); fill=soft(n,(.80,.18,.62),.45); sky=soft(n,(0,1,-.25),.30); low=soft(n,(.1,-1,.35),.2)
    nv=np.clip(np.einsum('ij,ij->i',n,v),0,1); fr=1-nv
    L=np.array([.075,.075,.088])+np.outer(k,[.80,.79,.785])+np.outer(fill,[.235,.235,.25])+np.outer(sky,[.115,.12,.145])+np.outer(low,[.055,.055,.065])
    occ=ao**1.25
    c=albedo*L*(occ*(1+.55*cav))[:,None]
    # shadows inside a pigment stay coloured
    h=unit((-.46,.80,.72)); hv=v+h; hv/=np.linalg.norm(hv,axis=1,keepdims=True)
    sp=np.maximum(0,np.einsum('ij,ij->i',n,hv))
    dull=(1-.75*cloth)*(1-.45*tinted)
    c+=np.outer(ao*dull*(.10*sp**14+.05*sp**60),[1,1,1.02])
    rim=soft(n,(.80,.42,-.52),.10)+.85*soft(n,(-.82,.30,-.50),.10)+.35*soft(n,(0,1,-.3),.1)
    c+=np.outer(ao*(1-.6*cloth)*fr**2.6*rim*.62,[.86,.89,1.0])
    o=np.maximum(0,c-.70); c=c+o/(1+2.4*o)-o
    return np.where(c<=.0031308,12.92*c,1.055*np.clip(c,0,1)**(1/2.4)-.055)
def bake(Y,fm,n,samples=56,reach=None):
    """Occlusion and hollows for each vertex."""
    from embreex.mesh_construction import TriangleMesh
    from embreex.rtcore_scene import EmbreeScene
    sc=EmbreeScene(); TriangleMesh(sc,Y.astype('f'),fm.astype('i'))
    return clay.occlusion(sc,Y,n,0,samples,bias=.25)
def cavity(Y,A,n,steps=((3,1.0),(14,1.0))):
    """Mean curvature at two scales: ridges above nought, hollows beneath."""
    deg=np.asarray(A.sum(1)).ravel()[:,None]; out=0; P=Y.copy(); done=0
    for k,w in steps:
        while done<k: P=(P+(A@P)/deg)/2; done+=1
        d=np.einsum('ij,ij->i',Y-P,n)/np.sqrt(k); out=out+w*d
    return out
def full(V,f,samples=56):
    Vm,fm,_=half.mirror(V,f); Y=Vm*[1,-1,1]+[0,536,0]; e=Y[fm]
    if np.einsum('ij,ij->i',e[:,0],np.cross(e[:,1],e[:,2])).sum()<0: fm=fm[:,::-1]
    n=clay.normals(Y,fm); m=len(Y)
    A=csr_matrix((np.ones(3*len(fm)),(fm.ravel(),np.roll(fm,1,1).ravel())),(m,m)); A=((A+A.T)>0).astype('f')
    ao=bake(Y,fm,n,samples); ao=(ao+(A@ao)/np.asarray(A.sum(1)).ravel())/2
    cav=np.clip(cavity(Y,A,n)*2.2,-.75,.45)
    return Y,fm,n,A,ao,cav
def render(M,az=0,el=0,center=(0,268,0),height=560,size=(430,896),colour=None,bg=(.27,.21,.80)):
    Y,fm,n,A,ao,cav=M; w,h=size
    hit,ok,eye,R,p,_=clay.cast(Y,fm,az,el,np.array(center,float),height,(w*2,h*2))
    prim=hit['primID'][ok]; u,q=hit['u'][ok],hit['v'][ok]; b=np.column_stack([1-u-q,u,q]); t=fm[prim]
    nn=np.einsum('ij,ijk->ik',b,(n@R.T)[t]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    P=np.einsum('ij,ijk->ik',b,Y[t]); a=(b*ao[t]).sum(1); c=(b*cav[t]).sum(1)
    alb,cl,ti=colour(P) if colour else (np.broadcast_to(GREY,P.shape),np.zeros(len(P)),np.zeros(len(P)))
    img=np.empty((w*h*4,3)); img[:]=bg; img[ok]=shade(nn,eye[ok],a,c,alb,cl,ti)
    img=np.clip(img,0,1).reshape(h*2,w*2,3); return (img[::2,::2]+img[1::2,::2]+img[::2,1::2]+img[1::2,1::2])/4
