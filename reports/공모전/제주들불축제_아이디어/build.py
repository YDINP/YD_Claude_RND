"""제안서 hwpx(원본 서식 채움)와 PDF용 HTML(서식 재현 + 별지)을 만든다.
   python -X utf8 build.py          서명·동의 체크는 비움
   python -X utf8 build.py --sign   사용자 승인 뒤: 동의 체크 + 서명 이미지"""
import base64, re, sys, zipfile
from datetime import date
from html import escape as E
from pathlib import Path
from xml.dom import minidom
from content import ME, TITLE, BODY, SOURCES, STAGES

HERE = Path(__file__).parent
SIGN = "--sign" in sys.argv
D = date.today()
NAME = f"{ME['name']}_2027 제주들불축제 아이디어 공모 제안서"
img = lambda p: "data:image/%s;base64,%s" % ("png" if p.suffix == ".png" else "jpeg", base64.b64encode(p.read_bytes()).decode())

# ---------- hwpx
def set_cell(s, col, row, items):
    a = s.rfind("<hp:tc ", 0, re.search(rf'<hp:cellAddr colAddr="{col}" rowAddr="{row}"/>', s).start())
    i = s.find(">", s.find("<hp:subList", a)) + 1
    j = s.find("</hp:subList>", i)
    first = re.search(r"<hp:p [^>]*>", s[i:j]).group()
    out = []
    for k, (cid, text, *pp) in enumerate(items):
        o = re.sub(r'paraPrIDRef="\d+"', f'paraPrIDRef="{pp[0]}"', first) if pp else first
        out.append(f'{o}<hp:run charPrIDRef="{cid}"><hp:t>{E(text, quote=False)}</hp:t></hp:run></hp:p>')
    return s[:i] + "".join(out) + s[j:]

def rep(s, old, new):
    assert s.count(old) == 1, (old, s.count(old))
    return s.replace(old, new)

def hwpx():
    items = []
    for k, v in BODY:
        if k == "h":
            items.append(("23", v[3:], "32") if not items else ("23", v, "33"))
        else:
            items.append(("23", " " + v, "33") if k == "b" else ("20", " - " + v, "33"))
    items += [("23", "근거 자료", "33")] + [("21", f"[{i}] {x}", "33") for i, x in enumerate(SOURCES, 1)]
    items.append(("21", "※ 별지 1·2(단계표, 배치도, 장면 그림)는 함께 보내는 PDF에 있습니다.", "33"))
    src = HERE / "원본" / "신청서식.hwpx"
    z = zipfile.ZipFile(src)
    s = z.read("Contents/section0.xml").decode("utf-8")
    for c, r, cid, t in [(3, 3, "20", ME["name"]), (6, 3, "20", ME["birth"]), (3, 4, "20", ME["addr"]), (3, 5, "10", ME["phone"]),
                         (6, 5, "21", ME["email"]), (3, 6, "20", TITLE), (1, 0, "39", ME["name"]), (1, 1, "39", ME["addr"]), (1, 2, "39", ME["phone"])]:
        s = set_cell(s, c, r, [(cid, t)])
    s = set_cell(s, 3, 7, items)
    s = rep(s, "2026.   .    .", f"{D.year}. {D.month}. {D.day}.")
    s = rep(s, "신청인 :                 (인)", f"신청인 :   {ME['name']}   (인)")
    s = rep(s, "  2026년     월     일", f"  {D.year}년  {D.month}월  {D.day}일")
    s = rep(s, "성  명 :                    (서명 또는 인)", f"성  명 :   {ME['name']}   (서명 또는 인)")
    if SIGN:
        s = rep(s, "□ 동의함    □ 동의하지 않음", "☑ 동의함    □ 동의하지 않음")
    s = re.sub(r"<hp:linesegarray>.*?</hp:linesegarray>", "", s, flags=re.S)
    minidom.parseString(s.encode("utf-8"))
    prv = "\n".join(re.findall(r"<hp:t>(.*?)</hp:t>", s))[:1000]
    with zipfile.ZipFile(HERE / f"{NAME}.hwpx", "w") as o:
        for f in z.infolist():
            d = z.read(f.filename)
            d = s.encode("utf-8") if f.filename == "Contents/section0.xml" else prv.encode("utf-8") if f.filename == "Preview/PrvText.txt" else d
            o.writestr(zipfile.ZipInfo(f.filename, date_time=f.date_time), d, compress_type=zipfile.ZIP_STORED if f.filename == "mimetype" else zipfile.ZIP_DEFLATED)

