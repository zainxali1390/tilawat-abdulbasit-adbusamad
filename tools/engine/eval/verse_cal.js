// Calibration of the verse route (js/engine/pipeline.js, js/engine/verify.js): for every clip of the given sets, the
// ayat it really holds (from the original's measured ayah times, at/), then the melody check exactly as the engine makes
// it, at every place those ayat start in every recording that recites them (the verse index, vi/). This is the best
// case for wrong matches: the speech model always hears the right ayat, and every other recording of the passage is
// compared. Output per clip: the original's score and every other recording's (copies marked).
//   node verse_cal.js OUT.jsonl SETDIR [SETDIR...]      (app served at :8765)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../../..');
const OUT=process.argv[2],SETS=process.argv.slice(3);
const fnv=s=>{let h=0x811c9dc5;for(const b of Buffer.from(s,'utf8')){h^=b;h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')};
const atMan=JSON.parse(fs.readFileSync(path.join(ROOT,'at/manifest.json'))).recs;
/* the ayat recited in a recording between t0 and t1 (seconds), from its subtitle timings */
function ayat(code,t0,t1){const r=atMan[code];if(!r)return null;const d=JSON.parse(fs.readFileSync(path.join(ROOT,'at',r[0].slice(0,2),r[0]+'.json')));
  const hit=d.p.filter(p=>p[2]&&p[1]/100>t0+1&&p[0]/100<t1-1);if(!hit.length)return null;
  const su=hit[0][2],same=hit.filter(p=>p[2]===su);return {su,ay:Math.min(...same.map(p=>p[3])),su2:su,ay2:Math.max(...same.map(p=>p[3])),level:'confirmed'}}
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({serviceWorkers:'block'});
await ctx.route(/archive\.org|googleapis|gstatic|mp3quran|jsdelivr/,r=>r.abort());
const p=await ctx.newPage();await p.goto('http://localhost:8765/');await p.waitForTimeout(1500);
fs.writeFileSync(OUT,'');
for(const dir of SETS){const cases=JSON.parse(fs.readFileSync(path.join(dir,'cases.json')));
 for(const c of cases){const s=c.segments[0],place=ayat(c.code,s.at,s.at+(s.b-s.a)*(s.rate||1));
  if(!place){console.log(c.name,'no ayah timings');continue}
  const b64=fs.readFileSync(path.join(dir,c.file)).toString('base64');
  const r=await p.evaluate(async([b64,place,truth])=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
   const ing=await ENGINE.ingest(new Blob([u]),{maxSecs:600}),q=MELODY.unpack(MELODY.pack(MELODY.f0(ing.pcm))),W=ing.dur/0.75+30;
   const V=await ARCHIVE.verses(place.su),vs=CAND.verses([place],s=>s===place.su?V:null,2),out=[];
   for(const v of vs){let best={score:0};
    for(const vt of (v.ts&&v.ts.length?v.ts:[v.t]).slice(0,4)){const ref=await ARCHIVE.melodyAround(v.code,vt-W,vt+W);if(!ref)continue;
     const a=MELODY.alignNear(q,ref,vt);if(a.score>best.score)best={...a,vt}}
    out.push({code:v.code,d:v.d,mel:+best.score.toFixed(3),k:best.k?+best.k.toFixed(3):null,shift:best.shift,at:best.at!=null?+best.at.toFixed(1):null,near:best.vt!=null&&best.at!=null&&Math.abs(best.at-best.vt)<=45})}
   return {dur:ing.dur,n:vs.length,list:out}},[b64,place,c.code]);
  const me=new Set([c.code,...(c.copies||[])]);
  const right=r.list.filter(x=>me.has(x.code)).sort((a,b)=>b.mel-a.mel)[0]||null,wrong=r.list.filter(x=>!me.has(x.code)).sort((a,b)=>b.mel-a.mel);
  const row={name:c.name,variant:c.variant,code:c.code,place,dur:+r.dur.toFixed(1),n:r.n,right,wrong:wrong.slice(0,5),truthAt:s.at};
  fs.appendFileSync(OUT,JSON.stringify(row)+'\n');
  console.log(c.name,'recordings',r.n,'right',right?right.mel+(Math.abs(right.at-s.at)<2?' @ok':' @'+right.at):'-','best wrong',wrong[0]?wrong[0].mel+' '+wrong[0].code:'-');
 }}
await b.close()})();
