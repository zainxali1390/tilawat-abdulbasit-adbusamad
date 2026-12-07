// Screen stays on while the finder works:  node tools/test_wakelock.js CLIP.mp3   (app served at :8765)
// A stand-in for navigator.wakeLock records every request and release. Checks: the lock is held from the start of a
// search until its cards (and any verses added afterwards) are shown, then released; a phone drops the lock when the
// app is hidden, and it is asked again when the app comes back mid-search; recording from the microphone holds it
// until the recording stops; nothing is held after a cached result; a phone without wake lock still finds. No page errors.
const {chromium}=require('playwright');const CLIP=process.argv[2];
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const stub=()=>{window.__wl={req:0,rel:0,held:0,log:[]};
  const mk=()=>{let done=false;const ls=[];const l={type:'screen',get released(){return done},addEventListener:(n,f)=>ls.push(f),
    release:async()=>{if(done)return;done=true;window.__wl.rel++;window.__wl.held--;window.__wl.log.push('rel');ls.forEach(f=>f())}};return l};
  Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{const l=mk();window.__wl.req++;window.__wl.held++;window.__wl.log.push('req');window.__wl.cur=l;return l}}});
  /* what a phone does when the app is hidden: it drops the lock itself */
  window.__hide=v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v?'hidden':'visible'});
    if(v&&window.__wl.cur&&!window.__wl.cur.released)window.__wl.cur.release();document.dispatchEvent(new Event('visibilitychange'))}};
(async()=>{
 const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 async function page(noLock){
  const ctx=await b.newContext({serviceWorkers:'block',permissions:['microphone']});
  await ctx.route(/archive\.org|googleapis|gstatic|mp3quran/,r=>r.abort());
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>{p.errs.push(e.message);if(process.env.STK)console.log(e.stack)});
  if(!noLock)await p.addInitScript(stub);else await p.addInitScript(()=>{try{Object.defineProperty(navigator,'wakeLock',{configurable:true,value:undefined})}catch(e){}});
  await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';save();try{localStorage.removeItem('abq-fcache')}catch(e){}});
  await p.goto('http://localhost:8765/#finder');await p.waitForTimeout(1200);return p;
 }
 const wl=p=>p.evaluate(()=>window.__wl);
 /* 1. a search, hidden and shown again half-way */
 {const p=await page();
  await p.setInputFiles('#fFile',CLIP);await p.waitForFunction(()=>FINDER.busy);await p.waitForTimeout(300);
  let w=await wl(p);ok(w.held===1,`searching: the screen is kept on (requests ${w.req}, held ${w.held})`);
  await p.evaluate(()=>window.__hide(true));await p.waitForTimeout(100);
  w=await wl(p);ok(w.held===0,'app hidden: the phone has dropped the lock');
  await p.evaluate(()=>window.__hide(false));await p.waitForTimeout(300);
  w=await wl(p);const busy=await p.evaluate(()=>FINDER.busy||!!FINDER.bg);
  ok(!busy||w.held===1,`back mid-search: asked again (held ${w.held}, still working ${busy})`);
  await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:300000});
  await p.evaluate(()=>FINDER.bg);await p.waitForTimeout(300);
  w=await wl(p);const cards=await p.evaluate(()=>document.querySelectorAll('#fResults .fres').length);
  ok(w.held===0&&w.rel===w.req,`done (${cards} card): released (requests ${w.req}, releases ${w.rel}) ${w.log.join(',')}`);
  /* 2. the same clip again: a remembered result, nothing left held */
  await p.setInputFiles('#fFile',CLIP);await p.waitForFunction(()=>!FINDER.busy);await p.waitForTimeout(500);
  w=await wl(p);ok(w.held===0,`remembered result: nothing held (requests ${w.req})`);
  ok(!p.errs.length,'no page errors '+p.errs.join('; '));await p.context().close()}
 /* 3. recording from the microphone (fake device): held while listening, until the search ends */
 {const p=await page();
  await p.click('#fRec');await p.waitForFunction(()=>!!finderRec,null,{timeout:10000});await p.waitForTimeout(400);
  let w=await wl(p);ok(w.held===1,`listening: the screen is kept on (held ${w.held})`);
  await p.waitForTimeout(4600);await p.click('#fRec');
  await p.waitForFunction(()=>!finderRec&&!FINDER.busy,null,{timeout:300000});await p.evaluate(()=>FINDER.bg);await p.waitForTimeout(300);
  w=await wl(p);ok(w.held===0,`recording searched: released (requests ${w.req}, releases ${w.rel}) ${w.log.join(',')}`);
  ok(!p.errs.length,'no page errors '+p.errs.join('; '));await p.context().close()}
 /* 4. a phone without wake lock */
 {const p=await page(true);
  await p.setInputFiles('#fFile',CLIP);await p.waitForFunction(()=>FINDER.busy);
  await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:300000});
  ok(await p.evaluate(()=>document.querySelectorAll('#fResults .fres').length>0),'no wake lock on the phone: the search still works');
  ok(!p.errs.length,'no page errors '+p.errs.join('; '));await p.context().close()}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
})();
