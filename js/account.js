/* Account: sign in with Google and the saves (favourites, playlists, pins, Mushaf bookmarks, recently played, where he
   stopped in each recitation) follow the person to every device. Optional: without signing in nothing leaves the phone.
   The server is a Firebase project (Authentication + Firestore, docs/ACCOUNT.md); with an empty ACCT_CONFIG the whole
   feature stays hidden. Its code (js/vendor/account-server.js) loads only on the Account screen or when signed in.

   Merging. The first time a device signs in, its saves and the account's are put together: nothing is lost, and what both
   have is kept once. After that each device remembers what it last synced ("base"), so a save removed on one device is
   removed on the others too, and one added is added (a three-way merge, item by item). */
const ACCT_CONFIG={apiKey:"",authDomain:"",projectId:"",appId:""};
const ACCT_KEY="abq-acct";
const ACCT={api:null,user:null,state:"",last:0,busy:null,again:false,timer:0,loading:null};

/* ---------- merging ---------- */
const acctJ=x=>JSON.stringify(x===undefined?null:x);
/* lists of things with a key. base null: the first time, so everything is kept */
function acctList(base,mine,theirs,key,both){
  if(base){if(acctJ(mine)===acctJ(base))return theirs;if(acctJ(theirs)===acctJ(base))return mine}
  const B=new Map((base||[]).map(x=>[key(x),x])),T=new Map(theirs.map(x=>[key(x),x])),M=new Map(mine.map(x=>[key(x),x])),out=[];
  /* new on the other device: on top, as a new save is */
  const fresh=theirs.filter(x=>!M.has(key(x))&&!B.has(key(x)));
  if(base)out.push(...fresh);
  for(const [k,x] of M){if(T.has(k))out.push(both?both(B.get(k),x,T.get(k)):x);else if(!B.has(k))out.push(x)}
  if(!base)out.push(...fresh);
  return out;
}
function acctPls(base,mine,theirs){
  const one=(b,m,t)=>({...t,...m,name:b&&m.name===b.name?t.name:m.name,items:acctList(b?b.items||[]:null,m.items||[],t.items||[],x=>x.k)});
  if(!base){   // the same name on both devices: one playlist
    const nm=p=>String(p.name||"").trim().toLowerCase(),ids=new Set(mine.map(p=>p.id));
    theirs=theirs.map(p=>{if(ids.has(p.id))return p;const m=mine.find(q=>nm(q)&&nm(q)===nm(p)&&!theirs.some(z=>z.id===q.id));return m?{...p,id:m.id}:p});
    const seen=new Map();theirs=theirs.filter(p=>{const o=seen.get(p.id);if(!o){seen.set(p.id,p);return true}o.items=acctList(null,o.items||[],p.items||[],x=>x.k);return false});
  }
  return acctList(base,mine,theirs,p=>p.id,one);
}
function acctMap(base,mine,theirs,both){
  const out={};
  for(const k of new Set([...Object.keys(theirs),...Object.keys(mine)])){
    const b=base&&base[k],m=mine[k],t=theirs[k];let v;
    if(m!==undefined&&t!==undefined)v=acctJ(m)===acctJ(t)?m:b!==undefined&&b!==null&&acctJ(m)===acctJ(b)?t:b!==undefined&&b!==null&&acctJ(t)===acctJ(b)?m:both(b,m,t);
    else if(m!==undefined)v=b===undefined||b===null||acctJ(m)!==acctJ(b)?m:undefined;   // removed there, unless changed here since
    else v=b===undefined||b===null||acctJ(t)!==acctJ(b)?t:undefined;
    if(v!==undefined)out[k]=v;
  }
  return out;
}
function acctPins(b,m,t){
  const at=acctList(b?b.m:null,m.m,t.m,x=>x);
  return {tr:m.tr,m:[...new Set(at)].sort((x,y)=>x-y).filter((x,i,a)=>b||!i||x-a[i-1]>3)};   // the same moment pinned on both devices
}
function acctMerge(base,mine,theirs){
  const g=(o,k,d)=>o&&o[k]||d,B=k=>base?g(base,k,Array.isArray(mine[k])?[]:{}):null;
  return {v:1,
    favs:acctList(B("favs"),mine.favs,g(theirs,"favs",[]),x=>x.k),
    pls:acctPls(B("pls"),mine.pls,g(theirs,"pls",[])),
    bm:acctList(B("bm"),mine.bm,g(theirs,"bm",[]),x=>x.k),
    recent:acctList(B("recent"),mine.recent,g(theirs,"recent",[]),x=>x.k).slice(0,20),
    pins:acctMap(B("pins"),mine.pins,g(theirs,"pins",{}),acctPins),
    pos:acctMap(B("pos"),mine.pos,g(theirs,"pos",{}),(b,m,t)=>b===undefined||b===null?Math.max(m,t):m)};
}

