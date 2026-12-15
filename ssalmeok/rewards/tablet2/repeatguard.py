"""태블릿2 봇 공용: 같은 자리(±25px) 탭이 30초 안 간격으로 10번 연속이면 «STALL repeat» 를 찍고 60초 쉼(stall-watch 가 세션을 깨움).
봇의 _hrun(탭 흔들기 훅)에서 흔들기 전 좌표로 부른다. 일부러 반복하는 탭(포커스 되찾기 등)은 EXEMPT 에 넣는다."""
import os, re, time

EXEMPT = set()
_last = [None, 0, 0.0]


BAD = "D:/Temp/freecash-work/t2/badtaps.txt"   # 12/11 23:0x 코디: 누른 뒤 20초 안에 외부 앱(Chrome·Play)이 뜬 좌표 = 광고 영역 → 다시 안 누름


def bad(x, y):
    try:
        rows = [(int(l.split()[0]), int(l.split()[1]), float(l.split()[2])) for l in open(BAD) if l.strip()]
    except (OSError, ValueError, IndexError):
        return False
    near = lambda a, b: abs(a[0] - b[0]) < 40 and abs(a[1] - b[1]) < 40
    pts = [(bx, by) for bx, by, t in rows if time.time() - t < (86400 if sum(1 for r in rows if near(r, (bx, by))) >= 2 else 7200)]   # 2시간 지나면 풀림, 같은 자리가 두 번 넘게 걸리면 하루(12/12 01:38 룬 탭 재발)
    return any(abs(x - bx) < 40 and abs(y - by) < 40 for bx, by in pts)


def note(x, y):   # 탭·끌기 모두 «우리 손» 시각 기록(motionevent 탭도 — 18:01 에 이게 빠져 광고 이탈을 사용자로 오인)
    _last[0] = (x, y); _last[2] = time.time()


def note_back():   # 12/12 15:4x 코디: 우리 BACK 뒤 20초 안 Chrome 이 뜬 것도 광고 이탈(15:40 봇이 사용자 앱으로 보고 멈춤) — 좌표 없음이라 금지 목록엔 안 넣음
    _last[0] = "BACK"; _last[2] = time.time()


def check(x, y, sleep=time.sleep):
    if any(abs(x - ex) < 25 and abs(y - ey) < 25 for ex, ey in EXEMPT):
        return
    p = _last[0]
    near = isinstance(p, tuple) and abs(p[0] - x) < 25 and abs(p[1] - y) < 25 and time.time() - _last[2] < 30   # 30초 넘게 띄엄띄엄 누르는 건 정상(예: 집 업그레이드)
    _last[1] = _last[1] + 1 if near else 1
    _last[0] = (x, y); _last[2] = time.time()
    if _last[1] >= 10:
        print(time.strftime("%H:%M:%S"), "STALL repeat tap", (x, y), flush=True)
        _last[1] = 0
        sleep(60)


_pay = [0.0, False]
OURS = (b"com.goblins.idle.merge.game", b"games.midnite.isa")


def _snap(run, tag):   # 12/14 17:2x 코디: 창 이동·Play 열림 순간 화면 저장(17:12 코인 155T 소실 원인 추적)
    try:
        os.makedirs("D:/Temp/freecash-work/t2/evt", exist_ok=True)
        open("D:/Temp/freecash-work/t2/evt/%s_%s.png" % (time.strftime("%m%d_%H%M%S"), tag), "wb").write(run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout or b"")
    except Exception:
        pass


