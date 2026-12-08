# 같은 봇이 두 개 동시에 돌지 않게 하는 pid 잠금. 봇 맨 앞에서 botlock.take('dbot') 호출.
import os, sys, atexit, subprocess
DIR = os.environ.get('BOT_LOCK_DIR', 'D:/Temp/freecash-work')

def alive(pid):
    r = subprocess.run(['tasklist', '/FI', f'PID eq {pid}', '/NH'], capture_output=True, text=True, errors='ignore')
    return str(pid) in r.stdout

def take(name):
    p = os.path.join(DIR, f'{name}.pid')
    if os.path.exists(p):
        try:
            old = int(open(p).read().strip())
            if old != os.getpid() and alive(old):
                print(f'{name} already running (pid {old}) — exit', flush=True); sys.exit(0)
        except ValueError:
            pass
    open(p, 'w').write(str(os.getpid()))
    atexit.register(lambda: os.path.exists(p) and open(p).read().strip() == str(os.getpid()) and os.remove(p))
