// Remembered answers (js/finder.js FINDER_ALGO): one clip through the real app, then the same clip again with its
// remembered answer changed. A weak answer remembered by an earlier finder version must be searched again; one from
// this version, or any confirmed answer, is shown at once.
//   node test_cache.js CLIP CODE       app served at :8765; env NPM=node_modules dir (speech model runtime, as run_finder.js)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [CLIP,CODE]=process.argv.slice(2);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(/archive\.org|googleapis|gstatic|mp3quran/,r=>r.abort());
 if(process.env.NPM)await ctx.route(/cdn\.jsdelivr\.net\/npm\//,async r=>{const u=new URL(r.request().url()),m=u.pathname.match(/^\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.*)$/);
   const f=m&&path.join(process.env.NPM,m[1],m[3]);
   if(!f||!fs.existsSync(f))return r.fulfill({status:404,body:''});
   r.fulfill({body:fs.readFileSync(f),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.wasm')?'application/wasm':'application/octet-stream',headers:{'access-control-allow-origin':'*'}})});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';save();localStorage.removeItem('abq-fcache')});
 await p.goto('http://localhost:8765/#finder');await p.waitForTimeout(1500);
 async function find(){
  await p.evaluate(()=>{document.querySelector('#fResults').innerHTML='';window.__s=false;FINDER.times={};
    if(!window.__w){const run=finderRun;finderRun=async(...a)=>{window.__s=true;return run(...a)};window.__w=true}});
  await p.setInputFiles('#fFile',[]);await p.setInputFiles('#fFile',CLIP);
  await p.waitForFunction(()=>window.__s||FINDER.busy,null,{timeout:30000});
  await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:600000});
  return p.evaluate(()=>({list:finderLast.map(r=>({code:r.code,level:r.level})),searched:'decode' in FINDER.times,times:FINDER.times}));
 }
 const edit=f=>p.evaluate(f=>{const c=JSON.parse(localStorage.getItem('abq-fcache'));for(const k in c)eval(f)(c[k]);localStorage.setItem('abq-fcache',JSON.stringify(c))},f.toString());
 const t0=Date.now(),r1=await find();
 ok(r1.list.some(x=>x.code===CODE&&x.level==='confirmed'),`first search: ${JSON.stringify(r1.list.slice(0,2))} in ${((Date.now()-t0)/1000).toFixed(1)} s`);
 const r2=await find();ok(!r2.searched&&r2.list.some(x=>x.code===CODE),'confirmed answer remembered: shown without searching');
 await edit(v=>{v.list=[];delete v.algo});
 const r3=await find();ok(r3.searched&&r3.list.some(x=>x.code===CODE&&x.level==='confirmed'),`"no match" from an earlier version: searched again (${JSON.stringify(r3.list.slice(0,1))})`);
 await edit(v=>{v.list=[]});
 const r4=await find();ok(!r4.searched&&r4.list.length===0,'"no match" from this version: remembered');
 ok(errs.length===0,'no page errors '+JSON.stringify(errs.slice(0,3)));
 await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
