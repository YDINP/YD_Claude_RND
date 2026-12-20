# 무인 홀딩 감시(12/16 밤 사용자 지시): 세션 없이 독립 프로세스로 돎. 1분마다 아래만 하고, 화면은 누르지 않음(홈 키, MC 앞으로 부르기, 30분 넘게 막힌 광고에만 MC am kill 1번).
#  ① adb 끊기면 다시 연결 ② mcbot·페코 일정·하루 한 번 플레이가 죽었으면 다시 켬 ③ MC 광고가 7분 넘게 안 닫히면 MC 만 세우고 페코·SA 는 계속 ④ 남은 잠금 파일 정리
# 켜기: hold_start.ps1 / 끄기: D:/Temp/freecash-work/t1/hold.stop 파일 만들기. 알림은 hold_alert.log 에만.
import glob, json, os, re, subprocess, sys, time
W = 'D:/Temp/freecash-work/'; T = W + 't1/'; S = os.path.dirname(os.path.abspath(__file__)); os.chdir(S); sys.path.insert(0, S)
import serial1
os.environ.update(ANDROID_SERIAL=serial1.load(), PYTHONUTF8='1')
NW = subprocess.CREATE_NO_WINDOW; _run = subprocess.run; subprocess.run = lambda *a, **k: _run(*a, **{'creationflags': NW, 'stdin': subprocess.DEVNULL, **k})
import adcheck, botlock
PY = os.path.join(os.path.dirname(sys.executable), 'python.exe'); BASH = 'C:/Program Files/Git/bin/bash.exe'
MCACT = 'puzzle.merge.camp.high/com.singular.unitybridge.SingularUnityActivity'
ex = lambda f: os.path.exists(T + f)
age = lambda f: time.time() - os.path.getmtime(T + f)


def out(f, m): open(T + f, 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + m + '\n')
def alert(m): out('hold_alert.log', m)
def rm(*fs):
    for f in fs:
        if ex(f): os.remove(T + f)
def adb(*a, t=40):
    try: return subprocess.run(['adb', *a], capture_output=True, text=True, errors='ignore', timeout=t).stdout.strip()
    except subprocess.TimeoutExpired: return ''
