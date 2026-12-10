// The nightly check of what people confirmed in Find a recitation (js/learn.js → the finder server's POST /learn).
// Nothing a phone sends is trusted: each submission is checked again here, against the main recording index, and only
// what passes is added to the finder's shared memory (fp/learned/all.json). The main index (fp/s/…) is never changed.
//
//   node tools/learn/verify.mjs --inbox DIR --index fp/ (a folder or the live site's fp/ address) --out fp/learned/all.json
//        [--review learned/review.json] [--pending learned/pending.json] [--date 2026-12-10]
//
// A submission marked ✓ ("ok") is added when ALL of these hold:
//   1. it is well formed (the same rules as the server) and names a recording that is in the index;
//   2. the re-check passes: its corrected sound points (the clip with its pitch, speed or echo undone, "lmc") vote in
//      the main index for the named recording (or a copy of it) at the named place (within 1.5 s), with at least 6
//      moments (the finder's own bar for a confirmed match), and no other recording gets more;
//   3. the app's own result was "confirmed", or 2 or more different phones sent the same audio with the same answer;
//   4. its phone has not had more than 20 submissions added in this run (a limit per phone).
// A submission marked ✗ ("bad") is never added: it goes to the review list for a person to read.
// Every submission is answered in the result (accepted, waiting for a second phone, or why it was turned down).
import fs from 'fs';import path from 'path';import crypto from 'crypto';

const RULES={minVotes:6,placeTol:1.5,perDevice:20,sameMin:15,sameFrac:0.5,startTol:2};
const SPF=256/8000;

/* the same rules as the server (server/server.js learnCheck) */
export function wellFormed(p){
  const num=(x,a,b)=>typeof x==='number'&&isFinite(x)&&x>=a&&x<=b,b64=(x,n)=>typeof x==='string'&&x.length<=n&&/^[A-Za-z0-9+/]*={0,2}$/.test(x);
  return !!p&&p.v===1&&['ok','bad'].includes(p.kind)&&typeof p.code==='string'&&p.code.length>=3&&p.code.length<=300&&
    num(p.start,0,36000)&&num(p.end,0,36000)&&p.end>=p.start&&num(p.clipA,0,3600)&&num(p.clipB,0,3600)&&num(p.k,0.5,2)&&num(p.semis,-24,24)&&
    ['confirmed','high','possible'].includes(p.level)&&b64(p.lm,60000)&&p.lm.length>0&&b64(p.lmc||'',60000)&&
    (p.way===undefined||p.way===''||/^[a-z]+:-?[\d.]+:[\d.]+$/.test(p.way))&&(p.from===undefined||num(p.from,0,3600))&&
    typeof p.device==='string'&&/^[0-9a-f]{18}$/.test(p.device)&&(p.app===undefined||(typeof p.app==='string'&&p.app.length<=40));
}
export function unpack(s){const u=Buffer.from(s||'','base64'),out=[];for(let o=0;o+6<=u.length;o+=6)out.push([u.readUInt32LE(o),u.readUInt16LE(o+4)]);return out}

