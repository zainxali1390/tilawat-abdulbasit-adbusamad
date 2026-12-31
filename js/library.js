/* Recitations library: a geographical archive — country → location (mosque, radio station, TV, venue, city) →
   recordings. Built at run time from the recordings' own place fields in data/areas.js (nothing is moved or renamed
   in the data: every recording keeps its ID, file, title, year, place and type). Year, type, surah and duration are
   filters and sorting inside a location, never the main structure.

   - country: the area a recording is filed under (Masjid al-Aqsa → Palestine, BBC → United Kingdom; Place unknown,
     unnamed radio, the Sheikh's home and lost recitations → "Country not known")
   - location: the place field, with spelling variants merged (LIB_ALIAS). A place that only names the country (or
     nothing) becomes that country's "Location not known" (or "Radio · station not named" / "TV · channel not named"
     for radio / TV sections, as their sources say) — never a guessed venue
   - type: radio / TV / public / home / studio / … from the recording's section (as its source labels it), or from a
     radio or TV location */
const LIB_COUNTRIES=[
  {id:"egypt",en:"Egypt",ar:"مصر",areas:["egypt"]},
  {id:"saudi",en:"Saudi Arabia",ar:"السعودية",areas:["saudi"]},
  {id:"kuwait",en:"Kuwait",ar:"الكويت",areas:["kuwait"]},
  {id:"palestine",en:"Palestine",ar:"فلسطين",areas:["aqsa"]},
  {id:"syria",en:"Syria",ar:"سوريا",areas:["syria"]},
  {id:"iraq",en:"Iraq",ar:"العراق",areas:["iraq"]},
  {id:"jordan",en:"Jordan",ar:"الأردن",areas:["jordan"]},
  {id:"lebanon",en:"Lebanon",ar:"لبنان",areas:["lebanon"]},
  {id:"uae",en:"United Arab Emirates",ar:"الإمارات",areas:["uae"]},
  {id:"qatar",en:"Qatar",ar:"قطر",areas:["qatar"]},
  {id:"bahrain",en:"Bahrain",ar:"البحرين",areas:["bahrain"]},
  {id:"libya",en:"Libya",ar:"ليبيا",areas:["libya"]},
  {id:"morocco",en:"Morocco",ar:"المغرب",areas:["morocco"]},
  {id:"pakistan",en:"Pakistan",ar:"باكستان",areas:["pakistan"]},
  {id:"india",en:"India",ar:"الهند",areas:["india"]},
  {id:"safrica",en:"South Africa",ar:"جنوب أفريقيا",areas:["safrica"]},
  {id:"usa",en:"United States",ar:"الولايات المتحدة",areas:["usa"]},
  {id:"home",en:"Sheikh's house",ar:"منزل الشيخ",areas:["home"]},
  {id:"rare",en:"Lost & rare",ar:"مفقودات ونوادر",areas:["rare"]},
  {id:"miscradio",en:"Miscellaneous radio",ar:"تلاوات إذاعية متفرقة",areas:["miscradio"]},
  {id:"nocountry",en:"Country not known",ar:"البلد غير معروف",areas:["unknown"]}
];
/* the same place written two ways → one location (checked against the recordings' source labels) */
const LIB_ALIAS={
  "Damascus Radio":["Syrian Radio","الإذاعة السورية"],             /* إذاعة دمشق is the Syrian national radio */
  "BBC":["BBC Radio · Egypt","الإذاعة البريطانية (بي بي سي) · مصر"],
  "Makkah · Saudi Arabia":["Makkah","مكة"],
  "Place unknown":["",""]
};
/* section names that name the venue for recordings whose place is only the country */
const LIB_SEC_VENUE=[[/^Makkah\b/,"Makkah","مكة"],[/^Masjid an-Nabawi\b/,"Masjid an-Nabawi · Madinah","المسجد النبوي · المدينة"]];
const LIB_UNKNOWN={en:"Location not known",ar:"المكان غير معروف"},LIB_RADIO_UN={en:"Radio · station not named",ar:"إذاعة · المحطة غير مذكورة"},LIB_TV_UN={en:"TV · channel not named",ar:"تلفزيون · القناة غير مذكورة"};
Object.assign(I18N.en,{libTitle:"Recitations library",libSub:"By country and place: mosques, radio, television and venues",libCountries:"countries",libLocations:"places",libLocation:"place",
  libSearch:"Search all recordings",libSearchLoc:"Search this place",libAll:"All",libYear:"Year",libAllYears:"All years",libNoDate:"Date not given",libSurah:"Surah",libAllSurahs:"All surahs",
  libType:"Type",libLen:"Length",libAnyLen:"Any length",libShort:"Under 10 min",libMid:"10–30 min",libLong:"Over 30 min",libSort:"Sort",libSortList:"Archive order",libSortYear:"Oldest first",libSortYearD:"Newest first",
  libSortSurah:"Surah order",lkYear:"By year",libDec1:"decade",libDecN:"decades",libSortLen:"Longest first",libSortLenA:"Shortest first",libNone:"No recordings match these filters.",libInRadio:"{n} more in Radio recitations — show",libInLive:"{n} more in Public recitations — show",libInKhatma:"{n} in the First Shared Khatma (Khatmas) — open",libMin:"{n} min",
  lkMosque:"Mosques",lkVenue:"Venues and occasions",lkRadio:"Radio",lkTv:"Television",lkStudio:"Record companies",lkCity:"Cities and regions (venue not named)",lkUnknown:"Place not known",
  tyPublic:"Public recitation",tyRadio:"Radio",tyTv:"Television",tyHome:"At home",tyStudio:"Studio record",tyKhatma:"Shared khatma",tyComp:"Compilation",tyLost:"Lost (fragment)",tyOther:"Not stated"});