def procs(): return subprocess.run(['powershell', '-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='python.exe' OR Name='bash.exe'\" | % CommandLine"], capture_output=True, text=True, errors='ignore', timeout=180).stdout
PAT = {'mcbot.py': r'python\.exe"?\s+\S*\bmcbot\.py \d+\s*$', 'pk_sched2.sh': r'bash\.exe"?\s+\S*pk_sched2\.sh\s*$', 'extra_daily.py': r'python\.exe"?\s+\S*\bextra_daily\.py 09:10\s*$'}
def on(name, p): return bool(re.search(PAT[name], p, re.M))  # 다른 세션 명령줄에 이름만 들어간 것은 제외
def bg(cmd, log): subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=open(log, 'a'), stderr=subprocess.STDOUT, cwd=S, creationflags=NW)


def tell(kind, m):  # 코디에게 직접: 60분 진행 0·결제 화면·연결이 안 살아남·광고 3번 소진만(사용자 12/17 18:4x). 같은 종류는 1시간에 1번
    if time.time() - tell.at.get(kind, 0) < 3600: return False
    tell.at[kind] = time.time(); alert('→코디 ' + m)
    subprocess.Popen([BASH, '-lc', 'orca orchestration send --from term_57b420ca-f93e-4e71-817b-559c4be24fe1 --to term_7a2066cc-98ad-4eb7-8533-d1d0e37eb546 --type escalation --task-id task_c3a4c7ddfa63 --dispatch-id ctx_b1d44aeafb86 --subject "$1" --body "$1"', 'x', 'T1: ' + m], stdout=open(T + 'gem_notify.log', 'a'), stderr=subprocess.STDOUT, creationflags=NW); return True
tell.at = {}


def progress(lg):  # 최신 기록의 합치기·생산·납품 수가 60분 그대로면 True
    n = (os.path.basename(lg), len(re.findall(r' (?:merge .* ok|produce .* ok|sell )', open(lg, encoding='utf-8', errors='ignore').read())))
    if n != progress.n and not (n[1] == 0 and progress.n): progress.n = n; progress.at = time.time()
    return time.time() - progress.at > 3600
progress.n = None; progress.at = time.time()


def revive(name, why, start):  # 1시간에 4번까지
    h = revive.h.setdefault(name, []); h[:] = [x for x in h if time.time() - x < 3600]
    if len(h) >= 4:
        if time.time() - revive.full.get(name, 0) > 3600: revive.full[name] = time.time(); alert(f'⚠ {name} 이 1시간에 4번 꺼짐 → 1시간 쉬었다 다시')
        return
    h.append(time.time()); alert(f'{name} 다시 켬: {why}'); start()
revive.h = {}; revive.full = {}


MC = 'puzzle.merge.camp.high'
def mc_act():  # MC 화면 맨 위 액티비티. 스토어·결제가 화면 어디든 보이면 'PAY'
    t = adb('shell', 'am stack list')
    if any('visible=true' in l and re.search(r'vending|[Bb]illing|[Pp]urchase|[Pp]ayment', l) for l in t.splitlines()): return 'PAY'
    m = re.search(r'taskId=\d+: ' + re.escape(MC) + r'/.*?visible=(\w+).*?topActivity=ComponentInfo\{([^}]+)\}', t)
    if not m: return ''
    return 'PAY' if re.search(r'vending|[Bb]illing|[Pp]urchase|[Pp]ayment', m.group(2)) else m.group(2)  # 12/20 21시: 봇의 홈 왕복 뒤 MC 가 안 보여도(런처가 앞) 맨 위 액티비티로 판단 — 전엔 ''라 am kill 이 30분까지 밀림


def kills():  # 오늘 am kill 한 시각들
    try: d = json.load(open(T + 'hold_kill.json'))
    except (OSError, ValueError): d = {}
    return d.get('at', []) if d.get('day') == time.strftime('%Y-%m-%d') else []


WAIT, MAXK = 300, 20  # 12/21 06시 코디 결정(12/25 마감 우선): 5분·하루 20번(전 12/20: 15분·10번, 12/17: 30분·3번)


def kill_ok(ad0, now, n_today, used, act):  # 같은 광고 WAIT 넘을 때만, 광고 하나당 1번, 하루 MAXK 번까지, 결제·스토어 화면이면 안 함
    return now - ad0 > WAIT and not used and n_today < MAXK and act.startswith(MC + '/') and not act.endswith('.SingularUnityActivity')


def stuck_step():  # mc_stuck.on 동안 1분마다. 내용 = '광고 시작 시각 이미죽였나(0/1) 마지막 확인 시각'
    try: ad0, used, chk = [float(x) for x in open(T + 'mc_stuck.on').read().split()]
    except ValueError: ad0, used, chk = os.path.getmtime(T + 'mc_stuck.on'), 0, 0
    now = time.time(); keep = lambda a, u: open(T + 'mc_stuck.on', 'w').write(f'{a:.0f} {u:.0f} {time.time():.0f}')
    if now - ad0 <= WAIT or now - chk < WAIT and chk > ad0 + WAIT: return  # 첫 확인은 WAIT 지난 바로 뒤, 그다음은 WAIT 마다
    adb('shell', f'am start --windowingMode 1 -n {MCACT}'); time.sleep(40); act = mc_act()
    if act.endswith('.SingularUnityActivity'): rm('mc_stuck.on', 'mc.manual'); alert('MC 광고 사라짐 → MC 다시 시작'); return
    k = kills(); hand = not ex('mc.manual') or open(T + 'mc.manual').read() != 'hold stuck'  # 사람이 잡고 있으면 안 함
    if hand or not kill_ok(ad0, now, len(k), used, act):
        adb('shell', 'input keyevent 3'); keep(ad0, used)
        if len(k) >= MAXK: tell('kill3', f'MC 광고가 또 막혔고 오늘 am kill {MAXK}번을 다 씀')
        alert('⚠ MC 광고 그대로, am kill 안 함: ' + ('사람이 잡고 있음' if hand else '결제·스토어 화면' if act == 'PAY' else '이 광고에 이미 1번 함' if used else f'오늘 {MAXK}번 다 씀 → 사람이 봐야 함' if len(k) >= MAXK else f'화면 확인 못 함({act[:60]})')); return
    pid = adb('shell', f'pidof {MC}')
    json.dump({'day': time.strftime('%Y-%m-%d'), 'at': k + [time.strftime('%H:%M')]}, open(T + 'hold_kill.json', 'w')); keep(ad0, 1)  # 먼저 적어 두 번 하지 않게
    adb('shell', 'input keyevent 3'); time.sleep(10); adb('shell', f'am kill {MC}'); time.sleep(4); p2 = adb('shell', f'pidof {MC}')
    adb('shell', f'am start --windowingMode 1 -n {MCACT}'); time.sleep(60); act2 = mc_act()
    msg = f'MC 광고 {(now - ad0) / 60:.0f}분 막힘 → am kill 1번(오늘 {len(k) + 1}번째), 프로세스 {pid or "-"}→{p2 or "없음"}'
    if act2.endswith('.SingularUnityActivity'): rm('mc_stuck.on', 'mc.manual'); alert(msg + ' → 풀림, MC 다시 시작')
    else:
        adb('shell', 'input keyevent 3'); fresh = bool(pid) and p2 != pid and act2 not in ('', 'PAY'); keep(time.time() if fresh else ad0, 0 if fresh else 1)
        alert('⚠ ' + msg + (f' → 새 광고가 또 막음, {WAIT // 60}분 다시 기다림' if fresh else ' → 안 풀림'))


REST = re.compile(r'[휴후]식 시간')
def tail(lg, n=4000):
    with open(lg, 'rb') as f: f.seek(max(0, os.path.getsize(lg) - n)); return f.read().decode('utf-8', 'ignore')


def rest_ok(r0, now, n_today, act, moved):  # 12/20 코디·사용자: «휴식 시간» 창(×2, 광고 직전)이 WAIT 넘게 그대로고 합치기 진행 없으면 MC 만 am kill, 하루 MAXK 공유
    return r0 and now - r0 > WAIT and not moved and n_today < MAXK and act == MCACT


def rest_step(lg):  # 1분마다. 봇 기록 끝에 «휴식 시간» 이 계속 보이면 시각을 세고, WAIT 넘으면 MC 만 am kill 1번(×2·광고 버튼은 안 누름)
    t = tail(lg); hit = bool(REST.search(t[-1500:])); n = len(re.findall(r' (?:merge .* ok|produce .* ok|sell )', t))
    if not hit: rest_step.r0 = 0; return
    now = time.time()
    if not rest_step.r0 or n > rest_step.n: rest_step.r0, rest_step.n = now, n; return  # 처음 보거나 합치기가 진행됐으면 다시 셈
    if now - rest_step.r0 <= WAIT: return
    hand = ex('mc.manual') and open(T + 'mc.manual').read() != 'hold stuck'
    k = kills(); act = mc_act()
    if hand or not rest_ok(rest_step.r0, now, len(k), act, n > rest_step.n):
        if len(k) >= MAXK: tell('kill3', f'MC «휴식 시간» 창에 막혔고 오늘 am kill {MAXK}번을 다 씀')
        if now - rest_step.warn > 1800: rest_step.warn = now; alert('⚠ MC «휴식 시간» 그대로, am kill 안 함: ' + ('사람이 잡고 있음' if hand else '결제·스토어 화면' if act == 'PAY' else f'오늘 {MAXK}번 다 씀' if len(k) >= MAXK else f'MC 가 앞이 아님({act[:60]})'))
        return
    pid = adb('shell', f'pidof {MC}')
    json.dump({'day': time.strftime('%Y-%m-%d'), 'at': k + [time.strftime('%H:%M')]}, open(T + 'hold_kill.json', 'w'))
    adb('shell', 'input keyevent 3'); time.sleep(10); adb('shell', f'am kill {MC}'); time.sleep(4); p2 = adb('shell', f'pidof {MC}')
    adb('shell', f'am start --windowingMode 1 -n {MCACT}'); time.sleep(60)
    alert(f'MC «휴식 시간» {(now - rest_step.r0) / 60:.0f}분 막힘 → am kill 1번(오늘 {len(k) + 1}번째), 프로세스 {pid or "-"}→{p2 or "없음"}, MC 다시 시작')
    rest_step.r0 = 0
rest_step.r0 = rest_step.n = rest_step.warn = 0


def main():
    off = adn = 0; miss = {}; stat = ad0 = pay = 0
    while not ex('hold.stop'):
        if adb('get-state') != 'device':
            off = off or time.time()
            if serial1.follow(): alert('adb 포트가 바뀜 → ' + os.environ['ANDROID_SERIAL']); continue
            r = adb('connect', os.environ['ANDROID_SERIAL'])
            if 0 < time.time() - off - 300 < 70: alert(f'⚠ adb 5분째 끊김: {r[:60]}')
            if time.time() - off > 900: tell('adb', '태블릿 연결이 15분째 안 살아남 — 사람 확인 필요')
            time.sleep(30); continue
        if off and time.time() - off > 90: alert(f'adb 다시 붙음({(time.time() - off) / 60:.0f}분 끊김)')
        off = 0; p = procs()
        if p:
            lg = max(glob.glob(W + 'mc_r*.log'), key=os.path.getmtime)
            mc = lambda: subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', T + 'start_mc.ps1'], timeout=90)
            for n, pat, start in (('mcbot', 'mcbot.py', mc), ('페코 일정', 'pk_sched2.sh', lambda: bg([BASH, T + 'pk_sched2.sh'], T + 'pk_sched.out')), ('하루 한 번 플레이', 'extra_daily.py', lambda: bg([PY, 'extra_daily.py', '09:10'], W + 'extra_daily.out'))):
                miss[n] = 0 if on(pat, p) or (n == '페코 일정' and ex('pk.stop')) else miss.get(n, 0) + 1
                if miss[n] >= 2: miss[n] = 0; revive(n, '프로세스 없음', start)
            if time.time() - os.path.getmtime(lg) > 1500 and on('mcbot.py', p): revive('mcbot', '기록이 25분 멈춤', mc)
            if ex('pk.busy') and 'pkbot.py' not in p and age('pk.busy') > 600: rm('pk.busy', 'pk.win')
            if ex('pk.win') and 'pkbot.py' not in p and age('pk.win') > 600: rm('pk.win'); alert('페코가 꺼졌는데 남은 pk.win 정리(MC 화면 오른쪽이 가려짐)')
        if ex('extra.busy') and age('extra.busy') > 1500: rm('extra.busy', *([] if ex('mc_stuck.on') else ['mc.manual'])); alert('하루 한 번 플레이 잠금이 25분 남아 정리')
        busy = ex('extra.busy') or 'pkbot.py' in p
        if p and progress(lg): tell('stall', 'MC 합치기·생산·납품이 60분 넘게 0')
        pay = pay + 1 if not busy and mc_act() == 'PAY' else 0
        if pay == 3: tell('pay', '결제·스토어 화면이 3분째 떠 있음 — 봇은 안 누름')
        if not ex('mc_stuck.on'):
            adn = adn + 1 if adcheck.front(only='puzzle.merge.camp') else 0
            if adn == 1: ad0 = time.time()
            if adn >= 5 and not (ex('mc.manual') and not busy): adn = 0; open(T + 'mc_stuck.on', 'w').write(f'{ad0:.0f} 0 0'); open(T + 'mc.manual', 'w').write('hold stuck'); adb('shell', 'input keyevent 3'); alert('⚠ MC 광고가 4분 넘게 안 닫힘 → MC 는 세우고 페코·SA 만 계속, 5분 넘으면 am kill 1번(탭 안 함)')
        elif not busy: stuck_step()
        if p and not busy and not ex('mc_stuck.on'): rest_step(lg)
        if time.time() - stat > 1800:
            stat = time.time(); rd = lambda f: open(T + f, encoding='utf-8', errors='ignore').read().strip()[:40] if ex(f) else '?'
            out('hold_status.log', f"MC Lv {rd('mc_lv.txt')} 에너지 {rd('mc_energy.txt')} 보석 {rd('mc_gems.txt')} · SA 완료일 {rd('extra_sa.txt')} Disney {rd('extra_disney.txt')} · 막힘 {ex('mc_stuck.on')} 손 {ex('mc.manual')} · {os.path.basename(lg) if p else '?'}")
        time.sleep(60)


if __name__ == '__main__':
    botlock.only('hold_watch'); rm('hold.stop'); alert(f'감시 시작(pid {os.getpid()})')
    while True:
        try: main(); break
        except Exception as e: alert(f'⚠ 감시 오류 {e!r}'); time.sleep(60)
    alert('감시 멈춤(hold.stop)')
