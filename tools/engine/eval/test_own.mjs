// Everyone's memory (js/ownlearn.js) in the real app page, with a stand-in for GitHub: what a phone with the key recognises is remembered by a
// phone without it.   node test_own.mjs CLIP OTHER [PREVIEW_DIR]   (CLIP: one the finder confirms, not in data/found-clips.json; OTHER: another recording)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const ROOT=path.resolve(new URL('../../../',import.meta.url).pathname),[CLIP,OTHER,SHOT]=process.argv.slice(2);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream'});r.end(b||'')})}).listen(0);
await new Promise(r=>srv.once('listening',r));const U=`http://localhost:${srv.address().port}/`;
/* the stand-in: one file store, a key that works, one conflict on the first write */
const files={},log=[];let conflict=1,sha=1,down=false;
const gh=async r=>{const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},J=(s,o)=>r.fulfill({status:s,headers:H,contentType:'application/json',body:JSON.stringify(o)});
  if(down)return r.abort();
  if(u.hostname==='raw.githubusercontent.com'){const f=files[u.pathname.split('/').pop()];return f?r.fulfill({status:200,headers:H,body:f.tx}):r.fulfill({status:404,headers:H,body:'404'})}
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});
  if(q.headers().authorization!=='Bearer good-key')return J(401,{});
  if(u.pathname.endsWith('/git/blobs'))return J(Object.keys(files).length?201:409,{});
  const n=u.pathname.split('/').pop();if(q.method()==='GET')return files[n]?J(200,{sha:files[n].sha,content:Buffer.from(files[n].tx).toString('base64')}):J(404,{});
  const b=JSON.parse(q.postData());log.push(b);if(conflict-->0)return J(409,{});if((files[n]?.sha)!==b.sha)return J(409,{});files[n]={sha:'s'+sha++,tx:Buffer.from(b.content,'base64').toString()};return J(files[n]?200:201,{})};
const b=await chromium.launch(),errs=[];
const phone=async()=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});await c.route(/tilawat-finder-memory/,gh);await c.route(/cdn\.jsdelivr/,r=>r.abort());
  await c.addInitScript(()=>{if(!localStorage.abq)localStorage.abq=JSON.stringify({lang:'en',theme:'dark'})});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.goto(U);await p.waitForFunction(()=>typeof ownSheet==='function'&&typeof vsParse==='function');
  await p.waitForSelector('.nrpop',{timeout:6000}).catch(()=>{});p.setDefaultTimeout(9000);await p.evaluate(()=>{FINDER_REC.base='https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/finder-recs/';document.querySelectorAll('.nrpop').forEach(x=>x.remove())});return p};
const search=async(p,f)=>{await p.evaluate(()=>{$('#fResults').innerHTML='';fPopOpen()});const t=Date.now();await p.setInputFiles('#fFile',f);await p.waitForFunction(()=>!FINDER.busy&&$('#fResults').innerText.length>10,null,{timeout:90000});
  return {ms:Date.now()-t,...await p.evaluate(()=>({l:finderLast.map(r=>[r.code,r.level,!!r.learnedShared,Math.round(r.start)]),tx:$('#fResults').innerText}))}};
