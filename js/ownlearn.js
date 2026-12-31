/* Everyone's memory (v237): what the owner's phone recognises is remembered by every phone (docs/RECOGNITION-LEARNING.md, section 1.3).
   The list is kept in a small repository of its own, m1.json, m2.json ... ({"entries":[...]}), which every phone reads when a clip is
   searched. Only a phone with that repository's key can add to it; the key is typed in on the phone (About, five taps on the
   version), stays there and is sent only to api.github.com. Sent: the clip's sound points (numbers the sound can't be made from
   again), the recording, the place and the change. Never the sound.
   What is read is taken as data only: each field is checked and the card is built here from numbers and known codes, so a wrong or
   foreign entry can never put text or code into the app. A card from it is "high" at most, as with every shared clip. */
const OWN={repo:"zainxali1390/tilawat-finder-memory",api:"https://api.github.com/repos/",raw:"https://raw.githubusercontent.com/",
  key:"abq-ownkey",q:"abq-ownq",list:[],at:0,fresh:3e5,part:6e5,maxQ:20,parts:20,wait:4000,busy:null};
Object.assign(I18N.en,{owTitle:"Everyone's memory",owTx:"With the key on this phone, every clip it recognises as a confirmed match is remembered in everyone's app. Weaker matches are added only when you tap Yes. Only numbers made from the sound are sent, never the clip.",
  owPh:"Paste the key",owOn:"Turn on",owOff:"Turn off on this phone",owIs:"On. Clips remembered for everyone: {n}.",owWait:"Waiting to be sent: {n}.",owBad:"This key can't add to the list. Check that it is for tilawat-finder-memory with Contents: Read and write.",
  owNet:"Could not reach GitHub. Try again.",owDone:"Remembered for everyone",owLater:"Not sent yet. It will be sent with the next search.",owKey:"The key no longer works. Paste a new one in About.",owDel:"Remove this clip from everyone's app?",owGone:"Removed for everyone"});
Object.assign(I18N.ar,{owTitle:"ذاكرة الجميع",owTx:"بوجود المفتاح على هذا الهاتف، يُحفظ كل مقطع يتعرّف عليه بنتيجة مؤكدة في تطبيق الجميع. النتائج الأضعف تُضاف فقط عند الضغط على نعم. تُرسَل أرقام من الصوت فقط، ولا يُرسَل المقطع أبدًا.",
  owPh:"ألصق المفتاح",owOn:"تشغيل",owOff:"إيقاف على هذا الهاتف",owIs:"مفعّل. {n} مقطعًا محفوظًا للجميع.",owWait:"{n} بانتظار الإرسال.",owBad:"هذا المفتاح لا يستطيع الإضافة إلى القائمة.",
  owNet:"تعذّر الوصول إلى GitHub. حاول مرة أخرى.",owDone:"حُفظ للجميع",owLater:"لم يُرسَل بعد. سيُرسَل مع البحث التالي.",owKey:"لم يعد المفتاح يعمل. ألصق مفتاحًا جديدًا في صفحة حول.",owDel:"إزالة هذا المقطع من تطبيق الجميع؟",owGone:"أُزيل للجميع"});
const ownKey=()=>{try{return localStorage.getItem(OWN.key)||""}catch(e){return ""}};
const ownQ=()=>{const q=lsGet(OWN.q);return Array.isArray(q)?q:[]};

