/* "Was this right?": the finder learns from the people who use it (docs/RECOGNITION-LEARNING.md).
   Under each result card: ✓ / ✗.
   ✓  the clip's sound points (js/fp.js landmarks: numbers made from the sound, from which the sound can't be
      rebuilt) are kept ON THIS PHONE with the card: the recording, where in it, the clip's speed and pitch change and
      the level shown. The next time the same audio is searched on this phone (the same video again, saved again, sent
      again through another app) it is recognised from them at once, with the same card and level, and a note saying
      so. Nothing is upgraded: a "possible" card stays "possible".
   ✗  the card and the clip's sound points are kept in a short review list on this phone. Nothing is changed by it.
   Only when "Help improve the finder" is switched on (off by default) are the same numbers, never the audio, also sent
   to the finder server (LEARN_SERVER), where a check every night decides what the index learns. */
const LEARN_SERVER="";
const LEARN={db:null,ok:null,bad:null,max:200,maxBad:50};

/* the same audio: at least 15 moments of the clip agree on one time shift with a remembered clip, and they make at
   least half of the moments with sound points the two clips could share there. A different recitation over the same background music
   shares at most the music's points, well under half (the voice makes most of them) */
const LEARN_MIN=15,LEARN_FRAC=0.5;

function learnOpen(){
  if(LEARN.db)return Promise.resolve(LEARN.db);
  return new Promise((res,rej)=>{
    if(!window.indexedDB)return rej(new Error("no idb"));
    const q=indexedDB.open("abq-learn",1);
    q.onupgradeneeded=()=>{const d=q.result;for(const s of ["ok","bad"])if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:"id"})};
    q.onsuccess=()=>{LEARN.db=q.result;res(q.result)};q.onerror=()=>rej(q.error);
  });
}
function learnTx(store,mode,fn){return learnOpen().then(d=>new Promise((res,rej)=>{const tx=d.transaction(store,mode),s=tx.objectStore(store);const r=fn(s);
  tx.oncomplete=()=>res(r&&r.result!==undefined?r.result:r);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}))}
async function learnAll(store){
  if(LEARN[store])return LEARN[store];
  try{LEARN[store]=await learnTx(store,"readonly",s=>s.getAll())||[]}catch(e){LEARN[store]=[]}
  return LEARN[store];
}
/* sound points <-> a short text (base64 of [hash uint32, time uint16] pairs) */
function learnPack(lms){const b=new ArrayBuffer(lms.length*6),v=new DataView(b);lms.forEach(([h,t],i)=>{v.setUint32(i*6,h>>>0,true);v.setUint16(i*6+4,Math.min(65535,t),true)});
  let s="";const u=new Uint8Array(b);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}
function learnUnpack(s){const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const v=new DataView(u.buffer),out=[];for(let o=0;o+6<=u.length;o+=6)out.push([v.getUint32(o,true),v.getUint16(o+4,true)]);return out}
/* the clip's sound points as the finder's first search makes them (js/fp.js, the query density) */
function learnPoints(x){return FPRINT.fingerprint(x,FPRINT.QUERY)}

/* how well a clip's points agree with a remembered clip's: the best time shift d (frames: remembered = clip + d), the
   number of the clip's moments agreeing at it, and how many points the two have in the time they share */
