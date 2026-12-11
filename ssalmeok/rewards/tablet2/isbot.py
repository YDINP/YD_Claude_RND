"""Idle Soap ASMR(games.midnite.isa) 보조, 창 왼쪽 자리 x0=150 y0=211 (850x1417).
노란 «Level Up» 막대가 보이면 누름, 아래 업그레이드 카드 3장(Cut·Income·Speed) 중 가격 칸이 회색이 아닌(살 수 있는) 카드를 누름,
오른쪽 위 «Next Soap» 가 잠금(회색)이 아니면 누름, 말풍선(튜토리얼)은 가운데 탭으로 넘김.
창 아래 배너 광고(y>1270)·오른쪽 위 광고 제거·상점 아이콘은 절대 안 누름.
usage: t2.sh python ssalmeok/rewards/tablet2/isbot.py <분> [간격초]"""
import os, subprocess, sys, time, numpy as np, cv2
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import repeatguard as _rg
LIVE = os.environ.get("T2_LIVE", "D:/Temp/freecash-work/t2/live")
X0, Y0, W, H = 150, 211, 850, 1417
CARDS = [(252, 1120), (424, 1120), (596, 1120)]
LEVELUP = (424, 984)
NEXTSOAP = (748, 340)
ad_t = [0, 0]
import glob as _gl
ADX = [(os.path.basename(f), cv2.imdecode(np.fromfile(f, np.uint8), 1)) for f in sorted(_gl.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "soap_adx_*.png")))]
_tp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "soap_take.png"); TAKE = cv2.imdecode(np.fromfile(_tp, np.uint8), 1) if os.path.exists(_tp) else None
NOBTN = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "soap_no.png"), np.uint8), 1)
SKIP = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "soap_skip.png"), np.uint8), 1)
HUD = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "soap_hud.png"), np.uint8), 1)


def tap_ad(x, y):   # 광고 닫기 X 전용: 오른쪽 위 금지 구역 예외, 나머지 가드(결제 시트·가격·게임 이탈)는 같음
    tap(x, y, ad=True)


def tap(x, y, ad=False):
    if y > 1260 or (x > 680 and y < 300 and not ad):   # 배너 광고 띠·광고 제거/상점 아이콘
        print(time.strftime("%H:%M:%S"), "GUARD no-tap zone", (x, y), flush=True); return
    if _rg.paywall(subprocess.run, time.sleep):   # 12/11 코디: Play 스토어·결제 시트가 위면 뒤로 + isbot 정지
        print(time.strftime("%H:%M:%S"), "PAYWALL on top -> back + isbot stop", flush=True); open("D:/Temp/freecash-work/t2/pause.isbot", "w").close(); sys.exit(2)
    if _rg.price_near(X0 + x, Y0 + y):   # 탭 자리 주변 OCR 에 ₩·원·KRW·가격 숫자가 있으면 탭 금지
        print(time.strftime("%H:%M:%S"), "GUARD price text near tap", (x, y), flush=True); return
    _rg.check(X0 + x, Y0 + y, time.sleep)
    subprocess.run(["adb", "shell", f"input tap {X0 + x} {Y0 + y}"], capture_output=True)
    top = ""
    for _ in range(4):   # 12/11 코디: 탭 뒤 5초 동안 맨 앞 감시(11:48 스토어가 1.2초 검사 뒤에 떠서 놓침)
        time.sleep(1.25)
        r = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True, text=True).stdout.splitlines()
        top = r[0] if r else ""
        if top and "games.midnite.isa" not in top: break
    if top and "games.midnite.isa" not in top:   # 12/11 코디: 탭 직후 맨 앞이 게임이 아니면 즉시 뒤로 + 그 외부 앱 작업 제거, 1회라도 나면 Idle Soap 접고 고블린 복귀
        subprocess.run(["adb", "shell", "input keyevent 4"], capture_output=True)
        rr = subprocess.run(["adb", "shell", "dumpsys activity recents | grep 'Recent #'"], capture_output=True, text=True).stdout
        for line in rr.splitlines():
            if "games.midnite.isa" not in line and "goblins" not in line and "type=home" not in line and "Recent #0" in line:
                subprocess.run(["adb", "shell", "am stack remove " + line.split("#")[2].split()[0]], capture_output=True)
        print(time.strftime("%H:%M:%S"), "LEFT GAME after tap", (x, y), top.strip()[:120], "-> back + remove, Idle Soap dropped", flush=True)
        open("D:/Temp/freecash-work/t2/soap.dropped", "w").close(); open("D:/Temp/freecash-work/t2/pause.isbot", "w").close(); sys.exit(3)


