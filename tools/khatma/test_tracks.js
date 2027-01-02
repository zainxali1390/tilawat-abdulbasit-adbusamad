// Khatma tracks in "Find a recitation":  node tools/khatma/test_tracks.js TONE.mp3   (app served at :8765)
// Checks that every k: code of data/khatma-tracks.json, and every k: code the recording list gives the indexers
// (build_index.py list), turns into the same track the khatma screen plays (same key, address and title), that
// such a track plays, counts toward its khatma, and that "next" then follows that khatma. No page errors.
const {chromium}=require('playwright');const fs=require('fs');const {execFileSync}=require('child_process');const path=require('path');
const tone=fs.readFileSync(process.argv[2]);const ROOT=path.join(__dirname,'..','..');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const recs=JSON.parse(execFileSync('python3',['-c',`import sys,json;sys.path.insert(0,'${ROOT}/tools/fingerprint');import build_index as b;print(json.dumps(b.list_recs()))`]).toString());
const kc=recs.filter(r=>r.code.startsWith('k:'));
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({serviceWorkers:'block'});
 await ctx.route(u=>/\.mp3(\?|$)/i.test(u.pathname),r=>r.fulfill({body:tone,contentType:'audio/mpeg'}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';S.autoNext=true;save()});await p.goto('http://localhost:8765/');await p.waitForTimeout(800);
 ok(await p.evaluate(()=>trFromCode('k:k-egr:0')===null),'before the list is loaded a k: code gives nothing (no wrong track)');
 const r=await p.evaluate(async kc=>{await khTracksLoad();const out={n:0,bad:[],idx:0};
  /* the same track the khatma screen lists */
  for(const K of KHATMAS){if(!KH_TR[K.id])continue;const L=await kTracks(K);
   L.forEach(x=>{const i=x.ki,t=trFromCode('k:'+K.id+':'+i);out.n++;
    if(!t||t.k!==x.k||t.url!==x.url||t.tEn!==x.tEn||t.tAr!==x.tAr||t.pEn!==x.pEn||trTitle(t)!==trTitle(x)||trSub(t)!==trSub(x)||!validTr(t))out.bad.push(K.id+':'+i)})}
  for(const c of kc){const t=trFromCode(c.code);if(t&&t.url===c.url)out.idx++;else out.bad.push(c.code)}
  return out},kc);
 ok(r.n===924&&!r.bad.length,`${r.n} khatma tracks: each code gives the khatma's own track ${r.bad.slice(0,5).join(' ')}`);
 ok(r.idx===kc.length&&kc.length===924,`the indexers' list: ${r.idx}/${kc.length} k: codes give a track with the same audio address`);
 ok(await p.evaluate(()=>trFromCode('k:k-egr:9999')===null&&trFromCode('k:nope:0')===null&&trFromCode('k:k-egr:x')===null),'unknown codes give nothing');
 /* play one found track: it counts toward its khatma and "next" follows that khatma */
 await p.evaluate(()=>{Q={list:[],i:0};S.kp={};playTrack(trFromCode('k:k-egr:3'),{quiet:true})});
 await p.waitForFunction(()=>window.__e||(au.addEventListener('ended',()=>window.__e=cur.k),false)||false,null,{timeout:3000}).catch(()=>{});
 await p.waitForFunction(()=>window.__e,null,{timeout:15000}).catch(()=>{});
 const s=await p.evaluate(()=>({next:cur&&cur.k,ki:cur&&cur.ki,done:kp('k-egr').done}));
 ok(/m65-005/.test(s.next)&&s.ki===4,`found track (Al-Māʾidah) played; next: ${(s.next||'').split('/').pop()} at place ${s.ki}`);
 ok(s.done.includes(3),`it counts toward the khatma (done: ${JSON.stringify(s.done)})`);
 ok(!errs.length,'no page errors '+errs.join('; '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
})();