function learnAlign(lms,e){
  if(!e._m){e._m=new Map();e._n=0;for(const [h,t] of learnUnpack(e.lm)){let a=e._m.get(h);if(!a)e._m.set(h,a=[]);a.push(t);e._n=Math.max(e._n,t)}e._ts=[...e._m.values()].flat()}
  /* each agreeing point votes for its exact shift; a shift's score is the clip's moments agreeing within ±1 frame */
  const cells=new Map();
  for(const [h,tq] of lms){const a=e._m.get(h);if(!a||a.length>40)continue;
    for(const t of a){const d=t-tq;let s=cells.get(d);if(!s)cells.set(d,s=new Set());s.add(tq)}}
  let best=null;
  for(const [d,s0] of cells){const u=new Set(s0);for(const k of [d-1,d+1]){const o=cells.get(k);if(o)for(const t of o)u.add(t)}
    if(!best||u.size>best.s||(u.size===best.s&&s0.size>best.n))best={d,s:u.size,n:s0.size,set:u}}
  if(!best)return null;
  /* moments (distinct times) each side has in the shared stretch */
  let tmax=0;for(const l of lms)if(l[1]>tmax)tmax=l[1];
  const lo=Math.max(0,-best.d),hi=Math.min(tmax,e._n-best.d);
  const nq=new Set(lms.filter(([,t])=>t>=lo&&t<=hi).map(l=>l[1])).size,ne=new Set(e._ts.filter(t=>t-best.d>=lo&&t-best.d<=hi)).size;
  let a=Infinity,z=-Infinity;for(const t of best.set){if(t<a)a=t;if(t>z)z=t}
  return {d:best.d,s:best.s,share:Math.min(nq,ne),a,z};
}
/* a remembered card placed on the new clip: times moved by the shift (and the clip's speed change) */
function learnPlace(e,al,dur){
  const spf=FPRINT.FP.hop/FPRINT.FP.sr,dS=al.d*spf,c=e.card||{code:e.code,level:e.level||"high",start:e.start,end:e.end,clipA:e.clipA,clipB:e.clipB,tempo:e.k,shift:e.semis,copies:[]},k=c.tempo||1;
  const A=Math.max(0,c.clipA-dS),B=Math.min(dur,c.clipB-dS);if(B-A<3)return null;
  const start=c.start+(A+dS-c.clipA)*k,end=c.start+(B+dS-c.clipA)*k,mv=start-c.start;
  const r=Object.assign({},c,{start,end,clipA:A,clipB:B,learned:e.id,copies:(c.copies||[]).map(x=>Object.assign({},x,{start:x.start+mv,end:x.end+mv}))});
  /* the verses heard in the remembered clip describe it only when the new clip covers most of it */
  if((B-A)<0.8*(c.clipB-c.clipA)){delete r.verse;delete r.mapVerse}
  return r;
}
/* the second, independent check before a remembered card is shown: the clip's melody (js/engine/melody.js) against the
   ORIGINAL recording's melody (mf/) at the card's place. The sound points can agree on a background track two clips share
   (measured: a nasheed bed 6 dB louder than the voice under two different recitations: 39 % of the moments); the original
   recording has no such track, so a different recitation over it fails here. Without the melody index (offline, an
   error) the remembered card is not used and the clip is searched as usual */
const LEARN_MEL=0.6;
async function learnMelodyOk(blob,r,frac){
  const E=window.ENGINE,M=window.MELODY,A=window.ARCHIVE;if(!E||!E.ingest||!M||!A)return false;
  try{
    let ing,q;
    if(E._clip&&E._clip.blob===blob)({ing,q}=E._clip);
    else{ing=await E.ingest(blob,{maxSecs:600});q=M.unpack(M.pack(M.f0(ing.pcm)));E._clip={blob,ing,q}}
    const sub=q.subarray(Math.round(r.clipA*M.FPS),Math.round(r.clipB*M.FPS));if(sub.length<3*M.FPS)return frac>=0.8;
    const W=(r.clipB-r.clipA)/0.75+30,ref=await A.melodyAround(r.code,r.start-W,r.start+W);if(!ref)return false;
    const a=M.alignNear(sub,ref,r.start);
    r._mel=+(a.score||0).toFixed(3);
    if(a.score>0)return a.score>=LEARN_MEL&&Math.abs(a.at-r.start)<=3;
    /* too little voiced sound to align (a short cut: 3 s of melody in 12 s): only near-identical audio passes, 80 % of
       the moments (the cut: 86 %; the loud background track under another recitation: 39 %) */
    return frac>=0.8;
  }catch(e){return false}
}
/* the new clip against everything remembered on this phone: the cards it is the same audio as, or null */
/* the finder's shared memory (fp/learned/all.json, built every night by tools/learn/verify.mjs from what people
   confirmed and the check accepted): read once per session; none yet, or offline: empty */
