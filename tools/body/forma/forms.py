"""The forms of the body, one muscle after the other."""
import numpy as np, half
from brush import Clay, ramp, g, smax

def torso_front(c,A):
    c.K=None
    x,h,z=c.V.T
    # what the base brings of its own chest and belly is calmed first
    calm=c.parts['trunk']*ramp(92,104,h)*ramp(262,240,h)*ramp(-6,6,z)
    c.calm(A,calm,15); c.refresh()
    # chest: a full dome that leans over its lower edge and sinks softly into the middle
    c.region([(-.8,113,10,.5,1.0),(-.8,126,5.2,.85,.72),(-.8,138,4.6,.95,.62),(.3,147.5,5,1,.6),(4.2,154.2,7,1,.6),(11,158.6,9.5,1,.6),(19,160.8,9.8,1,.58),(29,160.6,10,1,.58),(40,157.2,10.5,1,.62),(49.5,150,11,.95,.72),(56,140,11.5,.88,.8),(58,127,12.5,.78,.85),(56,114,14,.7,.95),(49,105,17,.55,1.1),(37,101.5,20,.5,1.15),(22,103,20,.55,1.15),(8,107,16,.5,1.2)],
             lambda X,Y: 5.6+1.8*g(X-24,22)*g(Y-141,22))
    c.apply(A,smooth=6)
    c.add([(0,109,'f',3,-.3),(0,120,'f',3,-1.4),(0,134,'f',3,-2.6),(0,147,'f',3.7,-3.2),(0,156,'f',6,-2.1),(0,163,'f',6,-.2)],'trunk')
    c.apply(A,smooth=2)
    c.add([(0,112,'f',1.5,-.2),(0,126,'f',1.6,-.6),(0,146,'f',1.7,-.7),(0,154,'f',2.0,-.2)],'trunk')
    c.apply(A,smooth=1)
    # the straight muscle of the belly: one sheet, then its furrows, then the fullness of each plate
    c.region([(-4,150,6,.4,1),(12,154,7,.5,1),(22.5,160,5.5,.9,.9),(25.2,175,5,1,.85),(25.4,196,5,1,.85),(24.8,214,5.4,1,.9),(22.6,234,6,.8,1),(17,254,8,.4,1.2),(8,272,9,.2,1.2),(-4,276,9,.2,1.2)],1.5)
    c.apply(A,smooth=4)
    for H,y,rx,rh,a in [(1.5,167.4,11.4,8.6,-7),(1.9,186.2,11.8,9.9,-3),(1.85,205.4,11.6,9.0,0)]:
        c.block(12.3,y,rx,rh,H,rot=a,p=2.3,k=1.0)
    c.block(12.4,232,11.6,18,.9,rot=5,p=2.2,k=1.0)
    c.apply(A,smooth=3)
    c.add([(1.5,177.6,'f',2.3,-.55),(12,176.4,'f',2.5,-.95),(22.5,173.6,'f',2.5,-.6)],'trunk')
    c.add([(1.5,196.8,'f',2.3,-.6),(12,196.2,'f',2.5,-1.0),(23.5,194.8,'f',2.6,-.65)],'trunk')
    c.add([(1.5,214.6,'f',2.6,-.35),(12,214.8,'f',2.8,-.65),(23,214.2,'f',2.8,-.45)],'trunk')
    c.add([(0,158,'f',1.7,-.5),(0,172,'f',1.8,-1.15),(0,196,'f',1.8,-1.2),(0,212,'f',2.0,-.9),(0,236,'f',2.6,-.35)],'trunk')
    c.apply(A,smooth=2)
    # ribs and the fingers that lie over them
    for a,b,H in [((56,143),(38,164),2.4),((55.5,154),(35.5,175),3.1),((53,166),(33.5,187),3.0),((49,179),(32.5,197),2.1)]:
        m=((a[0]+b[0])/2+.8,(a[1]+b[1])/2+.8)
        c.belly([(*a,'f',(4.6,4.6),H*.8),(*m,'f',(4.6,5.0),H),(*b,'f',(2.8,3.2),H*.25)],'trunk',k=.8,r=.25)
    # the oblique above the hip bone, and the furrow beneath it
    c.belly([(37,186,'f',8,.4),(39,202,'f',10,1.7),(39.5,216,'f',11,2.5),(37.5,227,'f',9.5,2.4),(33,234,'f',6,1.0)],'trunk',k=.9)
    c.apply(A,smooth=4)
    c.add([(27,166,'f',2.4,-.5),(27.6,182,'f',2.6,-.75),(27.4,200,'f',2.8,-.95),(26.4,216,'f',3.2,-.95),(25,230,'f',3.4,-.6)],'trunk')
    c.add([(45,231,'f',3.0,-.8),(38,239,'f',3.2,-1.7),(30,247,'f',3.4,-1.7),(22,257,'f',4.0,-1.1),(14,270,'f',5,-.4)],'trunk')
    c.apply(A,smooth=2)
    # navel
    x,h,z=c.V.T; d=np.sqrt((x/2.1)**2+((h-217.4)/1.9)**2); f=(z>0)&(c.parts['trunk']>.5)
    c.D=f*(-2.5*np.exp(-d**2)+.4*g(d-1.8,.65)*(1+.8*np.tanh((217.4-h)))); c.apply(A,smooth=1)

