/* Pinned moments: save a moment in a recitation ("5:56"), jump back to it later.
   Saved in S.pins = { trackKey: { tr: track, m: [seconds, ...] } } with the other settings. */
if(!S.pins||typeof S.pins!=="object"||Array.isArray(S.pins))S.pins={};
if(!P.pin)P.pin='<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/>';

Object.assign(I18N.en,{pin:"Pin",pinThis:"Pin this moment",pinned:"Pinned at {t}",pinExists:"Already pinned at {t}",pinDel:"Pin removed",pinsTitle:"Pinned moments",pinsEnd:"Your pinned moments are kept in Favourites",pinGo:"Play from {t}",pinWait:"Start the recitation first"});
Object.assign(I18N.ar,{pin:"تثبيت",pinThis:"ثبّت هذه اللحظة",pinned:"تم التثبيت عند {t}",pinExists:"مثبّت مسبقًا عند {t}",pinDel:"تمت إزالة التثبيت",pinsTitle:"اللحظات المثبّتة",pinsEnd:"لحظاتك المثبّتة محفوظة في المفضلة",pinGo:"شغّل من {t}",pinWait:"شغّل التلاوة أولًا"});
Object.assign(I18N.fr,{pin:"Épingler",pinThis:"Épingler ce moment",pinned:"Épinglé à {t}",pinExists:"Déjà épinglé à {t}",pinDel:"Épingle supprimée",pinsTitle:"Moments épinglés",pinsEnd:"Vos moments épinglés sont dans les Favoris",pinGo:"Lire depuis {t}",pinWait:"Lancez d'abord la récitation"});
Object.assign(I18N.de,{pin:"Merken",pinThis:"Diese Stelle merken",pinned:"Gemerkt bei {t}",pinExists:"Schon gemerkt bei {t}",pinDel:"Markierung entfernt",pinsTitle:"Gemerkte Stellen",pinsEnd:"Deine gemerkten Stellen findest du in den Favoriten",pinGo:"Ab {t} abspielen",pinWait:"Starte zuerst die Rezitation"});
Object.assign(I18N.tr,{pin:"İşaretle",pinThis:"Bu anı işaretle",pinned:"{t} işaretlendi",pinExists:"{t} zaten işaretli",pinDel:"İşaret kaldırıldı",pinsTitle:"İşaretli anlar",pinsEnd:"İşaretli anların Favoriler'de",pinGo:"{t} itibarıyla çal",pinWait:"Önce kıraati başlat"});
const pinT=(k,v)=>t(k).replace("{t}",v);

const pinsOf=k=>((S.pins[k]&&S.pins[k].m)||[]).slice().sort((a,b)=>a-b);
/* where the current phrase began: reads the last ~45 s of the recording, finds the latest pause (a stretch
   clearly quieter than his voice) before the moment pressed, and returns the time he starts again after it.
   Returns null when the audio can't be read (no connection, no CORS), so the pin falls back to the moment pressed */