def paywall(run, sleep=time.sleep):
    """탭 직전 호출. 앞에 Play 스토어/결제 시트(com.android.vending)가 떠 있으면 True — 탭을 건너뛰고 뒤로가기 후 STALL.
    3초 안에 다시 부르면 지난 결과를 씀(adb 부담 줄이기)."""
    if time.time() - _pay[0] < 12:   # 12/13 17:4x 3→12초(adb 지연)
        return _pay[1]
    _pay[0] = time.time()
    out = run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout
    foc = run(["adb", "shell", "dumpsys window | grep mCurrentFocus"], capture_output=True).stdout or b""   # 12:4x 코디: 뒤에 남은 작업 말고 지금 입력받는 창(포커스) 기준
    top = foc.strip() if foc.strip() and not any(k in foc for k in OURS) and b"launcher" not in foc and b"null" not in foc else b""
    if top and b"NotificationShade" not in top and _last[0] and time.time() - _last[2] <= 20:   # 12/11 23:0x 코디: 우리 탭 뒤 20초 안 외부 앱 = 광고 이탈(사용자 아님) → 좌표 금지 기록, 뒤로, 고블린 복귀
        if isinstance(_last[0], tuple) and tuple(_last[0]) not in ((300, 236), (300, 271), (300, 246)):   # 12/12 12:44 창 윗막대(포커스) 탭이 금지되면 게임이 멈춤 → 포커스 자리는 금지 목록에 안 넣음
            open(BAD, "a").write("%d %d %d %s\n" % (_last[0][0], _last[0][1], time.time(), time.strftime("%m-%d_%H:%M:%S")))
        print(time.strftime("%H:%M:%S"), "AD EXIT after our tap", _last[0], "-> bad zone, back:", top.decode("utf-8", "replace").strip()[-70:], flush=True)
        _last[0] = None; _snap(run, "adexit")
        run(["adb", "shell", "input keyevent 4; sleep 1.5"], capture_output=True)
        f2 = run(["adb", "shell", "dumpsys window | grep mCurrentFocus"], capture_output=True).stdout or b""
        if not any(k in f2 for k in OURS):
            run(["adb", "shell", "am start --windowingMode 5 -n com.goblins.idle.merge.game/com.unity3d.player.UnityPlayerActivity"], capture_output=True)
        sleep(2); _pay[1] = True; return True
    if b"launcher" in foc and time.time() - _last[2] <= 60:   # 12/12 15:4x 우리 동작(BACK 등) 뒤 런처로 빠지면 사람 손 없이 고블린 복귀
        print(time.strftime("%H:%M:%S"), "LAUNCHER after our action -> am start goblin", flush=True)
        run(["adb", "shell", "am start --windowingMode 5 -n com.goblins.idle.merge.game/com.unity3d.player.UnityPlayerActivity"], capture_output=True)
        _last[2] = time.time(); sleep(3); _pay[1] = True; return True
    if top and time.time() - _last[2] > 20:   # 12/11 12:3x 코디: 맨 앞이 우리 게임이 아니고 직전 3초 안 우리 탭도 없으면 = 사용자가 연 앱 → 뒤로 금지, 우리 게임이 2분 연속 맨 앞일 때까지 자동 정지
        print(time.strftime("%H:%M:%S"), "screen locked -> wait (no wake)" if b"NotificationShade" in top else "USER app on top -> auto pause (no back):", top.decode("utf-8", "replace").strip()[-90:], flush=True)
        ok_since = 0; _snap(run, "userapp")
        while True:
            f2 = run(["adb", "shell", "dumpsys window | grep mCurrentFocus"], capture_output=True).stdout or b""
            if f2.strip() and any(k in f2 for k in OURS):
                ok_since = ok_since or time.time()
                if time.time() - ok_since >= 120: break
            else:
                ok_since = 0
            sleep(10)
        print(time.strftime("%H:%M:%S"), "our game on top 2 min -> auto resume", flush=True)
        _pay[1] = True; return True
    hit = b"com.android.vending" in foc   # 뒤에 남은 Play 작업(보이기만 함) 말고 포커스가 Play 일 때만 — 아니면 뒤로가 우리 게임에 들어감
    _a = "D:/Temp/freecash-work/t2/allow.store"   # 총괄이 오퍼 무료 설치 중일 때만 손으로 만듦 — 5분 지나면 무효
    if hit and os.path.exists(_a) and time.time() - os.path.getmtime(_a) < 300:
        hit = False
    if b"com.android.chrome" in foc and not hit and time.time() - _last[2] <= 5:   # 12/11 15:06 뒤에 남은 사용자 Chrome 에 뒤로 누름 → 포커스가 Chrome 이고 직전 5초 안 우리 탭이 있을 때만   # 12:38 Goblin 안 «Miner Club 일일 보상» 버튼이 Chrome 웹(로그인·쿠키 동의)을 띄움 → 크롬 창 윗막대로 포커스 후 뒤로(내용은 안 누름)
        m = re.search(rb"taskId=(\d+): com\.android\.chrome\S* bounds=\[(\d+),(\d+)\]", run(["adb", "shell", "am stack list"], capture_output=True).stdout or b"")
        if m:
            run(["adb", "shell", "input tap %d %d; sleep 0.6; input keyevent 4" % (int(m.group(2)) + 60, int(m.group(3)) + 25)], capture_output=True)
            print(time.strftime("%H:%M:%S"), "STALL browser opened -> back, tap skipped", flush=True)
            sleep(2); _pay[1] = True; return True
    _pay[1] = hit
    if hit:
        _snap(run, "store")
        run(["adb", "shell", "input", "keyevent", "4"], capture_output=True)
        print(time.strftime("%H:%M:%S"), "STALL paywall/store on top -> back, tap skipped", flush=True)
        sleep(3)
    return hit


