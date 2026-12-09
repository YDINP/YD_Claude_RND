"""가평군 무명 공간 명칭 공모 — 공고.hwpx 의 붙임1(제안서)·붙임2(동의서)만 남겨 제안 내용을 채운 hwpx 와 PDF.
인적사항·서명·동의 표시·날짜는 비워 둔다(사용자 기입). 원본은 zip+XML 문자열로만 읽는다."""
import html
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

from content import NAME, PLACE, STATUS, MEANING, EFFECT, PHOTO_NOTE, SOURCES

HERE = Path(__file__).parent
ROOT = HERE.parent
SRC = ROOT / "원본" / "공고.hwpx"
OUT_HWPX = ROOT / "가평군_무명공간_제안서_물문길.hwpx"
OUT_PDF = ROOT / "가평군_무명공간_제안서_물문길.pdf"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def top_paragraphs(s):
    depth, tops, start = 0, [], 0
    for m in re.finditer(r"<hp:p[ >]|</hp:p>", s):
        if m.group().startswith("</"):
            depth -= 1
            if depth == 0:
                tops.append((start, m.end()))
        else:
            if depth == 0:
                start = m.start()
            depth += 1
    return tops


def find_top(s, tops, needle):
    for i, (a, b) in enumerate(tops):
        if needle in s[a:b]:
            return i
    raise KeyError(needle)


def make_para(p_open, char_id, text):
    return f'{p_open}<hp:run charPrIDRef="{char_id}"><hp:t>{escape(text)}</hp:t></hp:run></hp:p>'


def set_cell(tbl, row, col, lines, valign=None):
    m = re.search(rf'<hp:cellAddr colAddr="{col}" rowAddr="{row}"/>', tbl)
    a = tbl.rfind("<hp:tc ", 0, m.start())
    sub_a = tbl.find("<hp:subList", a)
    sub_open_end = tbl.find(">", sub_a) + 1
    sub_b = tbl.find("</hp:subList>", sub_open_end)
    body = tbl[sub_open_end:sub_b]
    first = re.search(r"<hp:p [^>]*>", body).group()
    cid = re.search(r'<hp:run charPrIDRef="(\d+)"', body).group(1)
    new = "".join(make_para(first, cid, t) for t in lines)
    sub_open = tbl[sub_a:sub_open_end]
    if valign:
        sub_open = re.sub(r'vertAlign="\w+"', f'vertAlign="{valign}"', sub_open)
    return tbl[:sub_a] + sub_open + new + tbl[sub_b:]


def fill_form(p):
    p = set_cell(p, 6, 2, [NAME])
    p = set_cell(p, 7, 2, PLACE)
    p = set_cell(p, 8, 2, STATUS)
    p = set_cell(p, 9, 2, MEANING, valign="TOP")
    p = set_cell(p, 10, 2, EFFECT, valign="TOP")
    p = set_cell(p, 11, 2, PHOTO_NOTE)
    # 길어진 표는 쪽을 넘어 나뉘도록
    return re.sub(r'(<hp:tbl [^>]*?)pageBreak="\w+"', r'\1pageBreak="TABLE"', p, count=1)


def text_of(xml):
    return "\n".join("".join(re.findall(r"<hp:t>(.*?)</hp:t>", q)) for q in re.findall(r"<hp:p .*?</hp:p>", xml, flags=re.S))


