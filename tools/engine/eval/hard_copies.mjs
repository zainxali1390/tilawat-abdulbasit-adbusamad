// Settle the wrong cards of a hard-set run (hard_score.py): a card naming another recording is a COPY when the original's
// melody over the stretch the card covers (mf/) aligns in that recording at the card's start (score >= 0.8 within 3 s, or >= 0.7
// within 0.5 s: unrelated recordings give 0.3-0.5).
//   node hard_copies.mjs RUN.jsonl [...]      prints each wrong card and writes RUN.copies.json {clip name: [codes]}
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..','..');
globalThis.window=undefined;await import(path.join(ROOT,'js/engine/melody.js'));const M=globalThis.MELODY;
const man=JSON.parse(fs.readFileSync(path.join(ROOT,'mf/manifest.json')));
const mel=c=>{const e=man.recs[c];return e?M.unpack(new Uint8Array(fs.readFileSync(path.join(ROOT,'mf/r',e[0].slice(0,2),e[0]+'.bin')))):null};
for(const f of process.argv.slice(2)){const out={};
  for(const l of fs.readFileSync(f,'utf8').split('\n').filter(Boolean)){const r=JSON.parse(l),ok=new Set([r.code,...(r.copies||[])]),at=r.segments[0].at;
    for(const c of r.list||[]){if(ok.has(c.code)||!['confirmed','high','possible'].includes(c.level))continue;
      const a=mel(r.code),b=mel(c.code);if(!a||!b)continue;/* only the stretch of the clip the card covers (a copy may hold part of the passage); clip seconds = original seconds here */
      const ca=c.clipA||0,cb=c.clipB!=null?c.clipB:20,k=r.segments[0].rate||1,q=a.subarray(Math.round((at+ca*k)*20),Math.round((at+cb*k)*20));
      const s=c.start;const m=M.alignNear(q,b,s,10);const copy=(m.score>=0.8&&Math.abs(m.at-s)<=3)||(m.score>=0.7&&Math.abs(m.at-s)<=0.5);
      if(copy)(out[r.name]=out[r.name]||[]).push(c.code);
      console.log(r.name.padEnd(22),c.level.padEnd(9),c.code.slice(0,40).padEnd(40),'melody',(m.score||0).toFixed(2),'at',m.at&&m.at.toFixed(1),'card',s.toFixed(1),copy?'COPY':'not shown to be a copy')}}
  fs.writeFileSync(f.replace(/\.jsonl$/,'')+'.copies.json',JSON.stringify(out))}
