"""livegrab.grab(live_dir) -> BGR full-resolution frame.
stream.sh 가 갱신하는 live_dir/last.jpg(절반 크기)를 읽어 2배로 키워 돌려준다(봇 좌표는 원래 해상도 기준).
파일이 3초 넘게 안 바뀌었거나 읽기 실패면 adb screencap 으로 대체."""
import os, subprocess, time
import numpy as np, cv2


def _screencap():
    b = subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None


def grab(live_dir=None):
    if live_dir:
        p = os.path.join(live_dir, "last.jpg")
        try:
            if time.time() - os.path.getmtime(p) < 3:
                buf = np.fromfile(p, np.uint8)
                img = cv2.imdecode(buf, 1) if buf.size else None
                if img is not None:
                    return cv2.resize(img, (img.shape[1] * 2, img.shape[0] * 2), interpolation=cv2.INTER_LINEAR)
        except (OSError, cv2.error):
            pass
    return _screencap()