/* ---------- reading (every phone) ---------- */
const ownNum=(x,a,b)=>typeof x==="number"&&isFinite(x)&&x>=a&&x<=b;
function ownClean(e){
  if(!e||typeof e!=="object"||typeof e.id!=="string"||!/^[\w-]{4,40}$/.test(e.id)||typeof e.lm!=="string"||e.lm.length>33000||e.lm.length<160||!/^[A-Za-z0-9+/]+=*$/.test(e.lm))return null;
  if(typeof e.code!=="string"||!trFromCode(e.code)||!["confirmed","high","possible"].includes(e.level))return null;
  if(![e.start,e.end].every(x=>ownNum(x,0,4e4))||![e.clipA,e.clipB].every(x=>ownNum(x,0,4e3))||e.end<=e.start||e.clipB<=e.clipA||!ownNum(e.k,.5,2)||!ownNum(e.semis,-13,13))return null;
  const copies=(Array.isArray(e.copies)?e.copies:[]).slice(0,12).filter(c=>c&&typeof c.code==="string"&&trFromCode(c.code)&&ownNum(c.start,0,4e4)&&ownNum(c.end,0,4e4)).map(c=>({code:c.code,start:c.start,end:c.end}));
  const card={code:e.code,level:e.level,start:e.start,end:e.end,clipA:e.clipA,clipB:e.clipB,tempo:e.k,shift:e.semis,copies,reasons:[]},v=e.v4;
  if(Array.isArray(v)&&v.length===4&&v.every(Number.isInteger)&&[[v[0],v[1]],[v[2],v[3]]].every(([s,a])=>s>=1&&s<=114&&a>=1&&a<=SURAHS[s-1][2]))card.mapVerse={surah:v[0],ayah:v[1],surah2:v[2],ayah2:v[3],level:"confirmed",conf:60,alts:[]};
  return {id:e.id,code:e.code,start:e.start,end:e.end,clipA:e.clipA,clipB:e.clipB,k:e.k,semis:e.semis,level:e.level,lm:e.lm,card,shared:true,checked:true,own:true};
}
async function ownRead(force){
  if(!force&&OWN.at&&Date.now()-OWN.at<OWN.fresh)return OWN.list;
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),OWN.wait),out=[];
  try{
    for(let n=1;n<=OWN.parts;n++){
      const r=await fetch(OWN.raw+OWN.repo+"/HEAD/m"+n+".json",{cache:"no-cache",signal:c.signal});
      if(r.status===404)break;if(!r.ok)throw 0;
      const tx=await r.text();for(const e of JSON.parse(tx).entries||[]){const x=ownClean(e);if(x)out.push(x)}
      if(tx.length<OWN.part)break;   /* the next part is started only when this one is full */
    }
    /* one just added from this phone may not be in the public copy yet */
    for(const e of OWN.mine||[])if(!out.some(x=>x.id===e.id))out.push(e);
    OWN.list=out.filter(e=>!(OWN.gone||[]).includes(e.id));OWN.at=Date.now();
  }catch(e){OWN.at=Date.now()-OWN.fresh+3e4}   /* offline or slow: what was read before is used, and it is asked again in half a minute */
  finally{clearTimeout(tm)}
  return OWN.list;
}
const _learnSharedO=learnShared;learnShared=async function(){const [a,b]=await Promise.all([_learnSharedO(),ownRead()]);return a.concat(b)};
LEARN.shared=learnShared;

/* ---------- adding (only a phone with the key) ---------- */
async function ownApi(path,opt){
  const r=await fetch(OWN.api+OWN.repo+path,Object.assign({cache:"no-store"},opt,{headers:{accept:"application/vnd.github+json",authorization:"Bearer "+ownKey()}}));
  if(r.status===401||r.status===403)throw Object.assign(new Error("key"),{key:true});return r;
}
const ownB64=s=>{const u=new TextEncoder().encode(s);let o="";for(let i=0;i<u.length;i+=8192)o+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(o)};
async function ownPart(n){
  const r=await ownApi("/contents/m"+n+".json");if(r.status===404)return null;if(!r.ok)throw new Error("net");const j=await r.json();
  let tx=j.content?new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\s/g,"")),c=>c.charCodeAt(0))):"";
  if(!tx){const b=await ownApi("/git/blobs/"+j.sha);if(!b.ok)throw new Error("net");tx=new TextDecoder().decode(Uint8Array.from(atob((await b.json()).content.replace(/\s/g,"")),c=>c.charCodeAt(0)))}
  const e=JSON.parse(tx).entries;if(!Array.isArray(e))throw new Error("net");   /* never written over when it can't be read */
  return {n,sha:j.sha,size:tx.length,entries:e};
}
/* the public list carries no name or address: only this label */
const OWN_BY={name:"Tilawat finder",email:"finder@users.noreply.github.com"};
async function ownPut(p,msg){
  const r=await ownApi("/contents/m"+p.n+".json",{method:"PUT",body:JSON.stringify(Object.assign({message:msg,content:ownB64(JSON.stringify({entries:p.entries})),author:OWN_BY,committer:OWN_BY},p.sha?{sha:p.sha}:{}))});
  if(r.status===409||r.status===422)return false;if(!r.ok)throw new Error("net");return true;
}
/* the same sound as a clip already in the list, for the same recording */
const ownHas=(list,e)=>{const p=learnUnpack(e.lm);return list.some(o=>{if(o.id===e.id)return true;if(o.code!==e.code&&!(o.copies||o.card&&o.card.copies||[]).some(c=>c.code===e.code))return false;
  const a=learnAlign(p,o);return a&&a.s>=60&&a.s>=.5*a.share&&a.s>=.8*new Set(p.map(x=>x[1])).size})};
