/* Play all and Shuffle at the top of a list: place and decade pages, Saved and playlists.
   They play what the list shows (after its Surah filter), in order or in a random order. */
const lxBar=k=>`<div class="lx"><button class="lxb" data-lx="${k}" data-lxm="all">${ic("play")}<span>${t("playAll")}</span></button><button class="lxb" data-lx="${k}" data-lxm="shuf">${ic("shuffle")}<span>${t("shufBtn")}</span></button></div>`;
function lxList(k){
  if(k==="loc"){const {l}=libCur();return l?libView(l).map(x=>egTrack(...x.r)):[]}
  if(k==="fav")return S.favs.filter(validTr);
  if(k==="pl"){const p=plGet(plCur);return p?plQueue(p):[]}
  return [];
}
function lxShuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
document.addEventListener("click",e=>{const b=e.target.closest("[data-lx]");if(!b)return;
  let L=lxList(b.dataset.lx);if(!L.length)return;if(b.dataset.lxm==="shuf")L=lxShuffle(L);playQueue(L,0);syncRows();
  if(b.dataset.lxm==="shuf")toast(t("shufOn"))});
/* the bar goes at the top of the list, only when it has two or more recitations */
const _renderLocLx=renderLoc;renderLoc=function(...a){const r=_renderLocLx(...a);const box=$("#locList");if(box&&box.querySelectorAll("[data-play]").length>1)box.insertAdjacentHTML("afterbegin",lxBar("loc"));return r};
$("#lq").addEventListener("input",()=>{const box=$("#locList");if(box&&box.querySelectorAll("[data-play]").length>1&&!box.querySelector(".lx"))box.insertAdjacentHTML("afterbegin",lxBar("loc"))});
const _renderFavsLx=renderFavs;renderFavs=function(...a){const r=_renderFavsLx(...a);const box=$("#favList");if(box&&box.querySelectorAll("[data-play]").length>1&&!box.querySelector(".lx"))box.insertAdjacentHTML("afterbegin",lxBar("fav"));return r};
const _renderPlLx=renderPlaylist;renderPlaylist=function(...a){const r=_renderPlLx(...a);const s=$("#plShuf");if(s){const p=plGet(plCur);s.hidden=!p||p.items.length<2}return r};
Object.assign(I18N.en,{shufBtn:"Shuffle",shufOn:"Playing in random order"});
Object.assign(I18N.ar,{shufBtn:"عشوائي",shufOn:"التشغيل بترتيب عشوائي"});
Object.assign(I18N.ur,{playAll:"سب چلائیں",shufBtn:"بے ترتیب",shufOn:"بے ترتیب چل رہا ہے"});
Object.assign(I18N.fr,{shufBtn:"Aléatoire",shufOn:"Lecture aléatoire"});
Object.assign(I18N.de,{shufBtn:"Zufällig",shufOn:"Zufällige Wiedergabe"});
Object.assign(I18N.tr,{shufBtn:"Karıştır",shufOn:"Karışık çalınıyor"});
