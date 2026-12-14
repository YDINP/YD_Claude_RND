import json,re,os,parse_am,kws
key=lambda u:'c/'+re.sub(r'[^A-Za-z0-9]','_',re.sub(r'^https://www\.','',u))[:180]+'.html'
res=json.load(open('search_res.json',encoding='utf8'))
det={}
def D(m,a):
    u=f"https://www.amazon.{m}/dp/{a}?language={kws.LANG[m]}"; f=key(u)
    if not os.path.exists(f): return None
    if (m,a) not in det: det[(m,a)]=parse_am.parse_detail(open(f,encoding='utf8').read())
    return det[(m,a)]
def yr(p):
    m=re.search(r'(20\d\d|19\d\d)',p or ''); return int(m.group(1)) if m else None
out={}
for k,v in res.items():
    m,kw,g=k.split('|')
    rows=[]
    for i in v['org'][:6]:
        d=D(m,i['asin'])
        if d: rows.append(dict(asin=i['asin'],title=i['title'][:70],**{x:d.get(x) for x in ['bsr','rev','pub','price','pages','formats']}))
    out[k]=dict(cnt=v['cnt'],rows=rows)
    print(f"## [{g}] {m} | {kw} | {v['cnt']}")
    for r in rows:
        y=yr(r['pub']); new= y and y>=2025 and (r['rev'] or 0)<100 and r['bsr'] and r['bsr']<150000
        print(f"  {'*' if new else ' '} {r['asin']} {r['rev']}r #{r['bsr']} {r['pub']} {r['pages']}p {r['price']} {','.join(r['formats'])} | {r['title'][:60]}")
json.dump(out,open('final_kw.json','w'),ensure_ascii=False,indent=0)