/* ---------- this device's saves ---------- */
function acctMine(){
  const o={v:1};for(const k of ["favs","pls","bm","recent"])o[k]=(Array.isArray(S[k])?S[k]:[]).filter(Boolean);
  for(const k of ["pins","pos"])o[k]=S[k]&&typeof S[k]==="object"?S[k]:{};
  return JSON.parse(JSON.stringify(o));
}
/* only what the app itself could have saved is taken from the server */
function acctClean(o){
  const ok=x=>validTr(x)&&/^(https:|data\/|\.?\/)/.test(x.url)&&!/[<>]/.test(JSON.stringify(x)),L=x=>Array.isArray(x)?x:[],D=x=>x&&typeof x==="object"&&!Array.isArray(x)?x:{};
  const pins={},pos={};
  for(const [k,e] of Object.entries(D(o.pins)))if(e&&ok(e.tr)&&Array.isArray(e.m)){const m=e.m.filter(n=>Number.isFinite(n)&&n>=0);if(m.length)pins[k]={tr:e.tr,m}}
  for(const [k,n] of Object.entries(D(o.pos)))if(Number.isFinite(n)&&n>0)pos[k]=n;
  return {v:1,favs:L(o.favs).filter(ok),recent:L(o.recent).filter(ok),
    pls:L(o.pls).filter(p=>p&&/^[\w-]+$/.test(String(p.id))).map(p=>({...p,name:String(p.name||""),items:L(p.items).filter(ok)})),
    bm:L(o.bm).filter(b=>b&&/^\d+:\d+$/.test(b.k)&&Number.isFinite(+b.p)),pins,pos};
}
const acctBase=()=>{const a=lsGet(ACCT_KEY);return a&&ACCT.user&&a.uid===ACCT.user.uid?a:null};
function acctApply(o){
  for(const k of ["favs","pls","bm","recent","pins","pos"])S[k]=o[k];
  acctSave0();
  renderFavs();renderRecent();renderPlaylists();if($("#playlist").classList.contains("on"))renderPlaylist();
  updatePlBtn();renderPins(true);updatePlayer();
}

/* ---------- syncing ---------- */
async function acctSync(){
  if(!ACCT.api||!ACCT.user)return;
  if(ACCT.busy){ACCT.again=true;return ACCT.busy}
  clearTimeout(ACCT.timer);ACCT.timer=0;
  const uid=ACCT.user.uid;
  ACCT.busy=(async()=>{
    ACCT.state="busy";acctRender();
    try{
      const had=acctBase(),base=had&&had.base||null,mine=acctMine();let out=null;
      await ACCT.api.txn(uid,old=>{const t=old?acctClean(JSON.parse(old)):null;out=t?acctMerge(base,mine,t):mine;const j=JSON.stringify(out);return t&&j===JSON.stringify(t)?old:j});
      if(!ACCT.user||ACCT.user.uid!==uid)return;
      /* something saved here while it was syncing: merged on top, and sent next */
      const now=acctMine(),moved=acctJ(now)!==acctJ(mine),fin=moved?acctMerge(mine,now,out):out;
      if(acctJ(fin)!==acctJ(now))acctApply(fin);
      lsSet(ACCT_KEY,{uid,base:out});if(moved)ACCT.again=true;
      ACCT.last=Date.now();ACCT.state="ok";
      if(!had)toast(t("acMerged"));
    }catch(e){console.warn("account",e);ACCT.state=navigator.onLine===false?"offline":"err"}
  })();
  await ACCT.busy;ACCT.busy=null;acctRender();
  if(ACCT.again){ACCT.again=false;if(ACCT.state==="ok")acctSoon(1500)}
}
function acctSoon(ms){if(!ACCT.user)return;const at=Date.now()+ms;if(ACCT.timer&&ACCT.at<=at)return;clearTimeout(ACCT.timer);ACCT.at=at;ACCT.timer=setTimeout(()=>{ACCT.timer=0;acctSync()},ms)}
/* every save goes through save(): a favourite, playlist, pin or bookmark is sent within 2 s; where the recitation is
   (saved every few seconds while it plays) only every 3 minutes and when the app is left */
