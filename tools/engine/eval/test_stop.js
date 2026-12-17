// Functional test of "Stop searching" (js/finder.js, Dec 2026): a clip whose recording is hidden runs the deeper edit
// searches; the Stop searching button must show, a tap must end the search quickly with "No reliable match" and the
// stopped-early note, the stopped answer must not be remembered, and there must be no page errors.
//   node test_stop.js CLIP CODE        (app served at :8765; CLIP: a clip of recording CODE, which is hidden)
const {chromium}=require('playwright');const [CLIP,CODE]=process.argv.slice(2);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(/archive\.org|mp3quran|jsdelivr|googleapis|gstatic/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';save();try{localStorage.removeItem('abq-fcache')}catch(e){}});
 await p.goto('http://localhost:8765/');await p.waitForTimeout(3000);   // the splash screen leaves after 2 s
 await p.evaluate(async c=>{const m=await finderManifest();FINDER.exclude=new Set([m.recs.findIndex(r=>r[0]===c)])},CODE);
 await p.evaluate(()=>fPopOpen());
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#fPop [data-fp="gal"]')]);await fc.setFiles(CLIP);
 ok(await p.evaluate(()=>document.querySelector('#fDeepStop').hidden),'no Stop searching button at the start');
 await p.waitForFunction(()=>!document.querySelector('#fDeepStop').hidden,null,{timeout:300000});
 ok(/No match yet/.test(await p.textContent('#fStep')),'"No match yet" shows with the button');
 const t0=Date.now();await p.click('#fDeepStop');
 await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:120000});
 const s=(Date.now()-t0)/1000,text=await p.textContent('#fResults');
 ok(s<15,'the search ended '+s.toFixed(1)+' s after the tap');
 ok(/No reliable match/.test(text)&&/stopped early/.test(text),'"No reliable match" with the stopped-early note');
 ok(await p.evaluate(()=>document.querySelector('#fDeepStop').hidden),'the button is hidden again');
 ok(await p.evaluate(()=>!(localStorage.getItem('abq-fcache')||'').includes('stopped early')&&FINDER.times.stopped>0),'stopped search recorded in the times, answer not remembered');
 ok(!errs.length,'no page errors '+errs.slice(0,2).join(' | '));
 console.log(fails?fails+' failed':'all passed');await b.close();process.exit(fails?1:0)})();
