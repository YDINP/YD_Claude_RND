"""Frogs Kitchen(com.outloud.idlefrog) 방치 보조: 손님 응대는 자동. 장비 칸을 눌러 창을 열고 초록 업그레이드 버튼만 누른다.
보석(보라) 근처 초록 버튼·광고는 안 누름. 탭 직후 Goblin 에 포커스 반납(repeatguard.giveback).
usage: t2.sh python ssalmeok/rewards/tablet2/fkbot.py <분> [간격초] [x0 y0]"""
import os, subprocess, sys, time, numpy as np, cv2
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from livegrab import grab as _grab
import repeatguard as _rg
_orig_run = subprocess.run
def _trun(cmd, *a, **k):   # adb·OCR 가 걸려도 봇이 멈추지 않게(06:20 2분 무응답)
    k.setdefault("timeout", 30)
    try:
        return _orig_run(cmd, *a, **k)
    except subprocess.TimeoutExpired:
        print(time.strftime("%H:%M:%S"), "adb timeout", flush=True)
        return subprocess.CompletedProcess(cmd, 1, b"", b"")
subprocess.run = _trun

mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 4
X0, Y0 = (int(v) for v in sys.argv[3:5]) if len(sys.argv) > 4 else (1960, 211)
W, H = 850, 1417
STATIONS = [(206, 846), (710, 1360)]   # 첫 장비(샌드위치) 자리. 장비가 늘면 여기에 추가
PAUSE = "D:/Temp/freecash-work/t2/pause.fkbot"
BACK = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "frog_mapback.png"), np.uint8), 1)   # 지도·상점 등 전체 화면의 왼쪽 아래 «뒤로» 버튼
QUIT = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "frog_quit.png"), np.uint8), cv2.IMREAD_COLOR)
FX, FY = X0 + 40, Y0 + 25   # 포커스는 창 윗막대(게임 밖) 왼쪽을 눌러 가져옴 — 같은 자리 두 번 누르면 X 가 닫았다 다시 여는 등 토글됨(05:28)


def tapn(x, y, n):   # 업그레이드 연타: 포커스 탭 1번 + motionevent n번을 한 셸 명령으로(한 번에 1레벨씩이라 Lv50 까지 오래 걸림)
    if _rg.paywall(subprocess.run, time.sleep) or not _rg.window_ok(subprocess.run, "com.outloud.idlefrog", int(X0 + x), int(Y0 + y), (X0, Y0, X0 + W, Y0 + H)) or _rg.price_near(int(X0 + x), int(Y0 + y)):
        return
    X, Y = int(X0 + x), int(Y0 + y)
    cmd = ["adb", "shell", f"input tap {FX} {FY}; sleep 0.5; " + "; ".join([f"input motionevent DOWN {X} {Y}; sleep 0.08; input motionevent UP {X} {Y}; sleep 0.25"] * n)]
    subprocess.run(cmd, capture_output=True)
    _rg.giveback(subprocess.run, cmd)


def closewin():   # 창 닫기는 뒤로 키(창 윗막대로 포커스) — X 는 가격 버튼 옆일 때 가격 가드에 막힘(06:27)
    if opened == (710, 1360):   # «음식점 관리» 창: 뒤로 키는 창이 이미 닫혔으면 앱을 내려 숨김(07:31·07:46·07:56·07:59) → 빨간 X 가 보일 때만 X 탭, 없으면 아무것도 안 함
        im = _grab("D:/Temp/freecash-work/t2/live")
        if im is not None:
            xb = cv2.cvtColor(im[Y0 + 490:Y0 + 526, X0 + 728:X0 + 764], cv2.COLOR_BGR2HSV)
            if (cv2.inRange(xb, (0, 80, 200), (18, 255, 255)) > 0).mean() > 0.3:   # X 는 산호색(색상 ~15, 채도 ~98) — 09:03 빨강 기준으로는 못 찾아 관리 창이 계속 열려 업그레이드 0
                tap(746, 508)
        return
    cmd = ["adb", "shell", f"input tap {FX} {FY}; sleep 0.5; input keyevent 4"]
    subprocess.run(cmd, capture_output=True); _rg.giveback(subprocess.run, ["adb", "shell", "input tap 0 0"])   # 뒤로 뒤에도 Goblin 에 포커스 반납(08:14 Goblin 1.2%)


