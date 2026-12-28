/* "Download the finder": the whole search index kept on this phone, the way a bot's server has everything loaded.
   Without it, every search downloads the index parts it needs (hundreds of small files) before it can match.
   With it, those parts are read from the phone (IndexedDB) and the search only does the matching.

   What is kept: the recording index (fp/, 161 MB, as 256 bundles fp/pack/XX.bin), the melody hashes (mh/, 35 MB,
   mh/pack/XX.bin), the verse map (vm/, 15 MB) and the speech model (78 MB, kept by the browser itself).
   Each part is kept with its index build: when the library's index is rebuilt, the saved parts are no longer used
   (the search downloads as before) until the saved copy is updated. tools/fingerprint/make_packs.py makes the bundles. */
const FLOCAL={db:null,fp:null,mh:null,vm:null,model:false,busy:false,frac:0};
const FL_EMPTY=new ArrayBuffer(32);

Object.assign(I18N.en,{flTitle:"Make searches faster",flTx:"Keep the finder on this phone ({n} MB, once). Searches then don't wait for downloads. Use Wi‑Fi.",
  flGet:"Download",flBusy:"Downloading the finder… {p}",flReady:"Finder saved on this phone",flReadyTx:"Searches use the saved copy (index of {d}).",
  flDel:"Remove",flOld:"The library has changed",flOldTx:"Update the saved finder to search the new recordings too ({n} MB).",flUpd:"Update",
  flFail:"The download stopped. Tap Download to carry on from where it stopped.",flDone:"The finder is saved on this phone",flGone:"The saved finder was removed",
  flFull:"Not enough space on this phone for the finder."});
Object.assign(I18N.ar,{flTitle:"اجعل البحث أسرع",flTx:"احفظ أداة البحث على هذا الهاتف ({n} ميغابايت، مرة واحدة). لن ينتظر البحث بعدها أي تنزيل. استخدم الواي فاي.",
  flGet:"تنزيل",flBusy:"جارٍ تنزيل أداة البحث… {p}",flReady:"أداة البحث محفوظة على هذا الهاتف",flReadyTx:"يستخدم البحث النسخة المحفوظة (فهرس {d}).",
  flDel:"حذف",flOld:"تغيّرت المكتبة",flOldTx:"حدّث أداة البحث المحفوظة لتبحث في التسجيلات الجديدة أيضًا ({n} ميغابايت).",flUpd:"تحديث",
  flFail:"توقف التنزيل. اضغط تنزيل لإكماله من حيث توقف.",flDone:"حُفظت أداة البحث على هذا الهاتف",flGone:"حُذفت أداة البحث المحفوظة",
  flFull:"لا توجد مساحة كافية على هذا الهاتف لأداة البحث."});

