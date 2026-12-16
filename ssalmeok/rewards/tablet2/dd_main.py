# dd_main.py : Doomsday 창이 본 화면(로그인 뒤)인지 글자로 판정. 탭 없음. «MAIN 근거» 또는 «WAIT 글자»
import sys, os, re, cv2
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here); sys.path.insert(0, here); sys.argv = ["wtbot.py", "1", "1960", "211"]; import wtbot as b
i = b.grab("D:/Temp/freecash-work/t2/live")
if i is None: print("WAIT 영상 없음"); raise SystemExit
w = cv2.resize(i[211:1350, 40:1940], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
def t(r=None, f=1.3): x0, y0, x1, y1 = r or (0, 0, 950, 569); return " ".join(q for q, _ in b.read(w[y0:y1, x0:x1], f))
a = t(); low = t((615, 530, 915, 562), 2.5); mid = t((330, 375, 700, 520), 2.5); top = t((500, 40, 930, 70), 2.5)
if re.search(r"불러오|업데이트|Legendary|LEGENDARY|로딩", a + mid): print("WAIT", (a + mid)[:60])
elif len(re.findall("[가-힣]{2}", low)) >= 3: print("MAIN 지도", low[:40])
elif re.search("자동 ?수령|빈 ?공간|탭해서|구매|출석|도와주세요|권한", a + mid): print("MAIN 로그인 뒤 안내창", (a + mid)[:40].replace("\n", " "))
elif len(re.findall(r"\d+\.?\d*K", top)) >= 2: print("MAIN 자원 표시", top[:40])
else: print("WAIT", a[:60])