# ---------- 별지 그림(SVG)
OREUM = "M10 150 C90 60 150 48 215 58 C250 40 330 44 430 150 Z"
def scene(n, cap):
    lines = {1: [(1, .35)], 2: [(i, .75) for i in range(6)], 3: []}[n]
    g = f'<path d="{OREUM}" fill="{"#3f7d3a" if n == 3 else "#2c3329"}"/>'
    for i, h in lines:
        x = 70 + i * 60
        g += f'<path d="M{x} 148 q14 {-40*h:.0f} 34 {-88*h:.0f}" stroke="#ffab3d" stroke-width="4" fill="none" stroke-linecap="round"/>'
    if n == 3:
        g += "".join(f'<path d="M{x} {y} q3 -9 7 -11" stroke="#9fd66f" stroke-width="2.4" fill="none"/>' for x, y in [(90,132),(130,112),(170,92),(210,84),(250,82),(290,92),(330,108),(370,130),(150,136),(230,126),(310,136)])
    lit = 1 if n == 1 else 6
    g += "".join(f'<circle cx="{70+i*60}" cy="186" r="9" fill="{"#ff8a1f" if i < lit or n == 3 else "#555"}" stroke="#222" stroke-width="3"/>' for i in range(6))
    return f'<div><svg viewBox="0 0 440 205"><rect width="440" height="205" fill="#141d33"/>{g}</svg><p>{cap}</p></div>'

PLAN = """<svg viewBox="0 0 900 350" font-family="Malgun Gothic" font-size="17"><rect width="900" height="350" fill="#f3f0e6"/>
<path d="M0 0H900V62Q450 128 0 62Z" fill="#b9c9a0"/><text x="450" y="50" text-anchor="middle" font-weight="700">새별오름 (불 없음, 빛만)</text>
<path d="M0 122Q450 190 900 122" fill="none" stroke="#c0392b" stroke-width="3" stroke-dasharray="10 7"/><text x="20" y="112" fill="#c0392b" font-size="15">산림부서가 확인한 경계선. 이 선 위로는 불을 들고 가지 않음</text>
%s<path d="M95 262Q450 172 805 262" fill="none" stroke="#e07b1a" stroke-width="3"/>
<rect x="365" y="268" width="170" height="44" rx="6" fill="#53607a"/><text x="450" y="296" text-anchor="middle" fill="#fff">무대 · 희망불씨</text>
<rect x="20" y="292" width="140" height="40" rx="6" fill="#ccc"/><text x="90" y="318" text-anchor="middle">주차장</text>
<rect x="740" y="292" width="140" height="40" rx="6" fill="#ccc"/><text x="810" y="318" text-anchor="middle">화심 엮기 마당</text>
<circle cx="640" cy="288" r="9" fill="#2471a3"/><text x="655" y="294" font-size="15">풍속계</text></svg>""" % "".join(
    (lambda t: f'<circle cx="{95*(1-t)**2+900*t*(1-t)+805*t*t:.0f}" cy="{262*(1-t)**2+344*t*(1-t)+262*t*t:.0f}" r="11" fill="#ff8a1f" stroke="#333" stroke-width="4"/>')(i / 11) for i in range(12))

