import re,glob,html,json,sys
def parse(f):
    h=open(f,encoding='utf8').read()
    m=re.search(r'data-client-recs-list="([^"]+)"',h)
    recs=json.loads(html.unescape(m.group(1))) if m else []
    cards={}
    for c in h.split('id="gridItemRoot"')[1:]:
        c=re.sub(r'<style.*?</style>','',c,flags=re.S)
        a=(re.findall(r'/dp/(\w{10})',c) or [None])[0]
        parts=[html.unescape(p.strip()) for p in re.sub(r'<[^>]+>','|',c).split('|') if p.strip()]
        rank=next((p for p in parts if p.startswith('#')),'')
        tm=re.search(r'line-clamp[^"]*"[^>]*>([^<]+)<',c); title=html.unescape(tm.group(1)) if tm else (parts[1] if len(parts)>1 else '')
        rev=''
        for i,p in enumerate(parts):
            if 'out of 5 stars' in p and i+1<len(parts): rev=parts[i+1]
        fmt=next((p for p in parts if p in('Paperback','Hardcover','Kindle Edition','Spiral-bound','Board book','Diary','Calendar','Mass Market Paperback')),'')
        price=next((p for p in parts if p.startswith('KRW') or p.startswith('$')),'')
        pct=next((p for p in parts if re.match(r'^[\d,]+%$',p)),'')
        if a: cards[a]=dict(asin=a,rank=rank,title=title[:110],rev=rev,fmt=fmt,price=price,pct=pct)
    subs=re.findall(r'href="/gp/(?:new-releases|movers-and-shakers)/books/(\d+)[^"]*"[^>]*>([^<]{2,60})<',h)
    return recs,cards,subs
if __name__=='__main__':
    for f in sorted(glob.glob('c/*'+sys.argv[1]+'*')):
        recs,cards,subs=parse(f)
        print('=====',f[2:60],len(recs),len(cards))
        for c in cards.values(): print(f"{c['rank']:>4} {c['asin']} {c['rev']:>7} {c['fmt'][:9]:9} {c['pct']:>7} {c['title'][:85]}")
        print('SUBS',[(a,html.unescape(b)) for a,b in subs][:40])