def sat(win, x, y, rw, rh):
    hsv = cv2.cvtColor(win[y - rh:y + rh, x - rw:x + rw], cv2.COLOR_BGR2HSV)
    return hsv[..., 1].mean(), hsv[..., 2].mean()


def ours():
    r = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True, text=True).stdout
    return "games.midnite.isa" in r and "SingularUnityActivity" in r


def main():
    mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
    gap = float(sys.argv[2]) if len(sys.argv) > 2 else 2.0
    end = time.time() + mins * 60
    n = 0
    while time.time() < end:
        if os.path.exists("D:/Temp/freecash-work/t2/pause.isbot"):
            time.sleep(3); continue
        img = grab(LIVE)
        if img is None:
            time.sleep(gap); continue
        win = img[Y0:Y0 + H, X0:X0 + W]
        n += 1
        if not ours():   # 12/11 10:24 레벨업 뒤 전면 광고(AppLovin) 위에 노란 글자를 Level Up 으로 보고 눌러 Play 스토어가 열림 → 매 바퀴 확인, 광고·스토어면 아무것도 안 누름
            ad_t[0] = ad_t[0] or time.time()
            if time.time() - ad_t[1] > 5:   # 12/11 11:0x 코디: 광고 화면 5초마다 저장(닫기 X 템플릿 따기용)
                ad_t[1] = time.time(); os.makedirs("D:/Temp/freecash-work/t2/ad_shots", exist_ok=True)
                cv2.imencode(".png", win)[1].tofile("D:/Temp/freecash-work/t2/ad_shots/%s.png" % time.strftime("%H%M%S"))
            for nm, tp in ADX:   # 모서리(좌상·우상 150x260)에서 따 둔 닫기 X 만 누름 — »·본문·설치 금지
                for ox in (0, W - 150):
                    _, xs, _, xl = cv2.minMaxLoc(cv2.matchTemplate(win[0:260, ox:ox + 150], tp, cv2.TM_CCOEFF_NORMED))
                    if xs > 0.85:
                        print(time.strftime("%H:%M:%S"), "ad close X", nm, round(xs, 2), flush=True)
                        tap_ad(ox + xl[0] + tp.shape[1] // 2, xl[1] + tp.shape[0] // 2); time.sleep(3); break
                else:
                    continue
                break
            if time.time() - ad_t[0] > 75:   # 45초 넘게 안 빠지면 작업 제거 + 재실행(강제종료 아님)
                r = subprocess.run(["adb", "shell", "dumpsys activity recents | grep 'Recent #'"], capture_output=True, text=True).stdout
                for line in r.splitlines():
                    if "midnite" in line or "com.android.vending" in line:
                        tid = line.split("#")[2].split()[0]
                        subprocess.run(["adb", "shell", f"am stack remove {tid}"], capture_output=True)
                time.sleep(2)
                subprocess.run(["adb", "shell", "am start --windowingMode 5 -n games.midnite.isa/com.singular.unitybridge.SingularUnityActivity"], capture_output=True); time.sleep(6)
                r = subprocess.run(["adb", "shell", "dumpsys activity recents | grep 'Recent #'"], capture_output=True, text=True).stdout
                for line in r.splitlines():
                    if "midnite" in line:
                        tid = line.split("#")[2].split()[0]
                        subprocess.run(["adb", "shell", f"cmd activity task resize {tid} {X0} {Y0} {X0 + W} {Y0 + H}"], capture_output=True)
                print(time.strftime("%H:%M:%S"), "ad stuck 75s -> task remove + relaunch", flush=True); ad_t[0] = 0
            time.sleep(3); continue
        ad_t[0] = 0
        main_ = cv2.minMaxLoc(cv2.matchTemplate(cv2.cvtColor(win[120:320, 250:610], cv2.COLOR_BGR2GRAY), cv2.cvtColor(HUD, cv2.COLOR_BGR2GRAY), cv2.TM_CCOEFF_NORMED))[1] > 0.55 and all(sat(win, cx, cy, 55, 40)[0] > 120 for cx, cy in CARDS)   # 10:59 비누 #2 는 배경이 초록이라 색 템플릿 실패 → 회색조 + 카드 3장 채도(레벨업 덮개면 64~71)   # 12/11 10:30 사고: 레벨업 선택 화면(3장)에서 초록 «₩3,800 전부 받기»를 업그레이드 카드로 오인해 Play 결제 시트가 뜸 → 위쪽 «Soap #N» 막대가 보이는 기본 화면에서만 카드·Level Up·Next Soap 를 누름
        if not main_:
            _, ss, _, sl = cv2.minMaxLoc(cv2.matchTemplate(win[600:1100], SKIP, cv2.TM_CCOEFF_NORMED))
            _, ns, _, nl = cv2.minMaxLoc(cv2.matchTemplate(win[700:1300], NOBTN, cv2.TM_CCOEFF_NORMED))
            if ns > 0.85:   # 12/11 11:3x «서류가방 돈 받을래?» ▶Yes(광고)/No → No 만(보상형 광고는 30분 1회, 손으로)
                tap(nl[0] + NOBTN.shape[1] // 2, 700 + nl[1] + NOBTN.shape[0] // 2); print(time.strftime("%H:%M:%S"), "offer popup No", flush=True); time.sleep(gap); continue
            if ss > 0.85:   # «Like Idle Soap ASMR?» 별점 창 → 주황 SKIP 만(RATE 는 스토어로 감)
                tap(sl[0] + SKIP.shape[1] // 2, 600 + sl[1] + SKIP.shape[0] // 2); print(time.strftime("%H:%M:%S"), "rate popup skip", flush=True); time.sleep(gap); continue
            hv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
            if (cv2.inRange(hv[100:700], (80, 30, 190), (100, 150, 255)) > 0).mean() > 0.35:   # 하늘색 «Level Up! Choose One» 화면
                if TAKE is not None:   # 코디: 청록 «Take»(무료) 버튼 템플릿이 0.85 이상 맞을 때만, 그 자리에 가격 글자 없을 때만
                    r_ = cv2.matchTemplate(win[850:960], TAKE, cv2.TM_CCOEFF_NORMED); _, sc, _, lc = cv2.minMaxLoc(r_)
                    if sc > 0.85:
                        tap(lc[0] + TAKE.shape[1] // 2, 850 + lc[1] + TAKE.shape[0] // 2); print(time.strftime("%H:%M:%S"), "level choose free Take", round(sc, 2), flush=True)
                    else:
                        print(time.strftime("%H:%M:%S"), "levelup screen, Take template weak", round(sc, 2), "-> wait (manual)", flush=True)
                else:
                    print(time.strftime("%H:%M:%S"), "levelup screen, no Take template -> wait (manual)", flush=True)
            if n % 15 == 0: print(time.strftime("%H:%M:%S"), "not main screen -> wait", flush=True)
            time.sleep(gap * 2); continue
        hsv = cv2.cvtColor(win[960:1010, 280:570], cv2.COLOR_BGR2HSV)
        if (cv2.inRange(hsv, (20, 150, 180), (35, 255, 255)) > 0).mean() > 0.4:   # 노란 Level Up 막대
            tap(*LEVELUP); print(time.strftime("%H:%M:%S"), "level up", flush=True); time.sleep(gap); continue
        s, v = sat(win, NEXTSOAP[0], NEXTSOAP[1], 60, 25)
        if s > 90 and v > 120:   # Next Soap 잠금 풀림(잠기면 회색)
            tap(*NEXTSOAP); print(time.strftime("%H:%M:%S"), "next soap", flush=True); time.sleep(gap * 2); continue
        bought = False
        for i, (cx, cy) in enumerate(CARDS):
            ps, pv = sat(win, cx, cy + 74, 45, 12)   # 카드 아래 가격 칸: 살 수 있으면 흰 바탕+노란 동전, 못 사면 회색
            cs, _ = sat(win, cx, cy, 55, 40)
            if cs > 90 and pv > 200:
                tap(cx, cy); print(time.strftime("%H:%M:%S"), "upgrade", ["cut", "income", "speed"][i], int(cs), int(pv), flush=True); bought = True; time.sleep(0.8)
        time.sleep(gap)


if __name__ == "__main__":
    main()
