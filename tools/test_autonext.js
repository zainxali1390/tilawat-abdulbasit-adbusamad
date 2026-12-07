// Auto-play next with the screen off.
//   node tools/test_autonext.js TONE.mp3        (app served at :8765, e.g. node tools/engine/eval/serve.js 8765 .)
// Every recording is replaced by TONE (a short sound file) so each one really plays to its end. The page is
// marked hidden, as when the phone's screen is off. A phone keeps a hidden page awake only for a moment after
// the sound stops, so the next recitation must start in the same moment the last one ends: these checks look
// at what is loaded at the instant of "ended", not later. The khatma's track list comes from a slow network.
const {chromium}=require('playwright');const fs=require('fs');
const TONE=process.argv[2];const tone=fs.readFileSync(TONE);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const files=n=>({files:Array.from({length:n},(_,i)=>({name:`q${String(i+1).padStart(3,'0')}.mp3`,source:'original',title:'t'+(i+1)}))});
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 async function page(){
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route(/archive\.org\/metadata\//,async r=>{await new Promise(f=>setTimeout(f,1200));r.fulfill({json:files(3)})});
  await ctx.route(u=>/\.mp3(\?|$)/i.test(u.pathname),r=>r.fulfill({body:tone,contentType:'audio/mpeg'}));
  await ctx.route(/googleapis|gstatic|mp3quran\.net\/api/,r=>r.abort());
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';S.autoNext=true;S.bg=true;S.repeat=false;S.pos={};save()});
  await p.goto('http://localhost:8765/');await p.waitForTimeout(800);
  /* the screen goes off; each "ended" records what is loaded at that same instant */
  await p.evaluate(()=>{
   window.__hide=v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))};
   window.__ends=[];au.addEventListener('ended',()=>window.__ends.push({was:window.__k,now:cur&&cur.k,src:au.src,ended:au.ended}));
   au.addEventListener('playing',()=>{window.__k=cur&&cur.k});
  });
  return p;
 }
 const waitEnds=(p,n,ms=15000)=>p.waitForFunction(n=>window.__ends.length>=n,n,{timeout:ms}).then(()=>true,()=>false);

 /* 1. a khatma recitation opened on its own (from the finder, a pin, a shared link or "continue"): no list yet */
 {const p=await page();
  await p.evaluate(async()=>{const K=KHATMAS.find(x=>x.id==='k-m1');lsSet('ia2:'+K.ia,null);delete kCache[K.ia];
   const L=(await kTracks(K)).map((x,j)=>Object.assign({},x,{kh:K.id,ki:j}));delete kCache[K.ia];try{localStorage.removeItem('ia2:'+K.ia)}catch(e){}
   Q={list:[],i:0};window.__hide(true);playTrack(L[0],{quiet:true})});
  const two=await waitEnds(p,2);const e=await p.evaluate(()=>window.__ends);
  ok(two&&e[0].was!==e[0].now&&/q002/.test(e[0].src),`khatma, screen off: at the end of part 1, part 2 is already loaded (${e[0]&&e[0].src.split('/').pop()})`);
  ok(two&&/q003/.test(e[1].src),`khatma, screen off: part 3 follows part 2 (${e[1]&&e[1].src.split('/').pop()})`);
  await p.waitForTimeout(2600);
  const st=await p.evaluate(()=>({n:window.__ends.length,paused:au.paused,k:cur.k}));
  ok(st.n===3&&st.paused&&/q003/.test(st.k),'khatma: stops after the last part');
  ok(!p.errs.length,'no page errors '+p.errs.join('; '));await p.context().close()}

 /* 2. a library recording opened on its own: the next one in its place */
 {const p=await page();
  const r=await p.evaluate(()=>{const ll=(()=>{for(let a=0;a<AREAS.length;a++)for(let s=0;s<AREAS[a].secs.length;s++)if(AREAS[a].secs[s].items.length>2)return[a,s]})();
   const [list,i]=libQueue(ll[0],ll[1],0);Q={list:[],i:0};window.__hide(true);playTrack(list[i],{quiet:true});return list.slice(i,i+2).map(x=>x.k)});
  const one=await waitEnds(p,1);const e=await p.evaluate(()=>window.__ends);
  ok(one&&e[0].now===r[1]&&e[0].was===r[0],`library recording, screen off: the next in its list starts at once (${e[0]&&e[0].now})`);
  ok(!p.errs.length,'no page errors '+p.errs.join('; '));await p.context().close()}

 /* 3. a surah from the surah list (list known from the start) */
 {const p=await page();
  await p.evaluate(()=>{window.__hide(true);playSurah(1)});
  const one=await waitEnds(p,1);const e=await p.evaluate(()=>window.__ends);
  ok(one&&/:2$/.test(e[0].now),`surah list, screen off: surah 2 starts after surah 1 (${e[0]&&e[0].now})`);
  await p.context().close()}

 /* 4. the phone refuses to start the next one while the screen is off: it starts when the app is seen again */
 {const p=await page();
  await p.evaluate(()=>{const real=au.play.bind(au);let n=0;au.play=()=>{if(document.hidden&&++n===2)return Promise.reject(new DOMException('no','NotAllowedError'));return real()};
   window.__hide(true);playSurah(1)});
  await waitEnds(p,1);await p.waitForTimeout(500);
  const a=await p.evaluate(()=>({paused:au.paused,k:cur.k}));
  await p.evaluate(()=>window.__hide(false));await p.waitForTimeout(700);
  const c=await p.evaluate(()=>({paused:au.paused,k:cur.k}));
  ok(a.paused&&/:2$/.test(a.k)&&!c.paused&&c.k===a.k,`refused while off (paused ${a.paused}) → plays surah 2 when seen again (paused ${c.paused})`);
  await p.context().close()}

 /* 5. a recitation the person paused does not start by itself when the app is seen again */
 {const p=await page();
  await p.evaluate(()=>playSurah(1));await p.waitForFunction(()=>!au.paused&&au.currentTime>0.2);
  await p.evaluate(()=>{au.pause();window.__hide(true)});await p.waitForTimeout(200);await p.evaluate(()=>window.__hide(false));await p.waitForTimeout(500);
  ok(await p.evaluate(()=>au.paused),'paused by hand: stays paused when the app is seen again');
  /* auto-play off: nothing follows */
  await p.evaluate(()=>{S.autoNext=false;window.__hide(true);au.play()});await waitEnds(p,1);await p.waitForTimeout(400);
  ok(await p.evaluate(()=>au.paused&&/:1$/.test(cur.k)),'auto-play off: stops at the end');
  await p.context().close()}

 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
})();