def tap(x, y):
    if _rg.paywall(subprocess.run, time.sleep):
        return
    if not _rg.window_ok(subprocess.run, "com.outloud.idlefrog", int(X0 + x), int(Y0 + y), (X0, Y0, X0 + W, Y0 + H)) or _rg.price_near(int(X0 + x), int(Y0 + y)):   # 창이 안 보이거나 주변에 가격 글자면 탭 안 함
        return
    X, Y = int(X0 + x), int(Y0 + y)   # 비포커스 Unity 창: 첫 탭은 포커스만 가져감 → 한 셸 명령 안에서 0.2초 간격 두 번(따로 보내면 사이에 Goblin 이 포커스를 가져가 둘 다 먹힘)
    cmd = ["adb", "shell", f"input tap {FX} {FY}; sleep 0.5; input motionevent DOWN {X} {Y}; sleep 0.15; input motionevent UP {X} {Y}"]   # 탭 두 번으론 부족했고 탭(포커스)+motionevent 가 확실
    subprocess.run(cmd, capture_output=True)
    _rg.giveback(subprocess.run, cmd)


def greenbtn(win, coin=True):   # 창 안 초록 버튼(폭 150~450, 높이 50~130, 꽉 찬 사각형, 흰 글씨). 보라 보석 근처는 제외
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (40, 120, 150), (75, 255, 255))
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 150 <= w <= 450 and 50 <= h <= 130 and a > 0.7 * w * h:
            nb = hsv[max(0, y - 40):y + h + 40, max(0, x - 40):x + w + 40]
            if (cv2.inRange(nb, (135, 120, 120), (165, 255, 255)) > 0).mean() > 0.01: continue
            r = win[y:y + h, x:x + w]
            ab = cv2.cvtColor(win[max(0, y - 110):max(1, y - 10), x:x + w], cv2.COLOR_BGR2HSV).reshape(-1, 3)
            if coin and ((ab[:, 1] < 70) & (ab[:, 2] > 200)).mean() < 0.4: continue   # 05:48 «광고 제거 번들 28000 KRW»(주황 배경) 초록 버튼을 눌러 결제 시트가 뜸 → 버튼 바로 위가 크림색 창(장비 Lv 창·음식점 관리 줄)일 때만
            if coin and (cv2.inRange(cv2.cvtColor(r, cv2.COLOR_BGR2HSV), (15, 120, 170), (34, 255, 255)) > 0).mean() < 0.015: continue   # 금화 아이콘 있는 버튼만(코인 구매). 광고 «설치»·광고 보기 버튼 제외
            if (r.min(axis=2) > 200).mean() > 0.02 or (r.max(axis=2) < 90).mean() > 0.02:   # 글씨(흰색 또는 어두운 숫자)
                return int(x + w / 2), int(y + h / 2)
    return None



def tips(win):   # 계산대 위 팁 금화(노란 동그라미 20~70px) — 눌러야 수집. 위 UI·아래 막대·오른쪽 광고 금화 더미는 제외
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (18, 150, 200), (34, 255, 255))
    m[:180] = 0; m[1120:] = 0   # 아래 막대 왼쪽 주황 «%» 불꽃 아이콘(79,1234)을 팁으로 알고 눌러 «리프 프로그램»(6000 KRW) 창을 계속 열었음(06:59)
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    out = []
    for x, y, w, h, a in st[1:]:
        if 14 <= w <= 70 and 25 <= h <= 80 and a > 200 and x < 690 and not (x > 600 and 800 < y < 1050):
            out.append((int(x + w / 2), int(y + h / 2)))
    return out


