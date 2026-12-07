// Result card on the real app screen, kept short and simple (6 Dec 2026): no evidence lines, words heard, reasons list,
// confidence percentages, point counts, "s matched", repeated date or place, "verses agree" notes or other notes that say
// nothing useful; the clip-sound note only for a very noisy clip, in one short line. English and Arabic.
//   node test_card.js SETDIR      SETDIR/cases.json [{name,file,ar,noisy}]; the app served at http://localhost:8765/
//   env TJS=dir: the speech model's runtime from a local copy of @huggingface/transformers@3.7.1 (package/dist), where the
//   CDN is not reachable.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const DIR=process.argv[2],cases=JSON.parse(fs.readFileSync(path.join(DIR,'cases.json')));
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(/archive\.org|googleapis|gstatic|mp3quran/,r=>r.abort());
 if(process.env.TJS)await ctx.route(/cdn\.jsdelivr\.net\/npm\/@huggingface\/transformers@3\.7\.1\/dist\/([^?]+)/,r=>{const f=path.join(process.env.TJS,new URL(r.request().url()).pathname.split('/dist/')[1]);
   fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.wasm')?'application/wasm':'text/javascript'}):r.abort()});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 for(const lang of ['en','ar']){
  await p.goto('http://localhost:8765/');await p.evaluate(l=>{S.lang=l;save()},lang);
  await p.goto('http://localhost:8765/#finder');await p.waitForTimeout(1500);
  for(const c of cases.filter(c=>lang==='en'||c.ar)){
   await p.evaluate(()=>{try{localStorage.removeItem('abq-fcache')}catch(e){}finderLast=[];document.querySelector('#fResults').innerHTML='';window.__s=false;
     if(!window.__w){const run=finderRun;finderRun=async(...a)=>{window.__s=true;return run(...a)};window.__w=true}});
   await p.setInputFiles('#fFile',path.join(DIR,c.file));
   await p.waitForFunction(()=>window.__s||FINDER.busy,null,{timeout:30000});
   const seen=new Set();const poll=setInterval(()=>p.evaluate(()=>{const st=document.querySelector('#fStatus');return st&&!st.hidden?document.querySelector('#fStep').textContent+'|'+document.querySelector('#fStepSub').textContent:null}).then(x=>{if(x)seen.add(x)}).catch(()=>{}),150);
   await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:600000});
   clearInterval(poll);
   const steps=[...seen];
   ok(steps.length>0&&steps.every(x=>{const [st,sub]=x.split('|');return !/index parts|من أجزاء الفهرس|different speed|بسرعة مختلفة/.test(st+sub)&&(sub===''||/^[0-9٠-٩]+%$/.test(sub))}),`[${lang}] ${c.name}: progress shows plain steps only (${steps.map(x=>x.replace(/\|$/,'')).join(' · ')})`);
   ok(!(await p.$('#fAbout')),`[${lang}] ${c.name}: no library count line`);
   const r=await p.evaluate(()=>({text:document.querySelector('#fResults').innerText,cards:document.querySelectorAll('#fResults .fres:not(.fnone)').length,
     evid:document.querySelectorAll('#fResults .fevid,#fResults .fwords,#fResults .freasons').length,
     notes:[...document.querySelectorAll('#fResults .fnote')].map(e=>e.innerText.trim())}));
   const L=lang==='ar'?{noisy:'كثير الضجيج',gone:['نسبة الثقة','لحظة من مقطعك','ث متطابقة','التاريخ:','توافق تحليل المكتبة','توافق بيانات التسجيل','معروض من بحث سابق','تعذّرت فهرسة','من بيانات المكتبة','أول ما سُمع']}
                      :{noisy:'very noisy',gone:['Confidence','moments of your clip','s matched','Date:',"match the library's analysis","agree with the recording's label",'Shown from an earlier search','could not be indexed',"library's information",'First words heard']};
   const tag=`[${lang}] ${c.name}`;
   const noisy=r.notes.filter(n=>n.includes(L.noisy));
   ok(c.noisy?noisy.length===1&&noisy[0].length<80:noisy.length===0,`${tag}: noisy note ${c.noisy?'shown, short':'not shown'} (${noisy[0]||'none'})`);
   ok(r.notes.every(n=>n.length<=110),`${tag}: every note is short (longest ${Math.max(0,...r.notes.map(n=>n.length))} chars)`);
   const left=L.gone.filter(x=>r.text.includes(x));ok(!left.length,`${tag}: none of the removed text is shown${left.length?' ('+left.join(' | ')+')':''}`);
   if(c.card===false){ok(true,`${tag}: no card expected (${r.cards}); ${r.text.split('\n').filter(Boolean).slice(0,2).join(' / ').slice(0,140)}`);continue}
   ok(r.cards>0,`${tag}: a result card (${r.cards})`);
   if(!r.cards)continue;
   ok(r.evid===0,`${tag}: no evidence lines, words or reasons list`);
  }
 }
 ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0);
})();
