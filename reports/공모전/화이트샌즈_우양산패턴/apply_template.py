# 주최 도안(.ai)에 UV 깅엄을 입힌다: python -I apply.py template.ai out.jpg
import fitz, sys, math, numpy as np, cv2
OUTW=4960; SS=2
CREAM=np.array((247,242,232),float); LINE=np.array((120,110,100),float)
UV=np.array([(168,190,160),(240,214,130),(240,170,120),(226,112,100),(170,140,196)],float)
EDGE=np.array([1,4,6,9,10,20.])   # pattern.py 와 같은 줄 너비(한 반복 20칸, 뒤 10칸은 바탕)
A=165/255
d=fitz.open(sys.argv[1],filetype='pdf'); p=d[0]; S=OUTW/p.rect.width*SS
dr=p.get_drawings()
def pts(x):
    o=[]
    for it in x['items']:
        if it[0]=='l': o+=[it[1],it[2]]
        elif it[0]=='c':
            a,b,c,e=it[1:]
            for t in np.linspace(0,1,24): o.append(fitz.Point(*[(1-t)**3*getattr(a,k)+3*(1-t)**2*t*getattr(b,k)+3*(1-t)*t*t*getattr(c,k)+t**3*getattr(e,k) for k in 'xy']))
        elif it[0]=='re': r=it[1]; o+=[r.tl,r.tr,r.br,r.bl]
        elif it[0]=='qu': q=it[1]; o+=[q.ul,q.ur,q.lr,q.ll]
    return np.array([(q.x,q.y) for q in o])
z=S; base=p.get_pixmap(matrix=fitz.Matrix(z,z),alpha=False)
img=np.frombuffer(base.samples,np.uint8).reshape(base.height,base.width,3).copy()
H,W=img.shape[:2]
def bands(t):
    i=np.searchsorted(EDGE,t,side='right'); a=np.where(i<5,A,0.)[...,None]
    return UV[np.minimum(i,4)],a
def fabric(u,v,tile):
    """u,v: 도안 좌표(pt), tile: 한 반복의 길이(pt)"""
    k=20/tile; U=np.mod(u*k,20); V=np.mod(v*k,20)
    c,a=bands(U); out=CREAM*(1-a)+c*a
    c,a=bands(V); out=out*(1-a)+c*a
    pxk=20/tile/S                                   # 한 픽셀 = 몇 칸
    w=3/44; dash=18/44; fine=dash/pxk<8             # 너무 잘면 점선 대신 옅은 실선
    lw=max(w,1.6*pxk); al=min(1,w/lw*1.6)
    for a_,b_ in ((U,V),(V,U)):
        m=np.zeros(U.shape,bool)
        for e in EDGE[:5]: m|=np.abs(a_-e)<lw/2
        if not fine: m&=np.mod(b_,dash)<dash/2
        q=al*(.5 if fine else 1)
        out[m]=out[m]*(1-q)+LINE*q
    return out
own=np.zeros((H,W),np.uint8); regions={}; n=0
CAN=range(7,13); FOLD=range(28,43)
body=next(x for x in dr if x['type']=='s' and abs(x['rect'].x0-591)<1.5 and abs(x['rect'].y1-455)<1.5)
def fill(poly,v): cv2.fillPoly(own,[np.round(poly*S*16).astype(np.int32)],int(v),shift=4)
for i,x in enumerate(dr):
    if i in CAN or i in FOLD or i==207:
        n+=1; regions[n]=(i,pts(x)); fill(pts(x),n)
        if i==207: n+=1; regions[n]=('body',pts(body)); fill(pts(body),n)
    elif 'f' in x['type'] and i not in (6,27,206) and not (100<=i<=205 and i not in (114,115,120)) and x['rect'].width*x['rect'].height>3 and i<255 and min(x['fill'])<.99 and not 219<=i<=228:
        fill(pts(x),0)
n+=1; regions[n]=('cap',pts(dr[13])); fill(pts(dr[13]),n); fill(pts(dr[14]),0)
C=np.array([261.0,311.1]); 
hexr=p.get_drawings()[6]['rect']; C=np.array([(hexr.x0+hexr.x1)/2,(hexr.y0+hexr.y1)/2]); APO=hexr.height/2
T_CAN,T_FOLD,T_BAG=23.5,62.,58.
shade=np.ones((H,W),np.float32)
for r,(i,poly) in regions.items():
    x0,y0=np.floor(poly.min(0)*S).astype(int)-2; x1,y1=np.ceil(poly.max(0)*S).astype(int)+2
    m=own[y0:y1,x0:x1]==r
    if not m.any(): continue
    yy,xx=np.nonzero(m); X=(xx+x0+.5)/S; Y=(yy+y0+.5)/S
    if i=='cap': img[yy+y0,xx+x0]=np.clip(CREAM*(img[yy+y0,xx+x0]/255.),0,255); continue
    if i in CAN:
        g=poly.mean(0)-C; th=round((math.degrees(math.atan2(g[1],g[0]))-90)/60)*60+90; th=math.radians(th)
        v=(X-C[0])*math.cos(th)+(Y-C[1])*math.sin(th); u=-(X-C[0])*math.sin(th)+(Y-C[1])*math.cos(th)
        uu=u+T_CAN*5/20; vv=v-APO+T_CAN*10/20; T=T_CAN
    elif i in FOLD:
        q=poly-poly.mean(0); w,e=np.linalg.eigh(np.cov(q.T)); ax=e[:,1]; ax=ax*np.sign(ax[0] if abs(ax[0])>.5 else ax[1])
        c0=poly.mean(0); uu=(X-c0[0])*ax[0]+(Y-c0[1])*ax[1]+i*17; vv=-(X-c0[0])*ax[1]+(Y-c0[1])*ax[0]+T_FOLD*(.25+.31*(i%4)); T=T_FOLD
    else:
        c0=np.array([637.,320.]); T=T_BAG; q=math.sqrt(.5)
        uu=((X-c0[0])+(Y-c0[1]))*q+T*5/20; vv=(-(X-c0[0])+(Y-c0[1]))*q+T*5/20
    f=fabric(uu,vv,T); s=img[yy+y0,xx+x0].astype(float)/255
    img[yy+y0,xx+x0]=np.clip(f*s,0,255)
out=cv2.resize(img,(W//SS,H//SS),interpolation=cv2.INTER_AREA)
from PIL import Image
Image.fromarray(out).save(sys.argv[2],quality=93,dpi=(300,300),subsampling=0); print(out.shape)