def marks(win):   # 장비·빈 칸 위 분홍 원(28px 안팎) = 업그레이드/구입 가능 표시
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (170, 150, 180), (180, 255, 255))
    m[:340] = 0; m[1250:] = 0   # 위쪽 UI(왼쪽 위 수입 배수 «!» 등)는 프리미엄 상점을 엶(05:48) — 제외
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    return [(int(x + w / 2), int(y + h / 2)) for x, y, w, h, a in st[1:] if 20 <= w <= 42 and 20 <= h <= 42 and a > 250]

end = time.time() + mins * 60
k, ups, last_station, last_tip, opened, last_map, last_vis, ad_since, last_back, checked, banned = 0, 0, 0, 0, None, time.time() - 240, 0, 0, 0, True, {}
while time.time() < end:
    if os.path.exists(PAUSE): time.sleep(5); continue
    if time.time() - last_vis > 6:   # 05:02 창이 사라져(visible=false) 홈 화면에 탭이 갈 뻔함 → 창이 안 보이면 탭하지 말고 다시 띄워 제자리로
        last_vis = time.time()
        st = subprocess.run(["adb", "shell", "am stack list | grep idlefrog"], capture_output=True).stdout.decode(errors="ignore")
        if "idlefrog" in st and "visible=true" not in st:   # adb 출력이 비면(시간 초과) 숨김으로 보지 않음 — 보이는 창에 am start 하면 창이 넓어짐(07:32)
            print(time.strftime("%H:%M:%S"), "STALL frogs window hidden -> bring back", flush=True)
            subprocess.run(["adb", "shell", "am start --windowingMode 5 -n com.outloud.idlefrog/com.unity3d.player.UnityPlayerActivity"], capture_output=True); time.sleep(3)
            import re as _re
            for tid in _re.findall(r"taskId=(\d+)", subprocess.run(["adb", "shell", "am stack list | grep idlefrog"], capture_output=True).stdout.decode(errors="ignore"))[:1]:
                subprocess.run(["adb", "shell", f"cmd activity task resize {tid} {X0} {Y0} {X0 + W} {Y0 + H}"], capture_output=True)
            _rg.giveback(subprocess.run, ["adb", "shell", "input tap 0 0"]); time.sleep(5); continue
    top = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity | grep idlefrog"], capture_output=True).stdout.decode(errors="ignore")
    if "idlefrog" in top and "UnityPlayerActivity" not in top:   # 05:42 광고(AppLovin) 화면의 초록 «설치» 를 업그레이드로 알고 눌러 Play 가 열림 → 광고 중엔 아무것도 누르지 않음
        ad_since = ad_since or time.time()
        if time.time() - ad_since > 30 and time.time() - last_back > 30:   # 30초 넘으면 30초마다 뒤로(강제종료 금지 — 흰 화면 원인)
            last_back = time.time()
            if time.time() - ad_since > 60:   # 뒤로로 안 닫히는 AppLovin 끝 화면: 태블릿1 검증 순서 — 왼쪽 위 «Google Play» 표시 → 스토어 작업 종료 → 오른쪽 위 X (05:47 확인, «설치»는 절대 안 누름)
                subprocess.run(["adb", "shell", f"input tap {FX} {FY}; sleep 0.5; input tap {X0 + 140} {Y0 + 123}"], capture_output=True); time.sleep(4)
                subprocess.run(["adb", "shell", "am force-stop com.android.vending"], capture_output=True); time.sleep(3)
                for _ in range(3):   # X 는 스토어를 닫은 뒤 몇 초 지나야 눌림(06:11 손으로는 바로 닫힘) → 3초 간격 3번
                    time.sleep(3)
                    if "UnityPlayerActivity" in subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity | grep idlefrog"], capture_output=True).stdout.decode(errors="ignore"): break   # 닫혔으면 더 누르지 않음(그 자리는 게임 설정 톱니 근처)
                    subprocess.run(["adb", "shell", f"input tap {FX} {FY}; sleep 0.5; input motionevent DOWN {X0 + 782} {Y0 + 130}; sleep 0.12; input motionevent UP {X0 + 782} {Y0 + 130}"], capture_output=True)
                print(time.strftime("%H:%M:%S"), "ad -> Play label, kill store, X", flush=True)
            else:
                subprocess.run(["adb", "shell", f"input tap {FX} {FY}; sleep 0.5; input keyevent 4"], capture_output=True)
                print(time.strftime("%H:%M:%S"), "ad -> back", flush=True)
        time.sleep(3); continue
    ad_since = 0
    img = _grab("D:/Temp/freecash-work/t2/live")
    if img is None or img.shape[1] < img.shape[0]: time.sleep(gap); continue
    win = img[Y0:Y0 + H, X0:X0 + W]
    if QUIT is not None and cv2.matchTemplate(win[380:620, 150:710], QUIT, cv2.TM_CCOEFF_NORMED).max() > 0.8:   # 뒤로 키가 창 없는 본 화면에 가면 «게임 종료 — 그만두시겠습니까? 확인» → 초록 «확인»을 누르면 게임이 꺼져 창이 사라짐(07:31~08:21 '숨김' 7번의 원인) → X 로 닫기
        tap(746, 500); print(time.strftime("%H:%M:%S"), "quit dialog -> X", flush=True); time.sleep(gap); continue
    if BACK is not None and cv2.matchTemplate(win[1260:1417, 0:140], BACK, cv2.TM_CCOEFF_NORMED).max() > 0.8 and time.time() - last_map > 8:   # 지도 등 전체 화면에 갇히면(장비 탭이 지도를 연 경우 포함) 뒤로
        tap(57, 1332); print(time.strftime("%H:%M:%S"), "back from full screen", flush=True); time.sleep(gap); continue
    if opened and time.time() - last_station < 6 and not checked:   # 방금 연 창에 가격 글자(유료 상점·부스터 팩)가 보이면 바로 닫고 그 자리 15분 금지(06:37 리프 프로그램 창 반복)
        checked = True
        if _rg.price_near(X0 + W // 2, Y0 + H // 2, rx=W // 2, ry=H // 2, pat=_rg.SHOP):   # 가격 글자뿐 아니라 «리프 프로그램»·프리미엄 같은 상점 제목도(x5 안내 팝업이 가격을 가림)
            closewin(); time.sleep(1.5); closewin()
            banned[opened] = time.time() + 900; print(time.strftime("%H:%M:%S"), "shop window from", opened, "-> closed, banned 15min", flush=True)
            time.sleep(gap); continue
    g = greenbtn(win)
    if opened == (710, 1360) and time.time() - last_station < 25:   # «음식점 관리» 첫 줄 버튼(656,644): 위가 주황 제목이라 greenbtn 의 크림색 조건에 걸려 07:20~07:58 한 번도 안 샀음
        hb = cv2.cvtColor(win[620:670, 590:720], cv2.COLOR_BGR2HSV)
        if (cv2.inRange(hb, (40, 120, 150), (75, 255, 255)) > 0).mean() > 0.5: g = (656, 644)
    if g and ups < 20:
        tapn(g[0], g[1], 5); ups += 1
        if "com.android.vending" in subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout.decode(errors="ignore"):   # 탭 뒤 Play(결제 시트)가 뜨면 즉시 닫고 봇 정지
            subprocess.run(["adb", "shell", "am force-stop com.android.vending"], capture_output=True)
            print(time.strftime("%H:%M:%S"), "STALL PAYSHEET after tap", g, "-> store killed, bot stopped", flush=True); break
        print(time.strftime("%H:%M:%S"), "upgrade", g, flush=True)
    elif time.time() - last_map > 300:   # 5분마다 지도(오른쪽 아래 지역 번호) → «다음 지역으로!» 가 초록이면 이동(오퍼 지표 = Location 번호). 조건: 모든 장비 Lv50
        last_map = time.time(); tap(734, 1273); time.sleep(3)
        img2 = _grab("D:/Temp/freecash-work/t2/live"); w2 = img2[Y0:Y0 + H, X0:X0 + W] if img2 is not None else None
        g2 = greenbtn(w2, coin=False) if w2 is not None else None
        if g2 and g2[1] > 900:
            tap(*g2); print(time.strftime("%H:%M:%S"), "NEXT LOCATION", g2, flush=True); time.sleep(5)
        else:
            tap(56, 1330); print(time.strftime("%H:%M:%S"), "map check: not yet", flush=True)
    elif tips(win) and time.time() - last_tip > 20 and 10 < time.time() - last_station < 30:   # 장비 창을 연 직후 10초는 팁 탭 금지(팁 탭이 창을 닫아 업그레이드가 드물었음)   # 장비 차례가 오면 팁보다 장비 먼저(팁이 늘 있어 장비를 못 열던 것)
        last_tip = time.time()
        for t in tips(win)[:6]: tap(*t)
        print(time.strftime("%H:%M:%S"), "tips", len(tips(win)), flush=True)
    elif time.time() - last_station > 30:
        if ups: closewin()   # 창 닫기
        ups = 0; last_station = time.time()
        cand = [m for m in marks(win) if not any(abs(m[0] - bx) < 40 and abs(m[1] - by) < 40 and time.time() < t for (bx, by), t in banned.items())] + [(710, 1360)]   # 오른쪽 아래 버튼은 Loc3 에서 6000 KRW 부스터 창을 열어 뺌(06:27) — 화면이 움직여 장비 자리가 바뀜 → 분홍 업그레이드 표시(빈 칸 사기 포함)를 매번 찾고, + 항상 «음식점 관리»(Loc3 오른쪽 아래 초록 화살표 710,1360 — 07:20 고객·작업자 추가 5~260코인을 봇이 안 열어 코인 390 에서 20분 정체)
        if len(cand) == 1 and k % 3 == 0 and _rg.window_ok(subprocess.run, "com.outloud.idlefrog", X0 + 300, Y0 + 900, (X0, Y0, X0 + W, Y0 + H)):   # 분홍 표시가 하나도 없으면 화면이 위로 밀려 장비가 안 보이는 것일 수 있음(08:40~08:55 정체) → 손가락을 위로 끌어 장비 줄을 보이게
            subprocess.run(["adb", "shell", f"input tap {FX} {FY}; sleep 0.5; input motionevent DOWN {X0 + 300} {Y0 + 900}; sleep 0.1; input motionevent MOVE {X0 + 300} {Y0 + 750}; sleep 0.1; input motionevent MOVE {X0 + 300} {Y0 + 600}; sleep 0.1; input motionevent MOVE {X0 + 300} {Y0 + 450}; sleep 0.3; input motionevent UP {X0 + 300} {Y0 + 450}"], capture_output=True)
            _rg.giveback(subprocess.run, ["adb", "shell", "input tap 0 0"]); print(time.strftime("%H:%M:%S"), "scroll down (no marks)", flush=True)
        s = cand[k % len(cand)]; k += 1; opened = s; checked = False
        tap(*s) if s == (710, 1360) else tap(s[0] + 20, s[1] + 50); print(time.strftime("%H:%M:%S"), "open station", s, flush=True); time.sleep(1.5)
    else:
        if g is None and (ups or time.time() - last_station < 15): closewin(); ups = 0; last_station -= 15   # «음식점 관리» 창은 바깥 눌러도 안 닫혀 오른쪽 위 X   # 연 창에 살 수 있는 게 없으면(회색 버튼) 바로 닫기 — 안 닫으면 창이 계산대를 가려 팁도 못 주움
    time.sleep(gap)
print("done")
