# 세 후보(1000x1000)와 최종 파일. 모두 코드로 그린 벡터
K='#3A1F2B'; R='#E2445C'; D='#C22F4A'; L='#F2788A'; B='#2F6FD0'; G='#F6C255'; W='#FFFFFF'; P='#FFB3B9'; V='#6E9B52'
def eyes(x1,x2,y,r=25):
    return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*1.2}" fill="{K}"/><circle cx="{x+r*.32}" cy="{y-r*.45}" r="{r*.34}" fill="{W}"/>' for x in (x1,x2))
def tassel(x,y,a,c=B):
    return f'<g transform="translate({x} {y}) rotate({a})"><path d="M0 0V58" stroke="{c}" stroke-width="13" stroke-linecap="round"/><circle cy="66" r="17" fill="{G}"/><path d="M-19 80H19L27 150Q14 158 9 149Q0 160-9 149Q-14 158-27 150Z" fill="{c}"/></g>'
CROWN='M372 330 C352 262 322 214 296 176 C342 182 376 200 402 228 C408 176 424 132 446 96 C474 126 490 160 500 198 C510 160 526 126 554 96 C576 132 592 176 598 228 C624 200 658 182 704 176 C678 214 648 262 628 330 Z'
BODY='M500 318 C560 318 612 330 634 350 C760 408 838 520 838 640 C838 800 690 884 500 884 C310 884 162 800 162 640 C162 520 240 408 366 350 C388 330 440 318 500 318 Z'
def seokbok(arms='wave',face='smile',mono=None):
    s=f'<ellipse cx="392" cy="886" rx="66" ry="36" fill="{D}"/><ellipse cx="608" cy="886" rx="66" ry="36" fill="{D}"/>'
    s+=f'<path d="M190 590 C130 596 88 640 88 684 C88 716 124 724 152 712 C180 700 200 680 212 650 Z" fill="{R}"/>'
    if arms=='wave': s+=f'<path d="M792 566 C814 510 858 462 898 462 C932 464 936 504 924 540 C908 588 876 620 826 644 Z" fill="{R}"/>'
    else: s+=f'<path d="M810 590 C870 596 912 640 912 684 C912 716 876 724 848 712 C820 700 800 680 788 650 Z" fill="{R}"/>'
    s+=f'<path d="{CROWN}" fill="{R}" stroke="{R}" stroke-width="16" stroke-linejoin="round"/>'
    s+=f'<path d="M446 138 C432 190 426 260 432 318 M554 138 C568 190 574 260 568 318 M346 208 C372 246 388 284 396 322 M654 208 C628 246 612 284 604 322" stroke="{D}" stroke-width="11" fill="none" stroke-linecap="round"/>'
    s+=f'<path d="{BODY}" fill="{R}"/>'
    s+=f'<path d="M256 520 C276 474 306 442 342 420" stroke="{L}" stroke-width="26" fill="none" stroke-linecap="round"/>'
    # 앞주머니에 담긴 알맹이
    for i,(x,y,r) in enumerate([(422,728,-16),(474,712,-5),(526,712,5),(578,728,16),(448,748,-8),(500,738,0),(552,748,8)]):
        s+=f'<g transform="translate({x} {y}) rotate({r})"><path d="M0 -34 C24 -24 31 20 0 30 C-31 20 -24 -24 0 -34 Z" fill="{["#FF8FA0","#FFC0C6"][i%2]}"/><circle cx="-8" cy="-8" r="6" fill="{W}"/></g>'
    s+=f'<path d="M376 742 Q500 776 624 742 C626 812 580 850 500 850 C420 850 374 812 376 742 Z" fill="{D}"/><path d="M376 742 Q500 776 624 742" stroke="{G}" stroke-width="17" fill="none" stroke-linecap="round"/>'
    # 끈과 매듭
    s+=f'<path d="M364 342 Q500 384 636 342" stroke="{B}" stroke-width="30" fill="none" stroke-linecap="round"/>'
    s+=tassel(646,360,-4)+tassel(660,356,-30)
    s+=f'<g transform="translate(648 346)" fill="none" stroke="{B}" stroke-width="16" stroke-linejoin="round"><path d="M0 0C-4-52 34-84 56-58C74-34 44-4 0 0ZM0 0C50-22 92-4 84 24C74 50 30 36 0 0Z"/></g><circle cx="648" cy="346" r="23" fill="{G}"/>'
    s+='<g transform="translate(0 -36)">'+eyes(400,600,574,29)
    s+=f'<ellipse cx="326" cy="634" rx="40" ry="25" fill="{L}"/><ellipse cx="674" cy="634" rx="40" ry="25" fill="{L}"/>'
    s+={'smile':f'<path d="M462 612 Q500 656 538 612" stroke="{K}" stroke-width="13" fill="none" stroke-linecap="round"/>',
        'open':f'<path d="M456 606 H544 Q540 668 500 668 Q460 668 456 606Z" fill="{K}"/><path d="M474 650 Q500 632 526 650 Q516 668 500 668 Q484 668 474 650Z" fill="{L}"/>'}[face]+'</g>'
    return s
