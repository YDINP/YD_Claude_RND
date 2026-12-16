# 후보 3안의 심볼 (각 1000x1000 좌표)
O='#F06A22'; R='#CD2E3A'; B='#0047A0'; K='#16213A'
# A 갓 쓴 튤립
A=f'''
<path fill="{K}" d="M372 92 Q500 60 628 92 L652 262 Q500 292 348 262 Z"/>
<path fill="{K}" d="M96 300 Q300 268 344 284 Q500 314 656 284 Q700 268 904 300 Q760 372 500 372 Q240 372 96 300 Z"/>
<path fill="{O}" d="M282 400 C250 470 262 640 486 706 C486 600 440 470 330 398 Q304 388 282 400 Z"/>
<path fill="{O}" d="M718 400 C750 470 738 640 514 706 C514 600 560 470 670 398 Q696 388 718 400 Z"/>
<path fill="{O}" d="M372 398 Q500 412 628 398 C560 450 520 530 500 620 C480 530 440 450 372 398 Z"/>
<path fill="{R}" d="M500 930 C470 800 360 740 214 742 C236 862 350 940 500 930 Z"/>
<path fill="{B}" d="M500 930 C530 800 640 740 786 742 C764 862 650 940 500 930 Z"/>
'''
# B 겹친 두 0 (두 이름)
import math
def ring(cx,cy,r,w,c,a0=0,a1=360):
    if a1-a0>=360: return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{c}" stroke-width="{w}"/>'
    p=lambda a:(cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a)))
    x0,y0=p(a0);x1,y1=p(a1);return f'<path d="M{x0} {y0} A{r} {r} 0 {1 if a1-a0>180 else 0} 1 {x1} {y1}" fill="none" stroke="{c}" stroke-width="{w}"/>'
Bm=f'''
<path fill="{O}" d="M250 300 C210 420 130 520 30 580 L238 580 Z"/><rect x="258" y="280" width="62" height="440" fill="{O}"/><path fill="{O}" d="M30 600 H380 Q370 656 330 656 H90 Q50 650 30 600Z"/>
<clipPath id="c"><ellipse cx="530" cy="500" rx="120" ry="190"/></clipPath><ellipse cx="730" cy="500" rx="150" ry="220" fill="{B}" clip-path="url(#c)"/>
<ellipse cx="530" cy="500" rx="150" ry="215" fill="none" stroke="{O}" stroke-width="62"/>
<path d="M580 500 A150 215 0 0 1 880 500" fill="none" stroke="{R}" stroke-width="62"/><path d="M880 500 A150 215 0 0 1 580 500" fill="none" stroke="{B}" stroke-width="62"/>
'''
# C 한 줄 항로
C=f'''
<g fill="none" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"><path stroke="{O}" d="M40 600 Q90 560 140 600 T240 600 M250 300 L130 560 H340 M280 420 V720"/>
<path stroke="{R}" d="M520 300 C400 300 400 700 520 700"/><path stroke="{B}" d="M520 700 C640 700 640 300 520 300"/><path stroke="{O}" d="M800 300 C680 300 680 700 800 700 C920 700 920 300 800 300"/></g>
'''
if __name__=='__main__':
    s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3000 1000">'+''.join(f'<g transform="translate({i*1000} 0)">{m}</g>' for i,m in enumerate([A,Bm,C]))+'</svg>'
    open('candidates.svg','w',encoding='utf-8').write(s)
