"""raw/*.png(투명) → 손질(fix.py) → 손글씨 얹기 → 흰 테두리 → LINE 규격 출력·검사·접촉 시트. post.py 의 규격 검사를 복사해 확장."""
import json, random, zipfile
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fix import clean

D=Path(__file__).parent; OUT=D/'out'; OUT.mkdir(exist_ok=True)
S=3; W,H=370,320; M=10; BORDER=5
FONT=str(D/'fonts/YuseiMagic-Regular.ttf'); INK=(62,42,33)
# art: 그림이 들어갈 상자(x0,y0,x1,y1), al: 가로 정렬, text: (글, 중심x, 중심y, 크기, 기울기)
L=json.loads((D/'layout.json').read_text(encoding='utf8'))

def crop(im):
    return im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())

def put_text(cv, t, cx, cy, size, ang, seed, vert=False):
    """글자마다 크기·기울기·높이를 조금씩 흔들고 연필 결을 낸다."""
    r=random.Random(seed); x=0; gl=[]
    for c in t:
        f=ImageFont.truetype(FONT, round(size*S*r.uniform(.95,1.06)*(.94 if 'ぁ'<=c<='ん' else 1.03)))
        w=f.getlength(c); g=Image.new('RGBA',(int(size*S*2),)*2,INK+(0,)); d=ImageDraw.Draw(g)
        d.text((size*S,size*S),c,font=f,fill=INK+(255,),anchor='mm')
        gl.append((g.rotate(r.uniform(-3.5,3.5),Image.BICUBIC),x+w/2,r.uniform(-.035,.035)*size*S)); x+=w*.97
    lay=Image.new('RGBA',(int(x+size*S*2),int(size*S*2.4)),INK+(0,))
    if vert: lay=Image.new('RGBA',(int(size*S*2.4),int(size*S*(len(t)+2))),INK+(0,)); [lay.alpha_composite(g,(max(0,int(size*S*.2+dy*1.5)),int(i*size*S*.93))) for i,(g,_,dy) in enumerate(gl)]; gl=[]
    for g,gx,dy in gl: lay.alpha_composite(g,(max(0,int(gx)),max(0,int(size*S*.2+dy))))
    a=np.array(lay).astype(float); n=np.random.default_rng(seed).random(a.shape[:2]); n=cv2.GaussianBlur(n,(0,0),1.3); n=(n-n.mean())/n.std()
    a[...,3]*=np.clip(1-.1*np.clip(n-.8,0,2),0,1); lay=Image.fromarray(a.astype('uint8'),'RGBA')
    lay=lay.crop(lay.getchannel('A').getbbox()).rotate(ang,Image.BICUBIC,expand=True)
    x0,y0=int(cx*S-lay.width/2),int(cy*S-lay.height/2)
    if x0<(M+BORDER)*S-2 or y0<(M+BORDER)*S-2 or x0+lay.width>(W-M-BORDER)*S+2 or y0+lay.height>(H-M-BORDER)*S+2: print('  글자 넘침',t,x0//S,y0//S,(x0+lay.width)//S,(y0+lay.height)//S)
    t=Image.new('RGBA',cv.size,(0,0,0,0)); t.alpha_composite(lay,(max(0,x0),max(0,y0))); cv.alpha_composite(outline(t,4*S))  # 그림과 닿아도 읽히게 글자 둘레도 희게

def outline(im, px):
    m=np.array(im.getchannel('A').point(lambda v:255 if v>60 else 0)); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(px*2+1,)*2); m=cv2.dilate(m,k)
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    for c,q in zip(cs,h[0]):
        if q[3]>=0 and cv2.contourArea(c)<260*S: cv2.drawContours(m,[c],-1,255,-1)
    m=cv2.GaussianBlur(m,(0,0),1.5); b=Image.new('RGBA',im.size,(255,255,255,0)); b.putalpha(Image.fromarray(m)); b.alpha_composite(im); return b

def finish(cv, w, h):
    im=cv.resize((w,h),Image.LANCZOS); a=np.array(im); a[a[...,3]<5]=0; return Image.fromarray(a,'RGBA')