async function learnShared(){
  /* (28 Dec 2026) was LEARN.shared, which is this function itself (the list at the end of this file): the first lookup of every visit threw */
  if(LEARN.sharedList)return LEARN.sharedList;
  try{const r=await fetch(FINDER.base+"learned/all.json",{cache:"no-cache"});const j=r.ok?await r.json():null;
    LEARN.sharedList=(j&&Array.isArray(j.entries)?j.entries:[]).map(e=>Object.assign(e,{shared:true}))}catch(e){LEARN.sharedList=[]}
  /* clips once missed or slow (28 Dec 2026), found by hand and by later finders: kept beside the index, which each rebuild makes anew */
  try{const r=await fetch("data/found-clips.json",{cache:"no-cache"});const j=r.ok?await r.json():null;
    if(j&&Array.isArray(j.entries))LEARN.sharedList=LEARN.sharedList.concat(j.entries.map(e=>Object.assign(e,{shared:true,checked:true})))}catch(e){}
  return LEARN.sharedList;
}
async function learnLookup(x,dur,blob){
  const ok=(await learnAll("ok")).concat(S.fLearnShared===false?[]:await learnShared());if(!ok.length)return null;
  /* a clip cut from the remembered one starts at any point inside a 32 ms frame, and its sound points then differ
     (measured: a cut 5 s in, a quarter frame off, kept 31 % of its points); the clip is also read from 1/4, 1/2 and 3/4
     of a frame later, and the best agreement counts (the cut kept 90 %) */
  const hop=FPRINT.FP.hop,sets=[0,1,2,3].map(j=>({off:j*hop/4,lms:learnPoints(j?x.subarray(j*hop/4):x)})),out=[];
  for(const e of ok){let al=null;
    for(const st of sets){const a=learnAlign(st.lms,e);if(a&&(!al||a.s/Math.max(1,a.share)>al.s/Math.max(1,al.share))){al=a;al.sub=st.off/hop}}
    if(!al||al.s<LEARN_MIN||al.s<LEARN_FRAC*al.share)continue;
    al.d-=al.sub;   /* in the clip's own time */
    const r=learnPlace(e,al,dur);if(!r||out.some(o=>Math.min(o.clipB,r.clipB)-Math.max(o.clipA,r.clipA)>1))continue;
    /* a clip of data/found-clips.json was checked by hand; cut or sped up, its melody doesn't fit in one piece (0.32-0.52), so the same
       sound is enough: half of the moments and 60 of them (the same videos 1.00; saved again or cut to 25 s 0.51-0.72 with 102 or more;
       94 other clips 0.07 at most; another recitation over the same loud nasheed bed 0.39) */
    if(blob&&!(e.checked&&al.s>=60&&al.s>=0.5*al.share)&&!(await learnMelodyOk(blob,r,al.s/Math.max(1,al.share))))continue;
    /* from the shared memory: at most "high", never "confirmed" (it adds to the index, it does not overrule it) */
    if(e.shared){r.sharedId=e.id;r.learned=null;r.learnedShared=true;if(r.level==="confirmed")r.level="high"}
    out.push(r)}
  if(!out.length)return null;
  out.sort((a,b)=>a.clipA-b.clipA);
  return finderUnpack(out);
}
/* the clip of the last search, decoded (kept by finderRun; a remembered result has none, so it is decoded again) */
async function learnClip(){
  if(FINDER.lastX&&FINDER.lastX.blob===FINDER.last)return FINDER.lastX.x;
  const d=await finderDecode(FINDER.last);FINDER.lastX={blob:FINDER.last,x:d.x};return d.x;
}
/* the sound points kept for a card: those of the card's stretch of the clip (plus 2 s), at most 4000 */
function learnCardPoints(x,r){
  const spf=FPRINT.FP.hop/FPRINT.FP.sr,a=Math.max(0,(r.clipA||0)-2)/spf,b=((r.clipB!=null?r.clipB:x.length/FPRINT.FP.sr)+2)/spf;
  let lms=learnPoints(x).filter(([,t])=>t>=a&&t<=b);
  if(lms.length>4000){const st=lms.length/4000;lms=Array.from({length:4000},(_,i)=>lms[Math.floor(i*st)])}
  return lms;
}
/* the clip's sound points with its edit undone (the finder's own ways: pitch read back, times stretched, echo taken
   off), so the nightly check can match them against the ORIGINAL recording in the index by itself. The way whose points
   vote most for the card's recording at the card's place is kept: {lm, way, votes}; votes < 6 (the finder's own bar
   for a confirmed match): none */