Object.assign(I18N.ar,{libTitle:"مكتبة التلاوات",libSub:"حسب البلد والمكان: المساجد والإذاعات والتلفزيون والأماكن",libCountries:"بلدان",libLocations:"أماكن",libLocation:"مكان",
  libSearch:"ابحث في كل التسجيلات",libSearchLoc:"ابحث في هذا المكان",libAll:"الكل",libYear:"السنة",libAllYears:"كل السنوات",libNoDate:"بدون تاريخ",libSurah:"السورة",libAllSurahs:"كل السور",
  libType:"النوع",libLen:"المدة",libAnyLen:"أي مدة",libShort:"أقل من ١٠ دقائق",libMid:"١٠–٣٠ دقيقة",libLong:"أكثر من ٣٠ دقيقة",libSort:"الترتيب",libSortList:"ترتيب الأرشيف",libSortYear:"الأقدم أولًا",libSortYearD:"الأحدث أولًا",
  libSortSurah:"ترتيب السور",lkYear:"حسب السنة",libDec1:"عقد",libDecN:"عقود",libSortLen:"الأطول أولًا",libSortLenA:"الأقصر أولًا",libNone:"لا توجد تسجيلات تطابق هذه الاختيارات.",libInRadio:"{n} أخرى في التلاوات الإذاعية — عرض",libInLive:"{n} أخرى في التلاوات الخارجية — عرض",libInKhatma:"{n} في الختمة المشتركة الأولى (الختمات) — فتح",libMin:"{n} د",
  lkMosque:"المساجد",lkVenue:"أماكن ومناسبات",lkRadio:"الإذاعة",lkTv:"التلفزيون",lkStudio:"شركات التسجيل",lkCity:"مدن ومناطق (المكان غير مسمّى)",lkUnknown:"المكان غير معروف",
  tyPublic:"تلاوة خارجية",tyRadio:"إذاعة",tyTv:"تلفزيون",tyHome:"في المنزل",tyStudio:"تسجيل أسطوانة",tyKhatma:"ختمة مشتركة",tyComp:"مختارات",tyLost:"مفقودة (مقطع)",tyOther:"غير مذكور"});
Object.assign(I18N.fr,{libTitle:"Bibliothèque des récitations"});Object.assign(I18N.de,{libTitle:"Rezitationsbibliothek"});Object.assign(I18N.tr,{libTitle:"Kıraat kütüphanesi"});

