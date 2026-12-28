// The remembered clips (data/found-clips.json, js/learn.js learnShared): each entry readable, its recording in the index, and the list
// not hidden by the function of the same name (until v227 LEARN.shared was both, and the first lookup of every visit threw).   node test_found.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..')+'/',src=fs.readFileSync(R+'js/learn.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const E=JSON.parse(fs.readFileSync(R+'data/found-clips.json','utf8')).entries,recs=new Set(JSON.parse(fs.readFileSync(R+'fp/manifest.json','utf8')).recs.map(r=>r[0]));
const pick=n=>{const i=src.search(new RegExp('(async )?function '+n+'\\('));return src.slice(i,src.indexOf('\n}',i)+2)};
const one=n=>{const i=src.indexOf('function '+n+'(');return src.slice(i,src.indexOf('\n',src.indexOf('return',i)))};
const L=new Function('fetch','FINDER',`const LEARN={};${one('learnUnpack')}\n${pick('learnAlign')}\n${pick('learnShared')}\nLEARN.shared=learnShared;return {LEARN,learnShared,learnUnpack,learnAlign}`)(async u=>u.startsWith('data/')?{ok:true,json:async()=>({entries:E})}:{ok:false},{base:'fp/'});
const l=await L.learnShared();ok(Array.isArray(l)&&l.length===E.length&&l.every(e=>e.shared&&e.checked),'the list is read, though LEARN.shared is the function');
ok(E.length>=13&&E.every(e=>recs.has(e.code)),'every remembered recording is in the index');
ok(l.every(e=>{const p=L.learnUnpack(e.lm),a=L.learnAlign(p,e);return a&&a.d===0&&a.s>=60&&a.s>=0.95*a.share}),'each clip agrees with itself');
let far=0;for(const a of l)for(const b of l)if(a.code!==b.code){const r=L.learnAlign(L.learnUnpack(a.lm),b);if(r&&r.s>=60&&r.s>=0.5*r.share)far++}ok(!far,'no clip agrees with one of another recording');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
