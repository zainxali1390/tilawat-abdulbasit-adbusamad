/* MELODY.match against a plain, slow version of the same calculation (no FFT, no shortcuts): the same place, speed, key
   and score. node tools/engine/eval/test_melody_fast.mjs [old melody.js to compare with as well] */
import fs from 'node:fs';import {fileURLToPath} from 'node:url';
globalThis.window=undefined;const load=f=>{const g={};new Function('window','globalThis',fs.readFileSync(f,'utf8'))(g,g);return g.MELODY};
const M=load(fileURLToPath(new URL('../../../js/engine/melody.js',import.meta.url))),old=process.argv[2]&&load(process.argv[2]);
let seed=11,bad=0;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,ok=(n,v)=>{console.log(v?'PASS':'FAIL',n);if(!v)bad++};
const line=n=>{const m=new Float32Array(n);let a=0,b=0,l=0,i=0,gap=0;for(let j=0;j<n;j++){if(i>=l){a=b;b=rnd()*10-5;l=5+rnd()*25;i=0;gap=rnd()<0.15}m[j]=gap?NaN:Math.round((52+a+(b-a)*i/l)*4)/4;i++}return m};
const at=(ref,s,k,sh,L)=>Float32Array.from({length:L},(_,i)=>(ref[Math.round(s+i*k)]??NaN)-sh+(rnd()<0.1?rnd()*3:0));
/* slow: correlation by direct sums */
const slow=(q,ref)=>{const R=M.shape(ref).h,out=[];const n=ref.length;let best={score:-1};
  for(const k of M.TEMPI){const L0=Math.max(4,Math.round(q.length*k)),qs=new Float32Array(L0);for(let i=0;i<L0;i++){const p=i/k,a=Math.floor(p),w=p-a,x0=q[Math.min(q.length-1,a)],x1=q[Math.min(q.length-1,a+1)];qs[i]=isNaN(x0)||isNaN(x1)?(w<0.5?x0:x1):x0*(1-w)+x1*w}
    const Q=M.shape(qs);let v=0;for(const x of Q.v)v+=x;if(L0>=n||v<0.25*L0)continue;let qq=0;for(const x of Q.h)qq+=x*x;const c=[];
    for(let o=0;o+L0<=n;o++){let s=0,e=0;for(let i=0;i<L0;i++){s+=R[o+i]*Q.h[i];e+=R[o+i]*R[o+i]}c.push([s/(Math.sqrt(Math.max(1e-9,e))*(Math.sqrt(qq)||1)),o])}
    c.sort((a,b)=>b[0]-a[0]);for(const [,o] of c.slice(0,5)){const d=[];for(let i=0;i<L0;i++){const x=ref[o+i]-qs[i];if(!isNaN(x))d.push(x)}if(d.length<0.3*L0)continue;d.sort((a,b)=>a-b);const sh=d[d.length>>1];let er=0;for(const y of d){let x=y-sh;while(x>6)x-=12;while(x<-6)x+=12;er+=Math.min(Math.abs(x),2)}er/=d.length;const s=(1-er/2)*Math.min(1,d.length/(0.5*L0));if(s>best.score)best={score:s,k,frame:o,shift:sh}}}
  return best};
const eq=(a,b)=>Math.abs(a.score-b.score)<1e-9&&(a.score<0||(a.frame===b.frame&&a.k===b.k&&a.shift===b.shift));
let n=0;for(let i=0;i<8;i++){const ref=line(900+i*70),q=i%3?at(ref,100+i*30,0.85+i*0.05,i-3,200+i*10):line(220);if(eq(M.match(q,ref,{refine:false}),slow(q,ref)))n++}ok('same as the direct calculation ('+n+'/8)',n===8);
{const buf=line(1500),a=M.match(at(buf,300,1,0,200),buf.subarray(0,900));buf.set(line(1500));const q=at(buf,400,1,0,200),b=M.match(q,buf.subarray(0,900)),c=M.match(q,buf.slice(0,900));ok('memory filled with new melody is noticed',a.score>0&&eq(b,c)&&Math.abs(b.at-20)<0.2)}
ok('too short a recording gives no place',M.match(line(200),line(150)).score===-1);
if(old){let s=0,t1=0,t2=0;const N=40;for(let i=0;i<N;i++){const ref=line(3000+Math.floor(rnd()*6000)),q=i%2?at(ref,500,0.9+rnd()*0.2,2,400+Math.floor(rnd()*400)):line(500);let t=performance.now();const a=M.match(q,ref);t1+=performance.now()-t;t=performance.now();const b=old.match(q,ref);t2+=performance.now()-t;if(eq(a,b))s++;else console.log(a,b)}
  ok(`same as the earlier version (${s}/${N}); ${Math.round(t2/N)} -> ${Math.round(t1/N)} ms`,s===N)}
console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
