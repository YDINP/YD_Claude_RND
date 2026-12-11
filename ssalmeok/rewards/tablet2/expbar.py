"""기적의 검 아래 EXP 바 채움 % (가운데 창, 게임 원점 1022,284). usage: t2.sh python expbar.py [스크린샷 경로]"""
import sys, cv2, numpy as np
i = cv2.imread(sys.argv[1] if len(sys.argv) > 1 else "D:/Temp/freecash-work/t2/s.png")
h = cv2.cvtColor(i[1600:1616, 1022:1868], cv2.COLOR_BGR2HSV)
m = ((h[:, :, 0] > 80) & (h[:, :, 0] < 100) & (h[:, :, 1] > 80) & (h[:, :, 2] > 90)).any(0)
xs = np.where(m[148:838])[0]
print(round(100 * (xs.max() + 1) / 690, 1) if len(xs) else 0.0)