/* the main index, read like js/finder.js does (a local folder, or the site's address) */
export function openIndex(base){
  const shards=new Map();let man=null;
  const read=async rel=>{if(/^https?:/.test(base)){const r=await fetch(base.replace(/\/?$/,'/')+rel);if(r.status===404)return null;if(!r.ok)throw new Error('http '+r.status+' '+rel);return Buffer.from(await r.arrayBuffer())}
    const f=path.join(base,rel);return fs.existsSync(f)?fs.readFileSync(f):null};
  const hex2=n=>(n<16?'0':'')+n.toString(16);
  return {
    async manifest(){if(!man)man=JSON.parse((await read('manifest.json')).toString());return man},
    async shard(s){if(!shards.has(s)){const b=await read('s/'+hex2(s>>8)+'/'+hex2(s&255)+'.bin');let start=new Uint32Array(17),buf=b||Buffer.alloc(32);let o=32;for(let i=0;i<16;i++){start[i]=o;o+=4*buf.readUInt16LE(i*2)}start[16]=o;shards.set(s,{buf,start})}return shards.get(s)}
  };
}
/* js/finder.js finderVote, unchanged in what it counts */
export async function vote(idx,lms){
  const man=await idx.manifest(),tunit=man.tunit||1;
  for(const s of new Set(lms.map(([h])=>h>>4)))await idx.shard(s);
  const cells=new Map(),add=(key,tq)=>{let s=cells.get(key);if(!s)cells.set(key,s=new Set());s.add(tq)};
  for(const [h,tq] of lms){const sh=await idx.shard(h>>4),lo=h&15,a=sh.start[lo],b=sh.start[lo+1];if(b-a>4*600)continue;
    for(let o=a;o<b;o+=4){const e=sh.buf.readUInt32LE(o),rec=e>>>18,tr=(e&262143)*tunit,key=rec*2097152+(tr-tq+1048576);add(key-1,tq);add(key,tq);add(key+1,tq);if(tunit>1)add(key+2,tq)}}
  const best=new Map();
  for(const [key,ts] of cells){if(ts.size<3)continue;const rec=Math.floor(key/2097152),o=best.get(rec);if(o&&o.s>=ts.size)continue;best.set(rec,{rec,off:key%2097152-1048576,s:ts.size})}
  return [...best.values()].sort((x,y)=>y.s-x.s);
}
/* the re-check: {pass, votes, other, why} */
export async function recheck(idx,p,copies){
  const man=await idx.manifest(),ri=man.recs.findIndex(r=>r[0]===p.code);
  if(ri<0)return {pass:false,why:'recording not in the index'};
  const lms=unpack(p.lmc);if(lms.length<20)return {pass:false,why:'no corrected sound points'};
  const own=new Set([ri,...(copies[p.code]||[]).map(c=>man.recs.findIndex(r=>r[0]===c)).filter(i=>i>=0)]);
  const t0=p.start-((p.clipA||0)-(p.from||0))*(p.k||1);
  const c=await vote(idx,lms),me=c.filter(x=>own.has(x.rec)&&Math.abs(x.off*SPF-t0)<=RULES.placeTol).sort((a,b)=>b.s-a.s)[0];
  const other=c.filter(x=>!own.has(x.rec))[0];
  const votes=me?me.s:0,ov=other?other.s:0;
  if(votes<RULES.minVotes)return {pass:false,votes,other:ov,why:`only ${votes} moments agree with the recording there (6 needed)`};
  if(ov>votes)return {pass:false,votes,other:ov,why:`another recording gets more (${ov} against ${votes})`};
  return {pass:true,votes,other:ov};
}
/* the same audio (js/learn.js learnAlign): moments agreeing at one shift, against the moments the two share */
export function sameAudio(a,b){
  const m=new Map();let n=0;for(const [h,t] of a){let x=m.get(h);if(!x)m.set(h,x=[]);x.push(t);if(t>n)n=t}
  const cells=new Map();for(const [h,tq] of b){const x=m.get(h);if(!x||x.length>40)continue;for(const t of x){const d=t-tq;let s=cells.get(d);if(!s)cells.set(d,s=new Set());s.add(tq)}}
  let best=null;for(const [d,s0] of cells){const u=new Set(s0);for(const k of [d-1,d+1]){const o=cells.get(k);if(o)for(const t of o)u.add(t)}if(!best||u.size>best.s)best={d,s:u.size}}
  if(!best)return false;let tmax=0;for(const l of b)if(l[1]>tmax)tmax=l[1];
  const lo=Math.max(0,-best.d),hi=Math.min(tmax,n-best.d),nq=new Set(b.filter(([,t])=>t>=lo&&t<=hi).map(l=>l[1])).size,ne=new Set(a.filter(([,t])=>t-best.d>=lo&&t-best.d<=hi).map(l=>l[1])).size;
  return best.s>=RULES.sameMin&&best.s>=RULES.sameFrac*Math.min(nq,ne);
}
const devId=d=>crypto.createHash('sha256').update('abq-learn|'+d).digest('hex').slice(0,10);
const same=(x,p)=>x.code===p.code&&Math.abs(x.start-p.start)<=RULES.startTol&&sameAudio(unpack(x.lm),unpack(p.lm));

