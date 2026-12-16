// LINE 새 스티커 등록 1단계(정보 저장). SET=tanuki|duck, SAVE=1 이면 저장
const w=n=>new Promise(r=>setTimeout(r,n));const fs=await import("fs");
const B="C:/Users/parkk/orca/workspaces/YD_Claude_RND/쌀먹/ssalmeok/line-stickers/ip/";const SET="__SET__",SAVE="__SAVE__"=="1";
const L=JSON.parse(fs.readFileSync(B+SET+"/listing.json","utf8"))[SET=="duck"?"duck1":"tanuki"];
const TH={tanuki:["คาซาโปโกะ ทานูกิสวมถุงกระดาษ","ทานูกิขี้อายสวมถุงกระดาษ ดีใจหรือเปียกฝน หน้าที่วาดไว้ก็เหมือนเดิม คำตอบสุภาพภาษาญี่ปุ่น 24 แบบ ไม่มีข้อความ 6 แบบ"],duck:["หัวหน้าเป็ดคาโมดะกับลูกเจี๊ยบ","หัวหน้าเป็ดหน้าเหม่อกับลูกเจี๊ยบพนักงานใหม่ สติกเกอร์ภาษาญี่ปุ่นสุภาพสำหรับที่ทำงาน 24 แบบ ไม่มีข้อความ 6 แบบ"]}[SET];
const NOTE="Original characters created by Nudi Studio, not based on any existing character. The drawings were generated with an AI image model (gpt-image-2.5) from our own character designs and prompts, then corrected and assembled with our own scripts. Lettering was added separately with the font Yusei Magic (SIL Open Font License 1.1). No photos, no third-party logos or characters.";
const s=await useTaskSpace("LINE 등록");const q=s.page("p1");
await q.goto("https://creator.line.me/my/nQKgJOIIVGCPYCse/sticker/create",{timeout:15000}).catch(()=>{});await w(4500);
const opts=await q.evaluate(()=>[...document.querySelectorAll("select")].map(s=>[...s.options].map(o=>o.text.trim()+"="+o.value).join(",")));
if(!SAVE)console.log(opts.join("\n").slice(0,1500));
const pick=async(n,re)=>{const r=await q.evaluate(([n,re])=>{const s=[...document.querySelectorAll("select")].filter(s=>new RegExp(n).test(s.options[0].text+s.options[1]?.text+s.closest("*").parentElement.innerText.slice(0,30)+s.options.length))[0]||null;const t=[...document.querySelectorAll("select")].find(s=>[...s.options].some(o=>new RegExp(re).test(o.text.trim())));if(!t)return "없음";const o=[...t.options].find(o=>new RegExp(re).test(o.text.trim()));t.value=o.value;t.dispatchEvent(new Event("change",{bubbles:true}));return o.text.trim()},[n,re]);await w(700);return r};
for(const x of ["^Japanese$","^Chinese \\(Traditional\\)$","^Thai$","^Korean"]){console.log(x,await pick("Add",x));
 await q.evaluate(()=>{const b=[...document.querySelectorAll("button,a,input[type=button]")].find(b=>/^Add$/.test((b.innerText||b.value||"").trim())&&b.offsetWidth);b?.click()});await w(900);}
console.log(await q.evaluate(()=>[...document.querySelectorAll("[name^=meta]")].map(e=>e.name).join(" ")));
const set=async(name,v)=>{const ok=await q.evaluate(([n,v])=>{const e=document.querySelector(`[name="${n}"]`);if(!e)return false;const P=e.tagName=="TEXTAREA"?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(P.prototype,"value").set.call(e,v);e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return true},[name,v]);if(!ok)console.log("칸 없음",name)};
const zh=L["zh-Hant"]||L["zh-TW"];
const names=await q.evaluate(()=>[...document.querySelectorAll("[name^='meta'][name$='[title]']")].map(e=>e.name.match(/\[(.+?)\]/)[1]));
for(const c of names){const v=c=="en"?L.en:c=="ja"?L.ja:c=="ko"?L.ko:c=="th"?TH:/zh|TW|Hant/i.test(c)?zh:null;if(!v){console.log("모르는 언어",c);continue}await set(`meta[${c}][title]`,v[0]);await set(`meta[${c}][description]`,v[1]);}
await set("copyright","Nudi Studio");await set("request_comment",NOTE);
await q.evaluate(()=>{document.querySelector("[name=is_ai_generated][value=true]").click();document.querySelector("[name=is_auto_release][value=true]").click()});await w(600);
console.log("분류",await pick("Style",SET=="duck"?"^Polite Language$":"^Cute$"),await pick("Char",SET=="duck"?"^Birds?":"Animal|Other"));
console.log(await q.evaluate(()=>[...document.querySelectorAll("input,select,textarea")].filter(e=>e.type!="hidden"&&(e.type!="radio"||e.checked)).map(e=>(e.name||e.type)+" = "+(e.tagName=="SELECT"?e.selectedOptions[0]?.text.trim():e.type=="radio"?(e.closest("label")?.innerText||"").trim():e.value.slice(0,70))).join("\n")+"\n오류:"+[...document.querySelectorAll("[class*=rror]")].filter(e=>e.offsetWidth).map(e=>e.innerText).join("|").slice(0,300)));
if(SAVE){await q.evaluate(()=>document.querySelector("input[type=submit]").click());await w(3500);
 console.log("창",await q.evaluate(()=>[...document.querySelectorAll("[role=dialog],[class*=opup],[class*=odal]")].filter(e=>e.offsetWidth).map(e=>e.innerText.replace(/\s+/g," ").slice(0,300)).join("|")));
 await q.evaluate(()=>[...document.querySelectorAll("button,a,input")].filter(b=>b.offsetWidth).find(b=>/^OK$/.test((b.innerText||b.value||"").trim()))?.click());await w(7000);
 console.log("저장 뒤",await q.evaluate(()=>location.href+" "+document.body.innerText.replace(/\s+/g," ").slice(250,900)));}
