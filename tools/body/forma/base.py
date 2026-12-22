"""The posed cage, refined, as (verts in 536ths: x, h, z), quads and part weights."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import numpy as np, bodylib as B
import cc
DATA=B.DATA
PARTS=['head','torso','upperarm','lowerarm','hand','upperleg','lowerleg','foot']
def sym(d,n,w): return {f"{d}/{s}-{n}":w for s in 'lr'}
MACRO={"weight":0.40,"muscle":0.95,"proportions":1.0}
def locals_():
    l={}
    l.update(sym('arms','lowerarm-muscle-incr',.7)); l['arms/measure-lowerarm-length-decr']=.5
    l.update(sym('arms','upperarm-muscle-incr',.35)); l.update(sym('arms','upperarm-shoulder-muscle-incr',.25))
    l.update(sym('legs','upperleg-muscle-incr',.25)); l.update(sym('legs','lowerleg-muscle-incr',.35))
    l['torso/torso-muscle-pectoral-incr']=.45; l['torso/torso-muscle-dorsi-incr']=.2
    l['stomach/stomach-tone-incr']=1.; l['pelvis/pelvis-tone-incr']=1.
    return l
POSE=dict(arm=15.0,armfwd=-1.5,elbow=13,palm=8,wrist=0,fingers=22,spread=1.05,thumb=24,clavicle=3,leg=3.8,shin=1.8,toes=11)
def cage():
    base=B.Base(DATA)
    v,_=B.shape(base,MACRO,locals_())
    p=B.pose(base,v,**POSE)
    body=B.body_only(base,p.skin(),height=536)
    w=np.zeros((len(base.V),len(PARTS)))
    for name,pairs in base.weights.items():
        if not pairs: continue
        a=np.array(pairs); w[a[:,0].astype(int),PARTS.index(B.bone_segment(name))]+=a[:,1]
    w=w[body.origin]; w/=np.maximum(1e-9,w.sum(1,keepdims=True))
    return base,body,w
