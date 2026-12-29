// v230: the paced downloads (FINDER_NET), and the answer from three independent signs (finderSure).   node test_sure.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const src=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../../../js/finder.js'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const cut=(a,b)=>{const i=src.indexOf(a);if(i<0)throw new Error('missing '+a);return src.slice(i,src.indexOf(b,i))};
/* pacing, on a clock of its own */
{ let now=0;const timers=[];const N=new Function('performance','setTimeout',cut('const FINDER_NET=','async function finderShardBytes')+'return {FINDER_NET,finderTurn,finderTurnEnd,finderRefused,finderAnswered};')({now:()=>now},(f,ms)=>{timers.push([now+ms,f]);return 1});
  const at=[];for(let i=0;i<6000;i++)N.finderTurn().then(()=>{at.push(now);N.finderTurnEnd()});
  const run=async to=>{while(now<to){for(let k=0;k<200;k++)await null;timers.sort((a,b)=>a[0]-b[0]);if(timers.length&&timers[0][0]<=to){const [t,f]=timers.shift();now=Math.max(now,t);f()}else now=to}for(let k=0;k<200;k++)await null};
  await run(60000);const worst=w=>{let m=0,j=0;for(let i=0;i<at.length;i++){while(at[i]-at[j]>w)j++;m=Math.max(m,i-j+1)}return m};
  ok(at.length>4000&&worst(60000)<4700&&worst(10000)<2700,`6,000 parts asked for: ${at.length} in the first minute, at most ${worst(10000)} in 10 s (the site refuses from about 5,000 and 3,000)`);
const n=at.length;N.finderRefused();await run(65900);const m=at.length;await run(66100);const p=at.length;N.FINDER_NET.until=now;N.finderAnswered();await run(80000);ok(m===n&&at.length>p+100,'a refusal stops every download for 6 s; answered again, they go on'); }
/* three signs: verse, melody, sound */
{ const mk=ex=>new Function('finderExact',cut('const FINDER_SURE=','/* the search that undoes')+cut('function finderEditOf','const FINDER_WHOLE')+'return finderSure;')(async()=>ex);
  const L=o=>({code:'a',mel:0.84,k:0.977,shift:0.5,vexact:true,verse:'none',clipA:0,clipB:28.8,start:2028,...o}),P=[{level:'confirmed'}],go=(log,ex=1.027,pl=P,parts=[],dur=30)=>mk(ex)(null,dur,{lineLog:log,parts},pl,{});
  const r=await go([L(),L({code:'b',mel:0.48})]);ok(r&&r.code==='a'&&r.high&&r.start===2028,'verse, melody and sound at one second: High');
  ok(!await go([L()],null),'no sound points there: no answer');
  ok(!await go([L({mel:0.74})]),'melody under 0.75: no answer');
  ok(!await go([L(),L({code:'b',mel:0.72})]),'another recording within 0.15: no answer');
  ok(await go([L(),L({code:'b',mel:0.83})],1.027,P,[{code:'a',copies:[{code:'b'}]}]),'a known copy of the same recording is not a rival');
  ok(!await go([L({vexact:false})])&&!await go([L({verse:'contradict'})]),'other ayat recited there: no answer');
  ok(!await go([L()],1.027,[{level:'possible'}]),'ayat not heard clearly: no answer');
  ok(!await go([L({clipB:14})])&&!await go([L()],1.027,P,[],50),'under 15 s or under 80 % of the clip: no answer'); }
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
