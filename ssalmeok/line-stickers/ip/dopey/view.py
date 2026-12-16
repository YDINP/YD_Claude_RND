"""원본 그림을 크게 모아 검수판을 만든다: python view.py tanuki raw 1 12 out.jpg"""
import sys
from PIL import Image,ImageDraw
d,r,a,b,o=sys.argv[1:6];ks=sys.argv[6].split(',') if len(sys.argv)>6 else [f'{i:02d}' for i in range(int(a),int(b)+1)]
C=min(4,len(ks));W=480;s=Image.new('RGB',(C*W,-(-len(ks)//C)*W),'white');g=ImageDraw.Draw(s)
for i,k in enumerate(ks):
    try: im=Image.open(f'{d}/{r}/{k}.png').convert('RGBA').resize((W,W),Image.LANCZOS)
    except FileNotFoundError: continue
    s.paste(im,(i%C*W,i//C*W),im);g.text((i%C*W+6,i//C*W+4),k,fill='red',font_size=26)
s.save(o,quality=90)
