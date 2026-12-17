# 시안 → 평면 색 5~6개 벡터 시험. python trace.py c  (당선 뒤 원본 제출용이 되는지 확인하는 용도)
import cv2,numpy as np,sys
from sklearn.cluster import KMeans
k=sys.argv[1];im=cv2.imread(k+'.png')
im=cv2.bilateralFilter(im,9,40,9);h,w=im.shape[:2];lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).reshape(-1,3).astype(float)
rng=np.random.default_rng(0);km=KMeans(7,n_init=4,random_state=0).fit(lab[rng.choice(len(lab),60000)])
L=km.predict(lab).reshape(h,w);cc=cv2.cvtColor(km.cluster_centers_.astype(np.uint8)[None],cv2.COLOR_LAB2BGR)[0]
area=np.bincount(L.ravel(),minlength=7);bg=L[5,5];out=[]
L=cv2.medianBlur(L.astype(np.uint8),7)
for c in sorted(range(7),key=lambda c:-area[c]):
    if c==bg: continue
    m=cv2.dilate((L==c).astype(np.uint8)*255,np.ones((3,3)));cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);d='';n=0
    for q in cs:
        if cv2.contourArea(q)<90: continue
        p=q[:,0].astype(float);K=min(9,len(p)//4*2+1);P=np.pad(p,((K,K),(0,0)),'wrap');P=np.stack([np.convolve(P[:,i],np.ones(K)/K,'same') for i in(0,1)],1)[K:-K]
        a=cv2.approxPolyDP(P.astype(np.float32)[:,None],1.1,True)[:,0];n+=len(a)
        if len(a)<3: continue
        mid=(a+np.roll(a,-1,0))/2;d+=f'M{mid[-1][0]:.1f} {mid[-1][1]:.1f}'+''.join(f'Q{x:.1f} {y:.1f} {u:.1f} {v:.1f}' for (x,y),(u,v) in zip(a,mid))+'Z'
    b,g,r=cc[c];out.append(f'<path fill="#{r:02x}{g:02x}{b:02x}" fill-rule="evenodd" d="{d}"/>');print(k,f'#{r:02x}{g:02x}{b:02x}',area[c],'점',n)
open(k+'_vec.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{"".join(out)}</svg>')
