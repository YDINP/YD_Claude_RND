import docx,sys
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
IMG='석복이_마스코트.png'
Image.open('_build/final.png').convert('RGB').save(IMG,dpi=(300,300))
open('석복이_원본.svg','w',encoding='utf-8').write(open('_build/final.svg',encoding='utf-8').read())
T='석류와 복주머니는 두 나라가 새해에 나누는 같은 소원입니다. 이스라엘에서는 새해 로쉬 하샤나에 석류를 먹으며 알맹이처럼 좋은 일이 가득하기를 빌고, 한국에서는 새해에 복주머니를 건넵니다. 석류 꼭지가 주머니 주름과 닮은 데 착안해 둘을 한 몸으로 만들었습니다. 앞주머니의 석류알은 두 나라가 서로 나누는 복이고, 파란 끈은 이스라엘의 파랑을 한국 매듭으로 묶은 우정입니다. 한 손을 들어 샬롬과 안녕을 함께 전합니다. 이름은 석류의 «석»과 복주머니의 «복»에서 따왔습니다.'.replace('«',"'").replace('»',"'")
print(len(T)); assert len(T)<=300
d=docx.Document('원본/응모신청서.docx'); t=d.tables
def put(c,v):
    p=c.paragraphs[0]; r=p.runs[0] if p.runs else p.add_run(); r.text=v
    for x in p.runs[1:]: x.text=''
put(t[1].cell(0,1),'석복이 (Seokbok)'); put(t[1].cell(1,1),T); put(t[1].cell(2,1),IMG); put(t[1].cell(3,1),'☐ 미활용    ☒ 활용')
d.save('응모신청서_초안.docx')
for r in docx.Document('응모신청서_초안.docx').tables[1].rows: print([c.text for c in r.cells])