def build_hwpx():
    zin = zipfile.ZipFile(SRC)
    s = zin.read("Contents/section0.xml").decode("utf-8")
    tops = top_paragraphs(s)
    head, tail = s[:tops[0][0]], s[tops[-1][1]:]
    p0 = s[tops[0][0]:tops[0][1]]
    p0_clean = p0[:p0.find("</hp:run>") + len("</hp:run>")] + "</hp:p>"
    seg = lambda i: s[tops[i][0]:tops[i][1]]
    i_f, i_ag = find_top(s, tops, "(제1쪽)"), find_top(s, tops, "(제2쪽)")
    i1, i2 = i_f - 1, i_ag - 1
    assert "붙임1" in seg(i1) and "붙임2" in seg(i2)
    a2 = re.sub(r'pageBreak="0"', 'pageBreak="1"', seg(i2), count=1)
    xml = head + p0_clean + seg(i1) + fill_form(seg(i_f)) + a2 + seg(i_ag) + tail
    xml = re.sub(r"<hp:linesegarray>.*?</hp:linesegarray>", "", xml, flags=re.S)
    __import__("xml.dom.minidom").dom.minidom.parseString(xml.encode("utf-8"))
    with zipfile.ZipFile(OUT_HWPX, "w") as zout:
        for info in zin.infolist():
            data = zin.read(info.filename)
            if info.filename == "Contents/section0.xml":
                data = xml.encode("utf-8")
            elif info.filename == "Preview/PrvText.txt":
                data = text_of(xml)[:1024].encode("utf-8")
            ct = zipfile.ZIP_STORED if info.filename == "mimetype" else zipfile.ZIP_DEFLATED
            zout.writestr(zipfile.ZipInfo(info.filename, date_time=info.date_time), data, compress_type=ct)
    print(OUT_HWPX, OUT_HWPX.stat().st_size)


E = html.escape


def paras(lines):
    out = []
    for t in lines:
        if t.startswith("■"):
            out.append(f"<p class='h'>{E(t)}</p>")
        else:
            cls = " class='ind'" if t.startswith("   ") else ""
            out.append(f"<p{cls}>{E(t.strip())}</p>")
    return "".join(out)


CSS = """
@page { size:A4; margin:13mm 14mm; }
* { -webkit-print-color-adjust:exact; print-color-adjust:exact; box-sizing:border-box; }
body { font-family:'Malgun Gothic',sans-serif; font-size:9.3pt; color:#111; line-height:1.45; margin:0; }
table { width:100%; border-collapse:collapse; }
td { border:1px solid #000; padding:4px 7px; vertical-align:middle; }
.l { background:#f0f0f0; text-align:center; font-weight:700; }
.ttl { text-align:center; font-size:14pt; font-weight:700; padding:9px 0; }
p { margin:1px 0; } p.ind { margin-left:12px; } p.h { font-weight:700; margin-top:4px; }
.tag { display:inline-block; border:1px solid #000; padding:1px 10px; font-weight:700; margin:0 0 4px; }
.pg { text-align:right; font-size:9pt; }
.pb { page-break-before:always; }
.photo { height:110px; color:#555; }
.sm { font-size:8.6pt; color:#333; }
.inner td { border:1px solid #000; }
"""


def pdf_html():
    src = "".join(f"<p class='sm'>{i}. {E(t)} — {E(u)}</p>" for i, (t, u) in enumerate(SOURCES, 1))
    return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>제안서</title><style>{CSS}</style></head><body>
