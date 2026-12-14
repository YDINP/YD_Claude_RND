// Cookie-free amazon.com public pages (no login), 5s between requests.
import fs from "node:fs/promises";
const UA={"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36","accept-language":"en-US,en;q=0.9","accept":"text/html"};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const KW=["funny text t-shirt","word search shirt","crossword puzzle shirt","puzzle lover shirt","funny retirement shirt"];
const get=async u=>{const r=await fetch(u,{headers:UA}); const t=await r.text(); await sleep(5000); if(/captcha/i.test(t)||r.status!==200) throw new Error(`blocked ${r.status} ${u}`); return t;};
const strip=s=>s.replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
const out={};
for (const k of KW){
  const t=await get("https://www.amazon.com/s?k="+encodeURIComponent(k));
  const total=(strip(t).match(/of (over )?([\d,]+) results/)||[])[0]||null;
  const blocks=t.split('data-component-type="s-search-result"').slice(1);
  const org=[];
  for(const b of blocks){ const asin=(b.match(/data-asin="(\w+)"/)||[])[1]; if(!asin) continue;
    if(/Sponsored|AdHolder|sp-sponsored/i.test(b.slice(0,6000))) continue; org.push(asin); if(org.length>=8) break;}
  const items=[];
  for(const a of org){
    const p=strip(await get("https://www.amazon.com/dp/"+a));
    const bsr=(p.match(/Best Sellers Rank:?\s*#([\d,]+) in ([A-Za-z,&' ]+?) \(/)||[]);
    const sub=[...p.matchAll(/#([\d,]+) in ([A-Za-z&' ]+?(?:T-Shirts|Tees|Shirts|Novelty)[A-Za-z&' ]*)/g)].map(m=>m[1]+" "+m[2]).slice(0,2);
    items.push({asin:a,
      title:(p.match(/^(.{0,90})/)||[])[1],
      ratings:+((p.match(/([\d,]+) ratings/)||[])[1]||"0").replace(/,/g,""),
      bsr:bsr[1]?+bsr[1].replace(/,/g,""):null, bsrCat:bsr[2]||null, sub,
      first:(p.match(/Date First Available\s*:?\s*([A-Za-z]+ \d+, \d{4})/)||[])[1]||null,
      merch:/Lightweight, Classic fit, Double-needle sleeve and bottom hem/i.test(p)});
  }
  out[k]={total, items}; console.log(k, total, JSON.stringify(items.map(i=>[i.ratings,i.bsr,i.first,i.merch?"M":"-"])));
}
await fs.writeFile(new URL("./amazon-tees-20261215.json", import.meta.url), JSON.stringify(out,null,1));
