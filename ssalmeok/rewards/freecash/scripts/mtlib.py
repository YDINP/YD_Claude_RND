import cv2, numpy as np
S=2944/2420
def ctr(c,r): return (908+100.4*c, 485+100.6*r)
def analyze(img):
    cells={}
    for r in range(9):
        for c in range(7):
            dx,dy=ctr(c,r); x=int(dx*S); y=int(dy*S)
            h=int(44*S); cr=img[y-h:y+h, x-h:x+h]
            k=int(46*S); k2=int(40*S)
            corner=img[y-k:y-k2, x-k:x-k2].reshape(-1,3).mean()
            inner=img[y-int(32*S):y+int(30*S), x-int(32*S):x+int(32*S)]
            sd=inner.std()
            active=corner>195
            empty=active and sd<22
            # generator badge: blue in bottom-right
            b=img[y+int(20*S):y+int(42*S), x+int(25*S):x+int(45*S)].reshape(-1,3).astype(int)
            blue=((b[:,0]>200)&(b[:,2]<120)&(b[:,1]>150)).mean()
            cells[(c,r)]=dict(active=active,empty=empty,item=(sd>=22),gen=blue>0.15 and active,inner=inner,corner=corner,sd=sd)
    return cells
def sim(a,b):
    ga=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(np.float32); gb=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32)
    ga=cv2.resize(ga,(48,48)); gb=cv2.resize(gb,(48,48))
    ga=(ga-ga.mean())/(ga.std()+1e-6); gb=(gb-gb.mean())/(gb.std()+1e-6)
    return float((ga*gb).mean())