function flOpen(){
  if(FLOCAL.db)return Promise.resolve(FLOCAL.db);
  return new Promise((res,rej)=>{
    if(!window.indexedDB)return rej(new Error("no idb"));
    const q=indexedDB.open("abq-finder",1);
    q.onupgradeneeded=()=>{const d=q.result;for(const s of ["fp","mh","vm","meta"])if(!d.objectStoreNames.contains(s))d.createObjectStore(s)};
    q.onsuccess=()=>{FLOCAL.db=q.result;res(q.result)};q.onerror=()=>rej(q.error);
  });
}
function flReq(r){return new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function flTx(store,mode,f){return flOpen().then(d=>new Promise((res,rej)=>{const tx=d.transaction(store,mode);const out=f(tx.objectStore(store));tx.oncomplete=()=>res(out);tx.onerror=tx.onabort=()=>rej(tx.error||new Error("tx"))}))}
const flMetaGet=k=>flOpen().then(d=>flReq(d.transaction("meta").objectStore("meta").get(k)));
const flMetaSet=(k,v)=>flTx("meta","readwrite",s=>s.put(v,k));
/* many parts in one read: Map key → ArrayBuffer (keys not saved are left out) */
function flGetMany(store,keys){
  return flOpen().then(d=>new Promise((res,rej)=>{
    const out=new Map(),tx=d.transaction(store),st=tx.objectStore(store);
    for(const k of keys){const r=st.get(k);r.onsuccess=()=>{if(r.result!==undefined)out.set(k,r.result)}}
    tx.oncomplete=()=>res(out);tx.onerror=tx.onabort=()=>rej(tx.error);
  }));
}

/* which builds are saved (a build saved only in part is not used) */
async function flInit(){
  try{const m=await flMetaGet("ready")||{};FLOCAL.fp=m.fp||null;FLOCAL.mh=m.mh||null;FLOCAL.vm=m.vm||null;FLOCAL.model=!!m.model;FLOCAL.date=m.date||"";
    const d=await flMetaGet("done")||{};FLOCAL.pk={b:d.fpB||null,x:new Set(d.fp||[])}}catch(e){}
  flUI();
}
/* the search asks: is this index build saved on the phone? */
const flHas=(kind,build)=>!!build&&FLOCAL[kind]===build;

/* ---------- the bundles during a hard search (v223) ----------
   A clip the plain search doesn't find needs up to 27,000 parts (100 MB), more than the site gives one phone as single files.
   The same parts are in 256 bundles (137 MB), which it gives without refusing. While such a search runs, the bundles come in,
   the ones most waited for first; each is saved on the phone at once and let go from memory. The search stops them when it
   ends; what was saved stays, so the next hard search needs few downloads or none. Not with the phone's data saver on. */
const flPk=()=>FLOCAL.pk&&FLOCAL.pk.b===FINDER.build?FLOCAL.pk.x:null;
const flSaved=s=>flHas("fp",FINDER.build)||!!(flPk()&&flPk().has(s>>8));
async function flPart(s){if(!flSaved(s))return null;try{return (await flGetMany("fp",[s])).get(s)||null}catch(e){return null}}
const FL_WAIT=new Map();   // bundle → Map(part → give)
/* a bundle that has come but isn't on the phone yet (v227): a part asked for in that moment used to miss it, and three such parts held a
   search up for 15 s in the queue of single files */
const FL_HOLD=new Map();   // bundle → part → bytes
const flWait=s=>new Promise(give=>{const x=s>>8;if(FL_HOLD.has(x))return give(FL_HOLD.get(x)(s));if(!FL_WAIT.has(x))FL_WAIT.set(x,new Map());FL_WAIT.get(x).set(s,give)});
const flUnwait=s=>{const w=FL_WAIT.get(s>>8);if(w){w.delete(s);if(!w.size)FL_WAIT.delete(s>>8)}};
let flRun=null;
function flStreamStop(){if(flRun){flRun.stop=true;flRun.again=false}}
async function flStream(){
  if(FLOCAL.busy)return;if(flRun){if(flRun.stop)flRun.again=true;return}   // the last search's bundles are still being put away: then on with the rest
  try{if(navigator.connection&&navigator.connection.saveData)return}catch(e){}
  const me=flRun={stop:false,mb:0,n:0,saved:true};
  try{
    const build=FINDER.build;if(flHas("fp",build))return;
    let done={};
    /* the saved parts of an earlier index can't be used with this one (the numbers mean other recordings) */
    try{done=await flMetaGet("done")||{};if(done.fpB!==build){await flTx("fp","readwrite",s=>s.clear());const ready=await flMetaGet("ready")||{};delete ready.fp;await flMetaSet("ready",ready);done.fpB=build;done.fp=[];await flMetaSet("done",done)}}
    catch(e){me.saved=false;done={fp:[]}}
    if(me.saved)FLOCAL.pk={b:build,x:new Set(done.fp)};
    let r;for(let k=0;k<6&&!me.stop;k++){r=await fetch(FINDER.base+"pack/index.json?b="+build);if(r.ok||r.status===404)break;await new Promise(z=>setTimeout(z,3000*(k+1)))}if(!r||!r.ok)return;
    const all=(await r.json()).map(x=>parseInt(x,16)),left=new Set(all.filter(x=>!done.fp.includes(x)));let bad=0,busy=0,saving=Promise.resolve();
    const next=()=>{let b=-1,n=-1;for(const x of left){const w=FL_WAIT.get(x),k=w?w.size:0;if(k>n){n=k;b=x}}left.delete(b);return b};
    const work=async()=>{while(left.size&&!me.stop&&bad<4){
      /* on a slow connection a bundle would hold up the few parts the search waits for: those first, while the site still gives them */
      const N=FINDER_NET;if(N.live+N.hi.length>0&&N.tokens>200&&performance.now()>=N.until){await new Promise(z=>setTimeout(z,80));continue}
      const x=next();
      try{finderSpent();const q=await fetch(FINDER.base+"pack/"+flHex(x)+".bin?b="+build,{cache:"no-store"});
        if(q.status===429&&++busy<40){finderRefused();left.add(x);await new Promise(z=>setTimeout(z,5000));continue}   // asked for too much: waits like the parts
        if(!q.ok)throw new Error("http "+q.status);
        const buf=await q.arrayBuffer(),dv=new DataView(buf),w=FL_WAIT.get(x);me.mb+=buf.byteLength/1e6;me.n++;
        const off=new Array(256);let o=1024;for(let y=0;y<256;y++){off[y]=o;o+=dv.getUint32(y*4,true)}
        const piece=s=>{const y=s&255,n=dv.getUint32(y*4,true);return n?buf.slice(off[y],off[y]+n):FL_EMPTY};
        FL_HOLD.set(x,piece);if(w)for(const [s,give] of [...w])give(piece(s));
        if(me.saved)try{await flSaveBundle("fp",x,buf,FL_EMPTY);FLOCAL.pk.x.add(x);done.fp.push(x);saving=saving.then(()=>flMetaSet("done",done)).catch(()=>{})}catch(e){me.saved=false}
        FL_HOLD.delete(x);
      }catch(e){bad++;left.add(x);await new Promise(z=>setTimeout(z,1500*bad))}}};
    await Promise.all([work(),work(),work(),work(),work()]);await saving;
    if(me.saved&&done.fp.length>=all.length){const ready=await flMetaGet("ready")||{};ready.fp=build;await flMetaSet("ready",ready);FLOCAL.fp=build}
  }catch(e){console.warn("bundles",e)}
  finally{FLOCAL.last={n:me.n,mb:Math.round(me.mb),saved:me.saved};flRun=null;if(me.again)flStream()}
}

/* ---------- read by the search (js/finder.js, js/engine/archive.js) ---------- */
async function flShards(need){
  need=need.filter(flSaved);if(!need.length)return new Map();
  try{return await flGetMany("fp",need)}catch(e){return new Map()}
}
async function flVm(s,built){
  if(!flHas("vm",built))return null;
  try{const m=await flGetMany("vm",[s]);return m.has(s)?m.get(s):null}catch(e){return null}
}
if(typeof ARCHIVE!=="undefined")ARCHIVE.localShard=async(key,build)=>{
  if(!flHas("mh",build))return undefined;
  try{const m=await flGetMany("mh",[key]);if(!m.has(key))return undefined;const b=m.get(key);return b.byteLength?new Uint8Array(b):null}catch(e){return undefined}
};

/* ---------- download ---------- */
const flHex=n=>n.toString(16).padStart(2,"0");
async function flFetch(url){
  let err;for(let k=0;k<4;k++){
    if(k)await new Promise(r=>setTimeout(r,500*2**k));
    try{const r=await fetch(url,{cache:"no-store"});if(r.status===404)return null;if(!r.ok)throw new Error("http "+r.status);return await r.arrayBuffer()}catch(e){err=e}
  }
  throw err;
}
/* one bundle: 256 lengths, then the parts; each part saved under its number (xx·256 + yy) */
async function flSaveBundle(store,xx,buf,emptyAs){
  const dv=new DataView(buf);let off=1024;const items=[];
  for(let yy=0;yy<256;yy++){const n=dv.getUint32(yy*4,true);items.push([(xx<<8)|yy,n?buf.slice(off,off+n):emptyAs]);off+=n}
  await flTx(store,"readwrite",s=>{for(const [k,v] of items)s.put(v,k)});
}
async function flDownload(){
  if(FLOCAL.busy)return;FLOCAL.busy=true;FLOCAL.frac=0;flUI();
  if(typeof finderHold==="function")finderHold("dl",true);
  try{
    try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}
    await finderManifest();const fpB=FINDER.build;
    const mhm=await ARCHIVE.mhManifest(),vmm=await vmManifest(),vmB=vmm&&vmm.built;
    const prev=await flMetaGet("ready")||{},done=await flMetaGet("done")||{};
    /* a different build: its saved parts are cleared first */
    for(const [k,b] of [["fp",fpB],["mh",mhm.build],["vm",vmB]])if(done[k+"B"]!==b){await flTx(k,"readwrite",s=>s.clear());done[k+"B"]=b;done[k]=[];delete prev[k]}
    /* the bundles that exist (pack/index.json, written with them) */
    const list=async k=>{const r=await fetch(k+"/pack/index.json?b="+(k==="fp"?fpB:mhm.build),{cache:"no-store"});if(!r.ok)throw new Error(k+" packs "+r.status);return (await r.json()).map(x=>parseInt(x,16))};
    const fpX=await list("fp"),mhX=await list("mh");
    const jobs=[];
    for(const x of fpX)if(!done.fp.includes(x))jobs.push({k:"fp",x,w:0.63});
    for(const x of mhX)if(!done.mh.includes(x))jobs.push({k:"mh",x,w:0.53});
    if(vmB)for(let x=0;x<64;x++)if(!done.vm.includes(x))jobs.push({k:"vm",x,w:0.23});
    const total=jobs.reduce((a,j)=>a+j.w,0)+(FLOCAL.model?0:78)||1;let got=0,i=0,saving=Promise.resolve();
    const step=w=>{got+=w;FLOCAL.frac=Math.min(0.99,got/total);flUI()};
    async function worker(){while(i<jobs.length){const j=jobs[i++];
      if(j.k==="vm"){const r=await fetch("vm/"+flHex(j.x)+".json?b="+encodeURIComponent(vmB),{cache:"no-store"});if(!r.ok&&r.status!==404)throw new Error("vm "+r.status);
        const v=r.ok?await r.json():{};await flTx("vm","readwrite",st=>st.put(v,j.x))}
      else{const url=j.k+"/pack/"+flHex(j.x)+".bin?b="+(j.k==="fp"?fpB:mhm.build);const buf=await flFetch(url);
        if(buf)await flSaveBundle(j.k,j.x,buf,j.k==="fp"?FL_EMPTY:new ArrayBuffer(0))}
      done[j.k].push(j.x);saving=saving.then(()=>flMetaSet("done",done));step(j.w)}}
    await Promise.all([worker(),worker(),worker(),worker()]);await saving;
    const ready={fp:fpB,mh:mhm.build,vm:vmB||null,model:prev.model||false,date:FINDER.man&&FINDER.man.built||""};
    await flMetaSet("ready",ready);Object.assign(FLOCAL,ready);flUI();
    /* the speech model: loading it once makes the browser keep it */
    if(!FLOCAL.model){
      try{const old=AYAH.onModel;AYAH.onModel=f=>{FLOCAL.frac=Math.min(0.99,(got+f*78)/total);flUI()};
        /* one second of silence through the speech model: it is downloaded and kept, and a failure is reported */
        try{await Promise.race([ayahTranscribe(new Float32Array(16000)),new Promise((_,rej)=>setTimeout(()=>rej(new Error("model timeout")),600000))])}
        finally{AYAH.onModel=old}
        ready.model=true;FLOCAL.model=true;await flMetaSet("ready",ready)}catch(e){}
    }
    toast(t("flDone"));
  }catch(e){
    toast(t(e&&e.name==="QuotaExceededError"?"flFull":"flFail"));
  }finally{FLOCAL.busy=false;flUI();if(typeof finderHold==="function")finderHold("dl",false)}
}
async function flRemove(){
  if(FLOCAL.busy)return;
  try{for(const s of ["fp","mh","vm","meta"])await flTx(s,"readwrite",x=>x.clear())}catch(e){}
  Object.assign(FLOCAL,{fp:null,mh:null,vm:null,model:false});FLOCAL.pk=null;FINDER.shards.clear();flUI();toast(t("flGone"));
}

