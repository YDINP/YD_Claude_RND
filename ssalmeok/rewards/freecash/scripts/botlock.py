# 같은 봇이 두 개 동시에 돌지 않게 하는 pid 잠금. 봇 맨 앞에서 botlock.take('dbot') 호출.
import os, sys, atexit, subprocess
DIR = os.environ.get('BOT_LOCK_DIR', 'D:/Temp/freecash-work')

def alive(pid):
    r = subprocess.run(['tasklist', '/FI', f'PID eq {pid}', '/NH'], capture_output=True, text=True, errors='ignore')
    return str(pid) in r.stdout and 'python' in r.stdout.lower()  # 죽은 봇의 PID 를 다른 프로그램이 재사용한 경우 무시

def take(name, jitter=8, gap=0.5):
    only(name); humanize(name)


def only(name):  # 잠금만(탭·대기 흔들림 없이)
    p = os.path.join(DIR, f'{name}.pid')
    if os.path.exists(p):
        try:
            old = int(open(p).read().strip())
            if old != os.getpid() and alive(old):
                print(f'{name} already running (pid {old}) -> exit', flush=True); sys.exit(0)
        except ValueError:
            pass
    open(p, 'w').write(str(os.getpid()))
    _sleep0(0.5)  # 거의 동시에 두 개가 떴을 때: 나중에 적은 쪽만 남음
    if open(p).read().strip() != str(os.getpid()): print(f'{name} started twice -> exit', flush=True); sys.exit(0)
    atexit.register(lambda: os.path.exists(p) and open(p).read().strip() == str(os.getpid()) and os.remove(p))

# ---- 사람다운 운영(12/8 21:40 사용자 결정: 봇 계속 + 탐지 위험 줄이기) ----
# take() 가 아래를 켠다: 모든 time.sleep 에 ±30% 흔들림·새벽(02~07시) 두 배·2~3시간마다 5~15분 휴식,
# adb 'input tap X Y' 좌표에 ±8px 흔들림, 탭 사이 최소 0.5초(1초에 2번 넘는 탭 금지).
import random, re, time as _time
_sleep0 = _time.sleep
_run0 = subprocess.run
_state = {'start': _time.time(), 'next_rest': _time.time() + random.uniform(2, 3) * 3600, 'last_tap': 0.0, 'name': '', 'jit': 8, 'gap': 0.5, 'busy': None}

def _sleep(sec):
    sec = max(0.0, sec) * random.uniform(0.7, 1.3)
    if 2 <= _time.localtime().tm_hour < 7: sec *= 2
    sec *= _slow()  # 배터리 절약 등: freecash-work/slow.txt 배수(없으면 1)
    _sleep0(sec)
    if _time.time() > _state['next_rest'] and not _busy():
        rest = random.uniform(5, 15) * 60
        print(_time.strftime('%H:%M:%S'), f"{_state['name']} rest {int(rest)}s (2~3시간마다 휴식)", flush=True)
        _sleep0(rest)
        _state['next_rest'] = _time.time() + random.uniform(2, 3) * 3600

def _busy():  # 12/18 05:24: 광고가 떠 있는 채로 12분 휴식에 들어가 닫는 절차가 멈췄고 감시까지 걸려 36분 막힘 → 봇이 넘긴 busy() 가 참이면 휴식을 미룸
    f = _state['busy']
    if f is None: return False
    _state['busy'] = lambda: True  # busy() 안의 sleep 에서는 쉬지 않음
    try: return bool(f())
    finally: _state['busy'] = f

def _slow():
    try: return max(1.0, float(open(os.path.join(DIR, 'slow.txt')).read().strip()))
    except (OSError, ValueError): return 1.0

_TAP = re.compile(r'input tap (\d+) (\d+)')
def _run(args, *a, **k):
    if isinstance(args, list) and args and 'input tap' in ' '.join(map(str, args)):
        args = [_TAP.sub(lambda m: f'input tap {int(m.group(1)) + random.randint(-_state['jit'], _state['jit'])} {int(m.group(2)) + random.randint(-_state['jit'], _state['jit'])}', x) if isinstance(x, str) else x for x in args]
        gap = _time.time() - _state['last_tap']
        if gap < _state['gap']: _sleep0(_state['gap'] - gap)
        _state['last_tap'] = _time.time()
    return _run0(args, *a, **k)

def humanize(name):
    _state['name'] = name
    _time.sleep = _sleep
    subprocess.run = _run