const acctSave0=save;
save=function(){
  acctSave0();if(!ACCT.user)return;
  const a=acctBase();if(!a||!a.base)return;
  const m=acctMine();if(["favs","pls","bm","pins"].some(k=>acctJ(m[k])!==acctJ(a.base[k])))acctSoon(2000);else if(acctJ(m)!==acctJ(a.base))acctSoon(180000);
};
document.addEventListener("visibilitychange",()=>{if(!ACCT.user)return;if(document.hidden){if(ACCT.timer)acctSync()}else if(Date.now()-ACCT.last>30000)acctSync()});
window.addEventListener("online",()=>{if(ACCT.user&&ACCT.state!=="ok")acctSync()});

/* ---------- signing in ---------- */
const acctOn=()=>!!(ACCT_CONFIG.apiKey||ACCT.api);
function acctOpen(){
  if(ACCT.api)return Promise.resolve(ACCT.api);
  if(!ACCT.loading)ACCT.loading=import("./vendor/account-server.js").then(m=>{ACCT.api=m.open(ACCT_CONFIG);acctListen();return ACCT.api}).catch(e=>{ACCT.loading=null;throw e});
  return ACCT.loading;
}
function acctListen(){ACCT.api.onUser(u=>{const was=ACCT.user;ACCT.user=u;ACCT.known=true;if(u){lsSet("abq-acct-on",1);if(!was||was.uid!==u.uid)acctSync()}else try{localStorage.removeItem("abq-acct-on")}catch(e){}acctRender()})}
async function acctSignIn(){
  try{ACCT.state="busy";acctRender();await (await acctOpen()).signIn()}
  catch(e){const c=e&&e.code||"";ACCT.state="";acctRender();if(!/popup-closed|cancelled/.test(c))toast(t(navigator.onLine===false?"acOffline":/popup-blocked/.test(c)?"acPopup":"acFail"))}
}
async function acctSignOut(){
  if(ACCT.timer)await acctSync();   // the last changes first
  await ACCT.api.signOut();ACCT.state="";try{localStorage.removeItem(ACCT_KEY)}catch(e){}toast(t("acOutDone"));
}
async function acctDelete(){
  const u=ACCT.user;if(!u)return;
  try{ACCT.user=null;clearTimeout(ACCT.timer);ACCT.timer=0;await ACCT.api.remove(u.uid);try{localStorage.removeItem(ACCT_KEY)}catch(e){}ACCT.state="";toast(t("acDelDone"))}
  catch(e){console.warn("account",e);ACCT.user=u;toast(t("acFail"))}
  acctRender();
}

