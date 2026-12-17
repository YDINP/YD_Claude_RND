"""명품 너구리 24장 → ja/(LINE 370x320, main 240, tab 96x74) · ko/(OGQ 740x640, main 240, tab 96x74) + contact_ja.png · contact_ko.png. 글꼴 Noto Serif KR(OFL, 한자·가나 포함)"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
D=Path(__file__).parent; FONT='C:/Windows/Fonts/NotoSerifKR-VF.ttf'; INK=(28,24,22)
# 그림, 일본어 줄, 한국어 줄 (순서 = 스티커 번호)
L=[('g',['ごきげんよう'],['안녕하십니까']),('a',['出勤します'],['출근합니다']),('k',['かしこまりました'],['알겠습니다']),('c',['ありがたく','頂戴します'],['감사히 받겠습니다']),
('j',['誠に申し訳','ございません'],['대단히 죄송합니다']),('b',['検討いたします'],['생각해 보겠습니다']),('p',['確認いたします'],['확인하겠습니다']),('i',['おめでとうございます'],['축하드립니다']),
('x',['ただいま','向かっております'],['지금 가고 있습니다']),('o',['お待ちしております'],['기다리고 있습니다']),('m',['いただきます'],['잘 먹겠습니다']),('h',['おやすみなさいませ'],['안녕히 주무십시오']),
('u',['少し買いすぎました'],['조금 많이 샀습니다']),('n',['お値段は…'],['가격이…']),('e',['今月は終わりました'],['이번 달은 끝났어요']),('q',['予算がありません'],['예산이 없습니다']),
('d',['さわらないで','ください'],['만지지 마세요']),('f',['これだけは','濡らせません'],['이건 젖으면 안 돼요']),('l',['受け取ってください'],['받아 주세요']),('t',['お忍びです'],['몰래 왔습니다']),
('s',['本日は休業です'],['오늘은 쉽니다']),('w',['もう無理です'],['더는 못 하겠습니다']),('r',[],[]),('v',[],[])]
def bb(im,t=40): return im.getchannel('A').point(lambda v:255 if v>t else 0).getbbox()
def load(k):
    a=np.array(Image.open(D/f'raw/{k}.png').convert('RGBA')); al=np.clip((a[...,3].astype(float)-60)/175,0,1)*255
    n,l,s,_=cv2.connectedComponentsWithStats((al>70).astype(np.uint8)); al[np.isin(l,[j for j in range(1,n) if s[j,4]<60])]=0
    a[...,3]=al; im=Image.fromarray(a); return im.crop(bb(im))
def line(t,px,sp):
    f=ImageFont.truetype(FONT,px); f.set_variation_by_axes([700]); im=Image.new('RGBA',(int(f.getlength(t)+(len(t)+2)*(sp+4))+px,px*2),INK+(0,)); d=ImageDraw.Draw(im); x=px//3
    for c in t: d.text((x,px*1.4),c,font=f,fill=INK+(255,),anchor='ls',stroke_width=max(1,px//60),stroke_fill=INK+(255,)); x+=f.getlength(c)+sp
    return im.crop(bb(im))
def text(ls,px,maxw):
    while True:
        im=[line(t,px,int(px*.06)) for t in ls]
        if max(i.width for i in im)<=maxw: break
        px=int(px*.95)
    g=int(px*.22); o=Image.new('RGBA',(max(i.width for i in im),sum(i.height for i in im)+g*(len(im)-1)),INK+(0,)); y=0
    for i in im: o.alpha_composite(i,((o.width-i.width)//2,y)); y+=i.height+g
    return o
def outline(im,px,s):
    m=((np.array(im)[...,3]>70)*255).astype(np.uint8); m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*px+1,)*2))
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    for c,q in zip(cs,h[0]):
        if q[3]>=0 and cv2.contourArea(c)<500*s*s: cv2.drawContours(m,[c],-1,255,-1)
    b=Image.new('RGBA',im.size,(255,255,255,0)); b.putalpha(Image.fromarray(cv2.GaussianBlur(m,(0,0),1.5))); b.alpha_composite(im); return b
def fit(im,w,h): k=min(w/im.width,h/im.height); return im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
def make(a):
    i,(k,ja,ko),lang=a; (w,h),s=((370,320),4) if lang=='ja' else ((740,640),2); u=s*w/370; W,H=w*s,h*s; B=int(5*u); I=int(10*u)+B+2; ls=ja if lang=='ja' else ko
    cv=Image.new('RGBA',(W,H),(255,255,255,0)); top=I
    if ls: t=text(ls,int((34 if len(ls)>1 else 44)*u),W-2*I); cv.alpha_composite(t,((W-t.width)//2,I)); top=I+t.height+int(8*u)
    g=fit(load(k),W-2*I,H-top-I); cv.alpha_composite(g,((W-g.width)//2,H-I-g.height))
    o=outline(cv,B,u).resize((w,h),Image.LANCZOS); p=D/lang/f'{i+1:02d}.png'; o.save(p,optimize=True); q=bb(o,4); m=10 if lang=='ja' else 20
    e=[] if min(q[0],q[1],w-q[2],h-q[3])>=m-1 and p.stat().st_size<1e6 else [(p.name,q,p.stat().st_size)]
    return lang,i,e
def cover(im,w,h,m,b): c=Image.new('RGBA',(w*4,h*4),(255,255,255,0)); im=fit(im,(w-2*m-2*b-2)*4,(h-2*m-2*b-2)*4); c.alpha_composite(im,((w*4-im.width)//2,(h*4-im.height)//2)); return outline(c,b*4,1).resize((w,h),Image.LANCZOS)
if __name__=='__main__':
    for x in ('ja','ko'): (D/x).mkdir(exist_ok=True)
    with ProcessPoolExecutor(4) as ex: bad=[e for *_,e in ex.map(make,[(i,r,x) for x in ('ja','ko') for i,r in enumerate(L)]) if e]
    a=load('a'); hd=a.crop((0,0,a.width,int(a.height*.44))); hd=hd.crop(bb(hd))
    for x in ('ja','ko'):
        cover(a,240,240,10,4).save(D/x/'main.png'); cover(hd,96,74,3,2).save(D/x/'tab.png'); sh=Image.new('RGBA',(6*380,4*330))
        for i in range(24):
            r,c=divmod(i,6); sh.paste([(238,234,226,255),(60,64,80,255)][(r+c)%2],(c*380,r*330,c*380+380,r*330+330)); t=Image.open(D/x/f'{i+1:02d}.png'); t=t.resize((370,320),Image.LANCZOS); sh.alpha_composite(t,(c*380+5,r*330+5))
        sh.convert('RGB').save(D/f'{"명품너구리_일본어판" if x=="ja" else "명품너구리_한국어뜻"}.png')
    print('오류',bad or '없음')
