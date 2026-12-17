// Functional test of "search while recording" (js/finder.js finderLive): the Record button with a simulated microphone
// that plays WAV (Chrome's fake audio capture). Checks that the recording stops by itself before 45 s, that the card is
// confirmed for CODE, that the "found while recording" note shows, and that there are no page errors.
//   node test_record.js WAV CODE        (app served at :8765; WAV: 48 kHz mono, at least 20 s of a recording in the app)
const {chromium}=require('playwright');const [WAV,CODE]=process.argv.slice(2);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+WAV]});
 const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',permissions:['microphone']});
 await ctx.route(/archive\.org|mp3quran|jsdelivr|googleapis|gstatic/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';save()});await p.goto('http://localhost:8765/');await p.waitForTimeout(1500);
 await p.evaluate(()=>fPopOpen());const t0=Date.now();await p.click('#fPop [data-fp="rec"]');
 await p.waitForFunction(()=>!!finderRec,null,{timeout:10000});
 await p.waitForFunction(()=>/Checking as you record/.test(document.querySelector('#fStepSub').textContent),null,{timeout:15000}).then(()=>ok(true,'"Checking as you record" shows from 8 s'),()=>ok(false,'"Checking as you record" shows from 8 s'));
 let stopped=null;try{await p.waitForFunction(()=>!finderRec,null,{timeout:47000});stopped=(Date.now()-t0)/1000}catch(e){await p.click('#fStop')}
 ok(stopped!=null&&stopped<45,'the recording stopped by itself ('+(stopped&&stopped.toFixed(1))+' s)');
 await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:300000});
 const r=await p.evaluate(()=>({top:finderLast.filter(x=>!x.drop).slice(0,1).map(x=>[x.level,x.code])[0]||null,text:document.querySelector('#fResults').innerText}));
 ok(r.top&&r.top[0]==='confirmed'&&r.top[1]===CODE,'confirmed '+CODE+' (got '+JSON.stringify(r.top)+')');
 ok(/Found while you were recording/.test(r.text),'the "found while recording" note shows');
 ok(!errs.length,'no page errors '+errs.slice(0,2).join(' | '));
 console.log(fails?fails+' failed':'all passed');await b.close();process.exit(fails?1:0)})();
