// hard_copies.mjs, but the original's melody comes from the local source file (it is not in mf/ yet)
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
const ROOT='/home/user/tilawat-abdulbasit-adbusamad';globalThis.window=undefined;await import(path.join(ROOT,'js/engine/melody.js'));const M=globalThis.MELODY;
const man=JSON.parse(fs.readFileSync(path.join(ROOT,'mf/manifest.json')));
const list=JSON.parse(fs.readFileSync(process.argv[3]));const srcOf=Object.fromEntries(list.map(x=>[x.code,x.file]));
const cache={};const melSrc=c=>cache[c]||(cache[c]=(()=>{const d=spawnSync('ffmpeg',['-loglevel','error','-i',srcOf[c],'-vn','-ac','1','-ar','16000','-f','f32le','-'],{maxBuffer:1<<30});return M.f0(new Float32Array(d.stdout.buffer,d.stdout.byteOffset,d.stdout.length>>2))})());
const mel=c=>{const e=man.recs[c];return e?M.unpack(new Uint8Array(fs.readFileSync(path.join(ROOT,'mf/r',e[0].slice(0,2),e[0]+'.bin')))):null};
const out={};let nc=0,nw=0;
for(const l of fs.readFileSync(process.argv[2],'utf8').split('\n').filter(Boolean)){const r=JSON.parse(l),at=r.segments[0].at;
 for(const c of r.list||[]){if(c.code===r.code||!['confirmed','high','possible'].includes(c.level))continue;
  const a=melSrc(r.code),b=mel(c.code);if(!b){console.log('no mf',c.code);continue}
  const ca=c.clipA||0,cb=c.clipB!=null?c.clipB:20,k=r.segments[0].rate||1,q=a.subarray(Math.round((at+ca*k)*20),Math.round((at+cb*k)*20));
  if(c.start==null){console.log('NOSTART '+r.name+' '+c.code+' '+c.level);continue}const m=Object.assign({at:NaN},M.alignNear(q,b,c.start,10));const copy=(m.score>=0.8&&Math.abs(m.at-c.start)<=3)||(m.score>=0.7&&Math.abs(m.at-c.start)<=0.5);
  if(copy){(out[r.name+(r.hide?'#h':'')]??=[]).push(c.code);nc++}else nw++;
  console.log((copy?'COPY ':'WRONG')+' '+r.name+(r.hide?' (hidden)':'')+' '+r.code+' → '+c.code+' '+c.level+' melody '+m.score.toFixed(2)+' at '+m.at.toFixed(1)+' vs '+c.start.toFixed(1))}}
console.log('copies',nc,'not copies',nw);const o2={};for(const k in out){const n=k.replace('#h','');o2[n]=[...new Set([...(o2[n]||[]),...out[k]])]}fs.writeFileSync(process.argv[2].replace(/\.jsonl$/,'.copies.json'),JSON.stringify(o2));
