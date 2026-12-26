// Baseline / regression runner: every clip of cases.json through the app's real "Find a recitation" (js/finder.js as it is),
// twice: with the original in the library, and with the original and its copies hidden (anything confirmed then is false).
//   node run_finder.js SETDIR OUT.jsonl        env PART, OF (shard), HIDE=0 to skip the hidden runs, HIDE=only for only them
//   NPM=node_modules dir: serve the speech model runtime (cdn.jsdelivr.net) locally; PLACE=19:11 replaces what it heard
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const DIR=process.argv[2],OUT=process.argv[3],PART=+(process.env.PART||0),OF=+(process.env.OF||1);
const cases=JSON.parse(fs.readFileSync(path.join(DIR,'cases.json'))).filter((c,i)=>i%OF===PART);
(async()=>{
 const b=await chromium.launch(process.env.CHANNEL?{channel:process.env.CHANNEL}:{});const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(/archive\.org|googleapis|gstatic|mp3quran/,r=>r.abort());
 /* TJS=dir (a local copy of the npm package @huggingface/transformers@3.7.1, its package/dist): serve the speech model's
    runtime from it instead of the CDN, so the verse stage runs where the CDN is not reachable */
 if(process.env.TJS)await ctx.route(/cdn\.jsdelivr\.net\/npm\/@huggingface\/transformers@3\.7\.1\/dist\/([^?]+)/,r=>{const f=path.join(process.env.TJS,new URL(r.request().url()).pathname.split('/dist/')[1]);
   fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.wasm')?'application/wasm':'text/javascript'}):r.abort()});
 /* OLD=dir: serve js/finder.js and js/fp.js from an earlier version (for before/after measurements) */
 if(process.env.OLD)for(const f of ['finder.js','fp.js'])if(fs.existsSync(path.join(process.env.OLD,f)))
   await ctx.route(new RegExp('/js/'+f.replace('.','\\.')+'(\\?|$)'),r=>r.fulfill({body:fs.readFileSync(path.join(process.env.OLD,f)),contentType:'text/javascript'}));
 /* OLDTREE=dir: any file of the app that exists under dir at the same path (js/engine/*.js, vi/…) is served from there */
 if(process.env.OLDTREE)await ctx.route(u=>u.hostname==='localhost'&&fs.existsSync(path.join(process.env.OLDTREE,decodeURIComponent(u.pathname)))&&!u.pathname.endsWith('/'),
   r=>{const f=path.join(process.env.OLDTREE,decodeURIComponent(new URL(r.request().url()).pathname));
     r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.json')?'application/json':'application/octet-stream'})});
 /* LAT=ms: the index parts (fp/ mh/ mf/ vm/) are served from disk after that delay, as a phone on a mobile network gets
    them from an HTTP/2 server (each request waits one round trip; many can be in flight at once) */
 if(process.env.LAT){const ROOT=path.resolve(__dirname,'../../..'),lat=+process.env.LAT;
   await ctx.route(/\/(fp|mh|mf|vm)\/[^?]+(\?|$)/,async r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));
     await new Promise(z=>setTimeout(z,lat*(0.7+0.6*Math.random())));
     if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
     r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.json')?'application/json':'application/octet-stream'})})}
 /* NPM=DIR (a node_modules folder): packages the app loads from cdn.jsdelivr.net (the speech model's runtime) are served
    from it, where that site cannot be reached; the versions must be the ones the app names (js/ayah.js) */
 if(process.env.NPM)await ctx.route(/cdn\.jsdelivr\.net\/npm\//,async r=>{const u=new URL(r.request().url()),m=u.pathname.match(/^\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.*)$/);
   const f=m&&path.join(process.env.NPM,m[1],m[3]);
   if(!f||!fs.existsSync(f))return r.fulfill({status:404,body:''});
   r.fulfill({body:fs.readFileSync(f),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.wasm')?'application/wasm':'application/octet-stream',headers:{'access-control-allow-origin':'*'}})});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 /* THROTTLE=4: the page's processor slowed 4 times (Chrome's CPU throttling), to imitate a mid-range phone */
 if(process.env.THROTTLE){const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.THROTTLE})}
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';save()});
 await p.goto('http://localhost:8765/#finder');if(process.env.PLACE)await p.evaluate(x=>{window.__place=x},process.env.PLACE);
 /* RECBASE=url: the per-recording pieces fetched from there (e.g. the finder-recs branch) instead of the local recfp/ */
 if(process.env.RECBASE)await p.evaluate(x=>{FINDER_REC.base=x},process.env.RECBASE);await p.waitForTimeout(1500);
 const man=await p.evaluate(async()=>(await finderManifest()).recs.map(r=>r[0]));
 fs.writeFileSync(OUT,'');
 for(const c of cases)for(const hide of (c.runs?c.runs.map(x=>x==='hidden'):process.env.HIDE==='0'?[false]:process.env.HIDE==='only'?[true]:[false,true])){
  const ex=hide?[c.code,...c.copies].map(x=>man.indexOf(x)).filter(i=>i>=0):[];
  /* a card's verses still being added in the background (finder.js FINDER.bg): let it finish first, not counted */
  await p.evaluate(()=>FINDER.bg).catch(()=>{});
  await p.evaluate(ex=>{FINDER.exclude=ex.length?new Set(ex):null;try{localStorage.removeItem('abq-fcache')}catch(e){}},ex);
  const t0=Date.now();let res;
  try{
   /* clear the previous answer, then wait for this search to start and to finish */
   await p.evaluate(()=>{finderLast=[];document.querySelector('#fResults').innerHTML='';window.__started=false;
     window.__cands=[];
     if(!window.__wrapped){const run=finderRun;finderRun=async(...a)=>{window.__started=true;return run(...a)};
       /* CANDS=1 (Step 8): every landmark search's vote candidates (top 12 per block), with the recording time of the clip's start */
       const fsr=finderSearch;finderSearch=async(...a)=>{const r=await fsr(...a);
         try{window.__cands.push({mode:a[3],f:a[2],blocks:r.blocks.map(b=>({t0:+(b.t0*SEC_PER_FRAME).toFixed(1),c:b.c.map(c=>[r.man.recs[c.rec][0],c.s,c.sp,+(c.off*SEC_PER_FRAME).toFixed(1)])}))})}catch(e){}
         return r};
       /* the engine's every compared line (js/engine/pipeline.js lineLog) and its shortlist */
       const er=ENGINE.run;ENGINE.run=async(...a)=>{const r=await er(...a);try{window.__eng={lines:r.lineLog,short:r.short,skipped:r.skippedMelody,fin:(a[0].finder||[]).map(f=>({code:f.code,level:f.level,clipA:f.clipA,clipB:f.clipB}))}}catch(e){}return r};
       /* PLACE=su:ay[-ay2] (testing): what the speech model heard is replaced by that passage, as another phone's model
          might hear it (the app's own text matching is skipped) */
       if(window.__place){const ar=ayahRecognise;ayahRecognise=async(...a)=>{const v=await ar(...a);const [su,r]=window.__place.split(':'),[x,y]=r.split('-').map(Number);
         return (v||[]).map(w=>({...(w||{}),place:{surah:+su,ayah:x,surah2:+su,ayah2:y||x,level:'confirmed'}}))}}
       window.__wrapped=true}window.__eng=null});
   await p.setInputFiles('#fFile',path.join(DIR,c.file));
   await p.waitForFunction(()=>window.__started||FINDER.busy,null,{timeout:30000});
   /* UNTIL=key: stop as soon as that stage's time is known (debugging one stage) */
   if(process.env.UNTIL){await p.waitForFunction(k=>FINDER.times&&FINDER.times[k]!=null,process.env.UNTIL,{timeout:200000});console.log(c.name,JSON.stringify(await p.evaluate(()=>FINDER.times)));await p.reload();continue}
   await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:600000});
   res=await p.evaluate(()=>({list:finderLast.map(r=>{const o={};for(const [k,v] of Object.entries(r))if(v===null||['number','string','boolean'].includes(typeof v))o[k]=v;
     o.copies=(r.copies||[]).map(x=>x.code);if(r.verse&&r.verse.place){const q=r.verse.place;o.verse={s:q.surah,a:q.ayah,s2:q.surah2,a2:q.ayah2,l:q.level}}
     if(r.mapVerse)o.mapVerse={s:r.mapVerse.surah,a:r.mapVerse.ayah,l:r.mapVerse.level};return o}),
     nf:[...document.querySelectorAll('#fResults .verses .fverse')].length,
     text:document.querySelector('#fResults').innerText.slice(0,1500),cands:window.__cands,eng:window.__eng,times:FINDER.times}));
   res.cardMs=Date.now()-t0;
   /* the card once its verses are added in the background (if they were) */
   res.bgText=await p.evaluate(async()=>{if(!FINDER.bg)return null;await FINDER.bg;return document.querySelector('#fResults').innerText.slice(0,600)});
  }catch(e){res={error:String(e.message).slice(0,200),list:[]}}
  fs.appendFileSync(OUT,JSON.stringify({name:c.name,variant:c.variant,family:c.family,hide,code:c.code,copies:c.copies,segments:c.segments,other_copies:c.other_copies,...res,ms:res.cardMs||Date.now()-t0})+'\n');
  console.log(c.name,hide?'hidden':'',res.list.slice(0,2).map(r=>(r.code===c.code?'RIGHT ':'')+r.level+' '+(r.start!=null?r.start.toFixed(1):'')).join(' | '),Math.round((Date.now()-t0)/1000)+'s');
 }
 console.log('done; page errors',errs.slice(0,5));await b.close();
})();
