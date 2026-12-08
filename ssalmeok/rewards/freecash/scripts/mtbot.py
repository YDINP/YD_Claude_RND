import cv2, numpy as np, subprocess, time, sys
from mtlib import S, ctr, sim
ADB='adb'
import os
OY=int(os.environ.get('MT_OY','0'))  # 이동식 창: 창 위 끝 y(전체 해상도). 0=전체 화면
def shot():
    for _ in range(5):  # adb 무선이 가끔 빈 그림을 줌 → 재시도
        p=subprocess.run([ADB,'exec-out','screencap','-p'],capture_output=True)
        im=cv2.imdecode(np.frombuffer(p.stdout,np.uint8),1)
        if im is not None: break
        time.sleep(2)
    if OY: im=np.vstack([im[OY:],np.zeros((OY,im.shape[1],3),np.uint8)])
    return im
def sh(cmd): subprocess.run([ADB,'shell',cmd])
FOCUS="input tap 200 1000; sleep 0.3; "  # XP Hero 이동식 창이 포커스를 가져가면 첫 탭이 먹지 않음 → 빈 배경을 먼저 눌러 포커스 회수
def tap(dx,dy): sh(FOCUS+f"input tap {int(dx*S)} {int(dy*S)+OY}")
def drag(a,b):
    x1,y1=[int(v*S) for v in a]; x2,y2=[int(v*S) for v in b]; y1+=OY; y2+=OY
    c=FOCUS+f"input motionevent DOWN {x1} {y1}; sleep 0.2;"
    for i in range(1,11): c+=f" input motionevent MOVE {x1+(x2-x1)*i//10} {y1+(y2-y1)*i//10};"
    c+=f" sleep 0.2; input motionevent UP {x2} {y2}"
    sh(c)
def analyze(img):
    cells={}
    for r in range(9):
        for c in range(7):
            dx,dy=ctr(c,r); x=int(dx*S); y=int(dy*S)
            k=int(46*S); k2=int(40*S)
            corner=img[y-k:y-k2, x-k:x-k2].reshape(-1,3).mean()
            inner=img[y-int(32*S):y+int(30*S), x-int(32*S):x+int(32*S)]
            top=img[y-int(36*S):y+int(18*S), x-int(34*S):x+int(34*S)]
            sd=inner.std()
            bt=img[y+int(34*S):y+int(44*S), x-int(40*S):x+int(40*S)].reshape(-1,3).mean(0)
            B,G,R=bt
            ped=(200<=R<=235) and (125<=G<=155) and (115<=B<=140)
            cc=img[y-k:y-k2, x-k:x-k2].reshape(-1,3).mean(0)
            grn=cc[1]>150 and cc[0]<110 and cc[1]-cc[2]>40
            active=corner>188 or (cc[0]>190 and cc[2]<150) or grn
            b=img[y+int(20*S):y+int(42*S), x+int(25*S):x+int(45*S)].reshape(-1,3).astype(int)
            blue=((b[:,0]>200)&(b[:,2]<120)&(b[:,1]>150)).mean()
            item=sd>=22
            cells[(c,r)]=dict(active=active,empty=active and not item,item=active and item,
                              mov=active and item and not ped,gray=active and item and ped,
                              gen=active and item and blue>0.15,top=top)
    return cells
def submit_btn(img):
    # «제출하기»: 가로로 긴 초록 버튼 + 안에 흰 글씨. 주문 카드 줄(표시 x 0~1400, y 360~440 — 주문 카드가 4장 이상이면 오른쪽으로 길어짐) 전체를 훑는다.
    # 주문 카드의 준비된 아이템 칸(정사각 초록)은 가로세로 비로 제외
    y0=int(360*S); y1=int(440*S); x1=int(1400*S)
    roi=img[y0:y1,0:x1].astype(int)
    B,G,R=roi[...,0],roi[...,1],roi[...,2]
    green=((G>150)&(B<110)&(R<170)&(G-R>40)).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(green,8)
    for k in range(1,n):
        x,y,w,h,a=st[k]
        if w<int(90*S) or h<int(22*S) or h>int(70*S) or w<2.2*h: continue
        box=roi[y:y+h,x:x+w]
        white=((box[...,0]>225)&(box[...,1]>225)&(box[...,2]>225)).mean()
        if 0.03<=white<=0.35:
            return int((x+w/2)/S), int((y0+y+h/2)/S)
    return None
def main(budget):
    used=0; idle=0; it=0
    last=[tuple(int(v) for v in g.split(',')) for g in os.environ.get('MT_GENS','4,7 1,4').split()]  # 생성기 칸(c,r). 예: MT_GENS="4,8 4,7 1,4"
    hist=[]; bad=set()
    def guard(act):
        hist.append(act)
        if len(hist)>=3 and hist[-1]==hist[-2]==hist[-3]:
            print('STOP: same action 3x',act,flush=True); return True
        return False
    while it<400:
        it+=1
        img=shot(); cv2.imwrite('bot.png',img)
        g=img[1360+OY:1490+OY,1300:1640].reshape(-1,3).astype(int)
        if ((g[:,1]>170)&(g[:,0]<90)&(g[:,2]<170)).mean()>0.35 and img[700+OY,300,2]<120:  # 가운데 큰 초록 「받기」(레벨업·보상 팝업)
            print('reward popup',flush=True); tap(1470/S,(1425)/S); time.sleep(3); continue
        s=submit_btn(img)
        if s:
            if guard(('submit',s)): break
            print('submit',s,flush=True); tap(*s); time.sleep(3); idle=0; continue
        cells=analyze(img)
        movs=[k for k,v in cells.items() if v['mov']]
        tgts=[k for k,v in cells.items() if v['mov'] or v['gray']]
        best=None
        for a in movs:
            for b in tgts:
                if a==b or (a,b) in bad: continue
                sc=sim(cells[a]['top'],cells[b]['top'])
                if sc>(0.78 if cells[b]['gray'] else 0.88):
                    pri=sc+(0.05 if cells[b]['gray'] else 0)
                    if not best or pri>best[0]: best=(pri,a,b,sc)
        if best:
            _,a,b,sc=best
            if hist[-6:].count(('merge',a,b))>=1:  # 같은 합치기를 또 하려 함 = 지난번에 안 먹힘(다른 아이템) → 건너뜀
                bad.add((a,b)); print('skip bad merge',a,b,flush=True); continue
            if guard(('merge',a,b)): break
            print('merge',a,'->',b,round(sc,3),flush=True)
            drag(ctr(*a),ctr(*b)); time.sleep(1.3); idle=0; continue
        empties=[k for k,v in cells.items() if v['empty']]
        gens=[k for k,v in cells.items() if v['gen']]
        if gens: last=gens
        else: gens=[k for k in last if cells[k]['mov']]
        if len(bad)>40: bad.clear()
        if empties and gens and used<budget:
            g=gens[used%len(gens)]
            hist.append(('gen',g,used))
            tap(*ctr(*g)); time.sleep(0.4); tap(*ctr(*g)); time.sleep(0.8); used+=1; print('gen',g,'used',used,flush=True); idle=0
            continue
        idle+=1
        print('idle',idle,'empties',len(empties),'gens',gens,flush=True)
        if idle>=2: break
        time.sleep(2)
    print('done used',used)
if __name__=='__main__': import botlock; botlock.take('mtbot'); main(int(sys.argv[1]))