/* ---------- the card on the finder screen ---------- */
function flUI(){
  const box=document.getElementById("fLocal");if(!box)return;
  const title=box.querySelector("b"),tx=box.querySelector("small"),btn=box.querySelector("button"),pb=box.querySelector(".fprog");
  const size=FLOCAL.model?211:289;
  if(FLOCAL.busy){title.textContent=t("flTitle");tx.textContent=fx("flBusy",{p:numFmt(Math.round(FLOCAL.frac*100))+"%"});btn.hidden=true;pb.hidden=false;pb.firstElementChild.style.width=Math.round(FLOCAL.frac*100)+"%";box.className="flocal busy";return}
  pb.hidden=true;btn.hidden=false;
  const cur=FINDER.build,saved=!!FLOCAL.fp;
  if(saved&&cur&&FLOCAL.fp!==cur){title.textContent=t("flOld");tx.textContent=fx("flOldTx",{n:numFmt(size)});btn.textContent=t("flUpd");btn.dataset.a="get";box.className="flocal old";return}
  if(saved){title.textContent=t("flReady");tx.textContent=fx("flReadyTx",{d:FLOCAL.date||"—"});btn.textContent=t("flDel");btn.dataset.a="del";box.className="flocal ready";return}
  title.textContent=t("flTitle");tx.textContent=fx("flTx",{n:numFmt(size)});btn.textContent=t("flGet");btn.dataset.a="get";box.className="flocal";
}
/* a copy already saved on the phone is still used, though the card that offered the download was removed (8 Dec) */
flInit();
(()=>{const box=document.getElementById("fLocal");if(!box)return;
  box.querySelector("button").addEventListener("click",e=>{if(e.currentTarget.dataset.a==="del")flRemove();else flDownload()});
  /* the saved copy is compared with the current index as soon as the index list is known */
  finderManifest().then(flUI).catch(()=>{});
})();
/* the card follows a change of language, and is refreshed when the finder screen opens */
{const _a=applyLang;applyLang=function(){_a.apply(this,arguments);try{flUI()}catch(e){}};
 const _s=show;show=function(id){_s(id);if(id==="finder")try{flUI()}catch(e){}}}
