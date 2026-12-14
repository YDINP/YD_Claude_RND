import re,html,json
def strip(x): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',x))).strip()
def num(s):
    s=re.sub(r'[^\d]','',s or ''); return int(s) if s else None
def parse_search(h):
    m=re.search(r'data-component-type="s-result-info-bar"(.{0,4000})',h,re.S)
    info=''
    if m:
        t=strip(re.sub(r'<script.*?</script>|<style.*?</style>','',m.group(1),flags=re.S))
        info=t[:140]
    cnt=None
    for pat in [r'of (?:over )?([\d,]+) results',r'von (?:über |mehr als )?([\d.]+) Ergebnis',r'sur (?:plus de )?([\d\s\u202f\xa0]+) résultats',r'([\d,]+)(?:以上)?の結果',r'de (?:más de )?([\d.]+) resultados',r'di (?:oltre |più di )?([\d.]+) risultati',r'([\d,]+) results for']:
        mm=re.search(pat,info) or re.search(pat,h[:600000])
        if mm: cnt=mm.group(0); break
    items=[]
    for b in h.split('data-component-type="s-search-result"')[1:]:
        head=b[:9000]
        sp=bool(re.search(r'AdHolder|sp_atf|sp_mtf|puis-sponsored|Sponsored|Gesponsert|Sponsorisé|スポンサー|Patrocinado|Sponsorizzato',head))
        a=(re.search(r'/dp/(\w{10})',b) or [None,None])[1]
        t=re.search(r'<h2[^>]*aria-label="([^"]+)"',b) or re.search(r'<h2[^>]*>(.*?)</h2>',b,re.S)
        title=strip(t.group(1)) if t else ''
        if a and not any(i['asin']==a for i in items): items.append(dict(asin=a,sp=sp,title=title[:120]))
    return dict(cnt=cnt,info=info,items=items)
def parse_detail(h):
    d={}
    # BSR
    pats=[r'#([\d,]+) in Books',r'([\d,]+) in Books \(',r'Nr\. ([\d.]+) in Bücher',r'([\d\s\u202f\xa0.]+) en Livres',r'本 - ([\d,]+)位',r'n\.?º? ?([\d.]+) en Libros',r'n\. ([\d.]+) in Libri',r'([\d,]+) in Kindle Store',r'#([\d,]+) in Kindle Store',r'Nr\. ([\d.]+) in Kindle-Shop',r'Kindleストア - ([\d,]+)位']
    for p in pats:
        m=re.search(p,h)
        if m: d['bsr']=num(m.group(1)); d['bsr_cat']=p[-14:]; break
    m=re.search(r'id="acrCustomerReviewText"[^>]*>([^<]+)<',h)
    d['rev']=num(m.group(1)) if m else 0
    # pub date: search label regions
    pub=None
    for lab in ['Publication date','Erscheinungstermin','Date de publication','発売日','出版日','Fecha de publicación','Data di pubblicazione','Publisher']:
        i=h.find(lab)
        if i>0:
            t=strip(h[i:i+900])
            m=re.search(r'(20\d\d|19\d\d)[/年.-]?\s*(\d{1,2})?',t)
            ym=re.search(r'([A-Z][a-z]+\.? \d{1,2}, (?:19|20)\d\d)|(\d{1,2}\.? [A-Za-zéûä]+\.? (?:19|20)\d\d)|((?:19|20)\d\d/\d{1,2}/\d{1,2})|(\d{1,2} [a-zéû]+ (?:19|20)\d\d)',t)
            if ym: pub=[g for g in ym.groups() if g][0]; break
    d['pub']=pub
    m=re.search(r'(?<![\d])(\d{2,4}) (?:pages|Seiten|ページ|páginas|pagine)',h)
    d['pages']=int(m.group(1)) if m else None
    m=re.search(r'class="a-offscreen">([^<]{2,20})<',h)
    d['price']=html.unescape(m.group(1)).strip() if m else None
    m=re.search(r'<span id="productTitle"[^>]*>([^<]+)<',h); d['title']=strip(m.group(1))[:120] if m else ''
    i=h.find('tmmSwatches'); sw=h[i:i+30000] if i>0 else ''
    fm=re.findall(r'(Hardcover|Paperback|Kindle|Spiral-bound|Flexibound|Gebundene Ausgabe|Taschenbuch|Broschiert|Broché|Relié|単行本|ペーパーバック|Kindle版|Tapa blanda|Tapa dura|Copertina flessibile|Copertina rigida)',sw)
    d['formats']=sorted(set(fm))
    m=re.search(r'id="bylineInfo".{0,1500}?>([^<>]{3,60})</a>',h,re.S); d['author']=strip(m.group(1)) if m else ''
    return d
