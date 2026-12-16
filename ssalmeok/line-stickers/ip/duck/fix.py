"""오리 꼬리가 초록 잎처럼 나온 것을 짙은 회갈색으로 되돌린다. 머리(가장 큰 초록 덩어리)는 그대로."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import colorsys
def tail(im, box=None):
    a=np.array(im.convert('RGBA')).astype(float); hsv=np.array(im.convert('RGB').convert('HSV')).astype(int)
    H,S,V=hsv[...,0],hsv[...,1],hsv[...,2]
    g=(H>48)&(H<95)&(S>45)&(V>25)&(a[...,3]>60)
    lab,n=nd.label(nd.binary_closing(g,iterations=4)); 
    if n==0: return im
    sz=nd.sum(g,lab,range(1,n+1)); big=int(np.argmax(sz))+1
    m=np.zeros(g.shape,bool)
    ob=nd.find_objects(lab); hy,hx=ob[big-1]
    for i,o in enumerate(ob,1):
        if o[0].start<hy.stop and o[0].stop>hy.start and o[1].start<hx.stop and o[1].stop>hx.start: continue  # 턱처럼 머리에 붙은 초록
        fill=sz[i-1]/((o[0].stop-o[0].start)*(o[1].stop-o[1].start))  # 사원증 끈은 길고 가늘어 비율이 낮다
        if i!=big and sz[i-1]>250 and fill>.3: m|=lab==i
    if box: m[:]=False; x0,y0,x1,y1=box; m[y0:y1,x0:x1]=g[y0:y1,x0:x1]
    m=nd.binary_dilation(m,iterations=2)&(H>38)&(H<100)&(S>22)
    L=a[...,:3].mean(-1,keepdims=True); c=np.array([72,62,55])/63.0
    a[...,:3]=np.where(m[...,None],np.clip(L*c*0.95,0,255),a[...,:3])
    return Image.fromarray(a.astype('uint8'),'RGBA')

def wipe(im, pts):
    from PIL import ImageDraw
    k=Image.new('L',im.size,255); ImageDraw.Draw(k).polygon(pts,fill=0); a=np.array(im); a[...,3]=np.minimum(a[...,3],np.array(k)); return Image.fromarray(a,'RGBA')
def largest(im):
    a=np.array(im); lab,n=nd.label(a[...,3]>40); sz=nd.sum(a[...,3]>40,lab,range(1,n+1)); m=nd.binary_dilation(lab==int(np.argmax(sz))+1,iterations=3); a[...,3]=np.where(m,a[...,3],0); return Image.fromarray(a,'RGBA')
def crease(im, box, dx):
    """box 안의 짙은 선을 옆 배 질감으로 덮는다."""
    a=np.array(im); x0,y0,x1,y1=box; r=a[y0:y1,x0:x1]; s=a[y0:y1,x0+dx:x1+dx].copy(); d=nd.binary_dilation(r[...,:3].mean(-1)<128,iterations=5); w=nd.gaussian_filter(d.astype(float),2)[...,None]
    a[y0:y1,x0:x1]=(r*(1-w)+s*w).astype('uint8'); return Image.fromarray(a,'RGBA')
def clean(n, im):
    """장별 손질. 낱장 그림을 받아 고친 RGBA 를 돌려준다."""
    im=im.convert('RGBA')
    if n not in ('19','20','21','22','23','24'): im=tail(im,{'06':(540,490,622,645),'17':(620,715,706,790)}.get(n))
    if n=='17': im=largest(im)  # 시키지 않은 병아리 제거
    if n=='21': im=wipe(im,[(430,215),(505,215),(505,255),(482,259),(462,264),(440,273)])  # 종이를 뚫은 머리털
    if n=='07': im=crease(im,(338,795,392,846),85)
    if n=='09': a=np.array(im); im=Image.fromarray(np.concatenate([a[:680],a[830:]]),'RGBA')  # 책상 앞판 높이 줄이기
    return im
