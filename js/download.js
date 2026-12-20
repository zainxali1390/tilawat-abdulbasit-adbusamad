/* Hold down on a recitation (in any list, or on the Now Playing card) for its options: Play, Save, Download.
   Download saves it as an MP3 file: the same 64 kbps audio, renamed
   ("Abdul Basit - <surahs> - <place> <year>.mp3") and tagged (title, artist, album, year and the lock-screen
   calligraphy picture as the cover), so it shows properly in any music app and plays with the screen off. */
P.download='<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>';
const DL_ARTIST="Abdul Basit Abdus Samad";
let dlBusy=false;
/* ID3v2.3: text frames in UTF-16 (names have diacritics), the cover as an APIC frame */
function id3Tag(f){
  const enc=s=>{const b=new Uint8Array(3+s.length*2);b[0]=1;b[1]=0xFF;b[2]=0xFE;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);b[3+i*2]=c&255;b[4+i*2]=c>>8}return b};
  const frame=(id,body)=>{const h=new Uint8Array(10+body.length);for(let i=0;i<4;i++)h[i]=id.charCodeAt(i);
    const n=body.length;h[4]=n>>>24&255;h[5]=n>>>16&255;h[6]=n>>>8&255;h[7]=n&255;h.set(body,10);return h};
  const fr=[];
  if(f.title)fr.push(frame("TIT2",enc(f.title)));
  fr.push(frame("TPE1",enc(DL_ARTIST)));
  if(f.album)fr.push(frame("TALB",enc(f.album)));
  if(f.year)fr.push(frame("TYER",enc(f.year)));
  if(f.cover){const mime=new TextEncoder().encode("image/jpeg");const b=new Uint8Array(1+mime.length+1+1+1+f.cover.length);
    let o=0;b[o++]=0;b.set(mime,o);o+=mime.length;b[o++]=0;b[o++]=3;b[o++]=0;b.set(f.cover,o);fr.push(frame("APIC",b))}
  const size=fr.reduce((a,x)=>a+x.length,0),h=new Uint8Array(10);
  h.set([73,68,51,3,0,0]);h[6]=size>>>21&127;h[7]=size>>>14&127;h[8]=size>>>7&127;h[9]=size&127;
  return [h,...fr];
}
/* the audio without any tag it already has at the start */
function id3Strip(u8){
  if(u8[0]===73&&u8[1]===68&&u8[2]===51){const n=(u8[6]&127)<<21|(u8[7]&127)<<14|(u8[8]&127)<<7|(u8[9]&127);return u8.subarray(10+n+(u8[5]&16?10:0))}
  return u8;
}
/* plain letters in the file name: some phones refuse names with ḥ, ā or long dashes */
const dlSafe=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[ʿʾ‘’]/g,"").replace(/[–—]/g,"-").replace(/[\\/:*?"<>|]+/g," ").replace(/\s*·\s*/g," - ").replace(/\s+/g," ").trim();
function dlName(tr){
  const title=tr.eg?tr.tEn:"Surah "+SURAHS[tr.n-1][1];
  const place=tr.eg?[tr.pEn||tr.aEn,tr.y].filter(Boolean).join(" "):"";
  return dlSafe(["Abdul Basit",title,place].filter(Boolean).join(" - ")).slice(0,150)+".mp3";
}
async function dlTrack(tr){
  if(!tr||dlBusy)return;
  dlBusy=true;toast(t("dlBusy")+" 0%");
  try{
    const r=await fetch(resolveUrl(tr.url));if(!r.ok)throw new Error(r.status);
    const total=+r.headers.get("content-length")||0,rd=r.body.getReader(),parts=[];let got=0,shown=0;
    for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;
      const pc=total?Math.min(99,Math.round(got/total*100)):0;if(pc>=shown+5){shown=pc;toast(t("dlBusy")+" "+pc+"%")}}
    const audio=new Uint8Array(got);let o=0;for(const p of parts){audio.set(p,o);o+=p.length}
    let cover=null;
    try{const art=await lockArt(tr);if(art)cover=new Uint8Array(await (await fetch(art)).arrayBuffer())}catch(e){}
    const year=tr.eg&&/^\d{4}$/.test(tr.y||"")?tr.y:"";
    const album=tr.eg?[tr.pEn||tr.aEn,tr.y].filter(Boolean).join(" · "):"";
    const title=tr.eg?tr.tEn:"Surah "+SURAHS[tr.n-1][1];
    const file=new File([...id3Tag({title,album,year,cover}),id3Strip(audio)],dlName(tr),{type:"audio/mpeg"});
    /* an installed app on iPhone can't save a link download, so it offers the share sheet ("Save to Files") */
    if(navigator.standalone&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file]}).catch(()=>{});
    }else{
      const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=file.name;document.body.appendChild(a);a.click();
      setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},60000);
    }
    toast(t("dlDone"));
  }catch(e){toast(t("dlFail"))}
  dlBusy=false;
}
/* the recitation a row's play button stands for, without playing it */
function specTrack(spec){
  const [kind,a,b]=String(spec).split(":");
  if(kind==="surah"){const r=curRec();return r?surahTrack(r,+a):null}
  if(kind==="eg"){const [ai,si,ii]=String(spec).split(":").slice(1).map(Number);return egTrack(ai,si,ii)}
  if(kind==="recent")return S.recent[+a]||null;
  if(kind==="fav")return S.favs[+a]||null;
  if(kind==="pl"){const p=plGet(a==="cur"?plCur:a);return p&&p.items[+b||0]||null}
  return null;
}
let optTr=null,optSpec=null;
function openRecOpts(tr,spec){
  if(!tr)return;optTr=tr;optSpec=spec;
  const fav=S.favs.some(x=>x&&x.k===tr.k);
  const b=(k,ico,lab)=>`<button class="li" data-ropt="${k}">${ic(ico)}<span class="tx">${lab}</span></button>`;
  plSheet(trTitle(tr),`<p class="ropt-sub">${trSub(tr)}</p><div class="card list">${spec?b("play","play",t("ropPlay")):""}${b("save","bookmark",t(fav?"inFav":"addFav"))}${b("dl","download",t("dlMp3"))}</div>`,"ropts");
  if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){}
}
$("#sheetBody").addEventListener("click",e=>{
  const b=e.target.closest("[data-ropt]");if(!b||!optTr)return;const k=b.dataset.ropt,tr=optTr;closeSheet();
  if(k==="play"&&optSpec)startPlay(optSpec),syncRows();
  else if(k==="save"){const i=S.favs.findIndex(x=>x&&x.k===tr.k);
    if(i>=0)S.favs.splice(i,1);else{const c=Object.assign({},tr);delete c.pl;S.favs.unshift(c)}
    save();updatePlayer();renderFavs();toast(t(i>=0?"addFav":"inFav"))}
  else if(k==="dl")dlTrack(tr);
});
/* holding down: half a second without moving; the tap that ends it does nothing else */
(()=>{
  let tm=null,x0=0,y0=0,fired=false;
  const target=el=>{
    const np=el.closest("#npCard");if(np&&!el.closest("button,input,.seekw"))return cur?{tr:cur,spec:null}:null;
    const row=el.closest(".row,.s");if(!row||row.closest("#sheet"))return null;
    const pb=row.querySelector(":scope>[data-play]");return pb?{tr:specTrack(pb.dataset.play),spec:pb.dataset.play}:null;
  };
  const stop=()=>{clearTimeout(tm);tm=null};
  /* a new press always starts fresh: on phones a long press often ends with no click at all, so the "ignore the
     next click" flag stayed on and swallowed the first tap on Download or Save in the sheet (Dec 2026) */
  document.addEventListener("pointerdown",()=>{fired=false},{capture:true,passive:true});
  document.addEventListener("pointerdown",e=>{
    if(e.button)return;const tg=target(e.target);if(!tg||!tg.tr)return;
    fired=false;x0=e.clientX;y0=e.clientY;stop();
    tm=setTimeout(()=>{tm=null;fired=true;openRecOpts(tg.tr,tg.spec)},500);
  },{passive:true});
  document.addEventListener("pointermove",e=>{if(tm&&Math.hypot(e.clientX-x0,e.clientY-y0)>10)stop()},{passive:true});
  ["pointerup","pointercancel","scroll"].forEach(ev=>document.addEventListener(ev,stop,{passive:true,capture:true}));
  document.addEventListener("click",e=>{if(fired){fired=false;e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener("contextmenu",e=>{if(target(e.target))e.preventDefault()});
})();
Object.assign(I18N.en,{ropPlay:"Play",dlMp3:"Download",dlBusy:"Downloading",dlDone:"Saved as an MP3 file",dlFail:"Couldn't download, check your internet"});
Object.assign(I18N.ar,{ropPlay:"تشغيل",dlMp3:"تحميل",dlBusy:"جارٍ التحميل",dlDone:"تم الحفظ كملف MP3",dlFail:"تعذّر التحميل، تحقّق من الإنترنت"});
Object.assign(I18N.ur,{ropPlay:"چلائیں",dlMp3:"ڈاؤن لوڈ",dlBusy:"ڈاؤن لوڈ ہو رہا ہے",dlDone:"MP3 فائل کے طور پر محفوظ ہو گیا",dlFail:"ڈاؤن لوڈ نہیں ہو سکا، انٹرنیٹ چیک کریں"});
Object.assign(I18N.fr,{ropPlay:"Lire",dlMp3:"Télécharger",dlBusy:"Téléchargement",dlDone:"Enregistré en fichier MP3",dlFail:"Échec du téléchargement, vérifiez votre connexion"});
Object.assign(I18N.de,{ropPlay:"Abspielen",dlMp3:"Herunterladen",dlBusy:"Wird geladen",dlDone:"Als MP3-Datei gespeichert",dlFail:"Download fehlgeschlagen, prüfe deine Verbindung"});
Object.assign(I18N.tr,{ropPlay:"Oynat",dlMp3:"İndir",dlBusy:"İndiriliyor",dlDone:"MP3 dosyası olarak kaydedildi",dlFail:"İndirilemedi, internet bağlantını kontrol et"});
/* saved copies of recitations (Recently Played, Saved, playlists, last played) take the archive's current
   details, so a corrected title, place or year shows everywhere */
(()=>{try{
  const map={};AREAS.forEach((a,ai)=>a.secs.forEach((s,si)=>s.items.forEach((it,ii)=>{if(it[0]!=="KH"){const tr=egTrack(ai,si,ii);map[tr.k]=tr}})));
  const fix=x=>x&&x.eg&&map[x.k]?Object.assign({},map[x.k],x.pl?{pl:x.pl}:{}):x;
  S.recent=(S.recent||[]).map(fix);S.favs=(S.favs||[]).map(fix);if(S.last)S.last=fix(S.last);
  (S.pls||[]).forEach(p=>{p.items=(p.items||[]).map(fix)});
  if(cur&&cur.eg&&map[cur.k])cur=fix(cur);
  save();renderRecent&&renderRecent();updatePlayer();
}catch(e){}})();
