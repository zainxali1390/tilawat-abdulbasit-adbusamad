/* Recitations: tracks, Live/Radio collections, favourites, khatmas, YouTube khatma, file-name repair, colour swatches and sheets */
/* tracks: one playable item (a surah from a full set, or a single recording) */
const isAr=()=>S.lang==="ar";
function surahTrack(r,n){return{k:r.id+":"+n,url:r.surahs[n],n,rec:r.id}}
function egTrack(ai,si,ii){const a=AREAS[ai],sc=a.secs[si],it=sc.items[ii];
  return{k:"eg:"+it[0]+":"+it[1],url:EG_BASE[it[0]]+encodeURIComponent(it[1]),eg:1,n:0,tAr:it[2],tEn:it[3],y:it[4],pAr:it[5],pEn:it[6],aAr:a.ar,aEn:a.en,sAr:sc.ar,sEn:sc.en}}
function trTitle(tr){
  if(!tr.eg)return isAr()?"سورة "+SURAHS[tr.n-1][0]:t("surah")+" "+SURAHS[tr.n-1][1];
  return isAr()?tr.tAr:tr.tEn;
}
function trSub(tr){
  if(!tr.eg){const r=RECITATIONS.find(x=>x.id===tr.rec);return "Abdul Basit Abdul Samad"+(r?" · "+rt(r):"")}
  const p=isAr()?(tr.pAr||tr.aAr):(tr.pEn||tr.aEn);return p+(tr.y?" · "+tr.y:"");
}
function trInfo(tr){
  if(!tr.eg){const r=RECITATIONS.find(x=>x.id===tr.rec);return{style:rs(r),year:"",loc:"",src:r?r.source:""}}
  const p=isAr()?tr.pAr:tr.pEn,a=isAr()?tr.aAr:tr.aEn;
  return{style:isAr()?tr.sAr:tr.sEn,year:tr.y,loc:p&&p!==a?p+" · "+a:a,src:(tr.k||"").startsWith("kf:")?(isAr()?"مضمّن في التطبيق":"Built into the app"):"archive.org"};
}
function rowHTML(tr,attr){return `<div class="row${cur&&cur.k===tr.k?" playing":""}"><div class="tx"><b>${trTitle(tr)}</b><small>${trSub(tr)}</small></div><button class="playc" ${attr}>${ic("play")}</button></div>`}
const validTr=x=>x&&x.url&&x.k&&(!x.eg||x.tEn);
function renderRecent(){
  S.recent=S.recent.filter(validTr);
  const items=S.recent.slice(0,3);
  $("#clrRecent").hidden=!items.length;
  $("#recentList").innerHTML=items.length?items.map((tr,i)=>rowHTML(tr,`data-play="recent:${i}"`)).join(""):`<div class="empty">${t("noRecent")}</div>`;
}
$("#clrRecent").addEventListener("click",()=>{S.recent=[];save();renderRecent()});

function renderFavs(){
  S.favs=S.favs.filter(validTr);
  const q=norm($("#fq").value||"");
  const items=S.favs.map((tr,i)=>[tr,i]).filter(([tr])=>!q||norm(trTitle(tr)+trSub(tr)).includes(q));
  $("#favList").innerHTML=items.length?`<div class="card">${items.map(([tr,i])=>rowHTML(tr,`data-play="fav:${i}"`)).join("")}</div>`
    :`<div class="empty u-pt60">${ic("star")}<b>${t("noFav")}</b>${t("noFavSub")}</div>`;
}
/* Live and Radio are two views of the same collection: radio sections (and BBC) go to Radio, everything else to Live */
const isRadioSec=(a,sc)=>a.id==="bbc"||/radio/i.test(sc.en);
const nRec=n=>n+" "+(n===1&&S.lang==="en"?"recording":t("recordings"));
/* the library screens (countries, places, recordings) are in js/library.js */
$("#fq").addEventListener("input",renderFavs);
function lsGet(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}



