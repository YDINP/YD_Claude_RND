import re, os, json, time, urllib.request, urllib.parse
OUT="D:/Temp/kdp8/oc"
UA={"User-Agent":"dot2dot-research/1.0"}
def get(u, binary=False):
    r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
    time.sleep(0.8); return r if binary else r.decode('utf-8','ignore')
animals=["elephant","cat","dog","owl","horse","cow","chicken","rabbit","turtle","pig","duck","sheep","lion","giraffe","deer","camel","frog","butterfly","snail","squirrel","bear","mouse","goat","hedgehog"]
res=json.load(open(OUT+"/oc.json")) if os.path.exists(OUT+"/oc.json") else {}
for a in animals:
    if a in res: continue
    ids=[]
    for q in (f"{a} coloring page", f"{a} lineart", f"{a} outline"):
        h=get("https://openclipart.org/search/?query="+urllib.parse.quote_plus(q))
        for m in re.finditer(r'href="/detail/(\d+)/([^"]+)"',h):
            if m.group(1) not in [i for i,_ in ids]: ids.append((m.group(1),m.group(2)))
        if len(ids)>=10: break
    got=[]
    for i,slug in ids[:8]:
        fn=f"{OUT}/svg/{i}.svg"
        try:
            if not os.path.exists(fn):
                det=get(f"https://openclipart.org/detail/{i}/{slug}")
                m=re.search(r'href="(/download/\d+)"',det)
                lic='Public Domain' if 'Public Domain' in det or 'publicdomain' in det.lower() else 'unknown'
                au=re.search(r'href="/artist/([^"]+)"[^>]*>[^<]*</a>\s*</',det) or re.search(r'href="/artist/([^"]+)"',det)
                if not m: continue
                u=m.group(1); u=u if u.startswith('http') else 'https://openclipart.org'+u
                open(fn,'wb').write(get(u,True))
                json.dump(dict(id=i,slug=slug,license=lic,artist=au.group(1) if au else None,url=f"https://openclipart.org/detail/{i}/{slug}"),open(fn+".json","w"))
            got.append(i)
        except Exception as e: print(a,i,e)
    res[a]=got; print(a,len(got),flush=True)
    json.dump(res,open(OUT+"/oc.json","w"))