async function phraseStart(url,at,dur,sub){
  const W=45,from=Math.max(0,at-W);
  let ab,t0=0;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC||!url)return null;
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),12000);
  try{
    let res=await fetch(url,{headers:{Range:"bytes=0-1"},signal:ctl.signal});
    const cr=res.headers.get("Content-Range"),total=cr&&+cr.split("/")[1];
    let buf;
    if(res.status===206&&total&&dur){
      const bps=total/dur,b0=Math.floor(from*bps),b1=Math.min(total-1,Math.ceil((at+8)*bps));
      res=await fetch(url,{headers:{Range:`bytes=${b0}-${b1}`},signal:ctl.signal});
      if(res.status!==206)return null;
      buf=await res.arrayBuffer();t0=b0/bps;
    }else{
      /* no ranges (an app file or a blob): small enough to read whole */
      if(total&&total>40e6)return null;
      res=await fetch(url,{signal:ctl.signal});if(!res.ok)return null;buf=await res.arrayBuffer();
    }
    const ac=new AC();
    try{ab=await new Promise((ok,no)=>{const p=ac.decodeAudioData(buf,ok,no);if(p&&p.then)p.then(ok,no)})}finally{try{ac.close()}catch(e){}}
  }catch(e){return null}finally{clearTimeout(to)}
  /* loudness in 50 ms frames, in dB */
  const x=ab.getChannelData(0),sr=ab.sampleRate,hop=Math.round(sr*0.05),db=[];
  for(let i=0;i+hop<=x.length;i+=hop){let e=0;for(let j=i;j<i+hop;j++)e+=x[j]*x[j];db.push(10*Math.log10(e/hop+1e-10))}
  if(db.length<20)return null;
  const srt=db.slice().sort((a,b)=>a-b),lo=srt[Math.floor(srt.length*0.1)],hi=srt[Math.floor(srt.length*0.9)];
  if(hi-lo<8)return null;   // no clear difference between voice and pause
  const thr=lo+(hi-lo)*0.35,quiet=db.map(v=>v<thr);
  const s=pinPick(quiet,(at-t0)/0.05,t0,sub);
  return s==null&&from===0?0:s;   // reached the start of the recording
}
/* Khalaf 'an Hamza reads with sakt: a short stop without a breath before a hamza (الْ|أَرض, قَدْ | أَفلح), in the middle of
   the verse. It is as long as a quick breath, so its length alone can't tell them apart; the measured word timings
   (at/, see subtitles.js) say which words the pause falls between.
   "sakt": he only stopped before a hamza and went on; "in": a dip inside a stretch he read without stopping;
   "break": a new verse, words said again, or a stop between other words; null: the words there are not known */
const PIN_SUKUN=/[\u06e1\u064b-\u064d\u08f0-\u08f2\u0657\u065e\u0656][اى]?$/,PIN_HAMZA=/^[أإآء]/,PIN_IN=/\u06e1\u0640?[\u064b-\u0650]?[أإآءؤئ\u0654]/;
function pinPause(d,a,e){
  if(!d||!d.p||!d.p.length)return null;
  if((d.u||[]).some(([x,y])=>x/100<e+0.5&&y/100>a-0.5))return null;
  const p=d.p;let i=-1;while(i+1<p.length&&p[i+1][0]/100<=e+0.45)i++;
  if(i<0)return null;
  const x=p[i],st=j=>j?x[6]&&x[6][j-1]!=null?(x[0]+x[6][j-1])/100:Infinity:x[0]/100;
  let j=0;while(j<x[5]-x[4]&&st(j+1)<=e+0.45)j++;
  const w=x[4]+j,ws=d.words(x);if(!ws||!ws[w])return null;
  if(st(j)<a-0.3){   // the pause comes after this word began
    if(x[2]&&PIN_IN.test(ws[w])&&a-st(j)<8)return "sakt";
    return e<x[1]/100?"in":a-x[1]/100>3?null:"break"}
  const q=j?null:p[i-1];
  if(!x[2]||(!j&&(!q||q[2]!==x[2]||q[3]!==x[3])))return "break";
  const before=j?w-1:q[5];
  if(before===w)return PIN_IN.test(ws[w])?"sakt":"break";
  if(before!==w-1)return "break";
  return PIN_HAMZA.test(ws[w])&&PIN_SUKUN.test(ws[w-1].replace(/[\u06d6-\u06dc\u06e2\u06ed]/g,""))?"sakt":j?"in":"break";
}
/* from the frame pressed, back to the latest pause of at least 0.6 s where a phrase really begins; the time he starts again
   after it (0.3 s early), or null. quiet: one flag per 50 ms, the first at t0 seconds */
