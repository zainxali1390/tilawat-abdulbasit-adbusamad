/* Playlists: the listener's own named lists of recitations, played in order.
   Saved with the rest of the settings as S.pls = [{id, name, items:[track, …]}]; a track is the same object
   favourites and "recent" keep, so anything that can be played can be added. */
if(!Array.isArray(S.pls))S.pls=[];
const plEsc=x=>String(x==null?"":x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const plGet=id=>S.pls.find(p=>p.id===id);
const plCount=n=>fill2(n===1?"plOne":"plMany",{n});
let plCur=null; /* the playlist open on the playlist screen */

/* the Playlists screen: every playlist, newest first */
function renderPlaylists(){
  S.pls.forEach(p=>{p.items=(p.items||[]).filter(validTr)});
  const el=$("#plsList");if(!el)return;
  el.innerHTML=S.pls.length?`<div class="card">${S.pls.map(p=>`<div class="row plrow" data-plopen="${p.id}"><span class="plic">${ic("list")}</span><div class="tx"><b>${plEsc(p.name)}</b><small>${plCount(p.items.length)}</small></div>${p.items.length?`<button class="playc" data-play="pl:${p.id}:0" aria-label="${t("playAll")}">${ic("play")}</button>`:""}</div>`).join("")}</div>`
    :`<div class="empty u-pt60">${ic("list")}<b>${t("noPl")}</b>${t("noPlSub")}</div>`;
  const n=$("#plsCount");if(n)n.textContent=S.pls.length?fill2(S.pls.length===1?"plsOne":"plsMany",{n:S.pls.length}):t("plsNone");
}
/* one playlist: play all, then its recitations in order; each row has a menu (move up/down, remove) */
function renderPlaylist(){
  const p=plGet(plCur);if(!p){$("#plName").textContent="";$("#plItems").innerHTML="";return}
  p.items=(p.items||[]).filter(validTr);
  $("#plName").textContent=p.name;
  $("#plMeta").textContent=plCount(p.items.length);
  $("#plPlayAll").hidden=!p.items.length;
  $("#plItems").innerHTML=p.items.length?`<div class="card">${p.items.map((tr,i)=>`<div class="row${cur&&cur.k===tr.k?" playing":""}"><span class="pln">${i+1}</span><div class="tx"><b>${trTitle(tr)}</b><small>${trSub(tr)}</small></div><button class="ib plmenu" data-plitem="${i}" aria-label="${t("plOptions")}">${ic("more3")}</button><button class="playc" data-play="pl:${p.id}:${i}">${ic("play")}</button></div>`).join("")}</div>`
    :`<div class="empty u-pt40">${ic("list")}<b>${t("plEmpty")}</b>${t("plEmptySub")}</div>`;
}
function openPlaylist(id){plCur=id;S.plOpen=id;save();go("playlist")}

function plNew(name,first){
  name=(name||"").trim().slice(0,60);if(!name)return null;
  const p={id:"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,items:first?[(c=>{delete c.pl;return c})(Object.assign({},first))]:[]};
  S.pls.unshift(p);save();renderPlaylists();return p;
}
/* the play queue of a playlist: its recitations, each marked with the playlist so "next" keeps following it,
   even after the app is closed and opened again */
function plQueue(p){return p.items.map(x=>Object.assign({},x,{pl:p.id}))}
function plHas(p,tr){return !!tr&&p.items.some(x=>x&&x.k===tr.k)}
function plToggle(id,tr){
  const p=plGet(id);if(!p||!tr)return;
  const i=p.items.findIndex(x=>x&&x.k===tr.k);
  if(i>=0){p.items.splice(i,1);toast(fill2("plRemoved",{p:p.name}))}else{const c=Object.assign({},tr);delete c.pl;p.items.push(c);toast(fill2("plAdded",{p:p.name}))}
  save();renderPlaylists();if(plCur===id)renderPlaylist();updatePlBtn();
}
function updatePlBtn(){const inAny=!!cur&&S.pls.some(p=>plHas(p,cur));["#plAddBtn","#npPlAdd"].forEach(s=>{const b=$(s);if(b)b.classList.toggle("on",inAny)})}

/* sheets: add the current recitation to a playlist, name a new one or rename, and a recitation's options */
function plSheet(title,html,mode){
  sheetMode=mode;$("#sheetTitle").textContent=title;$("#sheetBody").innerHTML=html;
  $("#scrim").classList.add("on");$("#sheet").classList.add("on");
}
function plNameForm(val,btn){return `<form class="plform" data-plform><input class="plinput" id="plNameIn" maxlength="60" autocomplete="off" value="${plEsc(val||"")}" placeholder="${t("plNamePh")}" aria-label="${t("plNamePh")}"><button class="btn-gold plsave" type="submit">${t(btn)}</button></form>`}
function plFocus(){setTimeout(()=>{const i=$("#plNameIn");if(i){i.focus();i.select()}},320)}
function openAddSheet(){
  if(!cur){toast(t("noRec"));return}
  const list=S.pls.map(p=>`<button class="opt" data-pltoggle="${p.id}"><span class="plchk${plHas(p,cur)?" on":""}">${ic("check")}</span><span class="tx"><b>${plEsc(p.name)}</b><small>${plCount(p.items.length)}</small></span></button>`).join("");
  plSheet(t("addToPl"),`${list?`<div class="card sscroll">${list}</div>`:""}<button class="card plnewbtn" data-plnewfor="1">${ic("plus")}<span>${t("newPl")}</span></button>`,"pladd");
}
function openNewSheet(forCur){plSheet(t("newPl"),plNameForm("","create"),forCur?"plnewcur":"plnew");plFocus()}
function openRenameSheet(){const p=plGet(plCur);if(!p)return;plSheet(t("plRename"),plNameForm(p.name,"saveBtn"),"plrename");plFocus()}
function openItemSheet(i){
  const p=plGet(plCur);if(!p||!p.items[i])return;plItemI=i;
  const b=(k,ico,lab,dis)=>`<button class="li" data-plact="${k}"${dis?" disabled":""}>${ic(ico)}<span class="tx">${t(lab)}</span></button>`;
  plSheet(trTitle(p.items[i]),`<div class="card list">${b("up","up","plUp",i===0)}${b("down","down","plDown",i===p.items.length-1)}${b("rm","x","plRemove")}</div>`,"plitem");
}
function openPlMenu(){
  const p=plGet(plCur);if(!p)return;
  plSheet(p.name,`<div class="card list"><button class="li" data-plact="rename">${ic("edit")}<span class="tx">${t("plRename")}</span></button><button class="li pldel" data-plact="del">${ic("trash")}<span class="tx">${t("plDelete")}</span></button></div>`,"plmenu");
}
let plItemI=-1;

$("#sheetBody").addEventListener("submit",e=>{
  if(!e.target.closest("[data-plform]"))return;e.preventDefault();
  const v=($("#plNameIn").value||"").trim();if(!v){$("#plNameIn").focus();return}
  if(sheetMode==="plrename"){const p=plGet(plCur);if(p){p.name=v.slice(0,60);save();renderPlaylist();renderPlaylists()}closeSheet();return}
  const p=plNew(v,sheetMode==="plnewcur"?cur:null);closeSheet();
  if(p&&sheetMode==="plnewcur")toast(fill2("plAdded",{p:p.name}));
  if(p)updatePlBtn();
});
$("#sheetBody").addEventListener("click",e=>{
  const tg=e.target.closest("[data-pltoggle]");
  if(tg){plToggle(tg.dataset.pltoggle,cur);const p=plGet(tg.dataset.pltoggle);tg.querySelector(".plchk").classList.toggle("on",plHas(p,cur));tg.querySelector("small").textContent=plCount(p.items.length);return}
  if(e.target.closest("[data-plnewfor]")){openNewSheet(true);return}
  const a=e.target.closest("[data-plact]");if(!a||a.disabled)return;
  const p=plGet(plCur);if(!p)return;const k=a.dataset.plact;
  if(k==="rename"){openRenameSheet();return}
  if(k==="del"){
    if(a.dataset.sure){S.pls=S.pls.filter(x=>x.id!==p.id);save();closeSheet();renderPlaylists();updatePlBtn();toast(fill2("plDeleted",{p:p.name}));back();return}
    a.dataset.sure="1";a.querySelector(".tx").textContent=t("plDeleteSure");return}
  const i=plItemI;if(i<0||!p.items[i])return;
  if(k==="up"&&i>0)[p.items[i-1],p.items[i]]=[p.items[i],p.items[i-1]];
  else if(k==="down"&&i<p.items.length-1)[p.items[i+1],p.items[i]]=[p.items[i],p.items[i+1]];
  else if(k==="rm")p.items.splice(i,1);
  save();closeSheet();renderPlaylist();renderPlaylists();updatePlBtn();
});
$("#plsList").addEventListener("click",e=>{if(e.target.closest("[data-play]"))return;const r=e.target.closest("[data-plopen]");if(r)openPlaylist(r.dataset.plopen)});
$("#plItems").addEventListener("click",e=>{const m=e.target.closest("[data-plitem]");if(m){e.stopPropagation();openItemSheet(+m.dataset.plitem)}});
$("#plsNew").addEventListener("click",()=>openNewSheet(false));
$("#plMenuBtn").addEventListener("click",openPlMenu);
$("#plAddBtn").addEventListener("click",openAddSheet);
$("#npPlAdd").addEventListener("click",openAddSheet);
plCur=S.plOpen||null;
renderPlaylists();
/* Play all: always starts the playlist from the top (a row's play button pauses the one playing instead) */
$("#plPlayAll").addEventListener("click",()=>{startPlay("pl:cur:0");syncRows()});
