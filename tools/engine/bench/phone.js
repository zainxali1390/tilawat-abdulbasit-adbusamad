// The finder as a phone meets it: a new visitor, the site's limit on requests, a connection of a given speed, and the memory used.
// The ordinary benchmark (run.sh) serves the index from disk without a limit: v220 passed it and found nothing on the live site.
//   node phone.js SETDIR OUT.jsonl [clip names, comma separated]
//   env MBPS=25 (download speed), LAT=60 (ms a request), LIMIT=0 (no refusals), JS=dir (js/ and index.html of another version),
//       THROTTLE=4 (a processor so many times slower),
//       NOMEM=1 (without the remembered clips, data/found-clips.json),
//       AGAIN=0 (don't search the clip a second time), NPM (see run_finder.js), MAX=240 (seconds a search may take)
// The limit is modelled on what GitHub Pages did on 28 Dec 2026: refused (429) once 3,000 requests came within 10 s or 5,000 within
// 60 s, refused ones counted too. An approximation; its exact rule isn't published. Each clip gets a new browser with nothing saved.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),cp=require('child_process');
const [SET,OUT,NAMES]=process.argv.slice(2),ROOT=path.resolve(__dirname,'../../..'),E=process.env;
const MBPS=+(E.MBPS||25),LAT=+(E.LAT||60),LIMIT=E.LIMIT!=='0',MAX=+(E.MAX||240);
const cases=JSON.parse(fs.readFileSync(path.join(SET,'cases.json'))).filter(c=>!NAMES||NAMES.split(',').includes(c.name));
const wait=ms=>new Promise(z=>setTimeout(z,ms));
const TYPE={'.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
/* memory of the page's process and its workers (MB): the browser's renderer processes started by this run */
const rss=pid=>{try{const ps=cp.execSync('ps -eo pid,ppid,rss,args',{maxBuffer:1e8}).toString().split('\n').map(l=>l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean);
  const mine=new Set([pid]);let n;do{n=mine.size;for(const p of ps)if(mine.has(+p[2]))mine.add(+p[1])}while(mine.size>n);
  return Math.max(0,...ps.filter(p=>mine.has(+p[1])&&/--type=renderer/.test(p[4])).map(p=>p[3]/1024))}catch(e){return 0}};
(async()=>{fs.writeFileSync(OUT,'');
for(const c of cases)for(const hide of (c.runs||['present','hidden']).map(x=>x==='hidden')){
  const srv=await chromium.launchServer(E.CHANNEL?{channel:E.CHANNEL}:{}),b=await chromium.connect(srv.wsEndpoint()),pid=srv.process().pid;
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const times=[],net={n:0,refused:0,mb:0};let clock=0;
  await ctx.route(/googleapis|gstatic|archive\.org/,r=>r.abort());
  if(E.NPM)await ctx.route(/cdn\.jsdelivr\.net\/npm\//,r=>{const m=new URL(r.request().url()).pathname.match(/^\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.*)$/),f=m&&path.join(E.NPM,m[1],m[3]);
    if(!f||!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({body:fs.readFileSync(f),contentType:TYPE[path.extname(f)]||'application/octet-stream',headers:{'access-control-allow-origin':'*'}})});
  await ctx.route('http://localhost:8799/**',async r=>{try{
    if(E.NOMEM&&/found-clips\.json/.test(r.request().url()))return await r.fulfill({status:404,body:''});
    const p=decodeURIComponent(new URL(r.request().url()).pathname).slice(1)||'index.html',now=Date.now();net.n++;
    while(times.length&&now-times[0]>60000)times.shift();times.push(now);
    if(LIMIT&&(times.length>5000||(times.length>3000&&now-times[times.length-3001]<10000))){net.refused++;await wait(LAT);return await r.fulfill({status:429,body:''})}
    let f=E.JS&&/^(js\/|index\.html$)/.test(p)?path.join(E.JS,p):path.join(ROOT,p);
    if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){await wait(LAT);return await r.fulfill({status:404,body:''})}
    let body=fs.readFileSync(f),status=200;const headers={},rg=(r.request().headers().range||'').match(/bytes=(\d+)-(\d*)/);
    if(rg){const a=+rg[1],z=rg[2]?Math.min(+rg[2],body.length-1):body.length-1;headers['content-range']=`bytes ${a}-${z}/${body.length}`;body=body.subarray(a,z+1);status=206}
    /* one line for everything that is downloaded, as fast as the connection */
    net.mb+=body.length/1e6;clock=Math.max(clock,now)+body.length/(MBPS*125);await wait(LAT+Math.max(0,clock-now));
    await r.fulfill({status,body,headers,contentType:TYPE[path.extname(f)]||'application/octet-stream'})}catch(e){}});
  const p=await ctx.newPage(),U='http://localhost:8799/';if(E.THROTTLE){const d=await ctx.newCDPSession(p);await d.send('Emulation.setCPUThrottlingRate',{rate:+E.THROTTLE})}let peak=0;const mem=setInterval(()=>{peak=Math.max(peak,rss(pid))},1500);
  const o={name:c.name,hide,code:c.code,mbps:MBPS,limit:LIMIT};
  try{
    await p.goto(U);await p.evaluate(()=>{S.lang='en';save()});await p.goto(U+'#finder');await p.waitForTimeout(1500);
    await p.evaluate(async cs=>{FINDER_REC.base='https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/finder-recs/';
      if(cs.length){const m=(await finderManifest()).recs.map(r=>r[0]);FINDER.exclude=new Set(cs.map(c=>m.indexOf(c)).filter(i=>i>=0))}},hide?[c.code,...(c.copies||[])]:[]);
    o.idle=Math.round(rss(pid));
    for(const k of E.AGAIN==='0'?['first']:['first','again']){
      const t0=Date.now(),n0={...net};await p.evaluate(()=>{finderLast=[];document.querySelector('#fResults').innerHTML='';try{localStorage.removeItem('abq-fcache')}catch(e){}});
      await p.setInputFiles('#fFile',path.resolve(SET,c.file));await p.waitForFunction(()=>FINDER.busy,null,{timeout:20000}).catch(()=>{});
      const r=o[k]={};const done=await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:MAX*1000}).then(()=>true,()=>false);
      r.s=+((Date.now()-t0)/1000).toFixed(1);r.done=done;r.requests=net.n-n0.n;r.refused=net.refused-n0.refused;r.mb=Math.round(net.mb-n0.mb);r.peak=Math.round(peak);
      r.times=await p.evaluate(()=>FINDER.times).catch(()=>null);r.cards=done?await p.evaluate(()=>finderLast.map(r=>[r.code,r.level,Math.round(r.start),...(r.copies||[]).map(x=>x.code)])):[];
      if(!r.cards.length)r.text=(await p.evaluate(()=>document.querySelector('#fResults').innerText)).replace(/\s+/g,' ').slice(0,90);
      if(!done)break;await p.evaluate(async()=>{await FINDER.bg}).catch(()=>{});await p.waitForTimeout(1500)}
  }catch(e){o.error=String(e.message).slice(0,160)}
  clearInterval(mem);await b.close().catch(()=>{});await srv.close().catch(()=>{});
  const right=r=>r&&r.cards&&(r.cards.find(x=>x[0]===c.code||x.slice(3).includes(c.code)||(c.copies||[]).includes(x[0]))||[])[1];o.right=right(o.first)||null;
  fs.appendFileSync(OUT,JSON.stringify(o)+'\n');const f=r=>r?`${r.done?r.s+' s':'NOT DONE '+r.s+' s'}, ${r.requests} requests, ${r.refused} refused, ${r.mb} MB, peak ${r.peak} MB, ${r.cards.length?JSON.stringify(r.cards[0].slice(0,3)):r.text}`:'-';
  console.log(c.name+(hide?' (hidden)':''),o.error||'','\n  first:',f(o.first),'\n  again:',f(o.again))}
process.exit(0)})();
