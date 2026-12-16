"""부장 머리 초록을 확인받은 시안(duck_b) 색으로 맞추고, 그림에 박힌 격자 배경을 지운다."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
TARGET=np.array([104,160,108.])
def unbg(im):
    a=np.array(im.convert('RGBA'));c=a[...,:3].astype(int)
    if (a[0,:,3]>200).mean()<.5: return im
    n=((c.max(-1)-c.min(-1))<12)&(c.min(-1)>205)
    lab,k=nd.label(n);e=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]);m=np.isin(lab,e[e>0])
    m=nd.binary_dilation(m,iterations=2);al=nd.gaussian_filter((~m).astype(float),.8)*255
    a[...,3]=np.minimum(a[...,3],al);return Image.fromarray(a,'RGBA')
def tone(im):
    im=im.convert('RGBA');a=np.array(im).astype(float);r,g,b=a[...,0],a[...,1],a[...,2]
    m=(g>=r-1)&(g>b+7)&(g>105)&(g<205)&(a[...,3]>60)
    m=nd.binary_opening(m,iterations=2);lab,n=nd.label(nd.binary_closing(m,iterations=2))
    if not n: return im
    s=nd.sum(m,lab,range(1,n+1));k=int(np.argmax(s))+1
    if s[k-1]<.03*m.size: return im   # 부장이 없는 장
    core=(lab==k)&m;med=np.median(a[...,:3][core],axis=0)
    near=nd.binary_closing(core,iterations=12)&(np.abs(a[...,:3]-med).max(-1)<34)
    w=nd.gaussian_filter(near.astype(float),.8)[...,None]
    a[...,:3]=a[...,:3]*(1-w)+np.clip(a[...,:3]*(TARGET/med),0,255)*w
    return Image.fromarray(a.astype('uint8'),'RGBA')
