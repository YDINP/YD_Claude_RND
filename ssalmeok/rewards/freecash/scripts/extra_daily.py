# 매일 한 번씩 짧은 플레이(코디 12/16 16:2x 승인): Supermarket Affairs 5분(연속 플레이 ₩146/360/1,080) + Disney 1판(일일 플레이 ₩40/80/240, 레벨업 ₩20).
# Freecash 날짜는 한국 시각 09:00 에 바뀜. 조건: MC 에너지 5 이하 + 페코 턴 아님. 여유 2GB 미만이면 중단. SA 가 1.4GB 를 써서 MC 는 내렸다가 끝나면 다시 켬.
# 사용: python extra_daily.py <시작 HH:MM>  / 지금 한 번: python extra_daily.py now disney|sa
import os, re, subprocess, sys, time
T = 'D:/Temp/freecash-work/t1/'; W = 'D:/Temp/freecash-work/'; S = os.path.dirname(os.path.abspath(__file__))
MC = 'puzzle.merge.camp.high'; MCACT = MC + '/com.singular.unitybridge.SingularUnityActivity'
ME = 'term_57b420ca-f93e-4e71-817b-559c4be24fe1'; CO = 'term_7a2066cc-98ad-4eb7-8533-d1d0e37eb546'
JOBS = {'sa': ('com.potatoplay.supermarketaffairs', 'com.potatoplay.unitysdk.MainActivity', 'sabot.py', 280), 'disney': ('com.superplaystudios.disneysolitairedreams', None, 'dbot.py', 300)}


def sh(c): return subprocess.run(['adb', 'shell', c], capture_output=True, timeout=60).stdout.decode('utf-8', 'ignore')
def mem(): return int(re.search(r'(\d+)', sh('grep MemAvailable /proc/meminfo')).group(1)) // 1024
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
def ad_front(): return re.search(r'AdActivity|applovin|unity3d.ads|vungle|ironsource|vending', sh('am stack list | grep visible=true'))


def turn(j):
    pkg, act, bot, secs = JOBS[j]
    open(T + 'extra.busy', 'w').close(); open(T + 'mc.manual', 'w').close()
    try:
        t = time.time()
        while pk_on() and time.time() - t < 400: time.sleep(5)
        t = time.time()
        while ad_front() and time.time() - t < 90:
            time.sleep(5)
            if time.time() - t > 30: sh('input keyevent 4')
        if ad_front(): note(f'{j} 매일 플레이 미룸: 광고가 안 닫힘(광고 중 am kill 금지)'); return
        m0 = mem(); sh(f'input keyevent 3; sleep 4; am kill {MC}; sleep 4'); m1 = mem()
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
    finally:
        kill = j == 'sa' and not ad_front()  # 광고 중엔 am kill 금지
        sh('input keyevent 3; sleep 3' + (f'; am kill {pkg}' if kill else '')); sh(f'am start --windowingMode 1 -n {MCACT}'); time.sleep(15)
        if j == 'disney' and mem() < 2000:  # Disney 는 am kill 금지 → 최근 앱에서 화면만 정리(sa_turn 과 같은 방법)
            m = re.search(r'#(\d+)[^\n]*disneysolitaire', sh("dumpsys activity recents | grep 'Recent #'"))
            if m: sh(f'am stack remove {m.group(1)}')
        for f in ('mc.manual', 'extra.busy'):
            if os.path.exists(T + f): os.remove(T + f)


if __name__ == '__main__':
    if sys.argv[1] == 'now': turn(sys.argv[2]); sys.exit()
    start = sys.argv[1]; warned = ''
    while not os.path.exists(T + 'extra.stop'):
        for j in JOBS:
            if done(j) or not (start <= time.strftime('%H:%M') or time.strftime('%H') < '09'): continue
            late = j == 'sa' and not ('09' <= time.strftime('%H') < '20')  # SA 30일 과제는 하루도 못 빠짐: 20시까지 못 했으면 경고 보내고 에너지와 상관없이(코디 12/16 16:2x)
            if late and warned != day():
                warned = day(); note('⚠ SA 매일 플레이를 20시까지 못 함 → 에너지와 상관없이 실행')
                subprocess.run(['bash', '-lc', f"orca orchestration send --from {ME} --to {CO} --type escalation --task-id task_c3a4c7ddfa63 --dispatch-id ctx_b1d44aeafb86 --subject 'SA 매일 플레이 미완료 경고' --body '20시까지 에너지 5 이하 빈 시간에 못 넣어 지금 에너지와 상관없이 실행함. 실패하면 10분마다 다시 시도.'"], timeout=60)
            e = energy()
            if (late or e is not None and e <= 5) and not os.path.exists(T + 'mc.manual') and not pk_on(): turn(j); time.sleep(600); break
        time.sleep(30)