CENTRE=np.array([0.,36.,16.])
def jaw(P):
    """The lower face carried on downwards, and the plane that cuts it off from chin to ear."""
    x,h,z=np.abs(P[:,0]),P[:,1],P[:,2]
    a=np.interp(h,[40,50,56,61,66,71,80],[19.9,19.4,18.9,18.3,17.2,15.6,12]); b=np.interp(h,[40,50,57,63,68,72,80],[32.4,31.3,30.1,28.7,27.2,25.8,23]); p=2.6
    s=((x/a)**p+(np.maximum(z-14,0)/b)**p)**(1/p)-1
    return s*np.where(z>14,22,19),(h-70.6+.34*(38-z))*.947
def head(c,A):
    c.K=None
    hd=c.parts['head']+c.parts['trunk']
    # beneath the chin the skin lies in folds from where the face was closed: spread it out
    x,h,z=c.V.T
    c.calm(A,hd*ramp(66,70,h)*ramp(88,77,h)*ramp(38,33,z)*ramp(15,9,x)*(z>8),30); c.refresh()
    # ears a little lower, a rounder crown
    x,h,z=c.V.T; e=ramp(17.6,20.6,x)*ramp(-6,3,z)*ramp(26,17,z)*ramp(16,30,h)*ramp(66,49,h)*(c.parts['head']>.3)
    c.V[:,1]+=3.0*e; c.refresh()
    x,h,z=c.V.T; c.D=1.3*np.exp(-(((x-17)/6)**2+((h-9)/8)**2+((z-10)/26)**2))*(h<30); c.apply(A,smooth=2)
    # the face ends in one clean edge
    k=3.4
    both=lambda P: (lambda s,g_: .5*(s+g_+np.sqrt((s-g_)**2+k*k)))(*jaw(P))
    x,h,z=c.V.T; near=(h>44)&(h<80)&(z>5)&(x<22)&(hd>.5)
    even=hd*ramp(60,64,h)*ramp(84,77,h)*ramp(6,12,z)*ramp(21,19,x)
    for turn in range(4):
        if turn: c.relax(A,24,even)
        x,h,z=c.V.T; idx=np.flatnonzero(near&~((h<56)&(z<17)&(x>18.6)))
        d=c.V[idx]-CENTRE; r=np.linalg.norm(d,axis=1); d/=r[:,None]
        def root(fn):
            lo,hi=np.full(len(d),4.),np.full(len(d),70.)
            for _ in range(24):
                m=(lo+hi)/2; out=fn(CENTRE+d*m[:,None])>0; hi=np.where(out,m,hi); lo=np.where(out,lo,m)
            return (lo+hi)/2
        t=root(both); ts=root(lambda P: jaw(P)[0]); tp=root(lambda P: jaw(P)[1])
        H=CENTRE+d*tp[:,None]; q=np.sqrt((H[:,0]/18.4)**2+((H[:,2]-3)/23.6)**2)     # the plane ends at the neck
        w=ramp(46,56,h[idx])*ramp(5,12,z[idx])*np.where(tp<ts,ramp(1.02,1.14,q),1)
        c.V[idx]=CENTRE+d*(r+(t-r)*w)[:,None]; c.guard()
    c.relax(A,2); x,h,z=c.V.T; c.calm(A,(c.parts['head']>.5)*g(h-50,10)*ramp(9,20,z)*ramp(21,17,x),14); x,h,z=c.V.T
    # small knots the closed face left behind: at the eyes, under the chin, behind the ear
    c.calm(A,(c.parts['head']>.5)*np.exp(-(((x-11)/5)**2+((h-39)/5)**2))*(z>20),26); x,h,z=c.V.T; c.calm(A,hd*ramp(8,4,x)*ramp(71,73,h)*ramp(82,77,h)*ramp(15,20,z),22); x,h,z=c.V.T; c.calm(A,ramp(14,17.5,x)*ramp(49.6,52.5,h)*ramp(70,61,h)*ramp(-9,-2,z)*ramp(16,9,z)*(c.parts['arm']<.1),22); c.refresh()
    # the hollow behind the jaw
    c.add([(4,56,'o',3.4,-.7),(9,65,'o',3.6,-1.1),(17,70.5,'o',3.6,-1.0)],'body')
    c.apply(A,smooth=2)

