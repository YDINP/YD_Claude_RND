# 제출서류.hwp → hwpx 변환본(form.hwpx)에 작품 칸만 채움. 개인정보·서명·동의·날짜는 비워 둠
import zipfile,re,html
TITLE='꽂힌 책, 펼친 책'
F={
'※ 응모작품의 주제, 내용을 함축적으로 설명':["회사 이름 '이오'에서 책 옆에 선 사람(이)이 책을 펴고 그 위로 올라서는(오) 순간을 그린 글자 로고"],
'※ 디자인 의도 및 콘셉트':["회사 이름 안에는 이미 책이 두 권 있습니다. '이'의 ㅣ는 책장에 꽂힌 책, '오'의 ㅗ는 펼친 책입니다. 두 글자에 똑같이 들어 있는 ㅇ은 책을 만나는 사람입니다. '이'에서 책 옆에 서 있던 사람이 '오'에서는 책을 펴고 그 위로 올라섭니다."],
'※ 이오북스의 기업 정체성과 비전 반영 방식':["미션 '교육콘텐츠에 미래를 담다'를 이름 글자만으로 풀었습니다. 왼쪽에서 오른쪽으로 이름을 읽는 동안 배움이 먼저 오고 성장이 뒤따릅니다. 책 그림을 따로 붙이지 않아 이름과 상징이 떨어지지 않습니다."],
'※ 색상 및 폰트 사용의 의미 등':["남색은 교과서를 만드는 회사의 신뢰, 주황은 배우는 사람입니다. 사람 자리만 주황이라 책보다 사람이 먼저 보입니다. 글꼴은 쓰지 않고 네 글자를 원, 막대, 곡선으로 새로 그렸습니다."],
'※ AI 활용 시, 필수 작성':None,
'※ 사용한 AI 도구명':['도구: Claude(Anthropic). 로고 방향 3개 제안, 벡터(SVG) 작성, 설명서 초안에 사용. 이미지 생성 AI는 쓰지 않음.'],
'※ 주요 프롬프트 내용(요약 가능)':['주요 지시(요약): 이오북스라는 이름의 글자 모양에서 출발할 것, 책과 배우는 사람이 보일 것, 글꼴 없이 도형으로 그릴 것, 단색과 작은 크기에서도 읽힐 것.'],
'※ AI 결과물에 대한 응모자의 수정·보완·재구성 내용':['응모자의 수정·보완: [응모자가 직접 고친 내용을 사실대로 적는 자리]'],
'※ 로고 활용 확장 가능성(명함, 문서, 홈페이지, 출판물 등)':["'오' 한 글자만 떼면 앱 아이콘, 홈페이지 탭, 책등 표시로 쓸 수 있습니다. 단색과 남색 바탕에서도 모양이 그대로 남아 명함과 흑백 문서에 맞습니다."],
'※ 활용 시 기대되는 효과':["교과서, 워크북, 디지털 콘텐츠에 같은 '오'를 찍어 한 회사의 책임을 알아보게 합니다. 이름을 소리 내어 읽으면 로고의 뜻이 함께 설명됩니다."],
}
z=zipfile.ZipFile('form.hwpx');n='Contents/section0.xml';x=z.read(n).decode()
P=re.compile(r'<hp:p [^>]*>(?:(?!<hp:p ).)*?</hp:p>',re.S);txt=lambda s:html.unescape(''.join(re.findall(r'<hp:t>([^<]*)',s)))
base=re.search(r'charPrIDRef="(\d+)"',next(m[0] for m in P.finditer(x) if txt(m[0]).startswith('1. 로고 디자인')))[1]
def setp(s,t):
    s=re.sub(r'<hp:linesegarray>.*?</hp:linesegarray>','',s,flags=re.S)
    if '<hp:t>' in s: 
        a=s.index('<hp:t>');b=s.rindex('</hp:t>')+7;head=s[:a];i=head.rindex('<hp:run ');s=head[:i]+re.sub(r'charPrIDRef="\d+"',f'charPrIDRef="{base}"',head[i:])+f'<hp:t>{html.escape(t,quote=False)}</hp:t>'+s[b:]
    else: s=re.sub(r'<hp:run ([^>]*?)/>',lambda m:f'<hp:run {m[1]}><hp:t>{t}</hp:t></hp:run>',s,count=1)
    return s
done=[]
def f(m):
    k=txt(m[0]).strip()
    if k in F: done.append(k); return '' if F[k] is None else setp(m[0],F[k][0])
    return m[0]
x=P.sub(f,x);print(len(done),'/',len(F),'base',base)
out=[];pos=0;c=0   # 작품명 오른쪽 칸 3곳
for m in re.finditer(r'작품명</hp:t>',x):
    a=x.index('<hp:tc ',m.end());b=x.index('</hp:tc>',a);cell=x[a:b];p=P.search(cell)
    out.append(x[pos:a]+cell[:p.start()]+setp(p[0],TITLE)+cell[p.end():]);pos=b;c+=TITLE in out[-1]
x=''.join(out)+x[pos:];print('작품명',c)
w=zipfile.ZipFile('../응모신청서_초안.hwpx','w')
for i in z.infolist():
    w.writestr(i,x.encode() if i.filename==n else z.read(i.filename),zipfile.ZIP_STORED if i.filename=='mimetype' else zipfile.ZIP_DEFLATED)
w.close()
