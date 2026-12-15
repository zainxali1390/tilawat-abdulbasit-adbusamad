/* Download the recitation playing as an MP3 file: the same 64 kbps audio, renamed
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
function dlLabel(s){const b=$("#dlBtn");if(b)b.querySelector("span").textContent=s}
async function dlCurrent(){
  const tr=cur;if(!tr||dlBusy)return;
  dlBusy=true;$("#dlBtn").disabled=true;dlLabel(t("dlBusy")+" 0%");
  try{
    const r=await fetch(resolveUrl(tr.url));if(!r.ok)throw new Error(r.status);
    const total=+r.headers.get("content-length")||0,rd=r.body.getReader(),parts=[];let got=0;
    for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;
      if(total)dlLabel(t("dlBusy")+" "+Math.min(99,Math.round(got/total*100))+"%")}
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
  dlBusy=false;$("#dlBtn").disabled=false;dlLabel(t("dlMp3"));
}
$("#dlBtn").addEventListener("click",dlCurrent);
Object.assign(I18N.en,{dlMp3:"Download",dlBusy:"Downloading",dlDone:"Saved as an MP3 file",dlFail:"Couldn't download, check your internet"});
Object.assign(I18N.ar,{dlMp3:"تحميل",dlBusy:"جارٍ التحميل",dlDone:"تم الحفظ كملف MP3",dlFail:"تعذّر التحميل، تحقّق من الإنترنت"});
Object.assign(I18N.ur,{dlMp3:"ڈاؤن لوڈ",dlBusy:"ڈاؤن لوڈ ہو رہا ہے",dlDone:"MP3 فائل کے طور پر محفوظ ہو گیا",dlFail:"ڈاؤن لوڈ نہیں ہو سکا، انٹرنیٹ چیک کریں"});
Object.assign(I18N.fr,{dlMp3:"Télécharger",dlBusy:"Téléchargement",dlDone:"Enregistré en fichier MP3",dlFail:"Échec du téléchargement, vérifiez votre connexion"});
Object.assign(I18N.de,{dlMp3:"Herunterladen",dlBusy:"Wird geladen",dlDone:"Als MP3-Datei gespeichert",dlFail:"Download fehlgeschlagen, prüfe deine Verbindung"});
Object.assign(I18N.tr,{dlMp3:"İndir",dlBusy:"İndiriliyor",dlDone:"MP3 dosyası olarak kaydedildi",dlFail:"İndirilemedi, internet bağlantını kontrol et"});
