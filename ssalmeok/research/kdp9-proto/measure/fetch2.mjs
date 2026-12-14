import fs from 'fs';
const L = JSON.parse(fs.readFileSync('D:/Temp/kdp9/urls_s.json','utf8'));
const task = await useTaskSpace("kdp9 public amazon measure");
const page = task.page("p1");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const key=u=>'D:/Temp/kdp9/c/'+u.replace(/^https:\/\/www\./,'').replace(/[^A-Za-z0-9]/g,'_').slice(0,180)+'.html';
let cur='', mode='omit', skip=new Set(), blk={};
for (const u of L){
  const f=key(u); if(fs.existsSync(f)) continue;
  const origin=new URL(u).origin; if(skip.has(origin)) continue;
  if(cur!==origin){
    cur=origin;
    if(origin.endsWith('.com')||origin.endsWith('.co.jp')){ mode='omit'; await page.goto(origin+'/robots.txt'); await sleep(1500); }
    else { await page.goto(origin+'/'); await sleep(3500);
      const nav=await page.evaluate(()=> ((document.querySelector('#nav-link-accountList')||{}).innerText||'NONAV').replace(/\s+/g,' '));
      console.log(origin,'nav',nav);
      if(!/sign in|anmelden|identifiez|Identifícate|Accedi/i.test(nav)){ console.log('skip origin (no anon nav)',origin); skip.add(origin); continue; }
      mode='include'; }
  }
  const t=await page.evaluate(async([u,m])=>{try{const r=await fetch(u,{credentials:m}); return r.status+'\n'+await r.text();}catch(e){return '000\n'+e}}, [u,mode]);
  const st=t.slice(0,3), h=t.slice(4);
  if(st!=='200'||h.length<15000){ console.log('BLOCK',st,h.length,u); blk[origin]=(blk[origin]||0)+1; if(blk[origin]>=2) skip.add(origin); await sleep(8000); continue; }
  fs.writeFileSync(f,h);
  await sleep(3500+Math.random()*3000);
}
console.log('done');