function pinPick(quiet,frame,t0,d){
  const need=12,n=quiet.length;let i=Math.min(n-1,Math.max(0,Math.round(frame))),first=null,skip=false;
  const start=k=>Math.max(0,t0+k*0.05-0.3);
  /* pressed during a pause: the next phrase starts where it ends */
  if(quiet[i])while(i<n-1&&quiet[i+1])i++;
  const press=Math.min(n-1,Math.max(0,Math.round(frame)));
  for(;i>=0;i--){
    if(!quiet[i])continue;
    const e=i+1;while(i>0&&quiet[i-1])i--;
    const len=e-i;if(len<need)continue;
    if(e>=n&&press>=i)return null;
    /* 1.6 s or more is a breath; a shorter one counts unless the words show he only stopped before a hamza or not at all.
       Where the words are not known, a pause under 1.2 s is used only if there is no longer one before it */
    const k=len>=32?"break":pinPause(d,t0+i*0.05,t0+e*0.05);
    if(k==="break"||(k===null&&(len>=24||!d)))return skip?Math.max(start(e),pinText(d,t0+press*0.05)):start(e);
    if(k===null&&first===null)first=start(e);
    skip=true;
  }
  if(!skip)return null;
  const x=pinText(d,t0+press*0.05);
  return x>=t0?Math.max(x,first||0):first;
}
/* a pause can be hidden by the crowd: the latest place, by the words, where he began a verse or went back to say words again
   after at least 0.5 s without a letter (0.4 s early); -1 when there is none */
function pinText(d,t){
  if(d&&d.p)for(let i=d.p.length-1;i>0;i--){
    const x=d.p[i],q=d.p[i-1];if(x[0]/100>t||x[0]-q[1]<50)continue;
    if(x[2]!==q[2]||x[3]!==q[3]||x[4]<q[5])return x[0]/100-0.4;
  }
  return -1;
}
/* the word timings of a recording, with its words; null when it has none or they can't be loaded in 3 s */
async function pinWords(tr){
  if(typeof subCode!=="function")return null;
  try{
    const c=subCode(tr);if(!c)return null;
    const r=await Promise.race([Promise.all([subLoad(c),subQuran()]),new Promise(ok=>setTimeout(()=>ok(null),3000))]);
    return r&&r[0]&&r[1]?{p:r[0].p,u:r[0].u,words:subWords}:null;
  }catch(e){return null}
}
let _pinBusy=false;
async function addPin(){
  if(!cur||!isFinite(au.duration)||!au.duration){toast(t("pinWait"));return}
  if(_pinBusy)return;_pinBusy=true;
  const tr=cur,now=au.currentTime||0;
  let at=Math.floor(now);
  try{const s=await phraseStart(au.currentSrc||resolveUrl(tr.url),now,au.duration,await pinWords(tr));if(s!=null&&s-now<=8&&now-s<=46)at=Math.floor(s)}catch(e){}
  _pinBusy=false;
  const m=pinsOf(tr.k);
  const near=m.find(x=>Math.abs(x-at)<=3);
  if(near!=null){toast(pinT("pinExists",fmt(near)));return}
  S.pins[tr.k]={tr,m:m.concat(at).sort((a,b)=>a-b)};save();
  renderPins(true);toast(pinT("pinned",fmt(at)));
  if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){}
}
function delPin(k,at){
  const e=S.pins[k];if(!e)return;
  e.m=e.m.filter(x=>x!==at);if(!e.m.length)delete S.pins[k];
  save();renderPins(true);renderPinList();toast(t("pinDel"));
}
function goPin(k,at){
  if(cur&&cur.k===k){seekTo(at);au.play().catch(()=>{});return}
  const e=S.pins[k];if(!e)return;
  playTrack(e.tr,{at});
}
const chipHTML=(k,at,near)=>`<span class="pchip${near?" near":""}"><button class="pgo" data-pgo="${at}" data-pk="${encodeURIComponent(k)}" aria-label="${pinT("pinGo",fmt(at))}">${ic("play")}${fmt(at)}</button><button class="px" data-pdel="${at}" data-pk="${encodeURIComponent(k)}" aria-label="${t("pinDel")}">${ic("x")}</button></span>`;
/* the row under each seek bar, and the ticks on the bar */
let _pinSig="";
function renderPins(force){
  const has=!!cur&&!cur.yt,m=has?pinsOf(cur.k):[],c=au.currentTime||0,d=au.duration;
  /* only redraw when something changed, so a finger on a pin is never interrupted */
  const sig=[has&&cur.k,m.join(","),m.map(at=>Math.abs(c-at)<2?1:0).join(""),isFinite(d)?Math.round(d):0,S.lang,document.documentElement.dir].join("|");
  if(sig===_pinSig&&force!==true)return;_pinSig=sig;
  ["np","pl"].forEach(id=>{
    const row=$("#"+id+"Pins");if(!row)return;
    if(id==="np"){const pb=$("#npPinBtn");if(pb){pb.style.visibility=has?"":"hidden";pb.setAttribute("aria-label",t("pinThis"))}}
    row.hidden=!has||(id==="np"&&!m.length);if(!has){$("#"+id+"Marks").innerHTML="";return}
    row.innerHTML=`<button class="pinbtn" data-pinadd aria-label="${t("pinThis")}">${ic("pin")}${t("pin")}</button>`+m.map(at=>chipHTML(cur.k,at,Math.abs(c-at)<2)).join("");
    const side=document.documentElement.dir==="rtl"?"right":"left";
    $("#"+id+"Marks").innerHTML=isFinite(d)&&d>0?m.map(at=>`<i style="${side}:${Math.min(100,at/d*100)}%"></i>`).join(""):"";
  });
}
/* all pinned moments, in Favourites */
function renderPinList(){
  const box=$("#pinList");if(!box)return;
  const q=norm($("#fq").value||"");
  const rows=Object.entries(S.pins).filter(([k,e])=>e&&e.tr&&validTr(e.tr)&&e.m&&e.m.length&&(!q||norm(trTitle(e.tr)+trSub(e.tr)).includes(q)));
  const np=$("#svNp");if(np)np.textContent=rows.length||"";
  box.innerHTML=rows.length?`<div class="pinsec"><div class="card">${rows.map(([k,e])=>
    `<div class="pinrec${cur&&cur.k===k?" playing":""}"><div class="tx"><b>${trTitle(e.tr)}</b><small>${trSub(e.tr)}</small></div><div class="pins">${pinsOf(k).map(at=>chipHTML(k,at,false)).join("")}</div></div>`).join("")}</div></div>`:`<div class="empty u-pt60">${ic("pin")}<b>${t("pinsTitle")}</b>${t("pinsEnd")}</div>`;
}
/* Saved: two rows (pinned clips, favourite recitations); a row opens its list, Back returns to the rows */
let svOpen=null;
document.addEventListener("click",e=>{const b=e.target.closest("[data-sv]");if(!b)return;svOpen=b.dataset.sv;svShow();$("#favourites .body").scrollTop=0});
$("#favourites [data-back]").addEventListener("click",e=>{if(!svOpen)return;e.stopImmediatePropagation();e.preventDefault();svOpen=null;svShow()},true);
function svShow(){const q=!!($("#fq").value||"").trim(),o=svOpen;
  $("#svSeg").hidden=!!o||q;$("#pinList").hidden=!(o==="pins"||(q&&!o));$("#favList").hidden=!(o==="recs"||(q&&!o));
  const h=$("#favourites h1");h.textContent=o?t(o==="pins"?"svPins":"svRecs"):t("favourites")}