GOBLIN_FOCUS = (300, 236)   # Goblin(포커스 잃으면 멈춤) 창 윗막대 — 12/11 23:1x 예전 빈 바위(985,1211)는 실험실 톱니 버튼이 돼 창이 열림


def giveback(run, cmd):   # 다른 봇은 포커스를 빌려 쓰고 돌려줌: 탭·끌기 직후 Goblin 빈 곳을 눌러 기본 포커스를 Goblin 으로
    s = " ".join(map(str, cmd)) if isinstance(cmd, list) else str(cmd)
    if "input" in s and ("tap" in s or "motionevent" in s or "swipe" in s) and window_ok(run, "com.goblins.idle.merge.game", *GOBLIN_FOCUS) and not price_near(*GOBLIN_FOCUS):   # Goblin 창이 안 보이면 반납 탭도 안 함, 10:00 상점 열린 채 반납 탭이 루비 카드 근처 → 가격 글자 보이면 안 누름
        run(["adb", "shell", "input", "tap", str(GOBLIN_FOCUS[0]), str(GOBLIN_FOCUS[1])], capture_output=True)


_win = {}   # pkg -> (시각, bounds 또는 None)


def window_ok(run, pkg, x, y, slot=None):
    """개인 태블릿 안전: 탭 좌표가 대상 앱의 '보이는' 떠 있는 창 안일 때만 True.
    창이 숨었거나(visible=false) 없으면 False 를 돌려주고, slot(x0,y0,x1,y1) 이 있으면 앱을 앞으로 가져와 자기 칸으로 resize.
    3초 캐시(adb 부담). 05:02 Frogs 창이 사라져 홈 화면 아이콘에 탭이 갈 뻔한 일 이후."""
    t, b = _win.get(pkg, (0, None))
    if time.time() - t > 15:   # 12/13 17:4x 코디: Tailscale adb 지연(2~9초)에 탭마다 조회하면 루프 25~30초 → 3→15초 캐시
        out = run(["adb", "shell", "am stack list | grep " + pkg], capture_output=True).stdout.decode(errors="ignore")
        b = None
        for line in out.splitlines():
            m = re.search(r"taskId=(\d+).*bounds=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\].*visible=true", line)
            if m:
                b = (int(m.group(1)),) + tuple(int(v) for v in m.groups()[1:]); break
        _win[pkg] = (time.time(), b)
    if b and slot and max(abs(u - v) for u, v in zip(b[1:], slot)) > 30:
        print(time.strftime("%H:%M:%S"), "GUARD %s window off-slot %s -> restore" % (pkg, b[1:]), flush=True); _snap(run, "offslot")
        b = None
    if b and b[1] <= x <= b[3] and b[2] <= y <= b[4]:
        return True
    print(time.strftime("%H:%M:%S"), "GUARD tap skipped: %s window not visible at (%d,%d)" % (pkg, x, y), flush=True)
    if slot:
        out = run(["adb", "shell", "cmd package resolve-activity --brief " + pkg], capture_output=True).stdout.decode(errors="ignore").strip().splitlines()
        if out:
            run(["adb", "shell", "am start --windowingMode 5 -n " + out[-1].strip()], capture_output=True); time.sleep(3)
            o2 = run(["adb", "shell", "am stack list | grep " + pkg], capture_output=True).stdout.decode(errors="ignore")
            for tid in re.findall(r"taskId=(\d+)", o2)[:1]:
                run(["adb", "shell", "cmd activity task resize %s %d %d %d %d" % ((tid,) + tuple(slot))], capture_output=True)
        _win.pop(pkg, None)
    return False


