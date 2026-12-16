"""한국어판(OGQ) 두 세트 → ko/<세트>/out 01~24 740x640, main 240, tab 96x74, contact.png. 그림은 LINE 원본(raw·toned) 그대로."""
import sys, random
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
D=Path(__file__).parent; IP=D.parent; FONT=str(D/'fonts/Jua-Regular.ttf'); S=2; W,H=740*S,640*S; M=20*S
sys.path.insert(0,str(IP/'tanuki')); import build as TB
# 줄들, 글자 크기(740 기준), 자리(위 가운데 c/왼 l/오른 r), 글자가 그림 위쪽을 차지하는 비율
TAN={'01':['안녕히','주무셨어요'],'02':['안녕하세요'],'03':['안녕히 주무세요'],'04':['기뻐요'],'05':['감사합니다'],'06':['죄송합니다…'],'07':['비 와요…'],'08':['알겠습니다'],'09':['좋은 것 같아요'],'10':['그건 좀','어렵습니다…'],'11':['집에 갈게요…'],'12':['축하드려요'],'13':['고생하셨어요'],'14':['응원하고 있어요'],'15':['지쳤어요…'],'16':['나가기 싫어요…'],'17':['춥네요'],'18':['지금','괜찮으세요?']}
DUK={'01':['네, 알겠습니다'],'02':['잘 부탁드립니다'],'03':['수고하셨습니다'],'04':['정말 죄송합니다'],'05':['확인하겠습니다'],'06':['조금 늦습니다!'],'09':['회의 중입니다'],'10':['감사합니다'],'11':['먼저','들어가 보겠습니다'],'12':['도와드리겠습니다'],'13':['생각 좀','해보겠습니다'],'14':['오늘','재택입니다'],'16':['휴가 다녀오겠습니다'],'17':['잘 봤습니다'],'19':['좋은 아침입니다!'],'20':['바로 하겠습니다!'],'21':['잠시만','기다려 주세요'],'22':['부탁드려도','될까요?']}
INK={'tanuki':(58,33,24),'duck':(62,42,33)}
def crop(im): return im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
def line(t,size,ink,r):
    x=0; gl=[]
    for c in t.replace('…','...'):
        f=ImageFont.truetype(FONT,round(size*S*r.uniform(.96,1.05))); w=f.getlength(c); n=int(size*S*2)
        g=Image.new('RGBA',(n,n),ink+(0,)); ImageDraw.Draw(g).text((n/2,n/2+size*S*.35),c,font=f,fill=ink+(255,),anchor='ms')
        gl.append((g.rotate(r.uniform(-3,3),Image.BICUBIC),x+w/2,r.uniform(-.03,.03)*size*S)); x+=w*(.75 if c==' ' else 1)
    n=int(size*S*2); o=Image.new('RGBA',(int(x)+n,n+int(size*S*.1)),ink+(0,))
    for g,cx,dy in gl: o.alpha_composite(g,(max(0,int(cx)),max(0,int(size*S*.05+dy))))
    return o.crop(o.getchannel('A').getbbox())
def text(ls,size,ink,seed):
    r=random.Random(seed); im=[line(t,size,ink,r) for t in ls]; gap=int(size*S*.16); w=max(i.width for i in im)
    o=Image.new('RGBA',(w,sum(i.height for i in im)+gap*(len(im)-1)),ink+(0,)); y=0
    for i in im: o.alpha_composite(i,((w-i.width)//2,y)); y+=i.height+gap
    return crop(o.rotate(r.choice([-2,1.5,-1.5,2]),Image.BICUBIC,expand=True))
def outline(im,px):
    m=((np.array(im)[...,3]>50)*255).astype(np.uint8); m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*px+1,)*2))
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    for c,q in zip(cs,h[0]):
        if q[3]>=0 and cv2.contourArea(c)<1000*S*S/2: cv2.drawContours(m,[c],-1,255,-1)
    b=Image.new('RGBA',im.size,(255,255,255,0)); b.putalpha(Image.fromarray(cv2.GaussianBlur(m,(0,0),1.5))); b.alpha_composite(im); return b
def load(s,k): return TB.load(k) if s=='tanuki' else crop(Image.open(IP/f'duck/toned/{k}.png').convert('RGBA'))
def fitin(im,w,h): k=min(w/im.width,h/im.height); return im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
def sticker(s,k):
    ls=(TAN if s=='tanuki' else DUK).get(k); cv=Image.new('RGBA',(W,H),(255,255,255,0)); B=10*S; I=M+B+2; top=I
    if ls:
        size=92 if len(ls)==1 else 76; t=text(ls,size,INK[s],int(k)*7)
        while t.width>W-2*I: size-=2; t=text(ls,size,INK[s],int(k)*7)
        cv.alpha_composite(t,((W-t.width)//2,I)); top=I+t.height+16*S
    a=fitin(load(s,k),W-2*I,H-top-I); cv.alpha_composite(a,((W-a.width)//2,H-I-a.height))
    return outline(cv,B).resize((740,640),Image.LANCZOS)
def cover(a,w,h,m,b):
    a=fitin(a,(w-2*m-2*b-2)*4,(h-2*m-2*b-2)*4); c=Image.new('RGBA',(w*4,h*4),(255,255,255,0)); c.alpha_composite(a,((w*4-a.width)//2,(h*4-a.height)//2)); return outline(c,b*4).resize((w,h),Image.LANCZOS)
for s in sys.argv[1:] or ['tanuki','duck']:
    O=D/s/'out'; O.mkdir(parents=True,exist_ok=True); sh=Image.new('RGBA',(6*380,4*330)); bad=[]
    for i in range(24):
        k=f'{i+1:02d}'; t=sticker(s,k); t.save(O/f'{k}.png',optimize=True); bb=t.getchannel('A').point(lambda v:255 if v>4 else 0).getbbox()
        if min(bb[0],bb[1],740-bb[2],640-bb[3])<10 or (O/f'{k}.png').stat().st_size>1e6: bad.append((k,bb,(O/f'{k}.png').stat().st_size))
        r,c=divmod(i,6); sh.paste([(240,240,240,255),(60,64,80,255)][(r+c)%2],(c*380,r*330,c*380+380,r*330+330)); q=t.resize((370,320),Image.LANCZOS); sh.alpha_composite(q,(c*380+5,r*330+5))
    if s=='tanuki': a=load(s,'04'); hd=crop(a.crop((0,0,int(a.width*.8),int(a.height*.57))))
    else: m=Image.open(IP/'duck/toned/main.png').convert('RGBA'); a=crop(m); hd=crop(m.crop((287,0,950,862)))
    cover(a,240,240,6,5).save(O/'main.png'); cover(hd,96,74,2,2).save(O/'tab.png'); sh.convert('RGB').save(D/s/'contact.png'); print(s,bad or '오류 없음')
