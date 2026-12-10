// "Was this right?" (js/learn.js) in the real app page: the learning on the phone.
//   node test_learn.js CLIP OTHER [BED_A CODE START BED_B]
//   CLIP: a clip the finder recognises; OTHER: a clip of another recording. BED_A, BED_B: two clips of different
//   recordings under the same loud background track (make_hard.py nasheed-6); BED_A is remembered as CODE at START.
//   The app is served at :8765. Makes, with ffmpeg: the same audio saved again (Opus, different bytes), a part of it
//   (from 5 s, 12 s long), and the same audio with crowd noise added.
// Checks: the ✓/✗ row under each card; ✓ keeps the sound points (no audio) on the phone; the same audio again, saved
// again and cut, is then answered at once from them (same recording, place moved correctly, same level, the
// "remembered" note); another recording's clip is not; "Forget it" removes it; ✗ goes to the review list and changes
// nothing; the payload that sharing would send holds only numbers and labels; no page errors.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const os=require('os');const {execFileSync}=require('child_process');
const CLIP=process.argv[2],OTHER=process.argv[3],[BED_A,BCODE,BSTART,BED_B]=process.argv.slice(4);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'learn-'));
const ff=a=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...a]);
const again=path.join(tmp,'again.ogg'),part=path.join(tmp,'part.mp3');
ff(['-i',CLIP,'-c:a','libopus','-b:a','48k',again]);ff(['-ss','5','-t','12','-i',CLIP,'-c:a','libmp3lame','-b:a','128k',part]);
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(/archive\.org|googleapis|gstatic|mp3quran/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';S.fVerses=false;save();indexedDB.deleteDatabase('abq-learn')});
 await p.goto('http://localhost:8765/#finder');await p.waitForTimeout(1200);
 async function find(file){
  await p.evaluate(()=>{try{localStorage.removeItem('abq-fcache')}catch(e){};document.querySelector('#fResults').innerHTML='';window.__s=false;
    if(!window.__w){const run=finderRun;finderRun=async(...a)=>{window.__s=true;return run(...a)};window.__w=true}});
  const t0=Date.now();await p.setInputFiles('#fFile',file);
  await p.waitForFunction(()=>window.__s||FINDER.busy,null,{timeout:30000});
  await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:300000});
  const r=await p.evaluate(()=>({list:finderLast.map(r=>({code:r.code,level:r.level,start:r.start,clipA:r.clipA,clipB:r.clipB,learned:!!(r.learned||r.learnedShared)})),
    learned:!!FINDER.times.learned,rows:[...document.querySelectorAll('#fResults .flearn')].map(x=>x.innerText)}));
  r.secs=(Date.now()-t0)/1000;return r;
 }
 const a=await find(CLIP);
 ok(a.list.length>=1&&!a.learned,`first search: ${a.list.length} card(s), ${a.list.map(x=>x.level+' '+x.code+' @'+x.start.toFixed(1)).join('; ')} (${a.secs.toFixed(1)} s)`);
 ok(a.rows.length===a.list.length&&a.rows.every(x=>/Was this right\?/.test(x)),'a "Was this right?" row under each card');
 const top=a.list[0];
 await p.click('#fResults .flearn [data-fl="ok"]');
 await p.waitForFunction(()=>/Thank you/.test(document.querySelector('#fResults .flearn').innerText),null,{timeout:30000});
 const st=await p.evaluate(async()=>{const all=await LEARN.all('ok');const e=all[0];return {n:all.length,keys:Object.keys(e),pts:LEARN.unpack(e.lm).length,size:e.lm.length,pay:LEARN.payload(e)}});
 ok(st.n===1&&st.pts>=100,`✓ kept ${st.n} entry with ${st.pts} sound points (${(st.size/1024).toFixed(1)} KB)`);
 const pk=Object.keys(st.pay).sort().join(',');
 ok(pk==='app,clipA,clipB,code,device,end,from,k,kind,level,lm,lmc,semis,start,v,way','payload fields: '+pk);
 ok(Object.values(st.pay).every(v=>typeof v==='number'||typeof v==='string')&&st.pay.lm.length<6*4000*1.4,'payload: numbers and short texts only, no audio ('+JSON.stringify(st.pay).length+' bytes)');
 const s1=await find(again);
 ok(s1.learned&&s1.list.length&&s1.list[0].code===top.code&&s1.list[0].level===top.level&&Math.abs(s1.list[0].start-top.start)<=0.3,
   `same audio saved again: answered from the phone (${s1.secs.toFixed(1)} s), ${s1.list.map(x=>x.level+' @'+x.start.toFixed(2)).join('; ')}`);
 ok(s1.rows.some(x=>/marked this match as right/.test(x)),'the "remembered" note and Forget button');
 const s2=await find(part);
 const exp=top.start+(5-top.clipA);
 ok(s2.learned&&s2.list.length&&s2.list[0].code===top.code&&Math.abs(s2.list[0].start-exp)<=0.5,`a part of it (5–17 s): from the phone, at ${s2.list[0]&&s2.list[0].start.toFixed(2)} (true ${exp.toFixed(2)})`);
 const o=await find(OTHER);
 ok(!o.learned&&!o.list.some(x=>x.learned),`another recording's clip: not from the phone (${o.list.map(x=>x.code).join('; ')||'no match'})`);
 /* ✗ on the other clip's card: kept for review, nothing else changes */
 if(o.list.length){await p.click('#fResults .flearn [data-fl="bad"]');await p.waitForFunction(()=>/Noted for review/.test(document.querySelector('#fResults .flearn').innerText),null,{timeout:30000});
   const n=await p.evaluate(async()=>[(await LEARN.all('bad')).length,(await LEARN.all('ok')).length]);ok(n[0]===1&&n[1]===1,`✗: ${n[0]} in the review list, ✓ list unchanged (${n[1]})`)}
 /* forget */
 await find(again);await p.click('#fResults .flearn [data-fl="forget"]');
 await p.waitForFunction(()=>/Forgotten/.test(document.querySelector('#fResults .flearn').innerText),null,{timeout:30000});
 const s3=await find(again);
 ok(!s3.learned&&(await p.evaluate(async()=>(await LEARN.all('ok')).length))===0,`after Forget: searched afresh (${s3.secs.toFixed(1)} s)`);
 /* sharing on: ✓ sends the payload (with the corrected points) to the finder server; nothing when off */
 const posts=[];await ctx.route('https://learn.test/learn',async r=>{posts.push(JSON.parse(r.request().postData()));r.fulfill({status:200,body:'{"ok":true}',headers:{'access-control-allow-origin':'*'}})});
 await p.evaluate(()=>{S.fLearnUrl='https://learn.test';S.fShareLearn=true;save()});
 await find(CLIP);await p.click('#fResults .flearn [data-fl="ok"]');
 await p.waitForFunction(()=>/Thank you/.test(document.querySelector('#fResults .flearn').innerText),null,{timeout:60000});await p.waitForTimeout(1500);
 const pl=posts[0]||{};
 ok(posts.length===1&&pl.lmc&&pl.way&&pl.code===top.code&&!('card' in pl)&&Object.values(pl).every(v=>typeof v==='number'||typeof v==='string'),
   `sharing on: 1 payload sent, corrected points by "${pl.way}", ${JSON.stringify(pl).length} bytes, no audio`);
 /* the shared memory (fp/learned/all.json, as the nightly check writes it): the same audio on a phone that never saw it */
 const entry={id:'t1',code:pl.code,start:pl.start,end:pl.end,clipA:pl.clipA,clipB:pl.clipB,k:pl.k,semis:pl.semis,level:pl.level,lm:pl.lm,devices:1};
 await ctx.route(/\/fp\/learned\/all\.json/,r=>r.fulfill({body:JSON.stringify({v:1,built:'test',entries:[entry]}),contentType:'application/json'}));
 await p.evaluate(async()=>{S.fShareLearn=false;save();for(const e of await LEARN.all('ok'))await LEARN.forget(e.id);LEARN.shared=null});
 const sh=await find(again);
 ok(sh.learned&&sh.list[0]&&sh.list[0].code===top.code&&sh.list[0].level==='high'&&sh.rows.some(x=>/other people confirmed/.test(x)),
   `shared memory: the same audio answered at once (${sh.secs.toFixed(1)} s) at "${sh.list[0]&&sh.list[0].level}" (never "confirmed")`);
 const ob=await find(OTHER);ok(!ob.list.some(x=>x.learned),'shared memory: another recording\'s clip not answered from it');
 await ctx.unroute(/\/fp\/learned\/all\.json/);await p.evaluate(()=>{LEARN.shared=null;S.fLearnUrl='';save()}).catch(()=>{});
 /* Arabic row */
 await p.evaluate(()=>{S.lang='ar';save();finderRender(finderLast,[],null,0)});
 ok(/هل كانت النتيجة صحيحة/.test(await p.innerText('#fResults')),'Arabic: "هل كانت النتيجة صحيحة؟"');
 await p.evaluate(()=>{S.lang='en';save()});
 /* the same loud background track under another recitation: never answered from the phone */
 if(BED_B){
  const b64=fs.readFileSync(BED_A).toString('base64');
  await p.evaluate(async([b64,code,start])=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
    const x=(await finderDecode(new Blob([u]))).x,r={code,start,end:start+20,clipA:0,clipB:20,level:'confirmed',copies:[],tr:trFromCode(code)};
    const e=LEARN.entry(r,LEARN.points(x),'ok');const all=await LEARN.all('ok');all.push(e)},[b64,BCODE,+BSTART]);
  const bd=await find(BED_B);
  ok(!bd.learned&&!bd.list.some(x=>x.learned),`another recitation under the same loud background track: not from the phone (${bd.list.map(x=>x.code).join('; ')||'no match'})`);
 }
 ok(errs.length===0,'no page errors '+JSON.stringify(errs));
 await b.close();fs.rmSync(tmp,{recursive:true,force:true});
 console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
