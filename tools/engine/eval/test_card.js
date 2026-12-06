// Result card content on the real app screen (docs/RECOGNITION-UPGRADE.md): the evidence lines (reciter, timing, recording
// origin from the library's information), the clip-quality note, and the first / last words heard; in English and Arabic.
//   node test_card.js SETDIR      SETDIR/cases.json as make_hard.py writes it; the app served at http://localhost:8765/
//   env TJS=dir: the speech model's runtime from a local copy of @huggingface/transformers@3.7.1 (package/dist), where the
//   CDN is not reachable. Without it the verse stage fails and the word checks are skipped (said so in the output).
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
   await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:600000});
   const r=await p.evaluate(()=>({text:document.querySelector('#fResults').innerText,cards:document.querySelectorAll('#fResults .fres:not(.fnone)').length,
     evid:[...document.querySelectorAll('#fResults .fevid')].map(e=>e.innerText),words:[...document.querySelectorAll('#fResults .fwords')].map(e=>e.innerText),
     notes:[...document.querySelectorAll('#fResults .fnote')].map(e=>e.innerText),verses:!!(FINDER.lastVerses||[]).some(v=>v&&v.place&&v.place.level==='confirmed')}));
   const L=lang==='ar'?{rec:'القارئ:',time:'التوقيت:',orig:'التسجيل:',src:'من بيانات المكتبة',q:'صوت مقطعك',noisy:'ضجيج شديد',clear:'ضجيج قليل',clip:'قصّ',w:'أول ما سُمع'}
                      :{rec:'Reciter:',time:'Timing:',orig:'Recording:',src:"from the library's information",q:"Your clip's sound",noisy:'very noisy',clear:'little background noise',clip:'clipped',w:'First words heard'};
   const tag=`[${lang}] ${c.name}`;
   ok(r.cards>0,`${tag}: a result card (${r.cards})`);
   if(!r.cards)continue;
   ok(r.evid.length===r.cards&&r.evid.every(e=>e.includes(L.rec)&&e.includes(L.time)&&e.includes(L.orig)&&e.includes(L.src)),`${tag}: every card has the reciter, timing and recording lines, the origin marked as the library's information`);
   if(c.expectTiming)ok(r.evid[0].includes(c.expectTiming[lang]),`${tag}: timing "${c.expectTiming[lang]}"`);
   if(c.expectOrigin)ok(r.evid[0].includes(c.expectOrigin[lang]),`${tag}: recording "${c.expectOrigin[lang]}" (${r.evid[0].split('\n').find(x=>x.startsWith(L.orig))})`);
   const qn=r.notes.find(n=>n.includes(L.q));
   ok(!!qn,`${tag}: the clip-quality note is shown (${qn?qn.slice(0,110):'none'})`);
   if(qn&&c.expectQuality){const want={noisy:L.noisy,clear:L.clear}[c.expectQuality];ok(qn.includes(want),`${tag}: quality says "${want}"`)}
   if(qn)ok(!qn.includes(L.clip),`${tag}: no clipping claim (not measurable reliably on the browser's decoding)`);
   if(c.expectWords){if(!process.env.TJS&&!r.verses)console.log(`SKIP ${tag}: verses not recognised (speech model runtime not reachable)`);
     else ok(r.words.length>0&&r.words[0].includes(L.w)&&r.words[0].normalize('NFC').includes(c.expectWords.normalize('NFC')),`${tag}: first / last words shown, starting «${c.expectWords}» (${JSON.stringify(r.words[0]||'')} ${[...(r.words[0]||'')].slice(19,32).map(x=>x.charCodeAt(0).toString(16)).join(' ')})`)}
  }
 }
 ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0);
})();