def hoopoe():
    O='#EFA066'; s=''
    for a in (-52,-26,0,26,52): s+=f'<g transform="rotate({a} 500 400)"><path d="M470 330 Q462 150 500 90 Q538 150 530 330Z" fill="{O}"/><path d="M477 160 Q484 112 500 90 Q516 112 523 160Z" fill="{K}"/></g>'
    s+=f'<path d="M500 280 C640 280 740 390 740 560 C740 760 640 870 500 870 C360 870 260 760 260 560 C260 390 360 280 500 280Z" fill="{O}"/><path d="M262 600 Q380 560 470 640 Q440 800 340 800 Q270 720 262 600Z" fill="{K}"/><path d="M286 650 L450 690 M300 720 L420 750" stroke="{W}" stroke-width="22"/><path d="M490 520 Q600 520 660 610 Q560 590 490 580Z" fill="{K}"/>'
    return s+eyes(410,590,480)+f'<path d="M420 880v50M580 880v50" stroke="{K}" stroke-width="18"/>'
def magpie():
    s=f'<path d="M500 220 C660 220 760 350 760 540 C760 760 650 870 500 870 C350 870 240 760 240 540 C240 350 340 220 500 220Z" fill="#26324A"/><ellipse cx="500" cy="680" rx="170" ry="170" fill="{W}"/><path d="M460 480 L540 480 L500 530Z" fill="{G}"/><path d="M300 540 Q500 500 740 520" stroke="{V}" stroke-width="14" fill="none"/>'
    for x,a in ((320,-30),(390,200),(620,-20),(700,190)): s+=f'<ellipse cx="{x}" cy="{525}" rx="52" ry="20" fill="{V}" transform="rotate({a} {x} 525)"/>'
    return s+''.join(f'<circle cx="{x}" cy="410" r="34" fill="{W}"/>' for x in (400,600))+eyes(400,600,410,20)
def svg(b,w=1000,h=1000,bg='#fff'): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{b}</svg>'
if __name__=='__main__':
    wr=lambda n,s:open(n,'w',encoding='utf-8').write(s)
    wr('candidates.svg',svg(''.join(f'<g transform="translate({i*1000} 0)">{f()}</g>' for i,f in enumerate((seokbok,hoopoe,magpie))),3000))
    wr('final.svg',svg(f'<g transform="translate(10 -5)">{seokbok("wave","open")}</g>'))
    c=''.join(f'<g transform="translate({x} {y}) scale({k})">{seokbok("wave","open")}</g>' for x,y,k in ((0,0,.9),(950,300,.35),(1330,420,.16),(1520,480,.08),(1640,505,.045)))
    wr('check.svg',svg(c,1750,920))
