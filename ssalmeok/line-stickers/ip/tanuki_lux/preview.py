"""명품판 시안에 명조 문구를 얹은 미리보기 → preview.jpg"""
import sys; from pathlib import Path
D=Path(__file__).parent; sys.argv=['x','none']
from PIL import Image, ImageDraw, ImageFont
import importlib.util, numpy as np, cv2
def crop(im): return im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
def outline(im,px):
    m=((np.array(im)[...,3]>70)*255).astype(np.uint8); m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*px+1,)*2))
    b=Image.new('RGBA',im.size,(255,255,255,0)); b.putalpha(Image.fromarray(cv2.GaussianBlur(m,(0,0),1.5))); b.alpha_composite(im); return b
T={'a':'출근합니다','b':'생각해 보겠습니다','c':'감사히 받겠습니다','d':'만지지 마세요','e':'이번 달은 끝났어요','f':'이건 젖으면 안 돼요'}
F=str(D.parent/'ko/fonts/NanumMyeongjo-Bold.ttf'); sh=Image.new('RGB',(2220,1280),(236,232,224)); dr=0
for i,(k,t) in enumerate(T.items()):
    im=Image.open(D/f'raw/{k}.png').convert('RGBA'); a=np.array(im); a[...,3]=np.where(a[...,3]<70,0,a[...,3]); n,l,s,_=cv2.connectedComponentsWithStats((a[...,3]>70).astype(np.uint8))
    for j in range(1,n):
        if s[j,4]<60: a[l==j,3]=0
    im=crop(Image.fromarray(a)); c=Image.new('RGBA',(1480,1280),(255,255,255,0)); f=ImageFont.truetype(F,150); d=ImageDraw.Draw(c); x=0; sp=12
    w=sum(f.getlength(q)+sp for q in t)-sp; x=(1480-w)/2
    for q in t: d.text((x,56),q,font=f,fill=(28,24,22,255)); x+=f.getlength(q)+sp
    q=min(1380/im.width,980/im.height); im=im.resize((int(im.width*q),int(im.height*q)),Image.LANCZOS); c.alpha_composite(im,((1480-im.width)//2,1280-50-im.height))
    c=outline(c,18).resize((740,640),Image.LANCZOS); cell=Image.new('RGBA',(740,640),[(240,240,240,255),(60,64,80,255)][(i+i//3)%2]); cell.alpha_composite(c); sh.paste(cell.convert('RGB'),(i%3*740,i//3*640))
sh.save(D/'preview.jpg',quality=90)
