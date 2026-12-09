# motionwatch.py - watch the live stream frames of both tablets continuously (read only).
# Every 2 s it reads <live>/last.jpg, keeps 60 s of small frames, and for each column
# window (3 vertical strips) measures how much the picture changed over the last 60 s.
# Writes D:/Temp/freecash-work/motion.json (per tablet, per strip: change %, seconds static)
# and <tablet dir>/sheet.jpg: 8 frames spread over the last 60 s, so one look shows motion.
# Usage: python motionwatch.py   (run in background; light: ~40 MB)
import cv2, json, os, time, collections
import numpy as np

SRC = {'t1': 'D:/Temp/freecash-work/live/last.jpg', 't2': 'D:/Temp/freecash-work/t2/live/last.jpg'}
OUT = {'t1': 'D:/Temp/freecash-work/t1', 't2': 'D:/Temp/freecash-work/t2'}
STATUS = 'D:/Temp/freecash-work/motion.json'
STEP, SPAN, STRIPS = 2.0, 60.0, 3
buf = {k: collections.deque(maxlen=int(SPAN / STEP) + 1) for k in SRC}
static_since = {k: [time.time()] * STRIPS for k in SRC}

def small(path):
    img = cv2.imread(path)
    if img is None:
        return None
    h, w = img.shape[:2]
    return cv2.resize(img, (368, int(368 * h / w)))

def strips(img):
    w = img.shape[1]
    return [img[:, i * w // STRIPS:(i + 1) * w // STRIPS] for i in range(STRIPS)]

while True:
    now = time.time()
    status = {'at': time.strftime('%H:%M:%S')}
    for k, path in SRC.items():
        try:
            age = now - os.path.getmtime(path)
        except OSError:
            status[k] = {'stream': 'missing'}
            continue
        img = small(path)
        if img is None:
            continue
        b = buf[k]
        if not b or b[-1][1].shape == img.shape:
            b.append((now, img))
        else:
            b.clear(); b.append((now, img))
        old = b[0][1]
        res = []
        for i, (a, c) in enumerate(zip(strips(old), strips(img))):
            g1, g2 = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), cv2.cvtColor(c, cv2.COLOR_BGR2GRAY)
            pct = float((cv2.absdiff(g1, g2) > 18).mean() * 100)
            if pct > 1.0:
                static_since[k][i] = now
            res.append({'change_pct': round(pct, 1), 'static_s': int(now - static_since[k][i])})
        status[k] = {'stream_age_s': int(age), 'strips': res, 'frames': len(b)}
        if len(b) >= 8 and int(now) % 10 < STEP:
            pick = [b[int(j * (len(b) - 1) / 7)][1] for j in range(8)]
            sheet = np.vstack([np.hstack(pick[:4]), np.hstack(pick[4:])])
            os.makedirs(OUT[k], exist_ok=True)
            cv2.imwrite(os.path.join(OUT[k], 'sheet.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 70])
    tmp = STATUS + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(status, f, ensure_ascii=False)
    try:
        os.replace(tmp, STATUS)
    except PermissionError:
        pass
    time.sleep(max(0.2, STEP - (time.time() - now)))
