/* ENGINE.stretches / chain: a long clip with cuts, compared piece by piece. node tools/engine/eval/test_stretches.mjs */
globalThis.window=undefined;for(const f of ['melody','candidates','match','pipeline'])await import(`../../../js/engine/${f}.js`);
const {MELODY:M,ENGINE:E}=globalThis;let bad=0,seed=5;const ok=(n,v)=>{console.log(v?'PASS':'FAIL',n);if(!v)bad++},rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const line=secs=>{const m=new Float32Array(secs*20);let a=0,b=0,n=0,i=0;for(let j=0;j<m.length;j++){if(i>=n){a=b;b=rnd()*10-5;n=6+Math.floor(rnd()*20);i=0}m[j]=52+a+(b-a)*i/n;i++}return m};
const A=line(500),B=line(500),q=[];let t=100,cut=118;while(q.length<100*20){q.push(A[Math.round(t*20)]+1.2);t+=1.07/20;if(t>cut){t+=2;cut=t+18}}   // 7 % faster, 1.2 semitones up, 2 s cut out every 18 s
const rec={A,B};globalThis.ARCHIVE={melodyAround:async c=>rec[c],verses:async()=>null};const man={recs:[['A',500],['B',500]]};
const blob={};E._clip={blob,ing:{dur:100},q:Float32Array.from(q)};const v=(...c)=>[{mode:'r',f:1/1.07,man,spf:1,blocks:[{c:c.map(([rec,off,s])=>({rec,off,s,sp:3}))}]}];
const r=await E.stretches({blob,votes:v([1,100,6],[0,100,4]),ex:new Set()});
ok('the cut clip is found at the right second, speed and key',r&&r.code==='A'&&r.high&&Math.abs(r.start-1.07*r.clipA-100)<3&&Math.abs(r.k-1.07)<0.01&&Math.abs(r.shift+1.2)<0.2);
ok('another recording alone gives nothing',!await E.stretches({blob,votes:v([1,100,6]),ex:new Set()}));
ok('hidden, it is never named',!await E.stretches({blob,votes:v([0,100,6]),ex:new Set(['A'])}));
const p=(c,t,k=1,sh=0,s=0.8)=>({c,t,k,sh,s});
ok('pieces at one speed and key, in order',E.chain([p(0,10),p(15,27),p(30,43)]).length===3);
ok('a piece going backwards is left out',E.chain([p(0,10),p(15,5),p(30,43)]).length===2);
ok('another speed or key is left out',E.chain([p(0,10),p(15,27,1.1),p(30,43,1,2)]).length===1);
ok('a jump of over a minute is not one passage',E.chain([p(0,10),p(15,200)]).length===1);
ok('overlapping pieces count once',E.apart([p(0,0),p(6,6),p(12,12),p(18,18),p(24,24)],12)===3);
E._clip={blob,ing:{dur:40},q:Float32Array.from(q.slice(0,800))};ok('a short clip is left to the other checks',!await E.stretches({blob,votes:v([0,100,6]),ex:new Set()}));
console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