/* ---------- the screen ---------- */
function acctRender(){
  const row=$("#acctRow");if(row){row.hidden=!acctOn();const s=$("#acctMore");s.innerHTML=`${plEsc(t(ACCT.user?"acTitle":"acSignIn"))}<small>${plEsc(ACCT.user?ACCT.user.email:t("acRowSub"))}</small>`}
  const el=$("#acctBody");if(!el||!acctOn())return;const u=ACCT.user,busy=ACCT.state==="busy";
  const n=S.favs.length,l=S.pls.length,p=Object.values(S.pins||{}).reduce((a,e)=>a+((e&&e.m||[]).length),0),b=(S.bm||[]).length;
  const li=(i,k,c)=>`<div class="li acli">${ic(i)}<span class="tx">${t(k)}</span>${c==null?"":`<b class="acn">${c}</b>`}</div>`;
  const list=`<div class="card list acwhat">${li("heart","acFavs",u?n:null)}${li("list","playlists",u?l:null)}${li("pin","acPins",u?p:null)}${li("bm","acBm",u?b:null)}${li("play","acPos",null)}</div>`;
  if(!u){el.innerHTML=`<div class="achead"><span class="acic">${ic("user")}</span><h2>${t("acHead")}</h2><p>${t("acText")}</p></div>${list}
    <button class="btn-gold" data-acct="in"${busy?" disabled":""}>${t(busy?"acWait":"acGoogle")}</button><p class="acnote">${t("acNote")} <a href="privacy.html">${t("privacy")}</a></p>`;return}
  const st=busy?t("acSyncing"):ACCT.state==="offline"?t("acOffline"):ACCT.state==="err"?t("acErr"):t("acSynced");
  el.innerHTML=`<div class="achead"><span class="acic">${plEsc((u.name||u.email||"?").trim().charAt(0).toUpperCase())}</span><h2>${plEsc(u.name||u.email)}</h2><p dir="ltr">${plEsc(u.name?u.email:"")}</p><p class="acst${ACCT.state==="err"||ACCT.state==="offline"?" bad":""}">${ic(busy?"repeat":ACCT.state==="ok"?"check":"info")}${st}</p></div>${list}
    <button class="btn-gold" data-acct="sync"${busy?" disabled":""}>${t("acNow")}</button>
    <div class="card list acend"><button class="li" data-acct="out">${ic("close")}<span class="tx">${t("acOut")}<small>${t("acOutSub")}</small></span></button>
    <button class="li pldel" data-acct="del">${ic("trash")}<span class="tx" id="acDelTx">${t("acDel")}<small>${t("acDelSub")}</small></span></button></div>`;
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-acct]");if(!b)return;const a=b.dataset.acct;
  if(a==="in")acctSignIn();else if(a==="sync")acctSync();else if(a==="out")acctSignOut();
  else if(a==="del"){if(b.dataset.sure)acctDelete();else{b.dataset.sure=1;$("#acDelTx").innerHTML=`${t("acSure")}<small>${t("acDelSub")}</small>`}}});
/* the server's code is fetched when the Account screen opens, so the Google window opens at once on the tap (a phone blocks
   a window that opens late), and at the start when this device is signed in */
function acctShow(){acctRender();if(acctOn())acctOpen().catch(()=>{})}
setTimeout(()=>{acctRender();if(acctOn()&&lsGet("abq-acct-on"))acctOpen().catch(()=>{})},1200);

