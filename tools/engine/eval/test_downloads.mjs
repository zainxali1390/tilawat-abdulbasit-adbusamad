// The finder's downloads (js/finder.js FINDER_NET, finderShardBytes, finderShard) against a pretended site with GitHub's limit:
// paced, a refusal waited out, a part taken from its bundle, and the close check's pieces fetched without a turn.   node test_downloads.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const src=fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../js/finder.js'),'utf8');
const code=src.slice(src.indexOf('const FINDER_EMPTY='),src.indexOf("/* the parts just downloaded are saved"))+src.slice(src.indexOf('const finderParse='),src.indexOf('/* a few parts that still'));
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
let asked=[],refuse=()=>false;const buf=()=>{const b=new ArrayBuffer(32);return b};
globalThis.location={href:'http://x/'};
globalThis.fetch=async u=>{asked.push([performance.now(),u]);const r=refuse(u);await new Promise(z=>setTimeout(z,3));return r?{status:r,ok:false}:{status:200,ok:true,arrayBuffer:async()=>buf()}};
const make=()=>new Function('window','FINDER','hex2','finderSave','flPart','flWait','flUnwait',code+';return {FINDER_NET,finderSpent,finderShard,finderShardBytes}');
const mk=(o={})=>make()({AbortController},{base:'fp/',build:'b',shards:new Map(),cache:null},n=>n.toString(16).padStart(2,'0'),()=>{},o.part||(async()=>null),o.wait||(()=>new Promise(()=>{})),()=>{});
{const f=mk();asked=[];const b=await f.finderShardBytes('https://other/12/3.bin');ok(b.byteLength===32&&asked.length===1&&f.FINDER_NET.tokens===1500,'a piece for the close check comes without a turn');
 let n=0;refuse=()=>n++<1?429:0;const c=await f.finderShardBytes('https://other/12/4.bin');ok(c.byteLength===32&&f.FINDER_NET.until===0,'the other site\'s refusal is tried again and does not hold up the index parts');refuse=()=>false}
{const f=mk();asked=[];const t=performance.now();const ps=[];for(let s=0;s<1590;s++)ps.push(f.finderShard(s));await Promise.all(ps);const sec=(performance.now()-t)/1000;
 ok(asked.length===1590&&sec>1.2&&sec<6,'1,590 parts: 1,500 at once, the rest at 45 a second ('+sec.toFixed(1)+' s)');ok(f.FINDER_NET.live===0,'every turn is given back')}
{const f=mk();asked=[];let first=1;refuse=()=>{if(first){first=0;return 429}return 0};const t=performance.now();await Promise.all([1,2,3].map(s=>f.finderShard(s)));const late=asked.filter(a=>a[0]-t>500);
 ok(late.length===1&&late[0][0]-t>=4900,'refused: asked for again only after 5 s');ok(f.FINDER_NET.live===0,'every turn is given back after a refusal');refuse=()=>false}
{let give;const f=mk({wait:s=>new Promise(r=>{if(s===7)give=r})});f.FINDER_NET.tokens=0;f.FINDER_NET.last=performance.now();f.FINDER_NET.until=performance.now()+400;f.FINDER_NET.last=f.FINDER_NET.until;asked=[];
 const p=f.finderShard(7);await new Promise(z=>setTimeout(z,30));give(buf());const r=await p;ok(r&&r.start&&asked.length===0,'a part whose bundle came first is taken from it, without a request');await new Promise(z=>setTimeout(z,20));ok(f.FINDER_NET.live===0,'and its turn is given back')}
{const f=mk({part:async s=>s===9?buf():null});asked=[];await f.finderShard(9);ok(asked.length===0,'a part saved on the phone is not asked for')}
{const f=mk();const t0=f.FINDER_NET.tokens;f.finderSpent();ok(f.FINDER_NET.tokens===t0-1,'a melody part or a bundle counts in the same limit')}
/* the bundles (js/finder-local.js flWait): a part asked for while its bundle is being saved is taken from it */
{const l=fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../js/finder-local.js'),'utf8'),a=l.indexOf('const FL_WAIT='),L=new Function(l.slice(a,l.indexOf('let flRun=null'))+';return {FL_WAIT,FL_HOLD,flWait}')();
 L.FL_HOLD.set(2,s=>'part '+(s&255));ok(await L.flWait(2*256+5)==='part 5'&&!L.FL_WAIT.size,'a part whose bundle is being saved is taken from it at once');
 let got=null;L.flWait(3*256+1).then(v=>got=v);L.FL_WAIT.get(3).get(769)('late');await 0;await 0;ok(got==='late','a part whose bundle is under way waits for it');
 ok(/FL_HOLD\.set\(x,piece\);if\(w\)/.test(l)&&l.indexOf('FLOCAL.pk.x.add(x)')<l.indexOf('FL_HOLD.delete(x)'),'a bundle is let go only after it is known to be saved')}
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