def guard_cmd(run, cmd, pkg, slot=None):
    """adb 명령이 탭·끌기면 첫 좌표가 pkg 의 보이는 창 안인지 확인. 탭이 아니면 True. Goblin 포커스 반납 탭(GOBLIN_FOCUS)은 Goblin 창으로 확인."""
    s = " ".join(map(str, cmd)) if isinstance(cmd, list) else str(cmd)
    m = re.search(r"input (?:tap|swipe|motionevent DOWN) (\d+) (\d+)", s)
    if not m:
        return True
    x, y = int(m.group(1)), int(m.group(2))
    if (x, y) == GOBLIN_FOCUS:
        return window_ok(run, "com.goblins.idle.merge.game", x, y)
    return window_ok(run, pkg, x, y, slot) and not price_near(x, y)


PRICE = re.compile(r"KRW|₩|\d{4,}\s*원|\d{1,3},\d{3}(?!\s*[BMKT])")   # 20:11 Goblin 실험실 수입 «912.38M» 을 «912 원» 으로 읽어 오탐 → N원은 네 자리 이상, 쉼표 숫자도 뒤에 게임 재화 단위(B·M·K·T) 붙으면 통과   # 13:03 OCR 이 게임 아이콘을 «10 원» 으로 읽어 오탐 → N원은 세 자리 이상만(실제 가격 ₩2,800·28000 KRW 는 다른 규칙으로도 잡힘)
SHOP = re.compile(r"KRW|₩|리프|프로그램|프리미엄|상점|패키지|번들|특가")   # 유료 상점·부스터 창 제목·가격   # 태블릿1 payguard 와 같은 기준(쉼표 천 단위·KRW·₩·N원)
_ocr_cache = {}


def price_near(x, y, rx=260, ry=150, pat=None):
    """탭 좌표(화면 픽셀) 주변 ±rx·±ry 에 가격 글자가 보이면 그 글자, 없으면 None. Windows 내장 OCR(설치 없음, ~0.8초), 같은 화면은 캐시.
    05:48 Frogs «28000 KRW» 결제 시트 사고 이후 모든 t2 봇 탭 직전 공용 가드."""
    import sys as _s, hashlib, subprocess as _sp, cv2
    _s.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
    from livegrab import grab
    img = grab(os.environ.get("T2_LIVE", "D:/Temp/freecash-work/t2/live"))   # 라이브 스트림(0.06초). 인자 없이 부르면 screencap 17초
    if img is None:
        return None
    h, w = img.shape[:2]
    crop = img[max(0, y - ry):min(h, y + ry), max(0, x - rx):min(w, x + rx)]
    if crop.size == 0:
        return None
    key = hashlib.md5((cv2.resize(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY), (12, 7)) // 32).tobytes()).hexdigest()
    if key in _ocr_cache:
        t = _ocr_cache[key]
    else:
        f = "D:/Temp/freecash-work/t2/ocr_%d.png" % os.getpid()
        cv2.imwrite(f, crop)
        try:
            r = _sp.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(os.path.dirname(os.path.abspath(__file__)), "winocr.ps1"), "-Path", f.replace("/", "\\")], capture_output=True, timeout=10)
            try:
                t = r.stdout.decode("utf-8").strip()
            except UnicodeDecodeError:   # PowerShell 5.1 이 CP949 로 내보냄
                t = r.stdout.decode("cp949", errors="ignore").strip()
        except Exception as e:   # OCR 가 멈추면 봇이 죽지 않게 — 안전 쪽(가격 있다고 보고 이번 탭만 건너뜀)
            print(time.strftime("%H:%M:%S"), "GUARD ocr failed:", type(e).__name__, flush=True)
            return "OCR_FAIL"
        if len(_ocr_cache) > 500: _ocr_cache.clear()
        _ocr_cache[key] = t
    m = (pat or PRICE).search(t)
    if m:
        print(time.strftime("%H:%M:%S"), "GUARD price text near tap (%d,%d) [%s]: %r -> skipped" % (x, y, m.group(0).encode("cp949", "replace").decode("cp949"), t[:60].encode("cp949", "replace").decode("cp949")), flush=True)   # 콘솔·로그 인코딩(cp949)에 없는 글자로 봇이 죽지 않게
        return t
    return None