async function learnCorrected(x,r){
  try{
    const man=await finderManifest(),ri=new Set([r.code,...(r.copies||[]).map(c=>c.code)].map(c=>man.recs.findIndex(z=>z[0]===c)).filter(i=>i>=0));
    const spf=FPRINT.FP.hop/FPRINT.FP.sr,k=r.tempo||1,sm=-(r.shift||0),edited=Math.abs(k-1)>=0.02||Math.abs(sm)>=0.5;
    const ways=[["plain",0,1],["echo",0,1]];if(edited)ways.push(["shift",sm,k],["echo",sm,k]);
    const a=Math.max(0,(r.clipA||0)-2),b=(r.clipB!=null?r.clipB:x.length/FPRINT.FP.sr)+2,seg=x.subarray(Math.floor(a*FPRINT.FP.sr),Math.ceil(b*FPRINT.FP.sr));
    let best=null;
    for(const [w,s0,k0] of ways){
      let lms=w==="echo"?FPRINT.fingerprintDerev(seg,FPRINT.QUERY,s0,k0):(s0||k0!==1)?FPRINT.fingerprintShift(seg,FPRINT.QUERY,s0,k0):FPRINT.fingerprint(seg,FPRINT.QUERY);
      if(lms.length>4000){const st=lms.length/4000;lms=Array.from({length:4000},(_,i)=>lms[Math.floor(i*st)])}
      const sh=await finderFetchAll(lms.map(l=>l[0])),c=finderVote(lms,sh,man.tunit||1);
      /* the recording's time at the start of seg, as the card places it */
      const t0=r.start-((r.clipA||0)-a)*k;
      const me=c.find(z=>ri.has(z.rec)&&Math.abs(z.off*spf-t0)<=1.5);
      if(me&&(!best||me.s>best.votes))best={lm:learnPack(lms),way:[w,s0,k0],votes:me.s,from:a};
    }
    return best&&best.votes>=6?best:null;
  }catch(e){return null}
}
/* one remembered entry: what the server would receive too. The audio is not in it: only the sound points (numbers),
   the recording's code, the place and the change, the level and the app's version */
function learnEntry(r,lms,kind){
  const card=finderPack([r])[0];delete card.learned;
  return {id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),kind,at:Date.now(),v:1,app:FINDER.build||"",
    code:r.code,start:+r.start.toFixed(2),end:+r.end.toFixed(2),clipA:+(r.clipA||0).toFixed(2),clipB:+(r.clipB||0).toFixed(2),
    k:r.tempo||1,semis:r.shift||0,level:r.level,card,lm:learnPack(lms)};
}
/* what is sent when sharing is on: the entry without the card's display text */
function learnPayload(e){const {code,start,end,clipA,clipB,k,semis,level,lm,v,app,kind}=e,c=e.cor||null;
  return {v,app,kind,code,start,end,clipA,clipB,k,semis,level,lm,lmc:c?c.lm:"",way:c?c.way.join(":"):"",from:c?+c.from.toFixed(2):0,device:learnDevice()}}
