/* One-time "New recitation" pop-up.
   NEW_RECS lists recordings announced as new (add an entry only when a new recitation is released, never for fixes).
   Each person sees each entry once, the first time they open the app after it was added; seen ids are kept on the device.
   Several unseen entries show together in one pop-up. */
const NEW_RECS=[
  {id:"2026-12-hud-aqsa-1965",file:"rn-032.mp3"},
  {id:"2026-12-qiyamah-egr-1950s",file:"egr-010.mp3"},
  {id:"2026-12-qamar-takwir-un030",file:"un-030.mp3"},
  {id:"2026-12-hijr-damascus-sy050",file:"sy-050.mp3"}
];
const NR_KEY="seenNewRecs";
function nrSeen(){try{return JSON.parse(localStorage.getItem(NR_KEY)||"[]")}catch(e){return[]}}
function nrMark(ids){try{localStorage.setItem(NR_KEY,JSON.stringify([...new Set(nrSeen().concat(ids))]))}catch(e){}}
function nrFind(file){
  for(let ai=0;ai<AREAS.length;ai++)for(let si=0;si<AREAS[ai].secs.length;si++){const it=AREAS[ai].secs[si].items;
    for(let ii=0;ii<it.length;ii++)if(it[ii][1]===file)return egTrack(ai,si,ii)}
  return null;
}
function nrLen(tr){const s=(typeof AREA_LEN==="object"&&AREA_LEN)?AREA_LEN[tr.k.replace(/^eg:/,"")]:0;return s?fmtT(s):""}
function nrDecade(y){const m=String(y||"").match(/(19\d)\d/);return m?m[1]+"0s":""}
function nrCard(tr,i){
  const ar=isAr(),place=ar?tr.pAr:tr.pEn,len=nrLen(tr);
  return `<div class="nrrec" data-nri="${i}"><div class="nrtx"><b>${trTitle(tr)}</b><small lang="ar" dir="rtl">${ar?"":tr.tAr}</small><small>${[place,tr.y,len].filter(Boolean).join(" · ")}</small></div>
    <button class="playc" aria-label="${t("nrListen")}">${ic("play")}</button></div>`;
}
const NR_STAR='<path d="M8 1l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="currentColor"/>';
function nrShow(list){
  const box=document.createElement("div");box.className="nrpop";box.id="nrPop";
  box.innerHTML=`<div class="nrbox fbox" role="dialog" aria-modal="true">
    <button class="fx nrx" aria-label="${t("nrLater")}">${ic("close")}</button>
    <div class="orn"><i></i><svg viewBox="0 0 16 16">${NR_STAR}</svg><i></i></div>
    <h3>${t(list.length>1?"nrNewN":"nrNew")}</h3>
    <div class="nrlist">${list.map((x,i)=>nrCard(x.tr,i)).join("")}</div>
    <div class="ft"><button class="nrgo">${ic("play")}<span>${t("nrListen")}</span></button></div>
    <button class="nrlater">${t("nrLater")}</button></div>`;
  document.body.append(box);
  const close=()=>{nrMark(list.map(x=>x.id));box.remove()};
  const play=i=>{close();playTrack(list[i].tr,{});go("player")};
  box.addEventListener("click",e=>{
    const p=e.target.closest("[data-nri]");if(p){play(+p.dataset.nri);return}
    if(e.target.closest(".nrgo")){play(0);return}
    if(e.target.closest(".nrlater,.nrx")||e.target===box)close();
  });
}
function nrCheck(){
  /* a brand-new install (language not picked yet) starts with everything already counted as seen */
  if(!S.lang){nrMark(NEW_RECS.map(x=>x.id));return}
  const seen=nrSeen(),list=NEW_RECS.filter(x=>!seen.includes(x.id)).map(x=>({id:x.id,tr:nrFind(x.file)})).filter(x=>x.tr);
  if(list.length)setTimeout(()=>nrShow(list),900);
}
Object.assign(I18N.en,{nrNew:"New recitation",nrNewN:"New recitations",nrListen:"Listen now",nrLater:"Later"});
Object.assign(I18N.ar,{nrNew:"تلاوة جديدة",nrNewN:"تلاوات جديدة",nrListen:"استمع الآن",nrLater:"لاحقًا"});
Object.assign(I18N.ur,{nrNew:"نئی تلاوت",nrNewN:"نئی تلاوتیں",nrListen:"ابھی سنیں",nrLater:"بعد میں"});
Object.assign(I18N.fr,{nrNew:"Nouvelle récitation",nrNewN:"Nouvelles récitations",nrListen:"Écouter",nrLater:"Plus tard"});
Object.assign(I18N.de,{nrNew:"Neue Rezitation",nrNewN:"Neue Rezitationen",nrListen:"Jetzt hören",nrLater:"Später"});
Object.assign(I18N.tr,{nrNew:"Yeni tilavet",nrNewN:"Yeni tilavetler",nrListen:"Şimdi dinle",nrLater:"Sonra"});
nrCheck();