document.addEventListener("click",e=>{
  if(e.target.closest("[data-pinadd]")){addPin();return}
  const g=e.target.closest("[data-pgo]");if(g){goPin(decodeURIComponent(g.dataset.pk),+g.dataset.pgo);return}
  const x=e.target.closest("[data-pdel]");if(x){delPin(decodeURIComponent(x.dataset.pk),+x.dataset.pdel)}
});
/* keep pins in step with the player */
const _updatePlayerP=updatePlayer;updatePlayer=function(){_updatePlayerP();renderPins(true)};
const _renderFavsP=renderFavs;renderFavs=function(){_renderFavsP();renderPinList();const nr=$("#svNr");if(nr)nr.textContent=S.favs.length||"";svShow()};
$("#fq").addEventListener("input",svShow);
au.addEventListener("loadedmetadata",renderPins);
let _pinTick=0;au.addEventListener("timeupdate",()=>{const n=Date.now();if(n-_pinTick>1000){_pinTick=n;if(cur&&pinsOf(cur.k).length)renderPins()}});
au.addEventListener("ended",()=>{if(cur&&pinsOf(cur.k).length)setTimeout(()=>toast(t("pinsEnd")),2400)});
$("#fq").addEventListener("input",renderPinList);
const _renderAllP=renderAll;renderAll=function(){_renderAllP();renderPins(true)};
