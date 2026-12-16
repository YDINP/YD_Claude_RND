const fs=await import("node:fs");const B="C:/Users/parkk/orca/workspaces/YD_Claude_RND/쌀먹/ssalmeok/line-stickers/";const D=JSON.parse(fs.readFileSync(B+"tags.json","utf8"));
const LOG="D:/Temp/claude/s/200163223210/scratchpad/linetag.log";const log=s=>fs.appendFileSync(LOG,s+"\n");
const done=fs.existsSync(LOG)?fs.readFileSync(LOG,"utf8"):"";
const t=await useTaskSpace("line sale");const p=t.page("p1");const w=n=>new Promise(r=>setTimeout(r,n));
const U="https://creator.line.me/my/nQKgJOIIVGCPYCse/sticker/";
for(const id of Object.keys(D))for(let i=0;i<24;i++){const no=String(i+1).padStart(2,"0");if(done.includes(`OK ${id} ${no}`))continue;
 try{await p.goto(U+id,{timeout:20000}).catch(()=>{});await p.goto(U+id+"/tag#/"+no,{timeout:20000}).catch(()=>{});
 for(let k=0;k<20&&!(await p.evaluate(()=>!!document.querySelector("label .cm-product-image-tag-name-text")));k++)await w(500);await w(700);
 await p.evaluate(()=>{const s=[...document.querySelectorAll("select")].find(s=>/日本語/.test(s.innerText));s.value="ja";s.dispatchEvent(new Event("change",{bubbles:true}))});await w(1200);
 const want=D[id][i].split(",");
 for(const n of want)for(let k=0;k<3;k++){const r=await p.evaluate(n=>{document.querySelectorAll("[data-x=c]").forEach(e=>e.removeAttribute("data-x"));const s=[...document.querySelectorAll("label .cm-product-image-tag-name-text")].find(s=>s.textContent.trim()===n);const l=s?.closest("label");if(!l)return"none";if(l.querySelector("input").checked)return"on";s.setAttribute("data-x","c");l.scrollIntoView({block:"center",behavior:"instant"});return"off"},n);if(r!=="off"){if(r==="none")log("없음 "+n);break}await w(150);await p.click("[data-x=c]").catch(()=>{});await w(250)}
 await w(1200);const c=await p.evaluate(()=>(document.body.innerText.match(/(\d)\/9/)||[])[1]);log(`${+c===want.length?"OK":"차이"} ${id} ${no} ${c}/${want.length}`)}catch(e){log(`실패 ${id} ${no} ${e.message.slice(0,120)}`)}}
log("DONE");