const count=()=>Object.values(files).reduce((a,f)=>a+JSON.parse(f.tx).entries.length,0);
const [A,B]=await Promise.all([phone(),phone()]);
/* the key */
await A.evaluate(()=>go('about'));for(let i=0;i<5;i++)await A.click('#about [data-i18n="version"]');
await A.waitForSelector('#ownIn');await A.waitForTimeout(500);if(SHOT)await A.screenshot({path:SHOT+'/own1.png'});
await A.fill('#ownIn','bad-key');await A.click('[data-own=on]');await A.waitForSelector('.ownmsg');ok(await A.evaluate(()=>!localStorage['abq-ownkey']),'a key that cannot write is refused and not kept');
await A.fill('#ownIn','good-key');await A.click('[data-own=on]');await A.waitForSelector('.ownst');ok(await A.evaluate(()=>localStorage['abq-ownkey']==='good-key'),'the right key is kept, on an empty repository too');
await A.evaluate(()=>closeSheet());
/* a confirmed clip goes out by itself; nothing goes out from a phone without the key */
const b0=await search(B,CLIP);await B.waitForTimeout(2000);ok(b0.l[0]?.[1]==='confirmed'&&!b0.l[0][2]&&!log.length,'without the key: found, nothing sent ('+b0.l[0]+')');
const a0=await search(A,CLIP);await A.waitForFunction(()=>ownQ().length===0&&OWN.mine?.length,null,{timeout:15000}).catch(()=>{});
ok(count()===1&&log.length===2,'with the key: remembered, after a write that met another one');
const e=JSON.parse(files['m1.json'].tx).entries[0];ok(e.code===a0.l[0][0]&&Object.keys(e).every(k=>['id','code','start','end','clipA','clipB','k','semis','level','copies','lm','v4'].includes(k)),'only numbers and codes are sent: '+Object.keys(e)+' ('+e.lm.length+' letters)');
ok(log.every(x=>/noreply/.test(x.author.email)&&/noreply/.test(x.committer.email)),'no name or address in the public list');
/* everyone else: at once, as High */
const C=await phone();const c0=await search(C,CLIP);ok(c0.l[0]?.[0]===a0.l[0][0]&&c0.l[0][1]==='high'&&c0.l[0][2]&&Math.abs(c0.l[0][3]-a0.l[0][3])<=1&&/other people/.test(c0.tx),'another phone remembers it: '+c0.l[0]+' in '+c0.ms+' ms (searching took '+b0.ms+')');
if(SHOT)await C.screenshot({path:SHOT+'/own3.png'});
const c1=await search(C,OTHER);ok(!c1.l[0]||!c1.l[0][2],'another recitation is not taken for it');
/* again: not added twice */
await A.evaluate(()=>{localStorage.removeItem('abq-fcache');OWN.list=[];OWN.mine=[];OWN.at=Date.now()});await search(A,CLIP);await A.waitForTimeout(3000);ok(count()===1,'the same clip is not added twice');
/* offline: kept and sent later */
down=true;await A.evaluate(async()=>{const r=finderLast[0],x=await learnClip(),e=await ownEntry(r,x);e.id='own-later-1';e.start+=200;e.end+=200;e.lm=learnPack(learnUnpack(e.lm).map(([h,t])=>[h^77,t]));await ownSend([e])});ok(await A.evaluate(()=>ownQ().length)===1&&count()===1,'no connection: kept on the phone');
down=false;await A.evaluate(()=>ownFlush());ok(count()===2&&await A.evaluate(()=>ownQ().length)===0,'sent when it is back');
await A.evaluate(()=>{OWN.total=null;_fPopClose();ownSheet()});await A.waitForTimeout(3000);if(SHOT)await A.screenshot({path:SHOT+'/own2.png'});await A.evaluate(()=>closeSheet());
/* foreign text in the list never reaches the page */
const good=JSON.parse(files['m1.json'].tx).entries[0],X='<img src=x onerror=alert(1)>';
const n=await C.evaluate(([g,X])=>[{...g,code:X},{...g,id:X},{...g,start:X},{...g,level:X},{...g,lm:X},{...g,k:9},null,7,{...g,v4:[X,1,1,1]},{...g,copies:[{code:X,start:0,end:1}]},{...g,card:{note:X}}].map(ownClean).map(x=>x&&JSON.stringify(x).includes('<')),[good,X]);
ok(n.slice(0,8).every(x=>x===null)&&n.slice(8).every(x=>x===false),'wrong or foreign entries are left out');
/* taking one out */
const id=good.id;ok(await A.evaluate(id=>ownRemove(id),id)&&count()===1&&!files['m1.json'].tx.includes(id),'a wrong one can be taken out for everyone');
/* GitHub out of reach: the finder goes on */
down=true;const D=await phone();const d0=await search(D,CLIP);ok(d0.l[0]?.[1]==='confirmed','GitHub out of reach: the search still works ('+d0.ms+' ms)');
ok(!errs.length,'no page errors '+errs.join(' | ').slice(0,300));console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0);
