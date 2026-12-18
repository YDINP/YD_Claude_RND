# 매일 한 번씩 짧은 플레이(코디 12/16 16:2x 승인): Supermarket Affairs 5분(연속 플레이 ₩146/360/1,080) + Disney 1판(일일 플레이 ₩40/80/240, 레벨업 ₩20).
# Freecash 날짜는 한국 시각 09:00 에 바뀜. 조건: MC 에너지 5 이하 + 페코 턴 아님. 여유 2GB 미만이면 중단. SA 가 1.4GB 를 써서 MC 는 내렸다가 끝나면 다시 켬.
# 사용: python extra_daily.py <시작 HH:MM>  / 지금 한 번: python extra_daily.py now disney|sa
import os, re, subprocess, sys, time
import adcheck, botlock, serial1
T = 'D:/Temp/freecash-work/t1/'; W = 'D:/Temp/freecash-work/'; S = os.path.dirname(os.path.abspath(__file__))
MC = 'puzzle.merge.camp.high'; MCACT = MC + '/com.singular.unitybridge.SingularUnityActivity'
JOBS = {'sa': ('com.potatoplay.supermarketaffairs', 'com.potatoplay.unitysdk.MainActivity', 'sabot.py', 280), 'disney': ('com.superplaystudios.disneysolitairedreams', None, 'dbot.py', 300)}


def sh(c):
    try: return subprocess.run(['adb', 'shell', c], capture_output=True, timeout=60).stdout.decode('utf-8', 'ignore')
    except subprocess.TimeoutExpired: return ''
def mem():
    for _ in range(3):
        m = re.search(r'(\d+)', sh('grep MemAvailable /proc/meminfo'))
        if m: return int(m.group(1)) // 1024
        time.sleep(5)
    return 0  # adb 끊김 → 여유 부족으로 보고 중단
def stuck(): return os.path.exists(T + 'mc_stuck.on')  # MC 가 안 닫히는 광고에 막힘(hold_watch 가 표시) → MC 는 안 건드리고 이 게임만
def day(): return time.strftime('%Y-%m-%d', time.localtime(time.time() - 9 * 3600))
def note(m):
    print(time.strftime('%H:%M:%S'), m, flush=True); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + m + '\n')
def done(j):
    try: return open(T + f'extra_{j}.txt').read().strip() == day()
    except OSError: return False
def energy():  # 5분 안에 읽은 값만
    if time.time() - os.path.getmtime(T + 'mc_energy.txt') > 300: return None
    return int(re.match(r'\d+', open(T + 'mc_energy.txt').read()).group())