const LIB_KINDS=["year","mosque","venue","radio","tv","studio","city","unknown"];
const LIB_KIND_KEY={year:"lkYear",mosque:"lkMosque",venue:"lkVenue",radio:"lkRadio",tv:"lkTv",studio:"lkStudio",city:"lkCity",unknown:"lkUnknown"};
const LIB_TYPE_KEY={public:"tyPublic",radio:"tyRadio",tv:"tyTv",home:"tyHome",studio:"tyStudio",khatma:"tyKhatma",comp:"tyComp",lost:"tyLost",other:"tyOther"};
function libKind(en){
  if(!en||en===LIB_UNKNOWN.en||/not known|country not given|not named\)|East Asian country/.test(en))return /Mosque/.test(en)?"mosque":(/Radio/.test(en)?"radio":(/^TV\b/.test(en)?"tv":"unknown"));
  if(/\bRadio\b|Sawt al-Arab/i.test(en))return "radio";
  if(/\bTV\b|interview/i.test(en))return "tv";
  if(/Mosque|Masjid|Ḥaram|Haram|Jamiʿ/i.test(en))return "mosque";
  if(/Mourphon|Sawt al-Qahira|Records?\b/i.test(en))return "studio";
  if(/Square|Palace|University|home|khatma|Pavilion|Hall|Theatre|Club|Association|Dar al-Aytam/i.test(en))return "venue";
  return "city";
}
function libType(sec,kind){
  if(kind==="radio")return "radio";if(kind==="tv")return "tv";
  if(/\bRadio\b/i.test(sec))return "radio";if(/\bTV\b/.test(sec))return "tv";if(/^Home/.test(sec))return "home";
  if(/Mourphon|Records|Sawt al-Qahira/.test(sec))return "studio";if(/Shared khatma/.test(sec))return "khatma";
  if(/compilations/.test(sec))return "comp";if(/^Lost/.test(sec))return "lost";if(/public/i.test(sec))return "public";
  return "other";
}
const libSlug=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[ʿʾ'’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"x";
/* the archive: countries → locations → recording references [ai, si, ii] */
let LIB=null;
function libBuild(){
  const areaCountry={};LIB_COUNTRIES.forEach(c=>c.areas.forEach(a=>areaCountry[a]=c.id));
  const countries=LIB_COUNTRIES.map(c=>({...c,locs:new Map(),n:0,m:{live:0,radio:0,khatma:0}}));const byId=Object.fromEntries(countries.map(c=>[c.id,c]));
  const refOf=new Map();
  AREAS.forEach((a,ai)=>a.secs.forEach((sc,si)=>sc.items.forEach((it,ii)=>{
    const c=byId[areaCountry[a.id]]||byId.nocountry;
    let en=it[6]||"",ar=it[5]||"";
    if(LIB_ALIAS[en]){[en,ar]=LIB_ALIAS[en]}
    const countryOnly=!en||en===a.en||(c.id!=="nocountry"&&en===c.en);
    if(countryOnly){
      const v=LIB_SEC_VENUE.find(([rx])=>rx.test(sc.en));
      if(v){en=v[1];ar=v[2]}
      else if(/\bRadio\b/i.test(sc.en)||a.id==="radio_unknown"){en=LIB_RADIO_UN.en;ar=LIB_RADIO_UN.ar}
      else if(/\bTV\b/.test(sc.en)){en=LIB_TV_UN.en;ar=LIB_TV_UN.ar}
      else if(a.id==="lost"||/^Lost/.test(sc.en)){en="Lost recitations";ar="تلاوات مفقودة"}
      else {en=LIB_UNKNOWN.en;ar=LIB_UNKNOWN.ar}
    }
    if(a.id==="home"&&!it[6]){en="At the Sheikh's home";ar="منزل الشيخ"}
    let kind=(en==="Lost recitations")?"unknown":libKind(en);
    /* the shared khatma of the early 1950s (K 1–35) is the same archive.org item the Khatmas section plays
       ("First Shared Khatma"): it belongs to Khatmas, not to the Live or Radio collections */
    const mode=/^Shared khatma/.test(en)?"khatma":(a.id==="bbc"||libType(sc.en,kind)==="radio")?"radio":"live";
    /* Live is filed country → year (decade); the place is shown on each recording. Radio stays country → station */
    if(mode==="live"){const dc=libDecade(it[4]);kind="year";if(dc){en=dc;ar=LIB_DEC_AR[dc]||dc}else{en="Date not given";ar="بدون تاريخ"}}
    /* rare, lost & unknown recordings: filed by their own sections (rare / incomplete / corrected / archive) */
    if(a.id==="unknown"&&mode==="live"){en=sc.en;ar=sc.ar;kind="year"}
    let id=libSlug(en),parent=null;
    /* a decade with its own sections (LIB_SPLIT): each section is a place of its own, opened from the decade's page */
    const sp=mode==="live"&&kind==="year"&&LIB_SPLIT.find(x=>x.c===c.id&&x.dec===en);
    if(sp){const own=sp.rx.test(sc.en);parent={id,en,ar};id+=own?"-sub":"-live";[en,ar]=own?[sp.en,sp.ar]:["Public","التلاوات الخارجية"]}
    let L=c.locs.get(id);
    if(!L){L={id,en,ar,kind,parent,country:c.id,refs:[],ord:a.id==="unknown"?si:0};c.locs.set(id,L)}
    else if(!L.ar&&ar)L.ar=ar;
    L.refs.push([ai,si,ii]);c.n++;L.m=L.m||{live:0,radio:0,khatma:0};L.m[mode]++;c.m=c.m||{live:0,radio:0,khatma:0};c.m[mode]++;
    refOf.set(it[0]+":"+it[1],{c:c.id,l:id,mode});
  })));
  for(const c of countries){c.locList=[...c.locs.values()].sort((x,y)=>LIB_KINDS.indexOf(x.kind)-LIB_KINDS.indexOf(y.kind)||(x.kind==="year"?((x.ord??0)-(y.ord??0)||(x.parent||x).en.localeCompare((y.parent||y).en)):(y.refs.length-x.refs.length||x.en.localeCompare(y.en))))}
  /* the Sheikh's house is pinned first so it is easy to find */
  countries.sort((x,y)=>(y.id==="home")-(x.id==="home")||(x.id==="nocountry")-(y.id==="nocountry")||(x.id==="miscradio")-(y.id==="miscradio")||(x.id==="rare")-(y.id==="rare")||y.n-x.n);
  for(const c of countries)for(const l of c.locList)l.m=l.m||{live:0,radio:0,khatma:0};
  LIB={countries,byId,refOf};
  return LIB;
}
/* decades shown as sections: the recitations of the Shuwaikh school (its own topic in the group) apart from the others */
const LIB_SPLIT=[{c:"kuwait",dec:"1960s",rx:/Shuwaikh/,en:"Shuwaikh Secondary School Mosque",ar:"مسجد ثانوية الشويخ"}];
/* a country's places as listed: the sections of one decade count and show as one */
const libPlaces=ls=>{const out=[],by=new Map();for(const l of ls){if(!l.parent){out.push(l);continue}
  let g=by.get(l.parent.id);if(!g){g={...l.parent,kind:l.kind,ord:l.ord,country:l.country,subs:[],refs:[],m:{live:0,radio:0,khatma:0}};by.set(g.id,g);out.push(g)}
  g.subs.push(l);g.refs.push(...l.refs);for(const k in g.m)g.m[k]+=l.m[k]}
  return out};
const lib=()=>LIB||libBuild();
/* live and radio stay two separate collections (as the home screen shows them): a recording is radio when its source
   labels it radio or its place is a radio station; everything else (public recitations, TV, home…) is live */
const colMode=()=>S.colMode==="radio"?"radio":"live";
const libModeOf=(ai,si,ii)=>{const it=AREAS[ai].secs[si].items[ii],r=lib().refOf.get(it[0]+":"+it[1]);return r?r.mode:"live"};
const inColMode=r=>libModeOf(...r)===colMode();
const libName=o=>isAr()?(o.ar||o.en):o.en;
const libOther=o=>isAr()?"":o.ar;
function libCur(){const L=lib(),c=L.byId[S.libC]||L.countries[0];return {c,l:c.locs.get(S.libL)||c.locList[0]}}
/* the location of a library track (for "where it comes from" and the play queue) */
function libLocOf(tr){if(!tr||!tr.eg||!tr.k)return null;const m=tr.k.match(/^eg:(.*)$/);const r=m&&lib().refOf.get(m[1]);return r?{c:lib().byId[r.c],l:lib().byId[r.c].locs.get(r.l)}:null}

/* lengths come from the recording index (fp/manifest.json), when it can be fetched */
const LIBLEN={map:null,p:null};
function libLengths(){
  if(LIBLEN.map||LIBLEN.p)return LIBLEN.p;
  LIBLEN.p=fetch("fp/manifest.json").then(r=>r.ok?r.json():null).then(m=>{LIBLEN.map=new Map();if(m)for(const [code,d] of m.recs)if(code.startsWith("e:"))LIBLEN.map.set(code.slice(2),d);return LIBLEN.map}).catch(()=>{LIBLEN.p=null;return null});
  return LIBLEN.p;
}
const libLen=it=>(typeof AREA_LEN!=="undefined"&&AREA_LEN[it[0]+":"+it[1]])||(LIBLEN.map?LIBLEN.map.get(it[0]+":"+it[1])||0:0);
const libYear=y=>{const m=(y||"").match(/(19\d\d|20\d\d)/);return m?+m[1]:0};
const LIB_DEC_AR={"1940s":"الأربعينيات","1950s":"الخمسينيات","1960s":"الستينيات","1970s":"السبعينيات","1980s":"الثمانينيات"};
const libDecade=y=>{const m=(y||"").match(/(19\d)\d/);return m?m[1]+"0s":""};

/* ---------- screens ---------- */
/* Recitations library: the countries, and a search over every recording */
function renderCollections(){
  const L=lib(),q=norm($("#cq").value||"");
  const M=colMode();
  $("#colTitle").textContent=t(M==="radio"?"radioTitle":"liveTitle");
  if(q){
    /* search: this collection first; matches in the other collection are offered with one tap */
    const hits=[];let other=0,kh=0;
    for(const c of L.countries)for(const l of c.locList)for(const [ai,si,ii] of l.refs){const it=AREAS[ai].secs[si].items[ii];
      if(norm(it.slice(2).join(" ")+" "+c.en+" "+c.ar+" "+l.en+" "+l.ar+" "+AREAS[ai].secs[si].en+" "+AREAS[ai].secs[si].ar).includes(q)){const md=libModeOf(ai,si,ii);if(md===M)hits.push([ai,si,ii,c,l]);else if(md==="khatma")kh++;else other++}}
    $("#colList").innerHTML=(hits.length?`<div class="card">${hits.slice(0,200).map(([ai,si,ii,c,l])=>libRow(ai,si,ii,libName(c)+" · "+(l.kind==="year"?(isAr()?AREAS[ai].secs[si].items[ii][5]:AREAS[ai].secs[si].items[ii][6])||libName(l):libName(l))+(AREAS[ai].secs[si].items[ii][4]?" · "+AREAS[ai].secs[si].items[ii][4]:""))).join("")}</div>${hits.length>200?`<p class="note u-note">${hits.length} …</p>`:""}`:`<div class="empty">${t("noResults")}</div>`)+
      (other?`<button class="card libother" data-libswitch>${fx2(M==="radio"?"libInLive":"libInRadio",{n:numFmt(other)})}</button>`:"")+
      (kh?`<button class="card libother" data-libkhatma>${fx2("libInKhatma",{n:numFmt(kh)})}</button>`:"");
  }else{
    const cs=L.countries.filter(c=>c.m[M]);
    $("#colList").innerHTML=`<div class="agrid">${cs.map(c=>{const np=libPlaces(c.locList).filter(l=>l.m[M]).length;return `<button class="card atile" data-libc="${c.id}"><span class="an">${libName(c)}</span>${isAr()?"":`<span class="aa">${c.ar}</span>`}<span class="ac">${nRec(c.m[M])} · ${np} ${libUnit(M,np)}</span></button>`}).join("")}</div>`;
  }
  libHomeCount();
}
function libHomeCount(){const L=lib();for(const M of ["live","radio"]){const el=$(M==="live"?"#egCountLive":"#egCountRadio");if(!el)continue;
  el.textContent=nRec(L.countries.reduce((n,c)=>n+c.m[M],0))+" · "+L.countries.filter(c=>c.m[M]&&c.id!=="nocountry").length+" "+t("libCountries")}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-colmode]");if(!b)return;S.colMode=b.dataset.colmode;save();$("#cq").value="";go("collections")});
$("#colList").addEventListener("click",e=>{if(e.target.closest("[data-libkhatma]")){S.kid="k-sh1";save();go("khatma");return}if(!e.target.closest("[data-libswitch]"))return;S.colMode=colMode()==="radio"?"live":"radio";save();renderCollections()});
$("#cq").addEventListener("input",renderCollections);
$("#colList").addEventListener("click",e=>{const b=e.target.closest("[data-libc]");if(!b)return;S.libC=b.dataset.libc;save();$("#eq").value="";go("area")});
/* a country: its places, grouped (mosques, venues, radio, TV, record companies, cities, not known) */
function renderArea(){
  const {c}=libCur(),q=norm($("#eq").value||"");
  $("#areaTitle").textContent=libName(c);$("#areaAr").textContent=libOther(c);$("#areaAr").hidden=isAr();
  const M=colMode(),places=libPlaces(c.locList),np=places.filter(l=>l.m[M]).length;
  $("#areaCount").textContent=t(M==="radio"?"radioTitle":"liveTitle")+" · "+nRec(c.m[M])+" · "+np+" "+libUnit(M,np);
  let h="";
  for(const k of LIB_KINDS){
    const ls=places.filter(l=>l.kind===k&&l.m[M]&&(!q||norm(l.en+" "+l.ar).includes(q)||l.refs.some(r=>inColMode(r)&&norm(AREAS[r[0]].secs[r[1]].items[r[2]].slice(2).join(" ")).includes(q))));
    if(!ls.length)continue;
    h+=`<div class="sec"><h4>${t(LIB_KIND_KEY[k])}</h4></div><div class="card llist">${ls.map(l=>`<button class="lrow" data-libl="${l.id}"><span class="tx"><b>${libName(l)}</b>${libOther(l)?`<small lang="ar" dir="rtl">${l.ar}</small>`:""}</span><span class="cnt">${l.m[M]}</span><svg class="chev flip" data-ic="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${P.chev}</svg></button>`).join("")}</div>`;
  }
  $("#eglist").innerHTML=h||`<div class="empty">${t("noResults")}</div>`;
}
$("#eq").addEventListener("input",renderArea);
$("#eglist").addEventListener("click",e=>{const b=e.target.closest("[data-libl]");if(!b)return;
  const d=libPlaces(libCur().c.locList).find(x=>x.id===b.dataset.libl);if(d&&d.subs){S.libD=d.id;save();go("decade");return}
  S.libL=b.dataset.libl;S.libF={};save();$("#lq").value="";go("loc")});
/* a decade with sections: one row for each, then its recordings */
function renderDecade(){
  const {c}=libCur(),M=colMode(),d=libPlaces(c.locList).find(x=>x.id===S.libD&&x.subs);if(!d)return;
  $("#decTitle").textContent=libName(d);$("#decAr").textContent=libOther(d);$("#decAr").hidden=isAr()||!d.ar;
  $("#decCount").textContent=libName(c)+" · "+t(M==="radio"?"radioTitle":"liveTitle")+" · "+nRec(d.m[M]);
  $("#decList").innerHTML=`<div class="card llist">${d.subs.filter(l=>l.m[M]).sort((x,y)=>/-sub$/.test(x.id)-/-sub$/.test(y.id)).map(l=>`<button class="lrow" data-libsub="${l.id}"><span class="tx"><b>${libName(l)}</b>${libOther(l)?`<small lang="ar" dir="rtl">${l.ar}</small>`:""}</span><span class="cnt">${l.m[M]}</span><svg class="chev flip" data-ic="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${P.chev}</svg></button>`).join("")}</div>`;
}
$("#decList").addEventListener("click",e=>{const b=e.target.closest("[data-libsub]");if(!b)return;S.libL=b.dataset.libsub;S.libF={};save();$("#lq").value="";go("loc")});
/* a place: its recordings, with filters (type, year, surah, length) and sorting */
function libRow(ai,si,ii,sub){
  const tr=egTrack(ai,si,ii),it=AREAS[ai].secs[si].items[ii],d=libLen(it);
  const r=lib().refOf.get(it[0]+":"+it[1]),inYear=r&&lib().byId[r.c].locs.get(r.l).kind==="year";
  const place=inYear?(isAr()?it[5]:it[6]):"";
  const meta=sub!=null?sub:[(isAr()&&LIB_DEC_AR[it[4]])||it[4]||t("libNoDate"),place,inYear&&/^(public|home)$/.test(libRecType(ai,si,ii))?"":t(LIB_TYPE_KEY[libRecType(ai,si,ii)]),d?fx2("libMin",{n:numFmt(Math.round(d/60))}):""].filter(Boolean).join(" · ");
  return `<div class="row${cur&&cur.k===tr.k?" playing":""}"><div class="tx"><b>${trTitle(tr)}</b><small>${meta}</small></div><button class="playc" data-play="eg:${ai}:${si}:${ii}">${ic("play")}</button></div>`;
}
const libUnit=(M,n)=>M==="live"?t(n===1?"libDec1":"libDecN"):t(n===1?"libLocation":"libLocations");
const fx2=(k,o)=>t(k).replace(/\{(\w)\}/g,(_,x)=>o[x]);
function libRecType(ai,si,ii){const r=lib().refOf.get(AREAS[ai].secs[si].items[ii][0]+":"+AREAS[ai].secs[si].items[ii][1]),l=r&&lib().byId[r.c].locs.get(r.l);return libType(AREAS[ai].secs[si].en,l?l.kind:"")}
/* the recordings of a place, filtered and sorted as chosen (also the play queue) */
function libView(l){
  const f=S.libF||{},q=norm(($("#lq")&&$("#lq").value)||"");
  let rs=l.refs.map((r,ord)=>({r,ord,it:AREAS[r[0]].secs[r[1]].items[r[2]]})).filter(x=>inColMode(x.r));
  if(f.type)rs=rs.filter(x=>libRecType(...x.r)===f.type);
  if(f.year)rs=rs.filter(x=>f.year==="none"?!libDecade(x.it[4]):libDecade(x.it[4])===f.year);
  if(f.surah)rs=rs.filter(x=>trSurahs(egTrack(...x.r)).includes(+f.surah));
  if(f.len&&LIBLEN.map)rs=rs.filter(x=>{const d=libLen(x.it)/60;return f.len==="s"?d>0&&d<10:f.len==="m"?d>=10&&d<=30:d>30});
  if(q)rs=rs.filter(x=>norm(x.it.slice(2).join(" ")).includes(q));
  const s=f.sort||"list";
  const sur=x=>trSurahs(egTrack(...x.r))[0]||999;
  rs.sort((x,y)=>s==="year"?(libYear(x.it[4])||9999)-(libYear(y.it[4])||9999)||x.ord-y.ord:s==="yeard"?libYear(y.it[4])-libYear(x.it[4])||x.ord-y.ord:
    s==="surah"?sur(x)-sur(y)||x.ord-y.ord:s==="len"?libLen(y.it)-libLen(x.it)||x.ord-y.ord:s==="lena"?(libLen(x.it)||1e9)-(libLen(y.it)||1e9)||x.ord-y.ord:x.ord-y.ord);
  return rs;
}
function renderLoc(){
  const {c,l}=libCur();if(!l)return;
  $("#locTitle").textContent=libName(l);$("#locAr").textContent=libOther(l);$("#locAr").hidden=isAr()||!l.ar;
  const M=colMode(),mine=l.refs.filter(inColMode);
  $("#locCountry").textContent=libName(c)+" · "+(l.parent?libName(l.parent)+" · ":"")+t(M==="radio"?"radioTitle":"liveTitle")+" · "+nRec(mine.length);
  const f=S.libF=S.libF||{};delete f.len;delete f.sort;
  /* filters offer only what this place has */
  const types=[...new Set(mine.map(r=>libRecType(...r)))],years=[...new Set(mine.map(r=>libDecade(AREAS[r[0]].secs[r[1]].items[r[2]][4])||"none"))].sort();
  const surahs=[...new Set(mine.flatMap(r=>trSurahs(egTrack(...r))))].sort((a,b)=>a-b);
  $("#locFilters").innerHTML=
    (types.length>1?`<div class="chips">${[["",t("libAll")],...types.map(x=>[x,t(LIB_TYPE_KEY[x])])].map(([v,lab])=>`<button class="chip${(f.type||"")===v?" on":""}" data-lft="${v}">${lab}</button>`).join("")}</div>`:"")+
    `<div class="lsel">`+
    (years.length>1?`<label><span>${t("libYear")}</span><button class="lpick" data-lpick="year"><b>${f.year?(f.year==="none"?t("libNoDate"):(isAr()?(LIB_DEC_AR[f.year]||f.year):f.year)):t("libAllYears")}</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></label>`:"")+
    (surahs.length>1?`<label><span>${t("libSurah")}</span><button class="lpick" data-lpick="surah"><b>${f.surah&&surahs.includes(+f.surah)?numFmt(+f.surah)+". "+(isAr()?SURAHS[f.surah-1][0]:SURAHS[f.surah-1][1]):t("libAllSurahs")}</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></label>`:"")+
    `</div>`;
  const rs=libView(l);
  $("#locList").innerHTML=rs.length?`<div class="card">${rs.map(x=>libRow(...x.r)).join("")}</div>`:`<div class="empty">${t("libNone")}</div>`;
  if(!LIBLEN.map){const p=libLengths();if(p)p.then(m=>{if(m&&$("#loc").classList.contains("on"))renderLoc()})}
}
$("#lq").addEventListener("input",()=>{const {l}=libCur();const rs=libView(l);$("#locList").innerHTML=rs.length?`<div class="card">${rs.map(x=>libRow(...x.r)).join("")}</div>`:`<div class="empty">${t("libNone")}</div>`});
$("#locFilters").addEventListener("click",e=>{const b=e.target.closest("[data-lft]");if(!b)return;S.libF=Object.assign(S.libF||{},{type:b.dataset.lft});save();renderLoc()});
/* Year and Surah are chosen in the app's own bottom sheet (like choosing a recitation), not the phone's picker */
function libPickSheet(kind){
  const {l}=libCur(),f=S.libF||{},dec=r=>libDecade(AREAS[r[0]].secs[r[1]].items[r[2]][4]);
  /* only what can still be found with the other choices (type, and surah or year) */
  const mine=l.refs.filter(r=>inColMode(r)&&(!f.type||libRecType(...r)===f.type)&&(kind==="year"?(!f.surah||trSurahs(egTrack(...r)).includes(+f.surah)):(!f.year||(f.year==="none"?!dec(r):dec(r)===f.year))));
  let opts;
  if(kind==="year"){const ys=[...new Set(mine.map(r=>libDecade(AREAS[r[0]].secs[r[1]].items[r[2]][4])||"none"))].sort();
    opts=[["",t("libAllYears"),""]].concat(ys.map(y=>[y,y==="none"?t("libNoDate"):(isAr()?(LIB_DEC_AR[y]||y):y),""]))}
  else{const ss=[...new Set(mine.flatMap(r=>trSurahs(egTrack(...r))))].sort((a,b)=>a-b);
    opts=[["",t("libAllSurahs"),""]].concat(ss.map(n=>[String(n),numFmt(n)+". "+(isAr()?SURAHS[n-1][0]:SURAHS[n-1][1]),isAr()?"":SURAHS[n-1][0]]))}
  const cnt=v=>mine.filter(r=>kind==="year"?(!v||(v==="none"?!libDecade(AREAS[r[0]].secs[r[1]].items[r[2]][4]):libDecade(AREAS[r[0]].secs[r[1]].items[r[2]][4])===v)):(!v||trSurahs(egTrack(...r)).includes(+v))).length;
  sheetMode="libpick";$("#sheetTitle").textContent=t(kind==="year"?"libYear":"libSurah");
  opts=opts.filter(([v])=>!v||cnt(v));
  $("#sheetBody").innerHTML=`<div class="card sscroll">${opts.map(([v,lab,ar])=>`<button class="opt${String(f[kind]||"")===v?" on":""}" data-libpick="${kind}" data-v="${v}"><span class="dot"></span><span class="tx"><b>${lab}</b>${ar?`<small lang="ar" dir="rtl">${ar}</small>`:""}</span><span class="cnt">${numFmt(cnt(v))}</span></button>`).join("")}</div>`;
  $("#scrim").classList.add("on");$("#sheet").classList.add("on");
  const on=$("#sheetBody .opt.on");if(on)on.scrollIntoView({block:"center"});
}
$("#locFilters").addEventListener("click",e=>{const b=e.target.closest("[data-lpick]");if(b)libPickSheet(b.dataset.lpick)});
$("#sheetBody").addEventListener("click",e=>{const b=e.target.closest("[data-libpick]");if(!b)return;S.libF=Object.assign(S.libF||{},{[b.dataset.libpick]:b.dataset.v});save();closeSheet();renderLoc()});
/* older names used by other parts of the app */
function renderEgypt(){renderCollections();if($("#area").classList.contains("on"))renderArea();if($("#decade").classList.contains("on"))renderDecade();if($("#loc").classList.contains("on"))renderLoc()}
