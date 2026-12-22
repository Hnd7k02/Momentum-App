"""From the clay to parts: the face laid anew, the shorts put on, the muscle groups cut."""
import time
import numpy as np, half, parts, tidy
from brush import Clay
def main():
    t=time.time(); d=np.load('out/clay.npz'); half.MID=d['mid']; V,f,W=tidy.head(d['V'].astype(float),d['f'],d['W']); print('face',round(time.time()-t,1))
    V,f,W,cloth,pin=parts.clothe(Clay(V,f,W)); print('cloth',round(time.time()-t,1),cloth.sum())
    V,f,W,lab,pin=parts.divide(V,f,W,cloth,pin); used=np.unique(f); re=-np.ones(len(V),int); re[used]=np.arange(len(used)); V,f,W,pin=V[used],re[f],W[used],pin[used]
    half.MID=np.abs(V[:,0])<1e-7; print('groups',round(time.time()-t,1),V.shape,f.shape,{n:int((lab==i).sum()) for i,n in enumerate(parts.NAMES)})
    np.savez('out/parts.npz',V=V,f=f,W=W,lab=lab,pin=pin,mid=half.MID)
if __name__=='__main__': main()
