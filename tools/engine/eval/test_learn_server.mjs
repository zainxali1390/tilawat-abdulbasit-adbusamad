// The finder server's POST /learn (server/server.js), against a stand-in for GitHub's API.
//   node test_learn_server.mjs
// Checks: a well-formed submission is saved to learned/inbox/DATE/… on the "learned" branch (made when missing) with
// only the fields the nightly check reads; not JSON, not well formed, too large, and more than 30 a day from one phone
// are refused; without the token nothing is saved; /health says whether learning is on.
import http from 'http';import {spawn} from 'child_process';import path from 'path';import {fileURLToPath} from 'url';
const SERVER=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../server/server.js');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const puts=[],refs=[];let branch=false;
const gh=http.createServer((q,s)=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>{
  const j=(c,o)=>{s.writeHead(c,{'content-type':'application/json'});s.end(JSON.stringify(o))};
  if(q.method==='GET'&&q.url.endsWith('/git/ref/heads/learned'))return branch?j(200,{object:{sha:'b1'}}):j(404,{});
  if(q.method==='GET'&&/\/repos\/[^/]+\/[^/]+$/.test(q.url))return j(200,{default_branch:'main'});
  if(q.method==='GET'&&q.url.endsWith('/git/ref/heads/main'))return j(200,{object:{sha:'m1'}});
  if(q.method==='POST'&&q.url.endsWith('/git/refs')){refs.push(JSON.parse(b));branch=true;return j(201,{})}
  if(q.method==='PUT'&&q.url.includes('/contents/')){puts.push({url:q.url,body:JSON.parse(b),auth:q.headers.authorization});return j(201,{})}
  j(404,{})})}).listen(0);
await new Promise(r=>gh.on('listening',r));
const start=(port,env)=>{const p=spawn('node',[SERVER],{env:{...process.env,FIND:'0',PORT:String(port),GITHUB_API:'http://localhost:'+gh.address().port,...env},stdio:'pipe'});
  return new Promise(r=>p.stdout.on('data',d=>{if(/listening/.test(d))r(p)}))};
const srv=await start(7871,{GITHUB_TOKEN:'tok'}),off=await start(7872,{GITHUB_TOKEN:''});
const post=(port,body,raw)=>fetch(`http://localhost:${port}/learn`,{method:'POST',headers:{'content-type':'application/json'},body:raw?body:JSON.stringify(body)}).then(async r=>({status:r.status,j:await r.json().catch(()=>({}))}));
const lm=Buffer.alloc(6*50,7).toString('base64');
const P={v:1,app:'x',kind:'ok',code:'e:RD:sy-004.mp3',start:559.15,end:579.1,clipA:0,clipB:20,k:1,semis:0,level:'confirmed',lm,lmc:lm,way:'plain:0:1',from:0,device:'0123456789abcdef01',extra:'dropped'};
const h=await (await fetch('http://localhost:7871/health')).json(),h2=await (await fetch('http://localhost:7872/health')).json();
ok(h.learn===true&&h2.learn===false,'/health says whether learning is on');
const r1=await post(7871,P);
ok(r1.status===200&&refs.length===1&&refs[0].ref==='refs/heads/learned'&&refs[0].sha==='m1','saved; the "learned" branch made from the default branch');
const pt=puts[0]||{body:{}},saved=JSON.parse(Buffer.from(pt.body.content||'','base64').toString()||'{}');
ok(/\/contents\/learned\/inbox\/\d{4}-\d\d-\d\d\/\d+-\w+\.json$/.test(pt.url)&&pt.body.branch==='learned'&&pt.auth==='Bearer tok','to learned/inbox/DATE/… on the learned branch, with the token');
ok(!('extra' in saved)&&saved.lm===lm&&Object.keys(saved).length===16,'only the fields the nightly check reads are kept ('+Object.keys(saved).length+')');
ok((await post(7871,'{nope',true)).status===400,'not JSON: refused');
ok((await post(7871,{...P,k:5})).status===400&&(await post(7871,{...P,device:'x'})).status===400&&(await post(7871,{...P,kind:'maybe'})).status===400,'not well formed: refused');
ok((await post(7871,{...P,lm:'A'.repeat(250000)})).status===413,'too large: refused');
ok((await post(7872,P)).status===503,'no token: nothing saved');
let last=0;for(let i=0;i<31;i++)last=(await post(7871,{...P,device:'aaaaaaaaaaaaaaaaaa'})).status;
ok(last===429,'the 31st from one phone in a day: refused');
ok(puts.length===1+30,`saved ${puts.length} in all`);
srv.kill();off.kill();gh.close();
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
