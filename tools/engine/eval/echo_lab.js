// Offline lab (Dec 2026, docs/RECOGNITION-SPEED.md): a clip's sound points under a search's change, voted against the local
// fp/ index exactly as the app's finderVote does, without the browser. Shows the right recording's votes / the best other's.
//   node echo_lab.js SETDIR name1,name2 '[["p",5],["e",[5,1]]]'      (needs ffmpeg; SETDIR/cases.json with file, code)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..','..','..');global.window=undefined;require(ROOT+'/js/fp.js');const F=globalThis.FPRINT;
const man=JSON.parse(fs.readFileSync(ROOT+'/fp/manifest.json'));const recIdx=new Map(man.recs.map((r,i)=>[r[0],i]));
const hex2=n=>n.toString(16).padStart(2,'0');const shards=new Map();
function shard(s){if(shards.has(s))return shards.get(s);let v=null;const p=ROOT+'/fp/s/'+hex2(s>>8)+'/'+hex2(s&255)+'.bin';
 if(fs.existsSync(p)){const buf=fs.readFileSync(p);const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),start=new Uint32Array(17);let o=32;for(let i=0;i<16;i++){start[i]=o;o+=4*dv.getUint16(i*2,true)}start[16]=o;v={dv,start}}shards.set(s,v);return v}
function vote(lms,per=900){if(lms.length>per){const st=lms.length/per;lms=Array.from({length:per},(_,i)=>lms[Math.floor(i*st)])}
 const tunit=man.tunit||1,cells=new Map();const add=(k,t)=>{let s=cells.get(k);if(!s)cells.set(k,s=new Set());s.add(t)};
 for(const [h,tq] of lms){const sh=shard(h>>4);if(!sh)continue;const lo=h&15,a=sh.start[lo],b=sh.start[lo+1];if(b-a>4*600)continue;
  for(let o=a;o<b;o+=4){const e=sh.dv.getUint32(o,true),rec=e>>>18,tr=(e&262143)*tunit,key=rec*2097152+(tr-tq+1048576);add(key-1,tq);add(key,tq);add(key+1,tq);if(tunit>1)add(key+2,tq)}}
 const best=new Map();for(const [k,ts] of cells){if(ts.size<3)continue;const rec=Math.floor(k/2097152),s=ts.size,b=best.get(rec);if(!b||s>b.s)best.set(rec,{rec,s,off:k%2097152-1048576})}
 return [...best.values()].sort((x,y)=>y.s-x.s)}
function load(file){return new Float32Array(new Uint8Array(execFileSync('ffmpeg',['-v','quiet','-i',file,'-ac','1','-ar','8000','-f','f32le','-'])).buffer)}
module.exports={F,vote,load,recIdx,man};
if(require.main===module){
 const DIR=process.argv[2],names=process.argv[3].split(',');const cases=JSON.parse(fs.readFileSync(DIR+'/cases.json')).filter(c=>names.some(n=>c.name.includes(n)));
 const T=JSON.parse(process.argv[4]);
 for(const c of cases){const x=load(path.join(DIR,c.file)),want=recIdx.get(c.code);const row=[];
  for(const [m,f] of T){const lms=m==='e'?F.fingerprintDerev(x,F.QUERY,f[0],f[1]):m==='p'?F.fingerprintShift(x,F.QUERY,f,1):F.fingerprint(x,F.QUERY);
   const v=vote(lms);const r=v.findIndex(o=>o.rec===want);row.push(`${m}${JSON.stringify(f)}:${r<0?0:v[r].s}/${(v.find(o=>o.rec!==want)||{s:0}).s}`)}
  console.log(c.name.padEnd(20),row.join('  '))}}