def neck(c,A):
    c.K=None
    # collar bones, hollows, the two cords to the notch
    c.belly([(7,103.6,'f',3.6,1.6),(18,102.2,'f',3.0,1.7),(31,99.6,'f',2.8,1.6),(44,97.0,'f',3.2,1.5),(56,95.6,'f',4,.7)],'body',k=.8)
    c.apply(A,smooth=2)
    c.add([(19,97.5,'f',4.4,-1.7),(30,95,'f',4.6,-1.5),(40,92.6,'f',4,-.7)],'body')
    c.add([(0,101.5,'f',4.0,-2.1),(0,105,'f',3.6,-.8)],'body')
    c.belly([(16.8,74,'f',4.2,1.1),(12.4,85,'f',3.8,2.0),(7.8,95,'f',3.0,2.2),(5.0,102,'f',2.4,1.5)],'body',k=.8)
    c.apply(A,smooth=2)

def shoulder(c,A):
    c.K=None
    # the front, middle and rear head, one cap that ends in a point on the arm
    c.belly([(54,98,'f',14,.3),(62,110,'f',15.5,1.7),(70,126,'f',14,2.7),(78,141,'f',8,1.6),(82,151,'f',3.5,.2)],'arm+trunk',k=.8)
    c.belly([(66,99,'b',11,.3),(72,113,'b',13,1.9),(79,130,'b',10.5,1.9),(84,147,'b',5,.4)],'arm+trunk',k=.75)
    c.belly([(2,97,'o',11,.5),(1,113,'o',14,2.0),(0,131,'o',11.5,1.9),(-1,150,'o',4.5,.4)],'arm+trunk',k=.75)
    c.apply(A,smooth=6)
    # the furrow between chest and shoulder deepens towards the armpit
    c.add([(53,113,'f',4,-.15),(55,123,'f',3.8,-.7),(57,131,'f',3.4,-1.2),(59,139,'f',3.0,-1.2)],'arm+trunk')
    # and beneath the cap
    c.add([(64,146,'f',3.0,-.8),(73,153,'f',3.0,-1.0),(81,156,'f',3.0,-.6)],'arm')
    c.apply(A,smooth=3)