<div class="tag">붙임1</div> <b>아이디어 공모 제안서(서식)</b>
<div class="pg">(제1쪽)</div>
<table>
<tr><td colspan="5" class="ttl">「우리 동네 무명(無名) 공간」 명칭 아이디어 공모전 제안서</td></tr>
<tr><td colspan="4" rowspan="2" style="border-right:1px solid #000"></td><td class="l" style="width:22%">접수번호</td></tr>
<tr><td style="text-align:center;color:#777">담당자 작성</td></tr>
<tr><td class="l" rowspan="3" style="width:9%">제안자</td><td class="l" style="width:15%">성 명</td><td style="width:26%"></td><td class="l" style="width:15%">생년월일</td><td></td></tr>
<tr><td class="l">주 소</td><td colspan="3"></td></tr>
<tr><td class="l">연락처</td><td></td><td class="l">e-mail</td><td></td></tr>
<tr><td class="l" rowspan="6">제<br>안<br>내<br>용</td><td class="l">제안 명칭</td><td colspan="3" style="font-size:12pt;font-weight:700">{E(NAME)}</td></tr>
<tr><td class="l">대상 공간<br>및 위치</td><td colspan="3">{paras(PLACE)}</td></tr>
<tr><td class="l">공간 현황</td><td colspan="3">{paras(STATUS)}</td></tr>
<tr><td class="l">명칭의 의미 및<br>제안 사유</td><td colspan="3">{paras(MEANING)}</td></tr>
<tr><td class="l">기대효과</td><td colspan="3">{paras(EFFECT)}</td></tr>
<tr><td class="l">대상공간<br>현황사진</td><td colspan="3" class="photo">{paras(PHOTO_NOTE)}</td></tr>
<tr><td colspan="5" style="padding:10px 14px">「가평군 제안제도 운영 조례 시행규칙」 제3조제1항에 따라 위와 같이 제안서를 제출합니다.
<p style="text-align:center;margin:8px 0">2026년 &nbsp;&nbsp;&nbsp; 월 &nbsp;&nbsp;&nbsp; 일</p>
<p style="text-align:right">제안자 : &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; (서명 또는 인)</p>
<p><b>가평군수</b> 귀하</p></td></tr>
</table>
<div style="margin-top:6px">{src}</div>

<div class="pb"></div>
<div class="tag">붙임2</div> <b>개인정보 수집 및 이용 동의서</b>
<div class="pg">(제2쪽)</div>
<p class="ttl">개인정보 수집 및 이용 동의서</p>
<table><tr><td style="padding:12px 14px">
<p>가평군은 「우리 동네 무명(無名)공간」 명칭 아이디어 공모전 운영을 위하여 「개인정보 보호법」 제15조 및 제17조에 따라 아래와 같이 개인정보를 수집 및 이용하고자 합니다.</p>
<p style="margin-top:8px">○ 개인정보 수집‧이용에 관한 세부사항</p>
<table class="inner" style="margin:6px 0">
<tr><td class="l" style="width:24%">수집항목</td><td>성명, 생년월일, 연락처, 이메일, 주소 등 신청자 인적사항</td></tr>
<tr><td class="l">이용목적</td><td>공모전 접수 및 응모자 확인, 심사, 발표 등 공모 운영상의 목적</td></tr>
<tr><td class="l">보유 및 이용기간</td><td>접수일로부터 1년 이내</td></tr>
<tr><td class="l">수집 및 보유기관</td><td>가평군 기획예산담당관</td></tr>
</table>
<table class="inner" style="margin:8px 0"><tr><td style="padding:8px">귀하는 개인정보 수집‧이용에 대한 동의를 거부할 권리가 있으며, 동의를 거부할 경우 공모전 참여가 제한될 수 있습니다.<br>
개인정보의 수집 및 이용목적에 동의하십니까? (해당란에 ■ 표시)<br>
<span style="display:inline-block;margin-top:6px">□ 동의함 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; □ 동의하지 않음</span></td></tr></table>
<p style="text-align:center;margin:14px 0">2026년 &nbsp;&nbsp;&nbsp; 월 &nbsp;&nbsp;&nbsp; 일</p>
<p style="text-align:right">동의자 : &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; (서명)</p>
</td></tr></table>
</body></html>"""


def build_pdf():
    h = HERE / "proposal.html"
    h.write_text(pdf_html(), encoding="utf-8")
    prof = tempfile.mkdtemp(prefix="gp_chrome_")
    try:
        subprocess.run([CHROME, "--headless=new", f"--user-data-dir={prof}", "--no-pdf-header-footer",
                        f"--print-to-pdf={OUT_PDF}", h.as_uri()], check=True, timeout=120,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        shutil.rmtree(prof, ignore_errors=True)
    print(OUT_PDF, OUT_PDF.stat().st_size)


if __name__ == "__main__":
    build_hwpx()
    build_pdf()
