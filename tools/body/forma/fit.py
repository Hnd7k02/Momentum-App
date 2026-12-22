"""Carry the base onto the outline of the reference: heights first, then widths part by part."""
import json
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
from scipy.ndimage import gaussian_filter1d

def curve(t,pairs):
    a,b=np.array(pairs,float).T; return Pc(a,b)(np.clip(t,a[0],a[-1]))
TRUNK=[(0,0),(71,70.6),(86,87),(101,103),(130,135),(152,159),(180,188),(208.6,217),(240,249),(268,279),(320,327),(376,378),(430,430),(480,482),(536,536)]
ARM=[(80,80),(100,101),(111,112),(140,146),(187,199),(225,234),(258.6,264.5),(285,292),(309.5,319),(330,340)]

OUTLINE=json.loads((Path(__file__).parent/'outline.json').read_text())
row=lambda k: np.array([np.nan if v is None else v for v in OUTLINE[k]],float)
def target():
    """Half outline of the reference, left and right averaged: per h the arm's, the trunk's and the leg's edges."""
    return row('heights'),{k:row(k) for k in ['trunk','armo','armi','lego','legi']}

def edges(x,h,mask,hs,q=None):
    """Smallest and largest x of the vertices of a part around each height."""
    X,H=x[mask],h[mask]; lo=np.full(len(hs),np.nan); hi=lo.copy()
    o=np.argsort(H); X,H=X[o],H[o]
    for i,t in enumerate(hs):
        a,b=np.searchsorted(H,[t-1.6,t+1.6])
        if b-a>5: lo[i],hi[i]=X[a:b].min(),X[a:b].max()
    return lo,hi

def fill(hs,v,s=2.0):
    ok=np.isfinite(v); u=np.interp(hs,hs[ok],v[ok]); return gaussian_filter1d(u,s)

def ramp(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

def TOPS(xs):
    """The upper contour of neck and shoulder in the reference, by distance from the middle."""
    assert (xs==row('across')).all(); return row('top')

def smooth_offset(hs,o,ok,s=5.,fade=14.):
    """An offset known at some heights: smoothed, and running out where it is not known."""
    w=ok.astype(float); v=np.where(ok,o,0.); k=s/(hs[1]-hs[0])
    num,den=gaussian_filter1d(v,k,mode='nearest'),gaussian_filter1d(w,k,mode='nearest')
    a,b=hs[ok][0],hs[ok][-1]; dist=np.maximum(0,np.maximum(a-hs,hs-b))
    near=np.interp(hs,hs[ok],(num/np.maximum(1e-6,den))[ok])
    return near*(1-ramp(2,fade+2,dist))

def outline(V,W,hs):
    x,h,_=V.T; x=np.abs(x); arm=W[:,2]+W[:,3]+W[:,4]; leg=W[:,5]+W[:,6]+W[:,7]
    ai,ao=edges(x,h,arm>.5,hs); _,sh=edges(x,h,(arm+W[:,1])>.5,hs); ao=np.where(hs<142,sh,ao)
    _,bo=edges(x,h,((W[:,1]+leg)>.5)&(arm<.25),hs); li,_=edges(x,h,leg>.5,hs)
    return dict(ao=ao,ai=ai,bo=bo,li=li)

def warp(V,W,rounds=4):
    x,h,z=V.T; s=np.sign(x); arm=W[:,2]+W[:,3]+W[:,4]; leg=W[:,5]+W[:,6]+W[:,7]
    h=(1-arm)*curve(h,TRUNK)+arm*curve(h,ARM); x=np.abs(x)
    hs,T=target()
    t=dict(ao=np.where(hs<140,np.where(hs>98,T['trunk'],np.nan),T['armo']),ai=np.where(hs<150,np.nan,T['armi']),
           bo=np.where(hs<164,np.nan,np.where(hs<280,T['trunk'],np.where(hs>297,T['lego'],np.nan))),li=np.where(hs<298,np.nan,T['legi']))
    t['bo'][(hs>140)&(hs<144)]=58.
    x=x*(1+W[:,0]*(curve(h,[(0,.72),(4,.80),(8,.94),(12,1.0),(20,1.052),(30,1.035),(42,1.03),(50,1.0),(54,.99),(60,1.03),(66,1.04),(76,1.0)])-1))
    for r in range(rounds):
        m=outline(np.column_stack([x,h,z]),W,hs); o={}
        for k in t:
            e=t[k]-m[k]; ok=np.isfinite(e)
            if k=='ao': ok&=~((hs>138)&(hs<146))
            o[k]=smooth_offset(hs,e,ok,s=[9,7,5,4][min(r,3)])
            m[k]=np.interp(hs,hs[np.isfinite(m[k])],m[k][np.isfinite(m[k])])
        at=lambda c: np.interp(h,hs,c)
        # arm: inside to outside; above the armpit only the outside
        ai=np.where(hs<150,np.minimum(m['ai'],56),m['ai'])
        u=np.clip((x-at(ai))/np.maximum(8,at(m['ao'])-at(ai)),-.3,1.3)
        dxa=at(o['ai'])*(1-u)+at(o['ao'])*u
        dxs=at(o['ao'])*ramp(40,at(m['ao']),x)          # the shoulder on the trunk's side
        v=np.clip((x-at(m['li']))/np.maximum(8,at(m['bo'])-at(m['li'])),-.3,1.3)
        dxl=at(o['li'])*(1-v)+at(o['bo'])*v
        dxt=at(o['bo'])*np.clip(x/np.maximum(8,at(m['bo'])),0,1.2)**1.3
        top=ramp(150,120,h)
        x=x+arm*dxa+leg*dxl+(1-arm-leg)*(dxt*(1-top)+dxs*top)
        # the slope of the shoulders, from the neck to the joint
        xs=np.arange(20,84,2.); mk=TOPS(xs)
        X,H=x,h; tm=np.array([np.min(H[(np.abs(X-c)<1.3)&(H>70)]) for c in xs]); dh=gaussian_filter1d(mk-tm,2.)
        near=np.interp(x,xs,tm); h=h+np.interp(x,xs,dh)*ramp(13,24,x)*ramp(96,80,x)*ramp(34,0,h-near)*(1-W[:,0])**2
    return np.column_stack([x*s,h,z])