/* ===== KHATMAS ===== */
const KHATMAS=[
 {id:"k-mur",grp:"full",rec:"murattal",ar:"المصحف المرتل · حفص",en:"Murattal · Hafs",src:"mp3quran.net"},
 {id:"k-muj",grp:"full",rec:"mujawwad",ar:"المصحف المجود · حفص",en:"Mujawwad · Hafs",src:"mp3quran.net"},
 {id:"k-war",grp:"full",rec:"warsh",ar:"المصحف المرتل · ورش عن نافع (المغرب)",en:"Murattal · Warsh ʿan Nāfiʿ (recorded in Morocco)",src:"mp3quran.net"},
 {id:"k-egr",grp:"full",files:[["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-001.mp3", "سورة الفاتحة", "Al-Fātiḥah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-002.mp3", "سورة البقرة", "Al-Baqarah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-003.mp3", "سورة آل عمران", "Āl ʿImrān"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-004.mp3", "سورة النساء", "An-Nisāʾ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-005.mp3", "سورة المائدة", "Al-Māʾidah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-006.mp3", "سورة الأنعام", "Al-Anʿām"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-007.mp3", "سورة الأعراف", "Al-Aʿrāf"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-008.mp3", "سورة الأنفال", "Al-Anfāl"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-009.mp3", "سورة التوبة", "At-Tawbah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-010.mp3", "سورة يونس", "Yūnus"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-011.mp3", "سورة هود", "Hūd"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-012.mp3", "سورة يوسف", "Yūsuf"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-013.mp3", "سورة الرعد", "Ar-Raʿd"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-014.mp3", "سورة إبراهيم", "Ibrāhīm"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-015.mp3", "سورة الحجر", "Al-Ḥijr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-016.mp3", "سورة النحل", "An-Naḥl"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-017.mp3", "سورة الإسراء", "Al-Isrāʾ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-018.mp3", "سورة الكهف", "Al-Kahf"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-019.mp3", "سورة مريم", "Maryam"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-020.mp3", "سورة طه", "Ṭā Hā"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-021.mp3", "سورة الأنبياء", "Al-Anbiyāʾ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-022.mp3", "سورة الحج", "Al-Ḥajj"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-023.mp3", "سورة المؤمنون", "Al-Muʾminūn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-024.mp3", "سورة النور", "An-Nūr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-025.mp3", "سورة الفرقان", "Al-Furqān"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-026.mp3", "سورة الشعراء", "Ash-Shuʿarāʾ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-027.mp3", "سورة النمل", "An-Naml"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-028.mp3", "سورة القصص", "Al-Qaṣaṣ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-029.mp3", "سورة العنكبوت", "Al-ʿAnkabūt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-030.mp3", "سورة الروم", "Ar-Rūm"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-031.mp3", "سورة لقمان", "Luqmān"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-032.mp3", "سورة السجدة", "As-Sajdah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-033.mp3", "سورة الأحزاب", "Al-Aḥzāb"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-034.mp3", "سورة سبأ", "Sabaʾ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-035.mp3", "سورة فاطر", "Fāṭir"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-036.mp3", "سورة يس", "Yā Sīn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-037.mp3", "سورة الصافات", "Aṣ-Ṣāffāt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-038.mp3", "سورة ص", "Ṣād"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-039.mp3", "سورة الزمر", "Az-Zumar"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-040.mp3", "سورة غافر", "Ghāfir"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-041.mp3", "سورة فصلت", "Fuṣṣilat"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-042.mp3", "سورة الشورى", "Ash-Shūrā"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-043.mp3", "سورة الزخرف", "Az-Zukhruf"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-044.mp3", "سورة الدخان", "Ad-Dukhān"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-045.mp3", "سورة الجاثية", "Al-Jāthiyah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-046.mp3", "سورة الأحقاف", "Al-Aḥqāf"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-047.mp3", "سورة محمد", "Muḥammad"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-048.mp3", "سورة الفتح", "Al-Fatḥ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-049.mp3", "سورة الحجرات", "Al-Ḥujurāt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-050.mp3", "سورة ق", "Qāf"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-051.mp3", "سورة الذاريات", "Adh-Dhāriyāt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-052.mp3", "سورة الطور", "Aṭ-Ṭūr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-053.mp3", "سورة النجم", "An-Najm"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-054.mp3", "سورة القمر", "Al-Qamar"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-055.mp3", "سورة الرحمن", "Ar-Raḥmān"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-056.mp3", "سورة الواقعة", "Al-Wāqiʿah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-057.mp3", "سورة الحديد", "Al-Ḥadīd"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-058.mp3", "سورة المجادلة", "Al-Mujādilah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-059.mp3", "سورة الحشر", "Al-Ḥashr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-060.mp3", "سورة الممتحنة", "Al-Mumtaḥanah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-061.mp3", "سورة الصف", "Aṣ-Ṣaff"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-062.mp3", "سورة الجمعة", "Al-Jumuʿah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-063.mp3", "سورة المنافقون", "Al-Munāfiqūn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-064.mp3", "سورة التغابن", "At-Taghābun"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-065.mp3", "سورة الطلاق", "Aṭ-Ṭalāq"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-066.mp3", "سورة التحريم", "At-Taḥrīm"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-067.mp3", "سورة الملك", "Al-Mulk"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-068.mp3", "سورة القلم", "Al-Qalam"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-069.mp3", "سورة الحاقة", "Al-Ḥāqqah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-070.mp3", "سورة المعارج", "Al-Maʿārij"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-071.mp3", "سورة نوح", "Nūḥ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-072.mp3", "سورة الجن", "Al-Jinn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-073.mp3", "سورة المزمل", "Al-Muzzammil"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-074.mp3", "سورة المدثر", "Al-Muddaththir"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-075.mp3", "سورة القيامة", "Al-Qiyāmah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-076.mp3", "سورة الإنسان", "Al-Insān"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-077.mp3", "سورة المرسلات", "Al-Mursalāt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-078.mp3", "سورة النبأ", "An-Nabaʾ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-079.mp3", "سورة النازعات", "An-Nāziʿāt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-080.mp3", "سورة عبس", "ʿAbasa"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-081.mp3", "سورة التكوير", "At-Takwīr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-082.mp3", "سورة الانفطار", "Al-Infiṭār"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-083.mp3", "سورة المطففين", "Al-Muṭaffifīn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-084.mp3", "سورة الانشقاق", "Al-Inshiqāq"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-085.mp3", "سورة البروج", "Al-Burūj"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-086.mp3", "سورة الطارق", "Aṭ-Ṭāriq"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-087.mp3", "سورة الأعلى", "Al-Aʿlā"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-088.mp3", "سورة الغاشية", "Al-Ghāshiyah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-089.mp3", "سورة الفجر", "Al-Fajr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-090.mp3", "سورة البلد", "Al-Balad"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-091.mp3", "سورة الشمس", "Ash-Shams"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-092.mp3", "سورة الليل", "Al-Layl"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-093.mp3", "سورة الضحى", "Aḍ-Ḍuḥā"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-094.mp3", "سورة الشرح", "Ash-Sharḥ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-095.mp3", "سورة التين", "At-Tīn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-096.mp3", "سورة العلق", "Al-ʿAlaq"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-097.mp3", "سورة القدر", "Al-Qadr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-098.mp3", "سورة البينة", "Al-Bayyinah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-099.mp3", "سورة الزلزلة", "Az-Zalzalah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-100.mp3", "سورة العاديات", "Al-ʿĀdiyāt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-101.mp3", "سورة القارعة", "Al-Qāriʿah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-102.mp3", "سورة التكاثر", "At-Takāthur"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-103.mp3", "سورة العصر", "Al-ʿAṣr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-104.mp3", "سورة الهمزة", "Al-Humazah"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-105.mp3", "سورة الفيل", "Al-Fīl"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-106.mp3", "سورة قريش", "Quraysh"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-107.mp3", "سورة الماعون", "Al-Māʿūn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-108.mp3", "سورة الكوثر", "Al-Kawthar"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-109.mp3", "سورة الكافرون", "Al-Kāfirūn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-110.mp3", "سورة النصر", "An-Naṣr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-111.mp3", "سورة المسد", "Al-Masad"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-112.mp3", "سورة الإخلاص", "Al-Ikhlāṣ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-113.mp3", "سورة الفلق", "Al-Falaq"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-114.mp3", "سورة الناس", "An-Nās"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/m65-dua.mp3", "دعاء ختم المصحف", "Duʿāʾ at the completion"]],ar:"المصحف المرتل · الإذاعة المصرية 1965",en:"Murattal · Egyptian Radio 1965",src:"",noteEn:"Best surviving copy, from the Heritage collection",noteAr:"أفضل نسخة متوفرة، من مجموعة جامع التراث"},
 {id:"k-kwt",grp:"full",files:[["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-026.mp3", "الفاتحة · البقرة ١–٧٤", "Al-Fātiḥah · Al-Baqarah 1–74"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-016.mp3", "البقرة ٧٥–١٤١", "Al-Baqarah 75–141"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-014.mp3", "البقرة ١٤٢–٢٠٧", "Al-Baqarah 142–207"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-015.mp3", "البقرة ٢٠٨–٢٥٧", "Al-Baqarah 208–257"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-017.mp3", "البقرة ٢٥٨–٢٨٦ · آل عمران ١–٢٧", "Al-Baqarah 258–286 · Āl ʿImrān 1–27"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-002.mp3", "آل عمران ٢٨–١٠١", "Āl ʿImrān 28–101"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-001.mp3", "آل عمران ١٠٢–١٧٠", "Āl ʿImrān 102–170"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-003.mp3", "آل عمران ١٧١–٢٠٠ · النساء ١–٢٣", "Āl ʿImrān 171–200 · An-Nisāʾ 1–23"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-036.mp3", "النساء ٢٤–٧٩", "An-Nisāʾ 24–79"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-037.mp3", "النساء ٨٠–١٣٤", "An-Nisāʾ 80–134"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-038.mp3", "النساء ١٣٥–١٧٦ · المائدة ١–٧", "An-Nisāʾ 135–176 · Al-Māʾidah 1–7"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-032.mp3", "المائدة ٨–٥٤", "Al-Māʾidah 8–54"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-031.mp3", "المائدة ٥٥–١٠٨", "Al-Māʾidah 55–108"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-033.mp3", "المائدة ١٠٩–١٢٠ · الأنعام ١–٥٨", "Al-Māʾidah 109–120 · Al-Anʿām 1–58"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-011.mp3", "الأنعام ٥٨–١٢١", "Al-Anʿām 58–121"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-012.mp3", "الأنعام ١٢٢–١٦٥ · الأعراف ١–١٨", "Al-Anʿām 122–165 · Al-Aʿrāf 1–18"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-007.mp3", "الأعراف ١٩–٧٩", "Al-Aʿrāf 19–79"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-008.mp3", "الأعراف ٨٠–١٥٣", "Al-Aʿrāf 80–153"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-009.mp3", "الأعراف ١٥٤–٢٠٦ · الأنفال ١–١٦", "Al-Aʿrāf 154–206 · Al-Anfāl 1–16"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-013.mp3", "الأنفال ١٦–٧٥ · التوبة ١–٥", "Al-Anfāl 16–75 · At-Tawbah 1–5"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-019.mp3", "التوبة ٥–٦٢", "At-Tawbah 5–62"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-020.mp3", "التوبة ٦٣–١١٣", "At-Tawbah 63–113"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-018.mp3", "التوبة ١١٤–١٢٩ · يونس ١–٣٣", "At-Tawbah 114–129 · Yūnus 1–33"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-069.mp3", "يونس ٣٤–١٠٤", "Yūnus 34–104"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-068.mp3", "يونس ١٠٥–١٠٩ · هود ١–٦٠", "Yūnus 105–109 · Hūd 1–60"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-064.mp3", "هود ٦١–١٢٣ · يوسف ١–٦", "Hūd 61–123 · Yūsuf 1–6"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-067.mp3", "يوسف ٧–٦٤", "Yūsuf 7–64"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-066.mp3", "يوسف ٦٥–١١١ · الرعد ١–١٥", "Yūsuf 65–111 · Ar-Raʿd 1–15"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-022.mp3", "الرعد ١٦–٤٣ · إبراهيم ١–٢٧", "Ar-Raʿd 16–43 · Ibrāhīm 1–27"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-004.mp3", "إبراهيم ٢٧–٥٢ · الحجر ١–٩٩", "Ibrāhīm 27–52 · Al-Ḥijr 1–99"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-034.mp3", "النحل ١–٧٤", "An-Naḥl 1–74"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-035.mp3", "النحل ٧٥–١٢٨ · الإسراء ١–١١", "An-Naḥl 75–128 · Al-Isrāʾ 1–11"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-005.mp3", "الإسراء ١٢–٩٣", "Al-Isrāʾ 12–93"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-006.mp3", "الإسراء ٩٤–١١١ · الكهف ١–٥٣", "Al-Isrāʾ 94–111 · Al-Kahf 1–53"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-029.mp3", "الكهف ٥٤–١١٠ · مريم ١–٣٧", "Al-Kahf 54–110 · Maryam 1–37"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-063.mp3", "مريم ٣٨–٩٨ · طه ١–٦٤", "Maryam 38–98 · Ṭā Hā 1–64"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-062.mp3", "طه ٦٥–١٣٥ · الأنبياء ١–٤٤", "Ṭā Hā 65–135 · Al-Anbiyāʾ 1–44"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-010.mp3", "الأنبياء ٤٥–١١٢ · الحج ١–٢٩", "Al-Anbiyāʾ 45–112 · Al-Ḥajj 1–29"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-021.mp3", "الحج ٣٠–٧٨ · المؤمنون ١–٤٨", "Al-Ḥajj 30–78 · Al-Muʾminūn 1–48"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-030.mp3", "المؤمنون ٤٨–١١٨ · النور ١–٣١", "Al-Muʾminūn 48–118 · An-Nūr 1–31"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-039.mp3", "النور ٣٢–٦٤ · الفرقان ١–٢٩", "An-Nūr 32–64 · Al-Furqān 1–29"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-027.mp3", "الفرقان ٣٠–٧٧ · الشعراء ١–١٠٤", "Al-Furqān 30–77 · Ash-Shuʿarāʾ 1–104"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-024.mp3", "الشعراء ١٠٥–٢٢٧ · النمل ١–٣٥", "Ash-Shuʿarāʾ 105–227 · An-Naml 1–35"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-065.mp3", "النمل ٣٦–٩٣ · القصص ١–٢٥", "An-Naml 36–93 · Al-Qaṣaṣ 1–25"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-028.mp3", "القصص ٢٦–٨٨ · العنكبوت ١–١١", "Al-Qaṣaṣ 26–88 · Al-ʿAnkabūt 1–11"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-025.mp3", "العنكبوت ١٢–٦٩ · الروم ١–٢٧", "Al-ʿAnkabūt 12–69 · Ar-Rūm 1–27"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-023.mp3", "الروم ٢٨–٦٠ · لقمان ١–٣٤ · السجدة ١–١٥", "Ar-Rūm 28–60 · Luqmān 1–34 · As-Sajdah 1–15"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-050.mp3", "السجدة ١٦–٣٠ · الأحزاب ١–٥٢", "As-Sajdah 16–30 · Al-Aḥzāb 1–52"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-042.mp3", "الأحزاب ٥٣–٧٣ · سبأ ١–٥٤", "Al-Aḥzāb 53–73 · Sabaʾ 1–54"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-041.mp3", "فاطر ١–٤٥ · يس ١–٥٠", "Fāṭir 1–45 · Yā Sīn 1–50"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-061.mp3", "يس ٥١–٨٣ · الصافات ١–١٨٢", "Yā Sīn 51–83 · Aṣ-Ṣāffāt 1–182"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-040.mp3", "ص ١–٨٨ · الزمر ١–٢٠", "Ṣād 1–88 · Az-Zumar 1–20"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-049.mp3", "الزمر ٢١–٧٥ · غافر ١–٢٠", "Az-Zumar 21–75 · Ghāfir 1–20"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-059.mp3", "غافر ٢١–٨٥ · فصلت ١–١٤", "Ghāfir 21–85 · Fuṣṣilat 1–14"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-060.mp3", "فصلت ١٥–٥٤ · الشورى ١–٣٥", "Fuṣṣilat 15–54 · Ash-Shūrā 1–35"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-052.mp3", "الشورى ٣٦–٥٣ · الزخرف ١–٨٩", "Ash-Shūrā 36–53 · Az-Zukhruf 1–89"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-047.mp3", "الدخان ١–٥٩ · الجاثية ١–٣٧ · الأحقاف ١–٢٠", "Ad-Dukhān 1–59 · Al-Jāthiyah 1–37 · Al-Aḥqāf 1–20"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-043.mp3", "الأحقاف ٢١–٣٥ · محمد ١–٣٨ · الفتح ١–٢٦", "Al-Aḥqāf 21–35 · Muḥammad 1–38 · Al-Fatḥ 1–26"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-054.mp3", "الفتح ٢٧–٢٩ · الحجرات · ق · الذاريات", "Al-Fatḥ 27–29 · Al-Ḥujurāt · Qāf · Adh-Dhāriyāt"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-053.mp3", "الطور ١–٤٩ · النجم ١–٦٢ · القمر ١–٥٥", "Aṭ-Ṭūr 1–49 · An-Najm 1–62 · Al-Qamar 1–55"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-048.mp3", "الرحمن ١–٧٨ · الواقعة ١–٩٦ · الحديد ١–١٠", "Ar-Raḥmān 1–78 · Al-Wāqiʿah 1–96 · Al-Ḥadīd 1–10"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-045.mp3", "الحديد ١١–٢٩ · المجادلة ١–٢٢ · الحشر ١–١٣", "Al-Ḥadīd 11–29 · Al-Mujādilah 1–22 · Al-Ḥashr 1–13"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-046.mp3", "الحشر ١٤–٢٤ · الممتحنة ١–١٣ · الصف ١–١٤ · الجمعة ١–١١ · المنافقون", "Al-Ḥashr 14–24 · Al-Mumtaḥanah 1–13 · Aṣ-Ṣaff 1–14 · Al-Jumuʿah 1–11 · Al-Munāfiqūn"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-044.mp3", "التغابن · الطلاق · التحريم · الملك · القلم ١–٣٣", "At-Taghābun · Aṭ-Ṭalāq · At-Taḥrīm · Al-Mulk · Al-Qalam 1–33"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-055.mp3", "القلم ٣٤–٥٢ · الحاقة ١–٥٢ · المعارج ١–٤٤ · نوح ١–٢٨ · الجن ١–٢٨", "Al-Qalam 34–52 · Al-Ḥāqqah 1–52 · Al-Maʿārij 1–44 · Nūḥ 1–28 · Al-Jinn 1–28"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-057.mp3", "المزمل ١–٢٠ · المدثر ١–٥٦ · القيامة ١–٤٠ · الإنسان ١–٣١", "Al-Muzzammil 1–20 · Al-Muddaththir 1–56 · Al-Qiyāmah 1–40 · Al-Insān 1–31"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-056.mp3", "المرسلات ١–٥٠ · النبأ ١–٤٠ · النازعات ١–٤٦ · عبس ١–٤٢ · التكوير", "Al-Mursalāt 1–50 · An-Nabaʾ 1–40 · An-Nāziʿāt 1–46 · ʿAbasa 1–42 · At-Takwīr"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-058.mp3", "المطففين ١–٣٦ · الانشقاق ١–٢٥ · البروج ١–٢٢ · الطارق ١–١٧ · الأعلى", "Al-Muṭaffifīn 1–36 · Al-Inshiqāq 1–25 · Al-Burūj 1–22 · Aṭ-Ṭāriq 1–17 · Al-Aʿlā"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/km-051.mp3", "الشمس · الليل · الضحى · الشرح · التين · العلق · القدر · البينة · الزلزلة", "Ash-Shams · Al-Layl · Aḍ-Ḍuḥā · Ash-Sharḥ · At-Tīn · Al-ʿAlaq · Al-Qadr · Al-Bayyinah · Az-Zalzalah"]],ar:"المصحف المرتل · إذاعة الكويت في السبعينيات",en:"Murattal · Kuwait Radio, 1970s",src:"",noteEn:"69 episodes, from the Heritage collection",noteAr:"٦٩ حلقة، من مجموعة جامع التراث"},
{id:"k-wh86",grp:"full",files:[["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-001.mp3", "الجزء 1 · الفاتحة · البقرة ١–١٦٤", "Part 1 · Al-Fātiḥah · Al-Baqarah 1–164"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-002.mp3", "الجزء 2 · البقرة ١٦٤–٢٨٣", "Part 2 · Al-Baqarah 164–283"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-003.mp3", "الجزء 3 · البقرة ٢٨٤–٢٨٦ · آل عمران ١–١٦٠", "Part 3 · Al-Baqarah 284–286 · Āl ʿImrān 1–160"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-004.mp3", "الجزء 4 · آل عمران ١٦١–٢٠٠ · النساء ١–١٠٣", "Part 4 · Āl ʿImrān 161–200 · An-Nisāʾ 1–103"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-005.mp3", "الجزء 5 · النساء ١٠٤–١٧٦ · المائدة ١–٥٨", "Part 5 · An-Nisāʾ 104–176 · Al-Māʾidah 1–58"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-006.mp3", "الجزء 6 · المائدة ٥٩–١٢٠ · الأنعام ١–٩٥", "Part 6 · Al-Māʾidah 59–120 · Al-Anʿām 1–95"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-007.mp3", "الجزء 7 · الأنعام ٩٦–١٦٥ · الأعراف ١–١٠٧", "Part 7 · Al-Anʿām 96–165 · Al-Aʿrāf 1–107"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-008.mp3", "الجزء 8 · الأعراف ١٠٨–٢٠٦ · الأنفال · التوبة ١–٢٢", "Part 8 · Al-Aʿrāf 108–206 · Al-Anfāl · At-Tawbah 1–22"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-009.mp3", "الجزء 9 · التوبة ٢٣–١٢٩ · يونس ١–٦١", "Part 9 · At-Tawbah 23–129 · Yūnus 1–61"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-010.mp3", "الجزء 10 · يونس ٦٢–١٠٩ · هود · يوسف ١–٣٨", "Part 10 · Yūnus 62–109 · Hūd · Yūsuf 1–38"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-011.mp3", "الجزء 11 · يوسف ٣٩–١١١ · الرعد · إبراهيم · الحجر ١–٦٠", "Part 11 · Yūsuf 39–111 · Ar-Raʿd · Ibrāhīm · Al-Ḥijr 1–60"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-012.mp3", "الجزء 12 · الحجر ٦١–٩٩ · النحل · الإسراء ١–٦٥", "Part 12 · Al-Ḥijr 61–99 · An-Naḥl · Al-Isrāʾ 1–65"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-013.mp3", "الجزء 13 · الإسراء ٦٦–١١١ · الكهف · مريم · طه ١–٣٥", "Part 13 · Al-Isrāʾ 66–111 · Al-Kahf · Maryam · Ṭā Hā 1–35"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-014.mp3", "الجزء 14 · طه ٣٦–١٣٥ · الأنبياء · الحج ١–٤٩", "Part 14 · Ṭā Hā 36–135 · Al-Anbiyāʾ · Al-Ḥajj 1–49"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-015.mp3", "الجزء 15 · الحج ٥٠–٧٨ · المؤمنون · النور · الفرقان ١–٢٠", "Part 15 · Al-Ḥajj 50–78 · Al-Muʾminūn · An-Nūr · Al-Furqān 1–20"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-016.mp3", "الجزء 16 · الفرقان ٢١–٧٧ · الشعراء · النمل ١–٨٧", "Part 16 · Al-Furqān 21–77 · Ash-Shuʿarāʾ · An-Naml 1–87"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-017.mp3", "الجزء 17 · النمل ٨٧–٩٣ · القصص · العنكبوت · الروم ١–٥٤", "Part 17 · An-Naml 87–93 · Al-Qaṣaṣ · Al-ʿAnkabūt · Ar-Rūm 1–54"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-018.mp3", "الجزء 18 · الروم ٥٤–٦٠ · لقمان · السجدة · الأحزاب · سبأ", "Part 18 · Ar-Rūm 54–60 · Luqmān · As-Sajdah · Al-Aḥzāb · Sabaʾ"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-019.mp3", "الجزء 19 · فاطر ٢٤–٤٥ · يس · الصافات · ص · الزمر ١–٣٦", "Part 19 · Fāṭir 24–45 · Yā Sīn · Aṣ-Ṣāffāt · Ṣād · Az-Zumar 1–36"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-020.mp3", "الجزء 20 · الزمر ٣٧–٧٥ · غافر · فصلت · الشورى · الزخرف ١–١٣", "Part 20 · Az-Zumar 37–75 · Ghāfir · Fuṣṣilat · Ash-Shūrā · Az-Zukhruf 1–13"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-021.mp3", "الجزء 21 · الزخرف ١٤–٨٩ · الدخان · الجاثية · الأحقاف · محمد ...", "Part 21 · Az-Zukhruf 14–89 · Ad-Dukhān · Al-Jāthiyah · Al-Aḥqāf · Muḥammad …"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-022.mp3", "الجزء 22 · الحجرات ١١–١٨ · ق · الذاريات · الطور · النجم ...", "Part 22 · Al-Ḥujurāt 11–18 · Qāf · Adh-Dhāriyāt · Aṭ-Ṭūr · An-Najm …"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-023.mp3", "الجزء 23 · المجادلة · الحشر · الممتحنة · الصف · الجمعة ...", "Part 23 · Al-Mujādilah · Al-Ḥashr · Al-Mumtaḥanah · Aṣ-Ṣaff · Al-Jumuʿah …"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-024.mp3", "الجزء 24 · القلم ٤٤–٥٢ · الحاقة · المعارج · نوح · الجن ...", "Part 24 · Al-Qalam 44–52 · Al-Ḥāqqah · Al-Maʿārij · Nūḥ · Al-Jinn …"], ["https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/audio-radio/wh86-025.mp3", "الجزء 25 · الأعلى · الغاشية · الفجر · البلد · الشمس ...", "Part 25 · Al-Aʿlā · Al-Ghāshiyah · Al-Fajr · Al-Balad · Ash-Shams …"]],ar:"المصحف المرتل · برواية ورش من منزل الشيخ 1986",en:"Murattal · Warsh reading, recorded at the Sheikh's home 1986",src:"",noteEn:"25 parts, from the Heritage collection",noteAr:"٢٥ جزءًا، من مجموعة جامع التراث"},
 {id:"k-arb2",grp:"muj",ia:"075127",ia2:"067-142-165",qPrefix:1,files:[["assets/audio/arbaa-001.webm","الربع ١ · الفاتحة ١–٧ والبقرة ١–٢٥","Quarter 1 · Al-Fātiḥah 1–7 · Al-Baqarah 1–25"],["assets/audio/arbaa-002.webm","الربع ٢ · البقرة ٢٦–٥٠","Quarter 2 · Al-Baqarah 26–50"]],ar:"الختمة المجودة الأولى · ختمة الأرباع",en:"First Mujawwad Khatma · Khatmat al-Arbaʿ",src:"",noteEn:"239 quarter-recitations; 46 are lost",noteAr:"٢٣٩ تلاوة بعدد الأرباع، منها ٤٦ مفقودة"},
 {id:"k-m1",grp:"muj",ia:"02-2-54-91.mp-3_202509",ar:"المصحف المجود الأول · نادر",en:"First Mujawwad Mushaf · rare",src:"archive.org"},
 {id:"k-m69",grp:"muj",ia:"54-maryam-66-taha-69",ar:"الختمة المجودة الثانية 1969 · نسخة أصلية",en:"Second Mujawwad Khatma, 1969 · original, no effects",src:"archive.org"},
 {id:"k-ahz",grp:"muj",ia:"55.-55_202509",ar:"المصحف المجود النادر · ختمة الأحزاب",en:"Rare Mujawwad · Khatmat al-Aḥzāb",src:"archive.org"},
 {id:"k-sh2",grp:"shared",ia:"30_20190919",ar:"الختمة المشتركة الثانية · ختمة الأربعة الكبار 1969",en:"Second Shared Khatma · the Four Greats, 1969",src:"archive.org · 30_20190919",noteEn:"His part of the mujawwad khatma shared with al-Husary, al-Banna and Mustafa Ismail",noteAr:"نصيبه من الختمة المجودة المشتركة مع الحصري والبنا ومصطفى إسماعيل"},
 {id:"k-sh1",grp:"shared",ia:"1115125",ar:"الختمة المشتركة الأولى · أوائل الخمسينيات",en:"First Shared Khatma · early 1950s",src:"archive.org · 1115125",noteEn:"His portion of a khatma shared by 13 reciters",noteAr:"نصيبه من ختمة اشترك فيها ١٣ قارئًا"}
];
const KGRP={full:["Complete mushafs","المصاحف الكاملة"],muj:["Mujawwad khatmas","الختمات المجودة"],shared:["Shared khatmas","الختمات المشتركة"]};
function kp(id){S.kp=S.kp||{};return S.kp[id]=S.kp[id]||{done:[],last:0}}
const kCache={};
function iaList(id){ // exact file list straight from archive.org, cached on the device
  if(kCache[id])return Promise.resolve(kCache[id]);
  const c=lsGet("ia2:"+id);if(c){kCache[id]=c;return Promise.resolve(c)}
  return fetch("https://archive.org/metadata/"+encodeURIComponent(id)+"/files").then(r=>r.json()).then(j=>{
    const all=j.result||j.files||[];
    const fs=all.filter(f=>/\.mp3$/i.test(f.name)&&!/_64kb\.mp3$/i.test(f.name)&&(f.source==="original"||(f.source==="derivative"&&f.original&&!/\.mp3$/i.test(f.original))))
      .map(f=>{const o=f.source==="derivative"?all.find(x=>x.name===f.original):null;return [f.name,(o&&o.title)||f.title||""]});
    kCache[id]=fs;lsSet("ia2:"+id,fs);return fs;
  });
}
function arLabel(name,title){
  let nm=name;try{if(/%[0-9A-F]{2}/i.test(nm))nm=decodeURIComponent(nm)}catch(e){}
  let s=(/[؀-ۿ]/.test(title)?title:nm).split("/").pop().replace(/(\.mp3)+$/i,"");
  s=s.replace(/([\u0621-\u064A])(\d)/g,"$1 $2");
  s=s.replace(/(^|[\s\-–(])(ال\s+عمران|العمران)(?=$|[\s\-–)])/g,"$1آل عمران");
  return s.replace(/(^|\D)0+(\d)/g,"$1$2").replace(/\s*-{2,}\s*/g," – ").replace(/\s*\(\d+\)/g,"").replace(/^\s*(الربع\s*)?\d+(?:\s*-\s*\d+(?=\s))?[\s\-_.]*/,"").replace(/_uP_bY.*$/i,"").replace(/\s{2,}/g," ").trim()||s;
}
function arToEn(s){
  arToEn.last=null;
  s=s.replace(/آل عمران/g,"آل_عمران");
  // a title written in English letters, e.g. "Yusuf 22 - 67"
  if(!/[\u0600-\u06FF]/.test(s)){const lk=x=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z]/g,"").replace(/^(al|an|ar|as|at|ad|az|ash)(?=[a-z]{3})/,"");
    const m=s.match(/^\s*([A-Za-z'\- ]+?)\s*(\d+)\s*[-–]\s*(\d+)/);if(m){const i=SURAHS.findIndex(x=>lk(x[1])===lk(m[1]));if(i>=0){arToEn.last=i;return SURAHS[i][1]+" "+m[2]+" – "+m[3]}}}
  s=s.replace(/^.*?عبد\s*الصمد\s*/,"")
     .replace(/الحزب\s+(\d+|ال\S+(\s+عشر)?)\s*/g," ")
     .replace(/سور[ىي](?=\s)/g,"سورة")
     .replace(/(\d)(من|الى|إلى)/g,"$1 $2")
     .replace(/(?:ال)?[اآ]ي[ةه]\s+/g,m=>m.replace(/الآية|الآيه/,"الاية"))
     .replace(/من\s+[اأ]ول\s+سور[ةه]\s+(\S+)\s+(?:الى|إلى|حتى)\s+(?:ال)?[اآ]ي[ةه]\s+(\d+)(?!\s*من\s+سور)/g," $1 1 – $2 ")
     .replace(/(?:الى|إلى)\s+سور[ةه]\s+(\S+)\s+(?:ال)?[اآ]ي[ةه]\s+(\d+)/g," الى $1 $2 ")
     .replace(/سور[ةه]\s+(?=\S)/g,m=>m)
     .replace(/(\d+)\s+(?:الى|إلى)\s+(\d+)/g," $1 – $2 ");
  s=s.replace(/ختام\s+(ال)?قر[اآ]ن(\s+الكريم)?/g," ختام ")
     .replace(/(?:الى|إلى|حتى)\s+(?:ال)?[اآ]ي[ةه]\s+(\d+)\s+من\s+سور[ةه]\s+(\S+)/g," الى $2 $1 ")
     .replace(/من\s+(?:ال)?[اآ]ي[ةه]\s+(\d+)\s+من\s+سور[ةه]\s+(\S+)/g," $2 $1 ")
     .replace(/من\s+(?:ال)?[اآ]ي[ةه]\s+(\d+)\s+(?:الى|إلى|حتى)\s+(?:ال)?[اآ]ي[ةه]\s+(\d+)/g," $1 – $2 ")
     .replace(/(?:ال)?[اآ]ي[ةه]\s+(\d+)\s+من\s+سور[ةه]\s+(\S+)/g," الى $2 $1 ")
     .replace(/(\d+)\s+(?:الى|إلى|حتى)\s+(?:ال)?[اآ]ي[ةه]\s+(\d+)/g," $1 – $2 ")
     .replace(/(?:الى|إلى|حتى)\s+[اآ]خر\s+السور[ةه]/g," آخر ")
     .replace(/(?:الى|إلى|حتى)\s+[اآ]خر\s+سور[ةه]\s+(\S+)/g," الى_آخر $1 ")
     .replace(/من\s+[اأ]ول\s+سور[ةه]\s+/g," ")
     .replace(/آل عمران/g,"آل_عمران");
  const out=[];let last="";
  s.replace(/[-–—]+/g," – ").split(/\s+/).forEach(w=>{
    if(!w)return;
    if(/^\d+$/.test(w)){out.push(String(+w));last="n";return}
    if(w==="–"){if(last&&last!=="d"){out.push("–");last="d"}return}
    if(/^ال\S{4,}$/.test(w)&&!SURAHS.some(su=>norm(su[0])===norm(w))){const nw=norm(w);
      const near=SURAHS.findIndex(su=>{const a=norm(su[0]);if(Math.abs(a.length-nw.length)>1||a.length<5)return false;let d=0;for(let k=0,j=0;k<a.length||j<nw.length;){if(a[k]===nw[j]){k++;j++;continue}d++;if(d>1)return false;if(a.length>nw.length)k++;else if(nw.length>a.length)j++;else{k++;j++}}return true});
      if(near>=0)w=SURAHS[near][0]}
    if(w==="ختام"){out.push(last==="d"?"the end of the Qurʾan":"to the end of the Qurʾan");last="w";return}
    if(w==="الى_آخر"){out.push("to");last="e";return}
    w=w.replace(/_/g," ");
    for(const x of [w,w.replace(/^و/,"")]){const i=SURAHS.findIndex(su=>norm(su[0])===norm(x));
      if(i>=0){
        if(last==="e"){if(out.lastSurah===i){out[out.length-1]="to end"}else out.push(SURAHS[i][1]);out.lastSurah=i;last="w";return}
        if(last==="s"||last==="n")out.push("·");out.push(SURAHS[i][1]);out.lastSurah=i;last="s";return}}
    if(/^(آخر|اخر|نهاية)/.test(w)){if(out[out.length-1]==="to")out[out.length-1]="to end";else out.push("to end");last="w"}else if(/^دعاء/.test(w)){out.push("Duʿāʾ");last="s"}else if(w==="إلى"||w==="الى"||w==="وحتى"){out.push("to");last="d"}
  });
  arToEn.last=out.lastSurah!=null?out.lastSurah:null;
  return out.join(" ").replace(/\s·\s(?=to\b)/g," ").replace(/^\d+\s·\s(?=\D)/,"").replace(/^[–·]\s*|\s*[–·]$/g,"").trim()||s;
}
function qKey(label,name){
  const ws=label.replace(/[-–]+/g," ").split(/\s+/);
  for(let i=0;i<ws.length;i++){
    for(const x of [ws[i],ws[i].replace(/^و/,""),(ws[i]+" "+(ws[i+1]||""))]){
      const k=SURAHS.findIndex(su=>norm(su[0])===norm(x));
      if(k>=0){const v=(ws.slice(i+1).find(z=>/^\d+$/.test(z))|0);return (k+1)*1000+Math.min(v,999)}
    }
  }
  const m=name.match(/(\d+)/);return 200000+(m?+m[1]:0);
}
async function kTracks(K){
  if(K.empty)return [];
  let own=[];
  if(K.files)own=K.files.map(([file,ar,en],i)=>({k:"kf:"+K.id+":"+file,url:file[0]==="#"?file:new URL(file,location.href).href,eg:1,n:0,tAr:ar,tEn:en,y:"",pAr:K.ar,pEn:K.en,aAr:"الختمات",aEn:"Khatmas",sAr:K.ar,sEn:K.en,kh:K.id,q:i+1}));
  if(K.files&&!K.ia)return own.map((t,i)=>Object.assign(t,{ki:i}));
  if(K.files&&K.ia){
    let rest=[];
    try{rest=await kTracks(Object.assign({},K,{files:null}))}catch(e){}
    const have=new Set(own.map(t=>t.q));
    const qOf=t=>{const nm=t.k.split(":").slice(2).join(":").split("/").pop();const m=nm.match(/^\D*?(\d{1,3})/);return m?+m[1]:999};
    rest=rest.filter(t=>{t.q=qOf(t);if(have.has(t.q))return false;have.add(t.q);return true});
    if(K.ia2){ // fill quarters missing from the first copy with the second copy
      let more=[];try{more=await kTracks({id:K.id,ia:K.ia2,ar:K.ar,en:K.en})}catch(e){}
      more.forEach(t=>{t.q=qOf(t);if(t.q<999&&!have.has(t.q)){have.add(t.q);rest.push(t)}});
    }
    rest=rest
      .map(t=>Object.assign(t,{tAr:"الربع "+arNum(t.q)+" · "+t.tAr,tEn:"Quarter "+t.q+" · "+t.tEn}));
    return own.concat(rest).sort((a,b)=>a.q-b.q).map((t,i)=>Object.assign(t,{ki:i}));
  }
  if(K.rec){const r=RECITATIONS.find(x=>x.id===K.rec);return Object.keys(r.surahs).map(Number).sort((a,b)=>a-b).map(n=>surahTrack(r,n))}
  const fs=await iaList(K.ia);
  const lead=n=>{const m=n.split("/").pop().match(/^\s*(\d+)(?:\s*-\s*(\d+)(?!\d*\s*-?\s*\d))?/);return m?[+m[1],m[2]?+m[2]:0]:null};
  const numbered=fs.length>3&&fs.every(([name])=>lead(name));
  const items=fs.map(([name,title])=>{const ar=arLabel(name,title);return {name,ar,key:qKey(ar,name),ld:lead(name)}})
    .sort(numbered?(a,b)=>a.ld[0]-b.ld[0]||a.ld[1]-b.ld[1]||a.name.localeCompare(b.name):(a,b)=>a.key-b.key||a.name.localeCompare(b.name));
  let prevSu=null;
  return items.map((it,i)=>{
    let en=arToEn(it.ar);const named=arToEn.last;
    if(prevSu!=null&&/^\d/.test(en)&&/^\s*(من\s+(ال)?[اآ]ي|\d)/.test(it.ar)){en=SURAHS[prevSu][1]+" "+en}
    if(named!=null)prevSu=named;
    return {k:"kh:"+K.ia+":"+it.name,url:"https://archive.org/download/"+K.ia+"/"+it.name.split("/").map(encodeURIComponent).join("/"),eg:1,n:0,
    tAr:it.ar,tEn:en,y:"",pAr:K.ar,pEn:K.en,aAr:"الختمات",aEn:"Khatmas",sAr:K.ar,sEn:K.en,kh:K.id,ki:i}});
}
function renderKhatam(){
  $("#klist").innerHTML=Object.keys(KGRP).map(g=>`<div class="kgrp">${isAr()?KGRP[g][1]:KGRP[g][0]}</div>`+KHATMAS.filter(K=>K.grp===g).map(K=>{
    const pr=kp(K.id),tot=K.yt?K.ytCount:(K.files&&!K.ia)?K.files.length:(lsGet("kt:"+K.id)||(K.rec?114:0)),pct=tot?Math.round((K.yt?(pr.last|0):pr.done.length)/tot*100):0;
    return `<button class="card kcard" data-k="${K.id}"><b>${isAr()?K.ar:K.en}</b>${isAr()?"":`<div class="ar">${K.ar}</div>`}<small>${(isAr()?K.noteAr:K.noteEn)?(isAr()?K.noteAr:K.noteEn)+" · ":""}${K.yt?Math.min((kp(K.id).last|0),K.ytCount)+" / "+K.ytCount+" "+t("listened"):K.empty?t("noRec"):(tot?pr.done.length+" / "+tot+" "+t("listened"):t("tapToLoad"))}${K.src?" · "+K.src:""}</small><div class="kbar"><i style="width:${pct}%"></i></div></button>`}).join("")).join("");
}
$("#klist").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(!b)return;S.kid=b.dataset.k;save();go("khatma")});
let kCur={K:null,list:[]};
async function renderKhatma(){
  const K=KHATMAS.find(x=>x.id===S.kid)||KHATMAS[0];kCur.K=K;
  $("#kTitle").textContent=isAr()?"الختمة":"Khatma";
  $("#kAr").textContent=K.ar;$("#kSub").textContent=(isAr()?"":K.en)+(K.src?(isAr()?"":" · ")+K.src:"");
  if(K.yt){renderYtKhatma(K);return}
  $("#ytWrap").hidden=true;
  $("#kList").innerHTML=`<div class="mload u-muted"><div class="sp"></div>${t("loadingList")}</div>`;
  try{kCur.list=await kTracks(K)}catch(e){$("#kList").innerHTML=`<div class="empty">${t("listOffline")}</div>`;return}
  lsSet("kt:"+K.id,kCur.list.length);
  if(!kCur.list.length){$("#kList").innerHTML=`<div class="empty">${t("noRec")}</div>`;$("#kResume").hidden=true;$("#kReset").hidden=true;$(".khead .kbar").hidden=true;$("#kBar").style.width="0";$("#kProg").textContent="";return}
  $("#kResume").hidden=false;$("#kReset").hidden=false;$(".khead .kbar").hidden=false;
  drawKhatma();
}
function drawKhatma(){
  const K=kCur.K,pr=kp(K.id),L=kCur.list,tot=L.length,done=new Set(pr.done);
  $("#kBar").style.width=(tot?Math.round(done.size/tot*100):0)+"%";
  $("#kProg").textContent=done.size+" / "+tot+" "+t("listened");
  const next=Math.min(pr.last||0,tot-1);
  $("#kResume").textContent=(done.size?t("resumeAt"):t("startKhatma"))+" · "+(L[next]?trTitle(L[next]):"");
  $("#kList").innerHTML=`<div class="card">${L.map((tr,i)=>`<div class="row${done.has(i)?" isdone":""}${cur&&cur.k===tr.k?" playing":""}">${done.has(i)?`<svg class="done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${P.check}</svg>`:""}<div class="tx"><b>${i+1}. ${trTitle(tr)}</b>${K.rec||isAr()?"":`<small>${tr.tAr}</small>`}</div><button class="playc" data-kplay="${i}">${ic("play")}</button></div>`).join("")}</div>`;
}
$("#kList").addEventListener("click",e=>{const b=e.target.closest("[data-kplay]");if(!b)return;kPlay(+b.dataset.kplay)});
$("#kResume").addEventListener("click",()=>{const pr=kp(kCur.K.id);kPlay(kCur.K.yt?0:Math.min(pr.last||0,kCur.list.length-1))});
$("#kReset").addEventListener("click",()=>{S.kp[kCur.K.id]={done:[],last:0};save();kCur.K.yt?ytUpdate(kCur.K):drawKhatma()});
function kPlay(i){
  if(kCur.K&&kCur.K.yt){const n=Math.min(kp(kCur.K.id).last|0,kCur.K.ytCount-1);if(ytP&&ytP.playVideoAt)ytP.playVideoAt(n);return}
  const K=kCur.K;if(!kCur.list.length)return;
  const list=kCur.list.map((tr,j)=>Object.assign({},tr,{kh:K.id,ki:j}));
  kp(K.id).last=i;save();playQueue(list,i);go("player");
}
function kMarkDone(tr){
  if(!tr||!tr.kh)return;const pr=kp(tr.kh);
  if(!pr.done.includes(tr.ki))pr.done.push(tr.ki);pr.last=tr.ki+1;save();
  if($("#khatma").classList.contains("on"))drawKhatma();
}

/* YouTube playlist khatma (e.g. ختمة الأرباع) — played with YouTube's own player, position remembered */
let ytP=null,ytApi=null,ytFor=null;
function ytLoadApi(){
  if(ytApi)return ytApi;
  ytApi=new Promise((res,rej)=>{
    if(window.YT&&YT.Player)return res();
    window.onYouTubeIframeAPIReady=()=>res();
    const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=()=>{ytApi=null;rej()};document.head.appendChild(s);
    setTimeout(()=>{if(!(window.YT&&YT.Player)){ytApi=null;rej()}},12000);
  });
  return ytApi;
}
function ytUpdate(K){
  const pr=kp(K.id),n=Math.min(pr.last|0,K.ytCount);
  $("#kBar").style.width=Math.round(n/K.ytCount*100)+"%";
  $("#kProg").textContent=n+" / "+K.ytCount+" "+t("listened");
  $("#kResume").textContent=(n?t("resumeAt"):t("startKhatma"))+" · "+t("quarter")+" "+(Math.min(n,K.ytCount-1)+1);
}
async function renderYtKhatma(K){
  $("#ytWrap").hidden=false;$("#kList").innerHTML="";
  $("#kResume").hidden=false;$("#kReset").hidden=false;$(".khead .kbar").hidden=false;
  ytUpdate(K);
  if(ytP&&ytFor===K.id)return;
  try{await ytLoadApi()}catch(e){
    const i=Math.min(kp(K.id).last|0,K.ytCount-1);
    $(".ytbox").innerHTML=`<iframe src="https://www.youtube.com/embed/videoseries?list=${K.yt}&index=${i}&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;return}
  if(ytP){try{ytP.destroy()}catch(e){}; $(".ytbox").innerHTML='<div id="ytPlayer"></div>'}
  ytFor=K.id;
  ytP=new YT.Player("ytPlayer",{width:"100%",height:"100%",playerVars:{listType:"playlist",list:K.yt,index:Math.min(kp(K.id).last|0,K.ytCount-1),playsinline:1,rel:0},
    events:{onStateChange:e=>{
      if(e.data===1){if(!au.paused)au.pause();const i=ytP.getPlaylistIndex();if(i>=0){const pr=kp(K.id);pr.last=Math.max(pr.last|0,i);save();ytUpdate(K)}}
      if(e.data===0){const pr=kp(K.id);const i=ytP.getPlaylistIndex();pr.last=Math.max(pr.last|0,i+1);save();ytUpdate(K)}
    }}});
}

/* repair a mistyped archive.org file name: look it up in the item's real file list and retry once */
const normFile=s=>norm(decodeURIComponent(s).replace(/\.mp3$/i,"")).replace(/[\s\-_().،,]+/g,"");
async function repairUrl(tr){
  const m=(tr.url||"").match(/archive\.org\/download\/([^/]+)\/(.+)$/);if(!m||tr._fixed)return false;
  tr._fixed=1;
  try{const fs=await iaList(decodeURIComponent(m[1]));const want=normFile(m[2]);
    const hit=fs.find(([n])=>normFile(n)===want)||fs.find(([n])=>{const a=normFile(n);return a.includes(want)||want.includes(a)});
    if(!hit)return false;
    const url="https://archive.org/download/"+m[1]+"/"+hit[0].split("/").map(encodeURIComponent).join("/");
    if(url===tr.url)return false;tr.url=url;return true;
  }catch(e){return false}
}


function renderTranslation(){
  $("#trHead").textContent=t("surah")+" "+SURAHS[0][1];
  $("#trList").innerHTML=FATIHA.map(v=>`<div class="tv"><div class="a">${v[0]}</div>${S.trMode==="both"?`<div class="e">${v[1]}</div>`:""}</div>`).join("");
  $("#trNote").textContent=S.trMode==="both"?t("trNote"):"";
  $$("[data-tr]").forEach(b=>b.classList.toggle("on",b.dataset.tr===S.trMode));
}
$$("[data-tr]").forEach(b=>b.addEventListener("click",()=>{S.trMode=b.dataset.tr;save();renderTranslation()}));

function renderSwatches(){
  const L=document.body.classList.contains("light");
  $("#swatches").innerHTML=BGS.map(a=>`<button data-bgc="${a[0]}" class="${a[0]===S.bgc?"on":""}" style="background:radial-gradient(circle,#c9a04e 0 5px,transparent 6px),linear-gradient(135deg,${L?a[7]+","+a[6]:a[4]+","+a[1]});border:1.5px solid #c9a04e" aria-label="${a[0]}"></button>`).join("");
}
$("#swatches").addEventListener("click",e=>{const b=e.target.closest("[data-bgc]");if(!b)return;S.bgc=b.dataset.bgc;save();applyTheme()});
$$("#themeChips .chip").forEach(c=>c.addEventListener("click",()=>{S.theme=c.dataset.theme;save();applyTheme()}));
$$("[data-tg]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.tg;S[k]=!S[k];save();b.classList.toggle("on",S[k])}));
function renderToggles(){$$("[data-tg]").forEach(b=>b.classList.toggle("on",!!S[b.dataset.tg]))}

const KINDS=["murattal","mujawwad"];
const findRec=(riw,kind)=>RECITATIONS.find(r=>r.riwaya===riw&&r.kind===kind);
function riwName(k){const r=RIWAYAT.find(x=>x[0]===k);return r?(isAr()?r[2]:r[1]):""}
function renderRecSel(){
  const c=curRec(); if(!c)return;
  $("#rpRiw").textContent=riwName(c.riwaya);
  $("#rpRiwSeg").innerHTML=RIWAYAT.map(([k,en,ar])=>`<button class="${k===c.riwaya?"on":""}" data-riw="${k}">${isAr()?ar.split(" ")[0]:en.split(" ")[0]}</button>`).join("");
  $("#rpKindSeg").innerHTML=KINDS.map(k=>{const r=findRec(c.riwaya,k);return `<button class="${r&&r.id===c.id?"on":""}" data-kind="${k}"${r?"":" disabled"}>${t(k)}${r?"":`<small>${t("notRecorded")}</small>`}</button>`}).join("");
  if(sheetMode==="riwaya")$("#sheetBody").innerHTML=RIWAYAT.map(([k,en,ar])=>`<div class="grp"><h5>${isAr()?`<span class="ar u-m0">${ar}</span>`:`${en}<span class="ar">${ar}</span>`}</h5><div class="card">${KINDS.map(kd=>{const r=findRec(k,kd);return `<button class="opt${r&&r.id===c.id?" on":""}" ${r?`data-pick="${r.id}"`:"disabled"}><span class="dot"></span><span class="tx"><b>${t(kd)}</b><small>${r?(isAr()?"١١٤ سورة":"114 surahs"):t("notRecorded")}</small></span></button>`}).join("")}</div></div>`).join("");
}
function setRec(id){if(!id){closeSheet();return}const same=curRec().id===id;S.recId=id;save();renderRecSel();closeSheet();if(!same&&cur&&!cur.eg)playSurah(cur.n)}
let sheetMode="riwaya";
function openSheet(){sheetMode="riwaya";$("#sheetTitle").textContent=t("chooseRiwaya");renderRecSel();$("#scrim").classList.add("on");$("#sheet").classList.add("on")}
function closeSheet(){$("#scrim").classList.remove("on");$("#sheet").classList.remove("on")}

$("#scrim").addEventListener("click",closeSheet);
$("#sheetBody").addEventListener("click",async e=>{
  const b=e.target.closest("[data-pick]");if(b){setRec(b.dataset.pick);return}
});
$("#rpRiwSeg").addEventListener("click",e=>{const b=e.target.closest("[data-riw]");if(!b)return;const c=curRec();const r=findRec(b.dataset.riw,c.kind)||findRec(b.dataset.riw,"murattal");if(r)setRec(r.id)});
$("#rpKindSeg").addEventListener("click",e=>{const b=e.target.closest("[data-kind]");if(!b||b.disabled)return;const r=findRec(curRec().riwaya,b.dataset.kind);if(r)setRec(r.id)});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