const ACCT_TX={
en:{acTitle:"Account",acSignIn:"Sign in",acRowSub:"Your saves on all your devices",acHead:"Your saves, on every device",acText:"Sign in with the same account on each device. What you saved on them is put together, and nothing is lost.",acFavs:"Favourites",acPins:"Pins",acBm:"Mushaf bookmarks",acPos:"Where you stopped, and recently played",acGoogle:"Continue with Google",acWait:"Please wait…",acNote:"Signing in is optional. Only your name, email and these saves are kept.",acSyncing:"Syncing…",acSynced:"Synced",acOffline:"No internet. It will sync when you are back online.",acErr:"Couldn't sync. Try again.",acNow:"Sync now",acOut:"Sign out",acOutSub:"Your saves stay on this device",acDel:"Delete account",acDelSub:"Removes your saves from the server, not from this device",acSure:"Tap again to delete",acMerged:"Your saves are now together",acOutDone:"Signed out",acDelDone:"Account deleted",acFail:"That didn't work. Please try again.",acPopup:"Allow pop-ups for this app, then try again."},
ar:{acTitle:"الحساب",acSignIn:"تسجيل الدخول",acRowSub:"محفوظاتك على كل أجهزتك",acHead:"محفوظاتك على كل جهاز",acText:"سجّل الدخول بالحساب نفسه على كل جهاز، فتُجمع محفوظاتك معًا دون أن يضيع منها شيء.",acFavs:"المفضلة",acPins:"العلامات",acBm:"علامات المصحف",acPos:"موضع التوقف والمشغَّل حديثًا",acGoogle:"المتابعة بحساب Google",acWait:"انتظر من فضلك…",acNote:"تسجيل الدخول اختياري. لا يُحفظ إلا اسمك وبريدك وهذه المحفوظات.",acSyncing:"جارٍ المزامنة…",acSynced:"تمت المزامنة",acOffline:"لا يوجد إنترنت. ستتم المزامنة عند عودة الاتصال.",acErr:"تعذّرت المزامنة. حاول مرة أخرى.",acNow:"المزامنة الآن",acOut:"تسجيل الخروج",acOutSub:"تبقى محفوظاتك على هذا الجهاز",acDel:"حذف الحساب",acDelSub:"يحذف محفوظاتك من الخادم لا من هذا الجهاز",acSure:"اضغط مرة أخرى للحذف",acMerged:"جُمعت محفوظاتك معًا",acOutDone:"تم تسجيل الخروج",acDelDone:"تم حذف الحساب",acFail:"لم ينجح ذلك. حاول مرة أخرى.",acPopup:"اسمح بالنوافذ المنبثقة لهذا التطبيق ثم حاول مرة أخرى."},
fr:{acTitle:"Compte",acSignIn:"Se connecter",acRowSub:"Vos enregistrements sur tous vos appareils",acHead:"Vos enregistrements sur chaque appareil",acText:"Connectez-vous avec le même compte sur chaque appareil. Tout est réuni, rien n'est perdu.",acFavs:"Favoris",acPins:"Épingles",acBm:"Signets du Mushaf",acPos:"Reprise de lecture et écoutes récentes",acGoogle:"Continuer avec Google",acWait:"Patientez…",acNote:"La connexion est facultative. Seuls votre nom, votre e-mail et ces éléments sont conservés.",acSyncing:"Synchronisation…",acSynced:"Synchronisé",acOffline:"Pas d'internet. La synchronisation reprendra une fois en ligne.",acErr:"Échec de la synchronisation. Réessayez.",acNow:"Synchroniser",acOut:"Se déconnecter",acOutSub:"Vos éléments restent sur cet appareil",acDel:"Supprimer le compte",acDelSub:"Efface vos éléments du serveur, pas de cet appareil",acSure:"Touchez encore pour supprimer",acMerged:"Vos éléments sont réunis",acOutDone:"Déconnecté",acDelDone:"Compte supprimé",acFail:"Échec. Veuillez réessayer.",acPopup:"Autorisez les fenêtres pop-up, puis réessayez."},
de:{acTitle:"Konto",acSignIn:"Anmelden",acRowSub:"Gespeichertes auf allen Geräten",acHead:"Gespeichertes auf jedem Gerät",acText:"Melde dich auf jedem Gerät mit demselben Konto an. Alles wird zusammengeführt, nichts geht verloren.",acFavs:"Favoriten",acPins:"Markierungen",acBm:"Mushaf-Lesezeichen",acPos:"Letzte Stelle und zuletzt gehört",acGoogle:"Weiter mit Google",acWait:"Bitte warten…",acNote:"Die Anmeldung ist freiwillig. Nur Name, E-Mail und diese Daten werden gespeichert.",acSyncing:"Wird synchronisiert…",acSynced:"Synchronisiert",acOffline:"Kein Internet. Synchronisiert, sobald du online bist.",acErr:"Synchronisierung fehlgeschlagen. Versuche es erneut.",acNow:"Jetzt synchronisieren",acOut:"Abmelden",acOutSub:"Gespeichertes bleibt auf diesem Gerät",acDel:"Konto löschen",acDelSub:"Löscht die Daten vom Server, nicht von diesem Gerät",acSure:"Zum Löschen erneut tippen",acMerged:"Alles ist jetzt zusammengeführt",acOutDone:"Abgemeldet",acDelDone:"Konto gelöscht",acFail:"Das hat nicht geklappt. Bitte erneut versuchen.",acPopup:"Erlaube Pop-ups für diese App und versuche es erneut."},
tr:{acTitle:"Hesap",acSignIn:"Giriş yap",acRowSub:"Kayıtlarınız tüm cihazlarınızda",acHead:"Kayıtlarınız her cihazda",acText:"Her cihazda aynı hesapla giriş yapın. Kayıtlarınız birleştirilir, hiçbiri kaybolmaz.",acFavs:"Favoriler",acPins:"İşaretler",acBm:"Mushaf yer imleri",acPos:"Kaldığınız yer ve son çalınanlar",acGoogle:"Google ile devam et",acWait:"Lütfen bekleyin…",acNote:"Giriş isteğe bağlıdır. Yalnızca adınız, e-postanız ve bu kayıtlar saklanır.",acSyncing:"Eşitleniyor…",acSynced:"Eşitlendi",acOffline:"İnternet yok. Bağlanınca eşitlenecek.",acErr:"Eşitlenemedi. Tekrar deneyin.",acNow:"Şimdi eşitle",acOut:"Çıkış yap",acOutSub:"Kayıtlarınız bu cihazda kalır",acDel:"Hesabı sil",acDelSub:"Kayıtları sunucudan siler, bu cihazdan silmez",acSure:"Silmek için tekrar dokunun",acMerged:"Kayıtlarınız birleştirildi",acOutDone:"Çıkış yapıldı",acDelDone:"Hesap silindi",acFail:"Olmadı. Lütfen tekrar deneyin.",acPopup:"Açılır pencerelere izin verip tekrar deneyin."},
ur:{acTitle:"اکاؤنٹ",acSignIn:"سائن اِن کریں",acRowSub:"آپ کی محفوظ چیزیں ہر ڈیوائس پر",acHead:"آپ کی محفوظ چیزیں، ہر ڈیوائس پر",acText:"ہر ڈیوائس پر ایک ہی اکاؤنٹ سے سائن اِن کریں۔ سب محفوظ چیزیں یکجا ہو جائیں گی اور کچھ ضائع نہیں ہوگا۔",acFavs:"پسندیدہ",acPins:"پِن",acBm:"مصحف کے نشانات",acPos:"جہاں آپ رکے تھے اور حالیہ تلاوتیں",acGoogle:"Google کے ساتھ جاری رکھیں",acWait:"انتظار کریں…",acNote:"سائن اِن اختیاری ہے۔ صرف آپ کا نام، ای میل اور یہ چیزیں محفوظ ہوتی ہیں۔",acSyncing:"ہم آہنگ ہو رہا ہے…",acSynced:"ہم آہنگ ہو گیا",acOffline:"انٹرنیٹ نہیں ہے۔ آن لائن ہونے پر ہم آہنگ ہوگا۔",acErr:"ہم آہنگ نہ ہو سکا۔ دوبارہ کوشش کریں۔",acNow:"ابھی ہم آہنگ کریں",acOut:"سائن آؤٹ",acOutSub:"محفوظ چیزیں اس ڈیوائس پر رہیں گی",acDel:"اکاؤنٹ حذف کریں",acDelSub:"سرور سے حذف ہوگا، اس ڈیوائس سے نہیں",acSure:"حذف کرنے کے لیے دوبارہ دبائیں",acMerged:"آپ کی محفوظ چیزیں یکجا ہو گئیں",acOutDone:"سائن آؤٹ ہو گیا",acDelDone:"اکاؤنٹ حذف ہو گیا",acFail:"یہ نہیں ہو سکا۔ دوبارہ کوشش کریں۔",acPopup:"پاپ اَپ کی اجازت دیں اور دوبارہ کوشش کریں۔"}};
for(const l in ACCT_TX)if(I18N[l])Object.assign(I18N[l],ACCT_TX[l]);