def sticker(n):
    q=L[n]; art=crop(Image.open(D/f'toned/{n}.png').convert('RGBA')); x0,y0,x1,y1=[v*S for v in q['art']]
    k=min((x1-x0)/art.width,(y1-y0)/art.height); art=art.resize((round(art.width*k),round(art.height*k)),Image.LANCZOS)
    cv=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); al=q.get('al',.5); px=round(x0+(x1-x0-art.width)*al); cv.alpha_composite(art,(px,y1-art.height))
    for i,t in enumerate(q.get('text',[])): put_text(cv,*t[:5],seed=int(n)*10+i,vert=len(t)>5)
    im=finish(outline(cv,BORDER*S),W,H); b=im.getchannel('A').point(lambda v:255 if v>4 else 0).getbbox()
    w,h=b[2]-b[0]+2*M,b[3]-b[1]+2*M; w+=w%2; h+=h%2
    if w>W or h>H: print('  크기 넘침',n,w,h)
    o=Image.new('RGBA',(min(w,W),min(h,H)),(0,0,0,0)); o.alpha_composite(im.crop(b),(M,M)); return o

def cover(w, h, m, box=None, b=BORDER):
    art=Image.open(D/'toned/main.png').convert('RGBA'); art=crop(art.crop(box) if box else art); iw,ih=(w-2*m-2*b-3)*S,(h-2*m-2*b-3)*S
    k=min(iw/art.width,ih/art.height); art=art.resize((round(art.width*k),round(art.height*k)),Image.LANCZOS)
    cv=Image.new('RGBA',(w*S,h*S),(0,0,0,0)); cv.alpha_composite(art,((w*S-art.width)//2,(h*S-art.height)//2)); return finish(outline(cv,b*S),w,h)

def check(p, exact=None, m=M):
    im=Image.open(p); e=[]; w,h=im.size; a=im.getchannel('A'); b=a.point(lambda v:255 if v>4 else 0).getbbox()
    if exact and (w,h)!=exact or w>W or h>H: e.append(f'크기 {w}x{h}')
    if w%2 or h%2: e.append('홀수')
    if a.getpixel((0,0)) or min(b[0],b[1],w-b[2],h-b[3])<m: e.append(f'여백 {b} {w}x{h}')
    if p.stat().st_size>1_000_000: e.append('1MB')
    px=np.array(im).astype(int); mg=(px[...,3]>30)&(px[...,0]-px[...,1]>70)&(px[...,2]-px[...,1]>70)
    if mg.sum(): e.append(f'자홍 {int(mg.sum())}')
    return e

def sheet(ts, cell, size, bgs, name, lab=False):
    c=6; r=(len(ts)+c-1)//c; s=Image.new('RGB',(c*cell[0],r*cell[1]))
    for i,(n,t) in enumerate(ts):
        t=t.copy(); t.thumbnail(size,Image.LANCZOS); x,y=i%c,i//c; q=Image.new('RGBA',cell,bgs[(x+y)%len(bgs)]+(255,)); q.alpha_composite(t,((cell[0]-t.width)//2,(cell[1]-t.height)//2))
        if lab: ImageDraw.Draw(q).text((8,5),n,fill=(128,128,128),font_size=18)
        s.paste(q.convert('RGB'),(x*cell[0],y*cell[1]))
    s.save(D/name)

if __name__=='__main__':
    rep={}; ts=[]
    for n in sorted(L):
        t=sticker(n); t.save(OUT/f'{n}.png',optimize=True); ts.append((n,t)); rep[n]=check(OUT/f'{n}.png')
    cover(240,240,10).save(OUT/'main.png',optimize=True); rep['main']=check(OUT/'main.png',(240,240))
    cover(96,74,2,(287,0,950,862),2).save(OUT/'tab.png',optimize=True); rep['tab']=check(OUT/'tab.png',(96,74),2)
    sheet(ts,(380,330),(370,320),[(240,240,240),(60,64,80)],'contact.png',True); sheet(ts,(170,150),(150,130),[(140,171,217)],'chat.png')
    with zipfile.ZipFile(D/'upload_duck.zip','w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(OUT.glob('*.png')): z.write(p,p.name)
    bad={k:v for k,v in rep.items() if v}; (D/'check.json').write_text(json.dumps({'count':len(ts),'errors':bad},ensure_ascii=False,indent=1),encoding='utf8'); print(len(ts),bad or '오류 없음')
