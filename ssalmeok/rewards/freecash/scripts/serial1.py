# 태블릿1 무선 디버깅 포트가 바뀌면(12/17 18:05 45045→34947) 이미 새 포트로 붙어 있는 같은 IP 를 찾아 따라감. 정본 = t1/serial.txt
import os, re, subprocess
IP = '100.84.16.7'; F = 'D:/Temp/freecash-work/t1/serial.txt'


def pick(text, cur):  # adb devices 출력 → 쓸 주소. 지금 것이 살아 있으면 그대로
    live = re.findall(r'^(' + re.escape(IP) + r':\d+)\s+device\s*$', text, re.M)
    return cur if cur in live else live[0] if live else None


def load():
    try: s = open(F).read().strip()
    except OSError: s = ''
    return s if re.fullmatch(re.escape(IP) + r':\d+', s) else IP + ':45045'


def follow():  # 살아 있는 주소를 환경변수·파일에 반영. 바뀌었으면 True
    cur = os.environ.get('ANDROID_SERIAL') or load()
    try: new = pick(subprocess.run(['adb', 'devices'], capture_output=True, text=True, timeout=20).stdout, cur)
    except subprocess.TimeoutExpired: new = None
    if not new: return False
    if load() != new: open(F, 'w').write(new)
    os.environ['ANDROID_SERIAL'] = new; return new != cur
