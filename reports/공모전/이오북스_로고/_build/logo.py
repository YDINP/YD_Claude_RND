# 이오북스 로고: 글꼴 없이 원·막대·곡선만으로 그림. python logo.py → logo.svg, symbol.svg, candidates.svg, check.svg
N,C='#16325C','#F2643D'
W=30
def ring(x,y,r=46,c=C): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{c}" stroke-width="{W}"/>'
def line(*p,c=N,w=W): return f'<polyline points="{" ".join(f"{a},{b}" for a,b in p)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
def book(cx,y,c=N,s=1):  # 펼친 책 = ㅗ
    a=lambda dx,dy:f'{cx+dx*s:.1f},{y+dy*s:.1f}'
    return (f'<path d="M{a(0,14)} C{a(-26,-12)} {a(-72,-18)} {a(-108,-8)} L{a(-108,24)} C{a(-72,14)} {a(-28,20)} {a(0,46)} C{a(28,20)} {a(72,14)} {a(108,24)} L{a(108,-8)} C{a(72,-18)} {a(26,-12)} {a(0,14)} Z" fill="{c}" stroke="{c}" stroke-width="8" stroke-linejoin="round"/>'
            f'<line x1="{cx}" y1="{y-30*s}" x2="{cx}" y2="{y+24*s}" stroke="{c}" stroke-width="{W*s}" stroke-linecap="round"/>')
def i(x,p=C,b=N): # 이 = 사람 + 꽂힌 책
    return ring(x+61,138,c=p)+f'<rect x="{x+148}" y="28" width="38" height="216" rx="11" fill="{b}"/><rect x="{x+160}" y="62" width="14" height="46" rx="5" fill="#fff" class="gap"/>'
def o(x,p=C,b=N): return ring(x+112,80,c=p)+book(x+112,198,b)
def buk(x,c=N): return line((x+38,32),(x+38,112),(x+162,112),(x+162,32),c=c,w=28)+line((x+38,70),(x+162,70),c=c,w=22)+line((x+4,158),(x+196,158),c=c,w=28)+line((x+100,160),(x+100,194),c=c,w=28)+line((x+40,204),(x+160,204),(x+160,240),c=c,w=26)
def s(x,c=N): return line((x+100,38),(x+100,80),(x+16,152),c=c,w=28)+line((x+100,80),(x+184,152),c=c,w=28)+line((x+4,222),(x+196,222),c=c,w=28)
def word(p=C,b=N): return i(0,p,b)+o(216,p,b)+buk(480,b)+s(712,b)
def svg(vb,body,bg='#fff'): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><rect x="{vb.split()[0]}" y="{vb.split()[1]}" width="100%" height="100%" fill="{bg}"/>{body}</svg>'
w=lambda n,t:open(n,'w',encoding='utf-8',newline='').write(t)
g=lambda x,y,k,b:f'<g transform="translate({x} {y}) scale({k})">{b}</g>'
w('logo.svg',svg('-110 -120 1132 512',word()))
w('symbol.svg',svg('-40 -20 304 304',o(0)))
# 후보 B: E 의 가운데 획이 넘어가는 책장 / C: 책에서 자라는 싹
B=f'<path d="M40 30 H210 V66 H78 V206 H210 V242 H40 Z" fill="{N}"/><path d="M78 118 C120 96 170 96 226 112 C180 118 130 130 78 156 Z" fill="{C}"/>'
Cc=book(130,190)+f'<path d="M130 170 V110" stroke="{N}" stroke-width="16" stroke-linecap="round"/><path d="M130 112 C130 60 90 44 50 44 C50 92 84 114 130 112 Z" fill="{C}"/><path d="M130 112 C130 74 160 56 206 58 C206 98 172 116 130 112 Z" fill="{C}"/>'
w('candidates.svg',svg('0 0 1800 420',g(60,70,.95,word())+g(1080,80,1,B)+g(1440,80,1,Cc)))
K='#111'
neg=word('#fff','#fff').replace('fill="#fff" class="gap"',f'fill="{N}"')
w('check.svg',svg('0 0 1800 900',g(60,60,.8,word())+g(960,60,.8,word(K,K))+f'<rect x="0" y="330" width="900" height="300" fill="{N}"/>'+g(60,370,.8,neg)+g(980,400,.3,word())+g(1300,420,.14,word())+g(1480,430,.07,word())+g(60,680,.7,o(0))+g(300,740,.3,o(0))+g(420,760,.14,o(0))+g(500,775,.07,o(0))))
