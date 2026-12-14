import json,re,os,sys,parse_am,kws
key=lambda u:'c/'+re.sub(r'[^A-Za-z0-9]','_',re.sub(r'^https://www\.','',u))[:180]+'.html'
res={}
urls=[]
for m,k,g in kws.KW+[('com',k,'Dk') for k in ['dot to dot for adults','large print word search','iphone for seniors']]:
    u=kws.surl(m,k,g=='Dk'); f=key(u)
    if not os.path.exists(f): continue
    s=parse_am.parse_search(open(f,encoding='utf8').read())
    org=[i for i in s['items'] if not i['sp']][:6]
    res[f'{m}|{k}|{g}']=dict(cnt=s['cnt'],org=org)
    for i in org: urls.append(f"https://www.amazon.{m}/dp/{i['asin']}?language={kws.LANG[m]}")
    if len(sys.argv)>1: print(g,m,k,'|',s['cnt'],'| org',len(org),[i['asin'] for i in org])
json.dump(res,open('search_res.json','w'),ensure_ascii=False,indent=0)
json.dump(urls,open('urls_d2.json','w'))