def pk_on(): return 'pkbot.py' in subprocess.run(['powershell', '-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | % CommandLine"], capture_output=True, text=True, errors='ignore').stdout
def ad_front(): return adcheck.front()


def hold_mc():  # 12/18 09:41: 감시가 적은 'hold stuck' 을 빈 파일로 덮어 감시가 '사람이 잡음' 으로 보고 am kill 을 안 함 → 이미 있으면 그대로 둠
    if not os.path.exists(T + 'mc.manual'): open(T + 'mc.manual', 'w').close()


def turn(j):
    pkg, act, bot, secs = JOBS[j]
    open(T + 'extra.busy', 'w').close(); hold_mc()
    try:
        t = time.time()
        while pk_on() and time.time() - t < 400: time.sleep(5)
        t = time.time()
        if stuck(): sh('input keyevent 3'); time.sleep(3)
        while ad_front() and time.time() - t < 90:
            time.sleep(5)
            if time.time() - t > 30: sh('input keyevent 4')
        if ad_front(): note(f'{j} 매일 플레이 미룸: 광고가 안 닫힘(광고 중 am kill 금지)'); return
        m0 = mem(); sh('input keyevent 3; sleep 4' + ('' if stuck() else f'; am kill {MC}; sleep 4')); m1 = mem()
        if not act: act = sh(f'cmd package resolve-activity --brief {pkg} | tail -1').strip().split('/')[1]
        t0 = time.time(); sh(f'am start -n {pkg}/{act}'); time.sleep(18); low = mem(); why = '시간 채움'
        if os.path.exists(T + 'sa.stop'): os.remove(T + 'sa.stop')
        with open(W + f'extra_{j}.log', 'a', encoding='utf-8') as fo:
            p = subprocess.Popen([sys.executable, '-X', 'utf8', os.path.join(S, bot), str(secs)], stdout=fo, stderr=subprocess.STDOUT, env={**os.environ, 'PYTHONUTF8': '1', 'D_ONE': '1'})
            while p.poll() is None:
                time.sleep(10); low = min(low, mem())
                if low < 2000: p.kill(); why = '여유 2GB 미만이라 중단'; break
                if time.time() - t0 > secs + 90: p.kill(); why = '시간 초과로 멈춤'; break
        mins = (time.time() - t0) / 60; tail = open(W + f'extra_{j}.log', encoding='utf-8', errors='ignore').read().splitlines()[-400:]
        clr = sum('CLEAR' in l for l in tail if l[:8] >= time.strftime('%H:%M:%S', time.localtime(t0)))
        if mins >= 3 or clr: open(T + f'extra_{j}.txt', 'w').write(day())
        note(f'{j} 매일 플레이 {mins:.1f}분({why}), 판 클리어 {clr}, 여유 메모리 {m0}→MC 내림 {m1}→최저 {low}MB')
        return 'low' if low < 2000 and not done(j) else None
    finally:
        kill = j == 'sa' and not ad_front()  # 광고 중엔 am kill 금지
        sh('input keyevent 3; sleep 3' + (f'; am kill {pkg}' if kill else '')); stuck() or sh(f'am start --windowingMode 1 -n {MCACT}'); time.sleep(15)
        if j == 'disney' and mem() < 2000:  # Disney 는 am kill 금지 → 최근 앱에서 화면만 정리(sa_turn 과 같은 방법)
            m = re.search(r'#(\d+)[^\n]*disneysolitaire', sh("dumpsys activity recents | grep 'Recent #'"))
            if m: sh(f'am stack remove {m.group(1)}')
        for f in ('extra.busy',) if stuck() else ('mc.manual', 'extra.busy'):
            if os.path.exists(T + f): os.remove(T + f)


def due(j, hm, start, sa_done, e, stk, low_at, now):  # 지금 이 게임을 돌릴까: None(아직) / 'ok'(빈 시간) / 'late'(에너지와 상관없이)
    night = hm < '09:00'  # Freecash 날짜는 09:00 에 바뀌므로 새벽은 전날 몫
    if not (night or hm >= start): return None
    if low_at and (now - low_at < 3600 or night or hm >= '22:00'): return None  # 메모리 부족으로 중단 → 1시간 간격, 22시까지(코디 12/16 23:2x)
    if night or hm >= ('20:00' if j == 'sa' or sa_done else '21:00'): return 'late'  # SA 20시, Disney 는 20시 뒤 SA 가 끝나면 바로·늦어도 21시
    return 'ok' if stk or (e is not None and e <= 5) else None


if __name__ == '__main__':
    if sys.argv[1] == 'now': turn(sys.argv[2]); sys.exit()
    botlock.only('extra_daily'); start = sys.argv[1]; warned = {}; low = {}
    while not os.path.exists(T + 'extra.stop'):
        os.environ['ANDROID_SERIAL'] = serial1.load()
        for j in JOBS:
            if done(j): low.pop(j, None); continue
            if low.get(j, (0, ''))[1] != day(): low.pop(j, None)
            w = due(j, time.strftime('%H:%M'), start, done('sa'), energy(), stuck(), low.get(j, (0,))[0], time.time())
            if not w or (w == 'ok' and not stuck() and os.path.exists(T + 'mc.manual')) or pk_on(): continue
            if w == 'late' and warned.get(j) != day():
                warned[j] = day(); note(f'⚠ {j} 매일 플레이를 저녁까지 못 함 → 에너지와 상관없이 실행')
                open(T + 'hold_alert.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + f'{j} 매일 플레이를 저녁까지 못 함 → 에너지와 상관없이 실행\n')
            d0 = day()
            try:
                if turn(j) == 'low': low[j] = (time.time(), d0); note(f'{j} 메모리 부족으로 중단 → 1시간 뒤 다시(22시까지)')
            except Exception as x: note(f'⚠ {j} 매일 플레이 오류 {x!r} → 10분 뒤 다시')
            time.sleep(600); break
        time.sleep(30)