def arm(c,A):
    c.K=None
    c.belly([(68,142,'f',9,1.2),(72.5,157,'f',11.4,3.5),(77,172,'f',11.2,4.2),(81.5,185,'f',8.4,2.2),(85.5,196,'f',4,.2)],'arm',k=.7)
    c.belly([(-6,144,'o',6,.6),(-3,160,'o',8,1.9),(0,178,'o',7,1.6),(2,192,'o',5,.3)],'arm',k=.75)
    c.belly([(80,138,'b',8,.8),(85,153,'b',9.4,3.2),(89.5,168,'b',8.4,2.8),(93,182,'b',5,.4)],'arm',k=.7)
    c.belly([(66,142,'b',7.5,.6),(72,158,'b',9.4,2.6),(78,174,'b',8.4,2.3),(84,189,'b',5,.4)],'arm',k=.7)
    c.apply(A,smooth=3)
    c.belly([(92,184,'f',6,.5),(97,199,'f',8.4,1.8),(102,216,'f',8,1.7),(106,234,'f',5.2,.9),(109,252,'f',3.4,.3)],'arm',k=.7)
    c.belly([(80,194,'f',6,.5),(85,208,'f',8.4,1.8),(91,224,'f',7.8,1.6),(98,244,'f',4.6,.6)],'arm',k=.7)
    c.belly([(98,192,'b',6,.4),(103,210,'b',7.5,1.5),(107,230,'b',6,1.1),(110,250,'b',3.6,.3)],'arm',k=.7)
    c.belly([(88,200,'b',5,.6),(93,216,'b',6.5,1.2),(100,236,'b',5,.7),(105,252,'b',3,.2)],'arm',k=.7)
    c.block(89,197,5.2,6,1.3,face='b',part='arm',p=2,k=.8)
    c.apply(A,smooth=3)

def back(c,A):
    c.K=None
    x,h,z=c.V.T
    calm=c.parts['trunk']*ramp(92,108,h)*ramp(262,236,h)*ramp(4,-6,z)
    c.calm(A,calm,11); c.refresh()
    P=lambda pts: [p+(1,) if len(p)==3 else p for p in pts]
    # the broad muscle: from the arm down the flank to the loin
    c.region(P([(58,141,6),(56.5,152,6.5),(52,168,7),(46,184,7.5),(39,200,8,.95),(31,216,9,.8),(22,230,9,.6),(13,240,8,.35),(6,236,6,.4),(5,216,6,.55),(6,194,6,.7),(9,176,6,.8),(16,163,6.5,.9),(27,154,7),(40,147,7),(50,141,6.5)]),
             lambda X,Y: 2.2+1.5*g(X-41,14)*g(Y-164,20),face='b',k=.72)
    # the blade: two muscles and the round one beneath them
    c.region(P([(31,118,8),(41,112.5,8),(53,108,8),(62,113,8,.8),(64,125,8,.8),(60,136,6),(50,141.5,5.5),(38,146.5,6),(30,148,7),(26.5,138,8),(27,127,8)]),
             lambda X,Y: 2.0+.9*g(X-46,13)*g(Y-127,11),face='b',k=.95)
    c.apply(A,smooth=6)
    # the hood: neck to shoulder, down to a point on the spine
    c.region([(-2,82,10,.4,1),(12,80,9,.5,1),(24,87,9,.7,1),(38,94,8,.8,1),(52,98,7,.7,1),(50,104,5.5,.9,.8),(38,108,5.5,1,.75),(28,114,6,1,.75),(24,126,6,1,.75),(18.5,142,5.5,1,.75),(11.5,160,5,.95,.8),(3.5,178,4.5,.6,1),(-2,182,5,.4,1)],
             lambda X,Y: 2.1+.9*g(X-21,15)*g(Y-104,14),face='b',k=.75)
    c.apply(A,smooth=3)
    # the long ropes beside the spine
    c.belly([(8,170,'b',4.5,.2),(9.2,190,'b',6.4,1.8),(10,212,'b',7.2,2.6),(10,232,'b',6.8,1.7),(9.5,248,'b',6,.4)],'trunk',k=.75)
    c.apply(A,smooth=3)
    c.add([(0,92,'b',2.6,-.5),(0,112,'b',2.4,-1.2),(0,140,'b',2.4,-1.7),(0,172,'b',2.4,-1.8),(0,205,'b',2.8,-2.3),(0,232,'b',3.2,-1.4),(0,246,'b',3.4,-.3)],'trunk')
    c.add([(30,152,'b',2.6,-.4),(42,147,'b',2.4,-.8),(54,141,'b',2.4,-.7)],'trunk')
    c.apply(A,smooth=2)

