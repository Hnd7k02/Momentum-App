# WP4, Block 0, O5: misst, wie weit eine Muskelfarbe von den Farben mit anderer Bedeutung liegt.
# Kein Produktcode. Aufruf aus dem Wurzelordner:  python3 docs/wp4/werkzeug/o5-farbabstand.py
# Gemessen wird der Farbabstand CIEDE2000 (sRGB, D65) zur nächsten Zustands- oder Akzentfarbe und zur
# nächsten anderen Muskelfarbe, dazu der Kontrast zu Weiss und zur Bühne. Faustregel der Vorlage:
# unter etwa 10 liest man zwei Farben nebeneinander leicht als dieselbe, ab etwa 15 klar als zwei.
import math, colorsys
def lab(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
    r,g,b=f(r),f(g),f(b)
    x=(0.4124564*r+0.3575761*g+0.1804375*b)/0.95047; y=0.2126729*r+0.7151522*g+0.0721750*b; z=(0.0193339*r+0.1191920*g+0.9503041*b)/1.08883
    g_=lambda t: t**(1/3) if t>0.008856 else 7.787*t+16/116
    fx,fy,fz=g_(x),g_(y),g_(z)
    return (116*fy-16, 500*(fx-fy), 200*(fy-fz))
def de00(h1,h2):
    L1,a1,b1=lab(h1); L2,a2,b2=lab(h2)
    C1=math.hypot(a1,b1); C2=math.hypot(a2,b2); Cm=(C1+C2)/2
    G=0.5*(1-math.sqrt(Cm**7/(Cm**7+25**7)))
    a1p=(1+G)*a1; a2p=(1+G)*a2
    C1p=math.hypot(a1p,b1); C2p=math.hypot(a2p,b2)
    h1p=math.degrees(math.atan2(b1,a1p))%360; h2p=math.degrees(math.atan2(b2,a2p))%360
    dL=L2-L1; dC=C2p-C1p; dh=h2p-h1p
    if C1p*C2p==0: dh=0
    elif dh>180: dh-=360
    elif dh<-180: dh+=360
    dH=2*math.sqrt(C1p*C2p)*math.sin(math.radians(dh/2))
    Lm=(L1+L2)/2; Cpm=(C1p+C2p)/2
    if C1p*C2p==0: hm=h1p+h2p
    elif abs(h1p-h2p)<=180: hm=(h1p+h2p)/2
    elif h1p+h2p<360: hm=(h1p+h2p+360)/2
    else: hm=(h1p+h2p-360)/2
    T=1-0.17*math.cos(math.radians(hm-30))+0.24*math.cos(math.radians(2*hm))+0.32*math.cos(math.radians(3*hm+6))-0.20*math.cos(math.radians(4*hm-63))
    dth=30*math.exp(-((hm-275)/25)**2); Rc=2*math.sqrt(Cpm**7/(Cpm**7+25**7))
    Sl=1+0.015*(Lm-50)**2/math.sqrt(20+(Lm-50)**2); Sc=1+0.045*Cpm; Sh=1+0.015*Cpm*T
    Rt=-math.sin(math.radians(2*dth))*Rc
    return math.sqrt((dL/Sl)**2+(dC/Sc)**2+(dH/Sh)**2+Rt*(dC/Sc)*(dH/Sh))
def lum(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    la,lb=lum(a),lum(b)
    if la<lb: la,lb=lb,la
    return (la+0.05)/(lb+0.05)
# Die Farben mit anderer Bedeutung, mit den Werten aus vertrag.md, §2 (wo es ein Token gibt, gilt das Token).
STATE={'Amber (Bühne)':'#f2b441','Amber (Schrift)':'#965800','Grün':'#00b85b','Grün (Bühne)':'#3ddc8c','Grün (Schrift)':'#00734a','Hellgrün':'#bfefd6','Akzent':'#5e5ce6','Akzent (Bühne)':'#a39dff','Akzent (Schrift)':'#5654e5'}
MUSCLE={'Brust':'#d9654e','Rücken':'#2e6fb7','Schultern':'#e8a33d','Bizeps':'#7b5ac9','Trizeps':'#c45d9e','Rumpf':'#c9a227','Quadrizeps':'#1f9e94','Beinbeuger und Gesäss':'#8c6239','Waden':'#4fb3e8','Unterarme':'#6e7b8b'}
def report(name, h, replace=None):
    m=dict(MUSCLE); 
    if replace: m.update(replace)
    ds=sorted(((round(de00(h,v),1),k) for k,v in STATE.items()))
    do=sorted(((round(de00(h,v),1),k) for k,v in m.items() if k!=name))
    return ds[0], do[0], round(cr(h,'#ffffff'),2), round(cr(h,'#14152a'),2)
VARIANTEN={
    'Schultern':[('heute','#e8a33d'),('A','#ee8a2a'),('B','#e07606')],
    'Quadrizeps':[('heute','#1f9e94'),('A','#0f888a'),('B','#0d8b9c')],
    'Bizeps':[('heute','#7b5ac9'),('A','#a05fd8'),('B','#a443c2')],
    # Nicht in O5 genannt, aber gemessen ebenso nah am Amber der Bühne wie die Schultern:
    'Rumpf':[('heute','#c9a227'),('A','#b3a514'),('B','#a89f1c')],
}
EMPFEHLUNG={'Schultern':'#e07606','Bizeps':'#a443c2','Rumpf':'#a89f1c'}
def zeile(name,h,ersatz=None):
    (ds,ks),(dm,km),w,b=report(name,h,ersatz)
    return f"{name:<22} {h}  Zustand/Akzent: {ds:>5} ({ks})  Muskel: {dm:>5} ({km})  Kontrast Weiss {w}, Bühne {b}"
if __name__=='__main__':
    print('Heute, alle zehn')
    for name,h in MUSCLE.items(): print('  '+zeile(name,h))
    print('Varianten, je gegen die übrigen neun von heute')
    for name,liste in VARIANTEN.items():
        for label,h in liste: print(f"  {label:<6}"+zeile(name,h))
    print('Mit der Empfehlung, alle zehn gegeneinander')
    neu=dict(MUSCLE); neu.update(EMPFEHLUNG)
    for name,h in neu.items(): print('  '+zeile(name,h,EMPFEHLUNG))
