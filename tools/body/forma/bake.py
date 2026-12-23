"""Mirror, bake light and hollows on the dense mesh, write it raw for the packer."""
import numpy as np, half, look, clay, sys, time
from multiprocessing import Pool
from scipy.sparse import csr_matrix
G={}
def work(r):
    from embreex.mesh_construction import TriangleMesh
    from embreex.rtcore_scene import EmbreeScene
    sc=EmbreeScene(); TriangleMesh(sc,G['Y'].astype('f'),G['f'].astype('i')); return clay.occlusion(sc,G['Y'][r[0]:r[1]],G['n'][r[0]:r[1]],0,G['s'],bias=.22)
def main(samples=72,procs=3):
    t=time.time(); d=np.load('out/parts_d.npz' if half.DRAFT else 'out/parts.npz'); V,f,lab,pin=d['V'],d['f'],d['lab'],d['pin']; half.MID=d['mid']
    # one half is enough for the light: the other is its mirror
    Vm,fm,src=half.mirror(V,f); Y=Vm*[1,-1,1]+[0,536,0]; e=Y[fm]; turn=np.einsum('ij,ij->i',e[:,0],np.cross(e[:,1],e[:,2])).sum()<0
    if turn: fm=fm[:,::-1]
    LL=np.r_[lab,lab]
    # the thin wall under the edge of the cloth takes no part in the light of the cloth above it
    P2=pin[src]; wall=(LL==100)&P2[fm].all(1); n=clay.normals(Y,fm[~wall]); under=~np.isin(np.arange(len(Y)),np.unique(fm[~wall])); n[under]=clay.normals(Y,fm[wall])[under]
    # the wall ends on the very points where the skin does: the surface is closed
    from scipy.spatial import cKDTree
    rim=np.flatnonzero(P2&np.isin(np.arange(len(Y)),np.unique(fm[LL!=100]))); Y=Y.copy(); lo=np.flatnonzero(under); d_,k_=cKDTree(Y[rim]).query(Y[lo]); print('wall to skin',d_.max().round(4),len(lo),len(rim),len(np.unique(k_))); Y[lo]=Y[rim[k_]]
    # where a line between two groups meets the cloth the skin has one point more: the wall gets it too
    for r in np.setdiff1d(rim,rim[k_]):
        w_=np.flatnonzero(wall); F_=fm[w_]; best=None
        for i in range(3):
            a_,b_=F_[:,i],F_[:,(i+1)%3]; ok=under[a_]&under[b_]; A_,B_=Y[a_],Y[b_]; ab=B_-A_; u_=np.einsum('ij,ij->i',Y[r]-A_,ab)/np.maximum(1e-12,(ab**2).sum(1)); q_=np.linalg.norm(A_+u_[:,None]*ab-Y[r],axis=1); q_[~ok|(u_<=0)|(u_>=1)]=9; j=q_.argmin()
            if best is None or q_[j]<best[0]: best=(q_[j],w_[j],i)
        assert best[0]<.05,best; t_,i=best[1:]; a_,b_,c_=fm[t_][[i,(i+1)%3,(i+2)%3]]; k=len(Y)
        Y=np.vstack([Y,Y[r]]); Vm=np.vstack([Vm,Vm[r]]); src=np.r_[src,src[r]]; n=np.vstack([n,n[a_]]); under=np.r_[under,True]; P2=np.r_[P2,True]; LL=np.r_[LL,100]; wall=np.r_[wall,True]; fm=np.vstack([fm,[[k,b_,c_]]]); fm[t_]=[a_,k,c_]
    m=len(V); G.update(Y=Y,f=fm,n=n,s=samples)
    cuts=np.linspace(0,m,procs*4+1).astype(int)
    with Pool(procs) as p: ao=np.concatenate(p.map(work,list(zip(cuts[:-1],cuts[1:]))))
    G['Y']=G['f']=None; ao=ao[src]; N=len(Y)
    # copies of one point at the edge of the cloth share the smoothing only with their own side
    A=csr_matrix((np.ones(3*len(fm)),(fm.ravel(),np.roll(fm,1,1).ravel())),(N,N)); A=((A+A.T)>0).astype('f'); deg=np.asarray(A.sum(1)).ravel()
    for _ in range(3): ao=(ao+(A@ao)/deg)/2
    cav=np.clip(look.cavity(Y,A,n)*2.2,-.75,.45); L=LL; cl=np.zeros(N); cl[fm[L==100].ravel()]=1
    # where the cloth ends it lies on the skin: one even shadow along the edge, and one even light along the cloth's own
    import parts; Q=np.column_stack([np.abs(Vm[:,0]),Vm[:,1],Vm[:,2]]); w,b=parts.waist(Q),parts.hem(Q); W=d['W'][src]; tr=W[:,1]+W[:,5]+W[:,6]>.5; sk=np.zeros(N,bool); sk[fm[L!=100].ravel()]=True
    S=lambda a_,b_,t: (lambda q: q*q*(3-2*q))(np.clip((t-a_)/(b_-a_),0,1)); mix=lambda a_,b_,t: a_+(b_-a_)*t
    fall=lambda t,lo: lo+(1-lo)*np.clip(t,0,1)**.7
    up=sk&tr&(w<.05)&(Q[:,1]<260); dn=sk&tr&(b<.05)&(Q[:,1]>300)
    ao=np.where(up,mix(ao,np.maximum(ao,.93),S(9,4,-w))*fall(-w/2.4,.58),ao); ao=np.where(dn,mix(ao,np.maximum(ao,.86),S(16,5,-b))*fall(-b/4.5,.42),ao)
    cav=np.where(up,cav*S(1.5,5,-w),np.where(dn,cav*S(2,7,-b),cav))
    ao=np.where((cl>0)&(w<4)&(w<b),mix(.92,ao,S(1,4,w)),ao); ao=np.where((cl>0)&(b<4)&(b<w),mix(.84,ao,S(1,4,b)),ao)
    # nearly as light as the band itself: darker, it stood along the waist as a row of dots on a phone
    # Diffuse light on the rear knee and heel without a bright ridge.
    rear=S(5,-7,Q[:,2])
    mask=rear*(S(349,368,Q[:,1])*S(405,389,Q[:,1])+S(478,507,Q[:,1]))
    cav=mix(cav,np.minimum(0,cav)*.45,mask)
    ao*=1-.085*mask
    cav*=1-.65*rear*S(88,118,Q[:,1])*S(240,208,Q[:,1])*tr
    ao[under]=.8
    # on cloth two channels say how far a point is from the seams: across the waist and hem, and from the side seam
    far=.5+.5*np.clip(1-w/14,0,1)-.5*np.clip(1-b/14,0,1); far=np.where(cl>0,far,.5)
    side=np.clip((Q[:,2]-6-.03*(Q[:,1]-275))/8,-1,1); cav=np.where(cl>0,side,cav)
    print('ao',np.percentile(ao,[1,25,50,75,99]).round(3),'cavity',np.percentile(cav,[1,10,50,90,99]).round(3),round(time.time()-t,1))
    out='out/raw'; open(out+'.json','w').write('{"points":%d,"triangles":%d}'%(N,len(fm)))
    Y.astype('<f4').tofile(out+'.pos'); n.astype('<f4').tofile(out+'.nrm'); np.column_stack([ao,cav,cl,far]).astype('<f4').tofile(out+'.col'); fm.astype('<u4').tofile(out+'.idx'); L.astype('u1').tofile(out+'.lab'); P2.astype('u1').tofile(out+'.pin')
if __name__=='__main__': main(int(sys.argv[1]) if len(sys.argv)>1 else 72)
