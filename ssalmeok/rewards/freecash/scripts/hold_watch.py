# 무인 홀딩 감시(12/16 밤 사용자 지시): 세션 없이 독립 프로세스로 돎. 1분마다 아래만 하고, 화면은 누르지 않음(홈 키와 MC 앞으로 부르기만).
#  ① adb 끊기면 다시 연결 ② mcbot·페코 일정·하루 한 번 플레이가 죽었으면 다시 켬 ③ MC 광고가 7분 넘게 안 닫히면 MC 만 세우고 페코·SA 는 계속 ④ 남은 잠금 파일 정리
# 켜기: hold_start.ps1 / 끄기: D:/Temp/freecash-work/t1/hold.stop 파일 만들기. 알림은 hold_alert.log 에만.
import glob, os, re, subprocess, sys, time
W = 'D:/Temp/freecash-work/'; T = W + 't1/'; S = os.path.dirname(os.path.abspath(__file__)); DEV = '100.84.16.7:45045'
os.environ.update(ANDROID_SERIAL=DEV, PYTHONUTF8='1'); os.chdir(S); sys.path.insert(0, S)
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
def procs(): return subprocess.run(['powershell', '-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='python.exe' OR Name='bash.exe'\" | % CommandLine"], capture_output=True, text=True, errors='ignore', timeout=60).stdout
PAT = {'mcbot.py': r'python\.exe"?\s+mcbot\.py \d+\s*$', 'pk_sched2.sh': r'bash\.exe"?\s+\S*pk_sched2\.sh\s*$', 'extra_daily.py': r'python\.exe"?\s+extra_daily\.py 09:10\s*$'}
def on(name, p): return bool(re.search(PAT[name], p, re.M))  # 다른 세션 명령줄에 이름만 들어간 것은 제외
def bg(cmd, log): subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=open(log, 'a'), stderr=subprocess.STDOUT, cwd=S, creationflags=NW)


def revive(name, why, start):  # 1시간에 4번까지
    h = revive.h.setdefault(name, []); h[:] = [x for x in h if time.time() - x < 3600]
    if len(h) >= 4:
        if time.time() - revive.full.get(name, 0) > 3600: revive.full[name] = time.time(); alert(f'⚠ {name} 이 1시간에 4번 꺼짐 → 1시간 쉬었다 다시')
        return
    h.append(time.time()); alert(f'{name} 다시 켬: {why}'); start()
revive.h = {}; revive.full = {}


def main():
    off = adn = 0; miss = {}; chk = stat = 0
    while not ex('hold.stop'):
        if adb('get-state') != 'device':
            off = off or time.time(); r = adb('connect', DEV)
            if 0 < time.time() - off - 300 < 70: alert(f'⚠ adb 5분째 끊김: {r[:60]}')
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
        if ex('extra.busy') and age('extra.busy') > 1500: rm('extra.busy', *([] if ex('mc_stuck.on') else ['mc.manual'])); alert('하루 한 번 플레이 잠금이 25분 남아 정리')
        busy = ex('extra.busy') or 'pkbot.py' in p
        if not ex('mc_stuck.on'):
            adn = adn + 1 if adcheck.front(only='puzzle.merge.camp') else 0
            if adn >= 8: adn = 0; open(T + 'mc_stuck.on', 'w').close(); open(T + 'mc.manual', 'w').write('hold stuck'); chk = time.time(); adb('shell', 'input keyevent 3'); alert('⚠ MC 광고가 7분 넘게 안 닫힘 → MC 는 세우고 페코·SA 만 계속, 30분마다 확인(종료·탭 안 함)')
        elif time.time() - chk > 1800 and not busy:  # 30분마다 MC 를 앞으로 불러 광고가 사라졌는지만 봄
            chk = time.time(); adb('shell', f'am start --windowingMode 1 -n {MCACT}'); time.sleep(40)
            if adcheck.front(only='puzzle.merge.camp'): adb('shell', 'input keyevent 3')
            elif 'merge.camp' in adb('shell', 'dumpsys activity activities | grep -m1 topResumedActivity'): rm('mc_stuck.on', 'mc.manual'); alert('MC 광고 사라짐 → MC 다시 시작')
        if time.time() - stat > 1800:
            stat = time.time(); rd = lambda f: open(T + f, encoding='utf-8', errors='ignore').read().strip()[:40] if ex(f) else '?'
            out('hold_status.log', f"MC Lv {rd('mc_lv.txt')} 에너지 {rd('mc_energy.txt')} 보석 {rd('mc_gems.txt')} · SA 완료일 {rd('extra_sa.txt')} Disney {rd('extra_disney.txt')} · 막힘 {ex('mc_stuck.on')} 손 {ex('mc.manual')} · {os.path.basename(lg) if p else '?'}")
        time.sleep(60)


if __name__ == '__main__':
    botlock.only('hold_watch'); rm('hold.stop')
    while True:
        try: main(); break
        except Exception as e: alert(f'⚠ 감시 오류 {e!r}'); time.sleep(60)
    alert('감시 멈춤(hold.stop)')
