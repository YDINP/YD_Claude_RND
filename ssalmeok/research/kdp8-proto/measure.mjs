import fs from 'fs';
const KWS = JSON.parse(fs.readFileSync('D:/Temp/kdp8/kws.json','utf8'));
const task = await useTaskSpace("ssalmeok 8th productive routes");
const page = task.page("p1");
if (!(await page.evaluate(()=>location.host)).includes('amazon.com')) { await page.goto("https://www.amazon.com/?language=en_US"); await new Promise(r=>setTimeout(r,3000)); }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fetchH = async (u)=> page.evaluate(async(u)=>{const r=await fetch(u,{credentials:'omit'}); return r.status+'\n'+await r.text();}, u);
const cacheDir='D:/Temp/kdp8/c/'; fs.mkdirSync(cacheDir,{recursive:true});
async function get(u){const f=cacheDir+u.replace(/[^A-Za-z0-9]/g,'_').slice(-140)+'.html'; if(fs.existsSync(f)) return fs.readFileSync(f,'utf8'); const t=await fetchH(u); await sleep(4000+Math.random()*3000); const st=t.slice(0,3); const h=t.slice(4); if(st!=='200'||h.length<20000){console.log('BLOCK',st,h.length,u); return h;} fs.writeFileSync(f,h); return h;}
function parseSearch(h){
  const m=h.match(/of (over )?([\d,]+) results/)||h.match(/([\d,]+) results for/); const cnt=m?m[0]:'?';
  const blks=h.split('data-component-type="s-search-result"').slice(1); const items=[];
  for(const b of blks){ const head=b.slice(0,8000); const sp=/AdHolder|Sponsored|sp_atf|sp_mtf/.test(head);
    const a=(b.match(/\/dp\/(\w{10})/)||[])[1]; const t=(b.match(/<h2[^>]*aria-label="([^"]+)"/)||b.match(/<h2[^>]*>[\s\S]*?<span[^>]*>([^<]+)<\/span>/)||[])[1]||'';
    const rc=(b.match(/aria-label="([\d,]+) ratings?"/)||b.match(/>\(([\d.,K]+)\)</)||[])[1]||'0';
    if(a) items.push({asin:a,sp,title:t.replace(/&amp;/g,'&').replace(/&#39;/g,"'").slice(0,90),rev:rc}); }
  return {cnt,items};
}
function parseDetail(h){
  const g=(re)=>{const m=h.match(re);return m?m[1]:null};
  const strip=(x)=>x.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  const pi=h.indexOf('Publication date'); const pubTxt=pi>0?strip(h.slice(pi,pi+800)):'';
  const pub=(pubTxt.match(/([A-Z][a-z]+ \d{1,2}, \d{4})/)||[])[1]||null;
  return {bsr:g(/#([\d,]+) in Books/), pub, pages:g(/(\d+) pages/), price:g(/\$(\d+\.\d\d)/), rv:g(/acrCustomerReviewText" aria-label="([\d,]+) Reviews?"/)||'0'};
}
const out = fs.existsSync('D:/Temp/kdp8/res.json')? JSON.parse(fs.readFileSync('D:/Temp/kdp8/res.json','utf8')):{};
for (const kw of KWS){
  if(out[kw]) continue;
  const h=await get('https://www.amazon.com/s?k='+encodeURIComponent(kw).replace(/%20/g,'+')+'&i=stripbooks&language=en_US');
  const {cnt,items}=parseSearch(h); const org=items.filter(i=>!i.sp).slice(0,7);
  for(const i of org){ Object.assign(i, parseDetail(await get('https://www.amazon.com/dp/'+i.asin+'?language=en_US'))); }
  out[kw]={cnt,org}; fs.writeFileSync('D:/Temp/kdp8/res.json',JSON.stringify(out,null,1));
  console.log('## '+kw+' | '+cnt);
  for(const i of org) console.log(`  ${i.asin} ${i.rv}r #${i.bsr} ${i.pub} ${i.pages}p $${i.price} | ${i.title.slice(0,70)}`);
}
