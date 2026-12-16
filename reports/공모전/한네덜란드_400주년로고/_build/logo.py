# 최종 로고: 갓 쓴 튤립 + 400 + 문구(글자는 모두 윤곽선)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
O='#F06A22'; R='#CD2E3A'; B='#0047A0'; K='#16213A'
F={}
def font(w):
    if w not in F: F[w]=instantiateVariableFont(TTFont('C:/Windows/Fonts/NotoSansKR-VF.ttf'),{'wght':w})
    return F[w]
def text(s,x,y,size,w,fill,width=None,track=0,anchor='l'):
    f=font(w);gs=f.getGlyphSet();cm=f.getBestCmap();k=size/f['head'].unitsPerEm
    names=[cm[ord(c)] for c in s];adv=[gs[n].width*k for n in names]
    if width: track=(width-sum(adv))/(len(s)-1)
    tot=sum(adv)+track*(len(s)-1)
    if anchor=='m': x-=tot/2
    pen=SVGPathPen(gs)
    for n,a in zip(names,adv):
        gs[n].draw(TransformPen(pen,(k,0,0,-k,x,y)));x+=a+track
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>'
def mark(o=O,r=R,b=B,k=K,bg='#fff'):
    return f'''
<path fill="{k}" d="M402 66 Q500 48 598 66 L622 258 Q500 284 378 258 Z"/>
<path fill="{k}" d="M60 300 C150 262 270 250 364 250 L362 272 Q500 306 638 272 L636 250 C730 250 850 262 940 300 C820 346 660 358 500 358 C340 358 180 346 60 300 Z"/>
<path fill="{o}" d="M270 392 C236 480 250 650 487 722 C487 606 440 478 322 396 Q292 376 270 392 Z"/>
<path fill="{o}" d="M730 392 C764 480 750 650 513 722 C513 606 560 478 678 396 Q708 376 730 392 Z"/>
<path fill="{o}" d="M364 386 Q500 398 636 386 C566 446 522 534 500 630 C478 534 434 446 364 386 Z"/>
<path fill="{r}" d="M494 952 C480 830 380 752 196 748 C204 880 320 960 494 952 Z"/>
<path fill="{b}" d="M506 952 C520 830 620 752 804 748 C796 880 680 960 506 952 Z"/>'''
def horizontal(**c):
    k=c.get('k',K);o=c.get('o',O);W=1130
    t=text('400',1092,470,600,900,o,width=W)
    t+=text('1627–2027',1100,672,206,800,k,width=W-12)
    t+=text('KOREA · NETHERLANDS',1104,802,104,700,k,width=W-14)
    t+=text('박연 조선 도착 400주년',1102,940,120,700,k,width=W-12)
    return mark(**c)+t
def svg(body,w,h,bg='#fff'): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{body}</svg>'
if __name__=='__main__':
    open('logo.svg','w',encoding='utf-8').write(svg(f'<g transform="translate(140 200)">{horizontal()}</g>',2510,1400))
    one=dict(o=K,r=K,b=K,k=K); inv=dict(o='#fff',r='#fff',b='#fff',k='#fff')
    s=f'<g transform="translate(100 60) scale(.6)">{horizontal()}</g><g transform="translate(1650 60) scale(.6)">{mark()}</g><g transform="translate(2400 260) scale(.16)">{mark()}</g><g transform="translate(2640 300) scale(.08)">{mark()}</g>'
    s+=f'<rect y="740" width="1500" height="760" fill="{K}"/><g transform="translate(100 830) scale(.6)">{horizontal(**inv)}</g><g transform="translate(1600 830) scale(.6)">{horizontal(**one)}</g>'
    open('check.svg','w',encoding='utf-8').write(svg(s,3100,1500))