/* everything waiting goes out in one write; kept waiting until GitHub has it. {n: added, err} */
function ownFlush(){return OWN.busy||(OWN.busy=ownFlush1().finally(()=>{OWN.busy=null}))}
async function ownFlush1(){
  if(!ownKey()||!ownQ().length)return {n:0};
  try{
    for(let tries=0;tries<4;tries++){
      const q=ownQ();let p=null,all=[];
      for(let n=1;n<=OWN.parts;n++){const x=await ownPart(n);if(!x){p=p&&p.size<OWN.part?p:{n,entries:[],size:0};break}all=all.concat(x.entries);p=x}
      if(p.size>=OWN.part)throw new Error("full");
      const add=[];for(const e of q)if(!ownHas(all.concat(add),e))add.push(e);
      if(add.length){p.entries=p.entries.concat(add);if(!await ownPut(p,add.length===1?"One clip remembered":add.length+" clips remembered")){await new Promise(r=>setTimeout(r,400*(tries+1)));continue}}
      const ids=new Set(q.map(e=>e.id));lsSet(OWN.q,ownQ().filter(e=>!ids.has(e.id)));
      const mine=add.map(e=>ownClean(e)).filter(Boolean);OWN.mine=(OWN.mine||[]).concat(mine);OWN.list=OWN.list.concat(mine);
      return {n:add.length,total:all.length+add.length};
    }
    throw new Error("net");
  }catch(e){return {n:0,err:e.key?"key":"net"}}
}
/* an entry for the list, from a result card; its id is made from the clip's own points, so the same result is never added twice */
async function ownEntry(r,x){return ownFrom(learnEntry(r,learnCardPoints(x,r),"ok"),r)}
function ownFrom(e,r){
  let h=5381;for(const c of e.code+e.lm)h=(h*33^c.charCodeAt(0))>>>0;const mv=r&&(r.verse&&r.verse.place||r.mapVerse),v=mv&&[mv.surah,mv.ayah,mv.surah2||mv.surah,mv.ayah2||mv.ayah];
  const o={id:"own-"+h.toString(36)+"-"+e.lm.length.toString(36),code:e.code,start:e.start,end:e.end,clipA:e.clipA,clipB:e.clipB,k:+(+e.k).toFixed(4),semis:+(+e.semis).toFixed(2),level:e.level,
    copies:((r&&r.copies)||[]).slice(0,12).map(c=>({code:c.code,start:+(+c.start).toFixed(2),end:+(+c.end).toFixed(2)})),lm:e.lm};
  if(v&&v.every(Number.isInteger))o.v4=v;return ownClean(o)?o:null;
}
function ownQueue(L){const q=ownQ();for(const e of L)if(e&&!q.some(x=>x.id===e.id))q.push(e);lsSet(OWN.q,q.slice(-OWN.maxQ))}
async function ownSend(L){
  if(!L.length&&!ownQ().length)return;ownQueue(L);const r=await ownFlush();
  if(r.n)toast(t("owDone"));else if(r.err&&L.length)toast(t(r.err==="key"?"owKey":"owLater"));
}
/* after a search: its confirmed cards. A remembered card is in a list already */
const _finderRenderO=finderRender;finderRender=function(list,...a){
  const o=_finderRenderO(list,...a);
  if(ownKey()&&!FINDER.exclude&&FINDER.last){const blob=FINDER.last;
    setTimeout(async()=>{try{
      const L=(list||[]).filter(r=>r.level==="confirmed"&&!r.learned&&!r.learnedShared);if(!L.length){if(ownQ().length)await ownFlush();return}
      const x=await learnClip();if(FINDER.last!==blob)return;const E=[];for(const r of L)E.push(await ownEntry(r,x));await ownSend(E.filter(Boolean))}catch(e){console.warn("own",e)}},1200)}
  return o;
};
/* Yes under any card adds it too; No under a card that came from this list offers to take it out for everyone */
const _learnMarkO=learnMark;learnMark=async function(r,ok){
  const e=await _learnMarkO(r,ok);
  if(ownKey()&&ok&&!r.learnedShared){const o=ownFrom(e,r);if(o)ownSend([o]).catch(()=>{})}
  if(ownKey()&&!ok&&/^own-/.test(r.sharedId||"")&&confirm(t("owDel")))ownRemove(r.sharedId).then(k=>toast(t(k?"owGone":"owNet")));
  return e;
};
LEARN.mark=learnMark;
async function ownRemove(id){
  try{for(let tries=0;tries<4;tries++){let hit=false,ok=true;
    for(let n=1;n<=OWN.parts;n++){const p=await ownPart(n);if(!p)break;const k=p.entries.filter(e=>e.id!==id);if(k.length===p.entries.length)continue;hit=true;p.entries=k;ok=await ownPut(p,"One clip taken out");break}
    if(ok){OWN.gone=(OWN.gone||[]).concat(id);OWN.mine=(OWN.mine||[]).filter(e=>e.id!==id);OWN.list=OWN.list.filter(e=>e.id!==id);return true}}}catch(e){}
  return false;
}

