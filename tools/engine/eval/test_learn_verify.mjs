// The nightly check (tools/learn/verify.mjs) on real submissions made by the app, and on forged ones.
//   node test_learn_verify.mjs CLIP EDITED            (the app served at :8765; the index read from ./fp)
//   CLIP: a clip the finder confirms; EDITED: a clip with its pitch and speed changed that the finder confirms.
// Checks: a true confirmed submission is accepted, also an edited one (its corrected points match the original); the
// same audio from a second phone is counted, not added twice; forged ones are turned down (another recording named,
// the right recording at a wrong place, the corrected points left out, not well formed); a "high" answer waits for a
// second phone and is accepted with it; ✗ goes to the review list only; fp/learned/all.json has no audio.
import {createRequire} from 'module';import fs from 'fs';import os from 'os';import path from 'path';
import {run,wellFormed} from '../../learn/verify.mjs';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const [CLIP,EDITED]=process.argv.slice(2);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const b=await chromium.launch();const ctx=await b.newContext({serviceWorkers:'block'});await ctx.route(/archive\.org|googleapis|gstatic|mp3quran|jsdelivr/,r=>r.abort());
const p=await ctx.newPage();await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';S.fVerses=false;save()});
await p.goto('http://localhost:8765/#finder');await p.waitForTimeout(1500);
async function payload(f){
  await p.evaluate(()=>{try{localStorage.removeItem('abq-fcache')}catch(e){};document.querySelector('#fResults').innerHTML='';window.__s=false;if(!window.__w){const run=finderRun;finderRun=async(...a)=>{window.__s=true;return run(...a)};window.__w=true}});
  await p.setInputFiles('#fFile',f);await p.waitForFunction(()=>window.__s||FINDER.busy);await p.waitForFunction(()=>!FINDER.busy&&document.querySelector('#fResults').innerHTML.length>0,null,{timeout:300000});
  return p.evaluate(async()=>{const r=finderLast[0];if(!r)return null;const x=FINDER.lastX.x;
    const lms=LEARN.points(x).filter(([,t])=>t>=Math.max(0,r.clipA-2)/0.032&&t<=(r.clipB+2)/0.032);const e=LEARN.entry(r,lms,'ok');e.cor=await LEARN.corrected(x,r);return LEARN.payload(e)});
}
const A=await payload(CLIP),E=await payload(EDITED);await b.close();
ok(A&&A.lmc&&A.level==='confirmed',`clip: ${A&&A.level} ${A&&A.code} @${A&&A.start}, corrected by ${A&&A.way}`);
ok(E&&E.lmc&&E.level==='confirmed'&&/^(shift|echo)/.test(E.way),`edited clip: ${E&&E.level} ${E&&E.code}, k ${E&&E.k.toFixed(3)}, pitch ${E&&E.semis}, corrected by ${E&&E.way}`);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lv-')),inbox=path.join(dir,'inbox');fs.mkdirSync(inbox);
const dev2='0123456789abcdef01',dev3='fedcba9876543210ff';
const put=(n,o)=>fs.writeFileSync(path.join(inbox,n+'.json'),JSON.stringify(o));
const man=JSON.parse(fs.readFileSync('fp/manifest.json')),otherCode=man.recs.find(r=>r[0]!==A.code&&r[1]>2000)[0];
put('01-true',A);put('02-edited',E);put('03-second-phone',{...A,device:dev2});
put('04-forged-code',{...A,code:otherCode,device:dev3});put('05-forged-place',{...A,start:A.start+60,end:A.end+60,device:dev3});
put('06-no-corrected',{...A,lmc:'',device:dev3});put('07-malformed',{...A,k:'fast'});
put('08-bad',{...A,kind:'bad',device:dev3});
put('09-high-one',{...E,level:'high',device:dev3,start:E.start});
const rep=await run({inbox,index:'fp/',out:path.join(dir,'all.json'),review:path.join(dir,'review.json'),pending:path.join(dir,'pending.json'),date:'test'});
const R=Object.fromEntries(rep.map(r=>[String(r.f).replace('.json',''),r]));
for(const r of rep)console.log('     ',String(r.f).padEnd(22),r.result,r.why||'',r.votes!=null?r.votes+' moments':'');
ok(R['01-true'].result==='accepted','a true confirmed submission is accepted');
ok(R['02-edited'].result==='accepted','an edited one is accepted (its corrected points match the original)');
ok(/already known; phones 2/.test(R['03-second-phone'].result),'the same audio from a second phone is counted, not added twice');
ok(R['04-forged-code'].result==='turned down','another recording named: turned down ('+R['04-forged-code'].why+')');
ok(R['05-forged-place'].result==='turned down','a wrong place (60 s off): turned down ('+R['05-forged-place'].why+')');
ok(R['06-no-corrected'].result==='turned down','no corrected points: turned down');
ok(R['07-malformed'].result==='turned down'&&!wellFormed({...A,k:'fast'})&&wellFormed(A),'not well formed: turned down');
ok(R['08-bad'].result==='review','✗ goes to the review list');
ok(/already known/.test(R['09-high-one'].result),'a "high" answer for audio already accepted: counted');
/* a "high" answer waits for a second phone */
const inbox2=path.join(dir,'inbox2');fs.mkdirSync(inbox2);
fs.writeFileSync(path.join(inbox2,'a.json'),JSON.stringify({...E,level:'high',device:dev2}));
const out2=path.join(dir,'all2.json'),pend2=path.join(dir,'pending2.json');
const r1=await run({inbox:inbox2,index:'fp/',out:out2,pending:pend2,date:'n1'});
ok(r1[0].result==='waiting for a second phone','a "high" answer from one phone waits');
fs.rmSync(inbox2,{recursive:true});fs.mkdirSync(inbox2);fs.writeFileSync(path.join(inbox2,'b.json'),JSON.stringify({...E,level:'high',device:dev3}));
const r2=await run({inbox:inbox2,index:'fp/',out:out2,pending:pend2,date:'n2'});
const m2=JSON.parse(fs.readFileSync(out2));
ok(r2[0].result==='accepted'&&m2.entries.length===1&&m2.entries[0].level==='high','… and is accepted at "high" when a second phone agrees');
const mem=JSON.parse(fs.readFileSync(path.join(dir,'all.json'))),rv=JSON.parse(fs.readFileSync(path.join(dir,'review.json')));
ok(mem.entries.length===2&&mem.entries.every(e=>Object.keys(e).sort().join()==='added,clipA,clipB,code,devices,end,id,k,level,lm,semis,start,votes'),`shared memory: ${mem.entries.length} entries, only numbers, codes and sound points`);
ok(rv.items.length===1&&!('lm' in rv.items[0]),'review list: 1 item, readable, no sound points');
fs.rmSync(dir,{recursive:true,force:true});
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
