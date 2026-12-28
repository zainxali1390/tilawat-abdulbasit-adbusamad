/* ENGINE.votes: a weak sound vote counts only when the melody lands on the same second, speed and pitch change by itself.
   node tools/engine/eval/test_votes.mjs */
globalThis.window=undefined;
await import('../../../js/engine/melody.js');await import('../../../js/engine/pipeline.js');
const {MELODY:M,ENGINE:E}=globalThis;let bad=0;const ok=(n,v)=>{console.log(v?'PASS':'FAIL',n);if(!v)bad++};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const line=secs=>{const m=new Float32Array(secs*20);let a=0,b=0,n=0,i=0;for(let j=0;j<m.length;j++){if(i>=n){a=b;b=rnd()*12-6;n=6+Math.floor(rnd()*20);i=0}m[j]=50+a+(b-a)*i/n;i++}return m};
const A=line(300),B=line(300),K=1.1,SH=-2;   // the clip: 20 s of A from 100 s, played 10 % faster and 2 semitones higher
const q=Float32Array.from({length:400},(_,i)=>A[Math.round((100+i/20*K)*20)]-SH);
globalThis.ARCHIVE={melodyAround:async c=>c==='A'?A:B};
const man={recs:[['A',300],['B',300]]},v=(mode,f,...c)=>({mode,f,man,spf:1,blocks:[{c:c.map(([rec,off,s])=>({rec,off,s,sp:s}))}]});
const o=(x={})=>({ing:{dur:20},ex:new Set(),W:60,...x}),run=(votes,x)=>E.votes(votes,q,o(x));
let r=await run([v('r',1,[1,40,9]),v('pt',[2,1.1],[1,200,4],[0,100,3])]);
ok('the right vote (3 points) is found among stronger chance votes',r&&r.code==='A'&&Math.abs(r.at-100)<0.3&&Math.abs(r.k-1.1)<0.01&&Math.abs(r.shift+2)<0.3);
ok('the right recording at another second is not accepted',!await run([v('pt',[2,1.1],[0,130,6])]));
ok('the right place in a search for another speed is not accepted',!await run([v('p',2,[0,100,6])]));
ok('the right place in a search for another pitch is not accepted',!await run([v('t',1/1.1,[0,100,6])]));
ok('a hidden recording is never named',!await run([v('pt',[2,1.1],[0,100,3])],{ex:new Set(['A'])}));
ok('a clip under 12 s is left out',!await run([v('pt',[2,1.1],[0,100,3])],{ing:{dur:8}}));
ok('fewer than 3 points is no vote',!await run([v('pt',[2,1.1],[0,100,2])]));
/* js/finder.js finderContradicts (v224): a weak card whose sound points and melody exclude each other */
{const {readFileSync}=await import('node:fs'),m=readFileSync(new URL('../../../js/finder.js',import.meta.url),'utf8').match(/const finderContradicts=(.*);\n/),f=new Function('return '+m[1])(),P='possible';
 ok('al-Qasas shown as Al Imran: dropped',f({level:P,k:1.27,shift:-3.7},{level:P,s:6}));
 ok('weak cards whose evidence agrees stay',!f({level:P,k:1.045,shift:0},{level:P,s:6})&&!f({level:P,k:1.15,shift:-2.4},{level:P,s:6,edit:'r:0.87'}));
 ok('sure cards, and cards from the melody alone, stay',!f({level:'high',k:1.27,shift:-3.7},{level:P,s:6})&&!f({level:P,k:1.27,shift:-3.7},{level:'confirmed',s:20})&&!f({level:P,k:1.27,shift:-3.7},undefined))}
console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