CSS = """@page{size:A4;margin:12mm 13mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:11.5pt/1.5 'Malgun Gothic',sans-serif;margin:0;color:#000;word-break:keep-all}table{width:100%;border-collapse:collapse}td,th{border:1px solid #000;padding:5px 8px;vertical-align:middle}
.k{text-align:center;font-weight:700;background:#f2f2f2}.t{font-size:16pt;font-weight:700;text-align:center;padding:9px}.b h4{margin:9px 0 3px;font-size:12pt}.b h5{margin:6px 0 2px;font-size:11.5pt}
.b p{margin:2px 0 2px 12px;text-indent:-10px;text-align:justify}.s{font-size:9.5pt;line-height:1.4;margin-top:8px}.pb{break-before:page}.c{text-align:center}h2{font-size:15pt;margin:0 0 8px}h3{font-size:12pt;margin:12px 0 5px}
.sw{position:relative}.sw img{position:absolute;height:44px;left:-6px;top:-12px}figure{margin:0}figure img,svg{width:100%;display:block}figcaption,.cap,.sc p{font-size:10pt;margin:4px 0;color:#222}.sc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}"""

def html():
    sig = f'<span class="sw">(인)<img src="{img(HERE.parent / "제주시_정책아이디어/assets/sig_1_10.png")}"></span>' if SIGN else "(인)"
    b = "".join({"h": f"<h4>{E(v)}</h4>", "b": f"<h5>{E(v)}</h5>", "li": f"<p>- {E(v)}</p>"}[k] for k, v in BODY)
    b += "<div class='s'><b>근거 자료</b><br>" + "<br>".join(f"[{i}] {E(x)}" for i, x in enumerate(SOURCES, 1)) + "</div>"
    st = "".join("<tr>" + "".join(f"<td{' class=k' if i == 0 else ''}>{E(c)}</td>" for i, c in enumerate(r)) + "</tr>" for r in STAGES)
    m = ME
    return f"""<!doctype html><html lang="ko"><meta charset="utf-8"><title>제안서</title><style>{CSS}</style><body>
<table><tr><td class="k" style="width:16%">접수번호</td><td style="width:34%"></td><td style="font-size:10pt">* 접수 번호란은 공란으로 두시기 바랍니다.</td></tr></table>
<table style="margin-top:-1px"><tr><td colspan="5" class="t">2027 제주들불축제 아이디어 공모 제안서</td></tr>
<tr><td rowspan="3" class="k" style="width:7%">제<br>안<br>자</td><td class="k" style="width:13%">성 명</td><td>{m['name']}</td><td class="k" style="width:13%">생년월일</td><td>{m['birth']}</td></tr>
<tr><td class="k">주 소</td><td colspan="3">{m['addr']}</td></tr><tr><td class="k">연락처</td><td>{m['phone']}</td><td class="k">E-mail</td><td>{m['email']}</td></tr>
<tr><td colspan="2" class="k">아이디어명</td><td colspan="3"><b>{E(TITLE)}</b></td></tr></table>
<div class="b" style="border:1px solid #000;border-top:0;padding:4px 12px 10px"><div class="k" style="margin:0 -12px;border-bottom:1px solid #000;padding:4px">제안내용</div>{b}</div>
<p style="font-size:10pt">※ 별지 1·2 첨부 &nbsp; ※ 제출 서류: ① 제안서, ② 개인정보 제공 동의서</p>
<div class="c" style="break-inside:avoid"><p><b>위와 같이 2027 제주들불축제 아이디어 공모와 관련하여 제안서를 제출합니다.</b></p><p>{D.year}. {D.month}. {D.day}.</p><p>신청인 : {m['name']} &nbsp;&nbsp;{sig}</p><p><b>제주시장 귀하</b></p></div>
<div class="pb"><h2>별지 1. 오늘 바람에 맞는 들불</h2><figure><img style="width:86%;margin:auto" src="{img(HERE / 'assets/fig1.jpg')}"><figcaption>상상도(생성형 AI). 진짜 불은 평지의 덮개 씌운 돌화덕에만 있고, 오름의 불빛은 모두 조명입니다.</figcaption></figure>
<h3>바람 단계별 불 차림표 (행사장 최대순간풍속 기준, 1~3단계 수치는 제안값)</h3><table style="font-size:10.5pt"><tr><th>단계</th><th>풍속</th><th>행사장의 실제 불</th><th>오름 미디어아트</th></tr>{st}</table>
<h3>행사장 배치 (개념도, 실제 거리는 측량 후 확정)</h3>{PLAN}<p class="cap">주황 원 12개가 돌화덕, 주황 선이 불씨지기가 걷는 화심 불씨길입니다. 보행로를 따라 놓아 낮은 길잡이 불빛을 겸합니다.</p></div>
<div class="pb"><h2>별지 2. 화심과 번지는 들불</h2><figure><img src="{img(HERE / 'assets/fig2.jpg')}"><figcaption>화심(위)과 철망 운반통(아래) 상상도(생성형 AI). 화심은 억새를 칡끈으로 묶어 불씨를 이어 주던 도구이며, 감귤박물관 소장품 길이는 85cm입니다. 운반통은 새로 제안하는 물건입니다.</figcaption></figure>
<h3>미디어아트 장면 순서</h3><div class="sc">{scene(1, "<b>장면 1. 첫 불씨</b><br>첫 돌화덕에 불이 앉으면 마주 본 오름 자락에서 빛 한 줄기가 시작됩니다.")}{scene(2, "<b>장면 2. 바람 타는 들불</b><br>화덕이 켜질 때마다 줄기가 늘고, 풍속계가 잰 바람의 방향과 빠르기로 번집니다.")}{scene(3, "<b>장면 3. 새 풀</b><br>불빛이 지나간 자리부터 초록이 올라옵니다. 방애가 원하던 봄의 풀밭입니다.")}</div><p class="cap">화덕 12곳 중 6곳만 줄여 그렸습니다.</p></div>
<div class="pb"><p class="t">개인정보 수집·이용·제공 동의서</p><table>
<tr><td class="k" style="width:26%">성 명</td><td>{m['name']}</td></tr><tr><td class="k">주 소</td><td>{m['addr']}</td></tr><tr><td class="k">연락처(휴대폰)</td><td>{m['phone']}</td></tr>
<tr><td class="k">수집하는<br>개인정보 항목</td><td>성명, 생년월일, 주소, 연락처 등 제출서류 일체 항목</td></tr><tr><td class="k">개인정보의 수집 및 이용 목적</td><td>심사 제한사유 해당여부, 심사 관련 확인, 감사(제3자 제공)</td></tr>
<tr><td class="k">개인정보의<br>보유 및 이용기간</td><td>모집 관련 목적을 달성할 경우 법령에 따라 파기</td></tr><tr><td class="k">개인정보 제공 동의 거부 권리 및 동의 거부에 따른 불이익 내용</td><td>ㆍ개인정보 수집 동의를 거부하실 수 있습니다.<br>ㆍ다만, 동의하지 않을 경우 일정이 지연되거나 심사 대상에서 제외됩니다.<br>ㆍ심사에 필요한 개인정보는 심사업무 이외의 다른 목적으로 사용되지 않습니다.</td></tr>
<tr><td colspan="2" class="c" style="padding:14px">개인정보의 수집 및 이용 목적에 동의하십니까? (해당란에 √ 표시)<br><br>{'☑' if SIGN else '□'} 동의함 &nbsp;&nbsp; □ 동의하지 않음</td></tr>
<tr><td colspan="2" class="c" style="padding:18px">{D.year}년 {D.month}월 {D.day}일<br><br>성 명 : {m['name']} &nbsp;&nbsp;{sig.replace('(인)', '(서명 또는 인)')}</td></tr></table></div></body></html>"""

(HERE / "_build").mkdir(exist_ok=True)
hwpx()
(HERE / "_build/제안서.html").write_text(html(), encoding="utf-8")
print("ok", "서명본" if SIGN else "서명 없음")
