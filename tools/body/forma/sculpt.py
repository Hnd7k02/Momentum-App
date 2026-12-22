"""The muscles, laid onto the refined half of the body (forms.py)."""
import time
import numpy as np, half, forms
if __name__=='__main__':
    t=time.time(); V,f,W=half.load(); c=forms.sculpt(V,f,W,half.adjacency(len(V),f)); np.savez('out/clay.npz',V=c.V,f=c.f,W=c.W,mid=half.MID); print('sculpt',round(time.time()-t,1))