def legs(c,A):
    c.K=None
    c.belly([(33,282,'f',9,0),(34.5,308,'f',10,1.5),(36,330,'f',10,2.0),(38.5,350,'f',8.5,1.8),(40.5,366,'f',5.5,.7)],'leg',k=.7)
    c.belly([(47,284,'f',8,0),(49.5,310,'f',9,1.4),(51,330,'f',9.6,2.2),(50.5,350,'f',8.6,2.0),(47.5,368,'f',5,.6)],'leg',k=.7)
    c.belly([(24,334,'f',7,.6),(26,349,'f',9.4,2.1),(29.5,362,'f',8.4,2.5),(33.5,373,'f',5.4,.8)],'leg',k=.85)
    c.apply(A,smooth=3)
    c.block(41.5,380,7.2,9.6,1.55,part='leg',p=2.0,k=1.05)
    c.belly([(42,389,'f',3.6,1.0),(42.2,399,'f',3.4,1.1),(42.4,407,'f',3.6,.5)],'leg',k=.8)
    c.add([(33,384,'f',3.6,-.6),(34,393,'f',3.4,-.3)],'leg'); c.add([(50,382,'f',3.6,-.6),(50,392,'f',3.4,-.3)],'leg')
    c.apply(A,smooth=2)
    c.belly([(49,404,'f',5.4,.8),(52,422,'f',6.6,1.7),(50.5,446,'f',5.4,1.2),(47,472,'f',3.6,.4)],'leg',k=.7)
    c.belly([(42.5,406,'f',3.6,.4),(43.5,430,'f',3.4,.4),(44.5,462,'f',3.2,.2)],'leg',k=1.1)
    c.belly([(36,398,'b',7,.8),(33.5,414,'b',9,2.8),(34.5,430,'b',8.8,2.9),(38.5,449,'b',5,.6)],'leg',k=.65)
    c.belly([(50,396,'b',7,.8),(54,411,'b',8.6,2.4),(53,427,'b',8,2.4),(49,443,'b',5,.5)],'leg',k=.65)
    c.apply(A,smooth=3)
    c.belly([(45,452,'b',7,.5),(45.5,470,'b',4.6,.9),(46,490,'b',3.2,1.5),(46.5,506,'b',3.4,1.2),(46.5,516,'b',4,.3)],'leg+foot',k=.8)
    c.belly([(44,290,'b',7,0),(47,318,'b',8,1.1),(51,340,'b',8,1.8),(54,362,'b',6,1.4),(56,384,'b',4,.5)],'leg',k=.7)
    c.belly([(35,292,'b',7,0),(35,318,'b',8,1.1),(33,340,'b',8,1.8),(31,362,'b',6,1.4),(30,386,'b',4,.5)],'leg',k=.7)
    c.apply(A,smooth=3)

def finish(c,A):
    c.K=None; x,h,z=c.V.T
    # a round crown: seen from the front the head closes in one even arc
    r=np.interp(h,[0,1,2,4,6,8,10,13,16,20,24],[1,.985,.985,.955,.912,.905,.92,.948,.968,.99,1]); top=(c.parts['head']>.3)&(h<24); c.V[top,0]*=r[top]; c.guard()
    # the edges of the muscles are soft: skin lies over them
    c.calm(A,np.clip(c.parts['leg']*1.2,0,1),2.6); c.calm(A,np.clip(c.parts['arm']*1.2,0,1),1.5); c.calm(A,np.clip(c.parts['trunk']*1.2,0,1),1.0); c.refresh()

def sculpt(V,f,W,A,steps=None):
    c=Clay(V,f,W)
    for s in (torso_front,head,neck,back,shoulder,arm,legs,finish):
        if steps is None or s.__name__ in steps: s(c,A)
    return c