/* ---------- the key: About, five taps on the version ---------- */
async function ownSheet(msg){
  sheetMode="own";$("#sheetTitle").textContent=t("owTitle");const on=!!ownKey(),w=ownQ().length;
  $("#sheetBody").innerHTML=`<div class="ownbox"><p>${t("owTx")}</p>`+(on?`<p class="ownst"><b>${fx("owIs",{n:numFmt(OWN.total??OWN.list.length)})}</b>${w?" "+fx("owWait",{n:numFmt(w)}):""}</p>`:`<input id="ownIn" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${t("owPh")}" aria-label="${t("owPh")}">`)
    +(msg?`<p class="ownmsg" role="alert">${t(msg)}</p>`:"")+`<button class="${on?"fbtn2":"btn-gold"}" data-own="${on?"off":"on"}">${t(on?"owOff":"owOn")}</button></div>`;
  $("#scrim").classList.add("on");$("#sheet").classList.add("on");
}
async function ownOn(k){
  lsPut(OWN.key,k.trim());
  try{ /* a tiny unnamed blob: proves the key may write, and changes nothing in the list (409: the repository is still empty) */
    const r=await ownApi("/git/blobs",{method:"POST",body:JSON.stringify({content:"ok"})});
    if(r.status===404)throw Object.assign(new Error("key"),{key:true});if(!r.ok&&r.status!==409)throw new Error("net");
    /* what was marked Yes on this phone before comes along */
    ownQueue((await learnAll("ok")).map(e=>{try{return ownFrom(e,e.card)}catch(x){return null}}).filter(Boolean));
    const f=await ownFlush();if(f.err==="key")throw Object.assign(new Error("key"),{key:true});
    OWN.total=f.total;if(f.total==null){await ownRead(true);OWN.total=OWN.list.length}
    return "";
  }catch(e){lsPut(OWN.key,"");return e.key?"owBad":"owNet"}
}
function lsPut(k,v){try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}
$("#sheetBody").addEventListener("click",async e=>{
  const b=e.target.closest("[data-own]");if(!b)return;
  if(b.dataset.own==="off"){lsPut(OWN.key,"");ownSheet();return}
  const k=$("#ownIn").value.trim();if(!k)return;b.disabled=true;ownSheet(await ownOn(k));
});
(()=>{const v=$('#about [data-i18n="version"]');if(!v)return;let n=0,at=0;v.parentNode.addEventListener("click",()=>{const d=Date.now();n=d-at<900?n+1:1;at=d;if(n>=5){n=0;OWN.total=null;ownSheet();if(ownKey())ownRead(true).then(()=>{if($(".ownst"))ownSheet()})}})})();