function learnDevice(){try{let d=localStorage.getItem("abq-ldev");if(!d){d=[...crypto.getRandomValues(new Uint8Array(9))].map(hex2).join("");localStorage.setItem("abq-ldev",d)}return d}catch(e){return ""}}
function learnSharing(){return !!((S.fLearnUrl||LEARN_SERVER)&&S.fShareLearn)}
async function learnSend(e){
  const url=S.fLearnUrl||LEARN_SERVER;if(!learnSharing()||navigator.onLine===false)return false;
  try{const r=await fetch(url.replace(/\/$/,"")+"/learn",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(learnPayload(e))});return r.ok}catch(err){return false}
}
async function learnSave(store,e){
  const all=await learnAll(store),max=store==="ok"?LEARN.max:LEARN.maxBad;
  all.push(e);const drop=all.splice(0,Math.max(0,all.length-max));
  await learnTx(store,"readwrite",s=>{for(const d of drop)s.delete(d.id);s.put(e)});
}
async function learnForget(id){
  const all=await learnAll("ok");LEARN.ok=all.filter(e=>e.id!==id);
  try{await learnTx("ok","readwrite",s=>s.delete(id))}catch(e){}
}
async function learnMark(r,ok){
  const x=await learnClip(),e=learnEntry(r,learnCardPoints(x,r),ok?"ok":"bad");
  if(ok){
    /* the same audio remembered already for this card: replaced, not kept twice */
    const lms=learnUnpack(e.lm),old=(await learnAll("ok")).filter(o=>o.code===r.code&&(()=>{const al=learnAlign(lms,o);return al&&al.s>=LEARN_MIN&&al.s>=LEARN_FRAC*al.share})());
    for(const o of old)await learnForget(o.id);
    await learnSave("ok",e);
  }else await learnSave("bad",e);
  if(learnSharing()){e.cor=await learnCorrected(x,r);learnSend(e)}
  /* the remembered search result of this clip (abq-fcache) is dropped, so the next search of it reads the ✓ above */
  try{const k=await finderKey(FINDER.last),c=JSON.parse(localStorage.getItem(FCACHE_KEY)||"{}");for(const x of Object.keys(c))if(k&&x.startsWith(k))delete c[x];localStorage.setItem(FCACHE_KEY,JSON.stringify(c))}catch(err){}
  return e;
}

/* the row under a card */
function learnRowHTML(r,i){
  if(r.learned)return `<div class="flearn"><span>${t("lRemembered")}</span><button data-fl="forget" data-fi="${i}">${t("lForget")}</button></div>`;
  if(r.learnedShared&&!r._fb)return `<div class="flearn"><span>${t("lShared")} ${t("lAsk")}</span><button data-fl="ok" data-fi="${i}" aria-label="${t("lYes")}">✓ ${t("lYes")}</button><button data-fl="bad" data-fi="${i}" aria-label="${t("lNo")}">✗ ${t("lNo")}</button></div>`;
  if(r._fb)return `<div class="flearn"><span>${t(r._fb==="ok"?"lThanksOk":"lThanksBad")}</span></div>`;
  return `<div class="flearn"><span>${t("lAsk")}</span><button data-fl="ok" data-fi="${i}" aria-label="${t("lYes")}">✓ ${t("lYes")}</button><button data-fl="bad" data-fi="${i}" aria-label="${t("lNo")}">✗ ${t("lNo")}</button></div>`;
}
$("#fResults").addEventListener("click",async ev=>{
  const b=ev.target.closest("[data-fl]");if(!b)return;
  const i=+b.dataset.fi,r=finderLast[i];if(!r)return;const a=b.dataset.fl,row=b.closest(".flearn");
  if(a==="forget"){await learnForget(r.learned);delete r.learned;r._fb="forgot";row.innerHTML=`<span>${t("lForgot")}</span>`;return}
  row.querySelectorAll("button").forEach(x=>x.disabled=true);
  try{await learnMark(r,a==="ok");r._fb=a;row.outerHTML=learnRowHTML(r,i)}catch(e){row.querySelectorAll("button").forEach(x=>x.disabled=false);toast(t("lFail"))}
});
/* the "Help improve the finder" switch: shown only once the finder server is set up (LEARN_SERVER), off by default */
function learnOptShow(){const on=!!(S.fLearnUrl||LEARN_SERVER);$("#fShareRow").hidden=!on;$("#fShareTx").hidden=!on;$("#fShareLearn").checked=!!S.fShareLearn}
$("#fShareLearn").addEventListener("change",e=>{S.fShareLearn=e.target.checked;save()});
const _showL=show;show=function(id){_showL(id);if(id==="finder")learnOptShow()};
window.LEARN=Object.assign(LEARN,{lookup:learnLookup,mark:learnMark,forget:learnForget,all:learnAll,payload:learnPayload,entry:learnEntry,pack:learnPack,unpack:learnUnpack,align:learnAlign,place:learnPlace,points:learnPoints,melodyOk:learnMelodyOk,MEL:LEARN_MEL,corrected:learnCorrected,shared:learnShared,sharing:learnSharing,MIN:LEARN_MIN,FRAC:LEARN_FRAC});