export async function run({inbox,index,out,review,pending,date,copies={}}){
  const idx=openIndex(index),read=(f,d)=>{try{return JSON.parse(fs.readFileSync(f))}catch(e){return d}};
  const mem=read(out,{v:1,entries:[]}),rev=review?read(review,{v:1,items:[]}):null,pend=pending?read(pending,{v:1,items:[]}):{v:1,items:[]};
  const files=fs.existsSync(inbox)?fs.readdirSync(inbox,{recursive:true}).filter(f=>String(f).endsWith('.json')).sort():[];
  const per=new Map(),report=[];
  for(const f of files){
    let p;try{p=JSON.parse(fs.readFileSync(path.join(inbox,String(f))))}catch(e){report.push({f,result:'unreadable'});continue}
    if(!wellFormed(p)){report.push({f,result:'turned down',why:'not well formed'});continue}
    const dev=devId(p.device);
    if(p.kind==='bad'){if(rev)rev.items.push({at:date,code:p.code,start:p.start,end:p.end,level:p.level,k:p.k,semis:p.semis,device:dev,app:p.app||'',file:String(f)});report.push({f,result:'review'});continue}
    if((per.get(dev)||0)>=RULES.perDevice){report.push({f,result:'turned down',why:'too many from one phone'});continue}
    const rc=await recheck(idx,p,copies);
    if(!rc.pass){report.push({f,result:'turned down',why:rc.why});continue}
    const known=mem.entries.find(x=>same(x,p));
    if(known){if(!known.devices.includes(dev))known.devices.push(dev);per.set(dev,(per.get(dev)||0)+1);report.push({f,result:'accepted (already known; phones '+known.devices.length+')'});continue}
    let ok=p.level==='confirmed';
    if(!ok){
      /* waiting for a second phone: the same audio with the same answer from a different phone */
      const w=pend.items.find(x=>same(x,p)&&x.device!==dev);
      if(w){ok=true;pend.items=pend.items.filter(x=>x!==w)}
      else{if(!pend.items.some(x=>same(x,p)&&x.device===dev))pend.items.push({code:p.code,start:p.start,end:p.end,clipA:p.clipA,clipB:p.clipB,k:p.k,semis:p.semis,level:p.level,lm:p.lm,device:dev,at:date});
        report.push({f,result:'waiting for a second phone'});continue}
    }
    mem.entries.push({id:crypto.createHash('sha256').update(p.lm).digest('hex').slice(0,12),code:p.code,start:p.start,end:p.end,clipA:p.clipA,clipB:p.clipB,k:p.k,semis:p.semis,
      level:p.level==='confirmed'?'confirmed':'high',lm:p.lm,devices:[dev],votes:rc.votes,added:date});
    per.set(dev,(per.get(dev)||0)+1);report.push({f,result:'accepted',votes:rc.votes});
  }
  /* recordings no longer in the index are dropped from the shared memory */
  const man=await idx.manifest(),codes=new Set(man.recs.map(r=>r[0]));mem.entries=mem.entries.filter(e=>codes.has(e.code));
  mem.v=1;mem.built=date;
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(mem));
  if(rev){fs.mkdirSync(path.dirname(review),{recursive:true});fs.writeFileSync(review,JSON.stringify(rev,null,1))}
  if(pending){fs.mkdirSync(path.dirname(pending),{recursive:true});fs.writeFileSync(pending,JSON.stringify(pend))}
  return report;
}

if(import.meta.url===`file://${process.argv[1]}`){
  const a=process.argv.slice(2),o=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:undefined};
  /* --copies: the library's groups of the same recording uploaded more than once (tools/engine/eval/copy-groups.json) */
  let copies={};const cf=o('--copies');if(cf&&fs.existsSync(cf)){const j=JSON.parse(fs.readFileSync(cf));
    if(Array.isArray(j.groups))for(const g of j.groups)for(const c of g)copies[c]=g.filter(x=>x!==c);else copies=j}
  const rep=await run({inbox:o('--inbox'),index:o('--index')||'fp/',out:o('--out')||'fp/learned/all.json',review:o('--review'),pending:o('--pending'),date:o('--date')||new Date().toISOString().slice(0,10),copies});
  for(const r of rep)console.log(r.result.padEnd(28),r.f,r.why||'',r.votes!=null?'('+r.votes+' moments)':'');
  console.log(rep.length,'submissions;',rep.filter(r=>r.result.startsWith('accepted')).length,'accepted');
}
