/* "Find a recitation": recognise which Abdul Basit recording a clip comes from, and where in it.
   1. the clip (audio or video file, or the microphone) is decoded in the browser to mono 8 kHz
   2. its landmarks are made with js/fp.js (same method as the index)
   3. only the index files those landmarks fall in are fetched from fp/s/… (built by tools/fingerprint/build_index.py)
   4. landmarks that agree on one recording at one time offset vote for it; the offset is the clip's position
   5. a match is confirmed only when it clearly beats every other recording; otherwise it is "possible" or "no match"
   6. the verses are recognised from the recitation itself (js/ayah.js: a Quran speech model on the phone, then the
      transcript is placed in the Quran text). They show which surah and ayahs the clip recites, check the recording
      found by sound against its label, and still answer when the recording isn't in the library
   7. copies of the same recording (the same audio uploaded more than once) are shown as one result; the copy shown first
      follows the order Egyptian Radio → other Egyptian recordings → mosque → radio outside Egypt → other recordings
   The clip itself never leaves the phone. Nothing is guessed: titles, places, dates and categories come from the
   library's labels. */
if(!P.wave)P.wave='<path d="M3 12h1.5M6.5 8v8M10 4.5v15M13.5 7.5v9M17 10v4M20.5 11.5v1"/>';
if(!P.upload)P.upload='<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>';
if(!P.mic)P.mic='<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>';

Object.assign(I18N.en,{fTitle:"Find a recitation",fIntro:"Choose or record a clip of Sheikh Abdul Basit to find which recording it comes from, where, and the verses recited.",
  fChoose:"Choose from gallery",fChooseA:"Audio file",fRecord:"Record",fStop:"Stop recording",fTip:"10–30 seconds of clear recitation works best. Your clip stays on your phone.",
  fReading:"Reading the audio…",fServer:"Searching on the server…",fListening:"Listening…",fSearching:"Searching the library…",fSpeed:"Still searching…",
  fConfirmed:"Confirmed match",fPossible:"Possible match",fNone:"No reliable match",fNoneTx:"No recording in the library matches this clip. Try 15–30 seconds of clear recitation.",
  fAt:"In the recording: {a} – {b}",fSec:"Section {n}",fClip:"from {a} to {b} in your clip",
  fPlayFrom:"Play from here",fPlaySec:"Play this section",fFull:"Full recitation",fVerses:"Read the surah",fSave:"Save",fSaved:"Saved to Favourites, with a pin at the match",
  fAlso:"Also in another copy:",fSpeedNote:"Your clip plays about {n}% faster or slower than the original.",fPitchNote:"Your clip's pitch was changed ({n} semitones).",
  fNoIndex:"The recording index isn't available yet. Please try again later.",fOffline:"Searching needs an internet connection.",fBad:"This file couldn't be read as audio. Try another file, or record the clip instead.",
  fTooShort:"The clip is too short. At least 4 seconds are needed.",fMicNo:"Recording isn't available on this device or was not allowed.",fLong:"Only the first 10 minutes of the clip are searched.",fPart:"Your clip is long and edited, so its first 35 seconds were searched.",
  
  fHigh:"High confidence",fChecking:"Checking the matches…",fVoiceCheck:"Listening to the voice…",
  fVoiceUnlike:"The voice doesn't sound like Abdul Basit.",
  
  
  
  fEngFaster:"Your clip plays about {n}% faster than the original.",fEngSlower:"Your clip plays about {n}% slower than the original.",fEngPitch:"Your clip's pitch differs from the original by about {n} semitones.",fEchoNote:"Found after removing echo from the clip.",fLiveCheck:"Checking as you record",fLiveFound:"Found while you were recording, so the recording stopped by itself."});
Object.assign(I18N.ar,{fTitle:"ابحث عن تلاوة بمقطع",fIntro:"اختر أو سجّل مقطعًا للشيخ عبد الباسط لتعرف التسجيل الذي جاء منه، وموضعه، والآيات المتلوّة.",
  fChoose:"اختر من معرض الصور",fChooseA:"ملف صوتي",fRecord:"تسجيل",fStop:"إيقاف التسجيل",fTip:"الأفضل من ١٠ إلى ٣٠ ثانية من تلاوة واضحة. يبقى مقطعك على هاتفك.",
  fReading:"جارٍ قراءة الصوت…",fServer:"جارٍ البحث على الخادم…",fListening:"جارٍ الاستماع…",fSearching:"جارٍ البحث في المكتبة…",fSpeed:"لا يزال البحث جاريًا…",
  fConfirmed:"تطابق مؤكد",fPossible:"تطابق محتمل",fNone:"لا يوجد تطابق موثوق",fNoneTx:"لا يطابق هذا المقطع أي تسجيل في المكتبة. جرّب ١٥–٣٠ ثانية من تلاوة واضحة.",
  fAt:"في التسجيل: {a} – {b}",fSec:"المقطع {n}",fClip:"من {a} إلى {b} في مقطعك",
  fPlayFrom:"شغّل من هنا",fPlaySec:"شغّل هذا الجزء",fFull:"التلاوة كاملة",fVerses:"اقرأ السورة",fSave:"حفظ",fSaved:"حُفظت في المفضلة مع تثبيت عند الموضع",
  fAlso:"موجود أيضًا في نسخة أخرى:",fSpeedNote:"مقطعك أسرع أو أبطأ من الأصل بنحو {n}٪.",fPitchNote:"طبقة صوت مقطعك غُيِّرت ({n} نصف درجة).",
  fNoIndex:"فهرس التسجيلات غير متاح بعد. حاول لاحقًا.",fOffline:"البحث يحتاج إلى اتصال بالإنترنت.",fBad:"تعذّرت قراءة هذا الملف كصوت. جرّب ملفًا آخر أو سجّل المقطع.",
  fTooShort:"المقطع قصير جدًا. يلزم ٤ ثوانٍ على الأقل.",fMicNo:"التسجيل غير متاح على هذا الجهاز أو لم يُسمح به.",fLong:"يُبحث في أول ١٠ دقائق فقط من المقطع.",fPart:"مقطعك طويل ومعدَّل، لذلك بُحث في أول ٣٥ ثانية منه.",
  
  fHigh:"ثقة عالية",fChecking:"جارٍ التحقق من التطابقات…",fVoiceCheck:"جارٍ الاستماع إلى الصوت…",
  fVoiceUnlike:"الصوت لا يشبه صوت الشيخ عبد الباسط.",
  
  
  
  fEngFaster:"مقطعك أسرع من الأصل بنحو {n}٪.",fEngSlower:"مقطعك أبطأ من الأصل بنحو {n}٪.",fEngPitch:"طبقة صوت مقطعك تختلف عن الأصل بنحو {n} نصف درجة.",fEchoNote:"وُجد بعد إزالة الصدى من المقطع.",fLiveCheck:"يجري البحث أثناء التسجيل",fLiveFound:"وُجد أثناء التسجيل، فتوقف التسجيل تلقائيًا."});
Object.assign(I18N.en,{
  fVerseOpt:"Also recognise the verses (77 MB, downloaded once)",fModel:"Preparing verse recognition…",
  fVersesStep:"Recognising the verses…",fVerseErr:"The verses couldn't be recognised this time.",
  fVLbl:"Verses",fVersesPoss:"Verses: possible",fVersesNone:"The verses couldn't be recognised from this clip.",fAyat:"ayah {a}",fAyatN:"ayahs {a}",fQNoisy:"Your clip is very noisy, which can make it harder to find.",
  fOrPlace:"The same words also occur at:",
  fDisagree:"The recording's label doesn't list Sūrah {s}.",
  fNet:"Part of the index couldn't be downloaded.",fRetry:"Try again",fShared:"Clip received",fVmDisagree:"The verses heard ({s}) don't match this recording here, so this is only a possible match.",fAround:"around {t}",fCat:"Category",fStart:"Starts",fEnd:"Ends",fCopy:"Copy link",fOrig:"Original file",fLinkCopied:"Link copied (opens the recording at {t})",
  fSame:"The same recording, also in the library:",fNotFound:"No reliable match",
  fNotFoundTx:"The verses were recognised, but no recording matched the sound of your clip.",
  fOthers:"Other recordings of this passage ({n}):",fShowAll:"Show all {n}",
  fRiwaya:"Riwayah",fRiwayaNone:"not stated in the label",fSpeedTempo:"Your clip plays about {n}% faster or slower than the original.",
  fBigFile:"This file is very large. If it can't be read, trim it to the part with the recitation.",fTooLong:"This file is too long to read in the browser. Trim it to the part with the recitation (a few minutes) and try again.",
  fShare:"Share",fSameAyah:"This ayah in other recordings",fSurahRecs:"Other recitations of this surah",fMoreLoading:"Looking through the library…",fMoreNone:"No other recording of this in the library.",fSameAyahH:"Ayah {a} in other recordings ({n}):",fSurahRecsH:"Other recitations of Sūrah {s} ({n}):",fShareTx:"Sheikh Abdul Basit · {s} · from {t}",
  cEgRadio:"Egyptian Radio",cEgHist:"Egyptian recording",cMosque:"Mosque recording",cIntlRadio:"Radio outside Egypt",cRadioUn:"Radio · station not named",cOther:"Other recording",cStudio:"Studio set"});
Object.assign(I18N.ar,{
  fVerseOpt:"تعرّف أيضًا على الآيات (٧٧ ميغابايت، تُنزَّل مرة واحدة)",fModel:"جارٍ تجهيز التعرّف على الآيات…",
  fVersesStep:"جارٍ التعرّف على الآيات…",fVerseErr:"تعذّر التعرّف على الآيات هذه المرة.",
  fVLbl:"الآيات",fVersesPoss:"الآيات: محتملة",fVersesNone:"تعذّر التعرّف على الآيات من هذا المقطع.",fAyat:"الآية {a}",fAyatN:"الآيات {a}",fQNoisy:"مقطعك كثير الضجيج، وهذا قد يصعّب العثور عليه.",
  fOrPlace:"الكلمات نفسها تأتي أيضًا في:",
  fDisagree:"بيانات التسجيل لا تذكر سورة {s}.",
  fNet:"تعذّر تنزيل جزء من الفهرس.",fRetry:"حاول مجددًا",fShared:"تم استلام المقطع",fVmDisagree:"الآيات المسموعة ({s}) لا توافق هذا التسجيل هنا، لذا هذا تطابق محتمل فقط.",fAround:"قرب {t}",fCat:"التصنيف",fStart:"البداية",fEnd:"النهاية",fCopy:"نسخ الرابط",fOrig:"الملف الأصلي",fLinkCopied:"نُسخ الرابط (يفتح التسجيل عند {t})",
  fSame:"التسجيل نفسه موجود أيضًا في المكتبة:",fNotFound:"لا يوجد تطابق موثوق",
  fNotFoundTx:"عُرفت الآيات، لكن لم يطابق أيُّ تسجيل صوتَ مقطعك.",
  fShare:"شارك",fSameAyah:"نفس الآية في تسجيلات أخرى",fSurahRecs:"تلاوات أخرى للسورة",fMoreLoading:"جارٍ البحث في المكتبة…",fMoreNone:"لا يوجد تسجيل آخر لهذا في المكتبة.",fSameAyahH:"الآية {a} في تسجيلات أخرى ({n}):",fSurahRecsH:"تلاوات أخرى لسورة {s} ({n}):",fShareTx:"الشيخ عبد الباسط عبد الصمد · {s} · من {t}",fOthers:"تسجيلات أخرى لهذا الموضع ({n}):",fShowAll:"عرض الكل ({n})",
  fRiwaya:"الرواية",fRiwayaNone:"غير مذكورة في البيانات",fSpeedTempo:"مقطعك أسرع أو أبطأ من الأصل بنحو {n}٪.",
  fBigFile:"الملف كبير جدًا. إن تعذّرت قراءته فقصّه إلى جزء التلاوة.",fTooLong:"الملف أطول من أن يُقرأ في المتصفح. قصّه إلى جزء التلاوة (بضع دقائق) وحاول مجددًا.",
  cEgRadio:"الإذاعة المصرية",cEgHist:"تسجيل مصري",cMosque:"تسجيل في مسجد",cIntlRadio:"إذاعة خارج مصر",cRadioUn:"إذاعة · المحطة غير مذكورة",cOther:"تسجيل آخر",cStudio:"تسجيل استوديو"});
Object.assign(I18N.fr,{fTitle:"Retrouver une récitation"});Object.assign(I18N.de,{fTitle:"Rezitation finden"});Object.assign(I18N.tr,{fTitle:"Kıraati bul"});

/* exclude: recordings left out of the search (used by tests, like "self" in tools/fingerprint/check_audio.py) */
/* the finder server (server/server.js): the same finder running on a server with the whole index loaded, like the
   Yanbou Majlis bot. Empty: every search runs on the phone. When the server can't be reached the phone searches. */
const FINDER_SERVER="";
/* the finder's own version: change it with every change to how clips are searched (remembered weak answers are dropped) */
const FINDER_ALGO="v240";
const FINDER_EDIT_SECS=25;
const FINDER={base:"fp/",man:null,manErr:null,shards:new Map(),busy:false,cache:null,exclude:null};
/* recordings a search leaves out: the tests' own (FINDER.exclude) and the khatma quarters taken out of the app (K.off), so a
   clip of one goes to the radio recording it was made from */
function finderEx(){
  const m=FINDER.man;if(!m||!KH_TR)return FINDER.exclude;
  if(!FINDER.gone){FINDER.gone=new Set();m.recs.forEach((r,i)=>{const x=/^k:([^:]+):(\d+)$/.exec(r[0]),t=x&&KH_TR[x[1]]&&KH_TR[x[1]].t[+x[2]];if(t&&khOff(x[1],t[4]))FINDER.gone.add(i)})}
  return FINDER.exclude?new Set([...FINDER.exclude,...FINDER.gone]):FINDER.gone.size?FINDER.gone:null;
}
const fx=(k,o)=>t(k).replace(/\{(\w)\}/g,(_,x)=>o[x]);
const SEC_PER_FRAME=FPRINT.FP.hop/FPRINT.FP.sr;
const hex2=n=>(n<16?"0":"")+n.toString(16);
const fEsc=x=>String(x==null?"":x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

async function finderManifest(){
  if(FINDER.man)return FINDER.man;
  await khTracksLoad();
  const r=await fetch(FINDER.base+"manifest.json",{cache:"no-cache"});
  if(!r.ok)throw Object.assign(new Error("noindex"),{code:"noindex"});
  FINDER.man=await r.json();
  /* index parts are kept on the phone until the index is rebuilt, so a second search needs little or no download. */
  /* every build of the index numbers the recordings afresh (adding or removing one shifts the numbers of others),
     so index parts must never be mixed between builds. The build is identified by its exact list of recordings,
     not by its date (the index can be rebuilt several times a day): it names the parts kept on the phone and is
     added to every part's address, so neither the phone's saved copy nor the browser's cache can hand back a part
     of an earlier build. (Mixing them made a correct match show a neighbouring recording's title.) */
  {let h=0x811c9dc5;const str=(FINDER.man.built||"")+"|"+FINDER.man.recs.map(r=>r[0]+"/"+r[1]).join("|");
   for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}FINDER.build=h.toString(36)}
  try{if(window.caches){const name="fp-index-"+FINDER.build;FINDER.cache=await caches.open(name);
    FINDER.have=null;FINDER.cache.keys().then(ks=>{FINDER.have=new Set(ks.map(k=>k.url))}).catch(()=>{});
    caches.keys().then(ks=>ks.filter(k=>k.startsWith("fp-index-")&&k!==name).forEach(k=>caches.delete(k)))}}catch(e){FINDER.cache=null}
  return FINDER.man;
}
/* one index file: 16 counts, then the entries grouped by the low 4 bits of the hash */
/* each part is retried (phones drop connections, and the site can be busy when hundreds of parts are asked
   for at once); a part that doesn't exist is empty */
const FINDER_EMPTY=new ArrayBuffer(32);
/* Pacing (v230, 29 Dec 2026; measured for v223). GitHub Pages refuses everything from a phone (429) once it has asked for about 3,000 files
   in a few seconds or 5,000 in a minute, and goes on refusing while it keeps asking. A clip 3 % slow (Al-Haqqah, Imam al-Shafi'i Mosque)
   used that up with speed searches while its verses were still being heard; the few files that then name the recording were refused, and
   nothing was found. So the index parts take turns: 2,000 at once, then
   40 a second (the melody, verse and app files, about 400, are not counted). Measured on the site itself (29 Dec 2026): once refused, it went on
   refusing for over a minute although only 64 were asked for every 5 s. So after a refusal one single part is asked for every 6 s, and
   the others only go on once it is answered. */
const FINDER_NET={burst:2000,rate:40,max:64,tokens:2000,last:0,until:0,live:0,q:[],timer:0,keep:900,shut:false};
function finderTokens(){const N=FINDER_NET,now=performance.now();N.tokens=Math.min(N.burst,N.tokens+Math.max(0,now-N.last)/1000*N.rate);N.last=Math.max(now,N.last);return N.tokens}
function finderPump(){
  const N=FINDER_NET,now=performance.now();finderTokens();
  while(N.q.length&&N.live<(N.shut?1:N.max)&&(N.shut||N.tokens>=1)&&now>=N.until){N.tokens=Math.max(0,N.tokens-1);N.live++;N.q.shift()()}
  if(!N.timer&&N.q.length&&N.live<N.max)N.timer=setTimeout(()=>{N.timer=0;finderPump()},Math.max(25,N.until-now));
}
/* first: a refused part goes back to the front */
const finderTurn=first=>new Promise(go=>{FINDER_NET.q[first?"unshift":"push"](go);finderPump()});
const finderTurnEnd=()=>{FINDER_NET.live--;finderPump()};
function finderRefused(){const N=FINDER_NET;finderTokens();N.tokens=0;N.shut=true;N.until=performance.now()+6000}
function finderAnswered(){const N=FINDER_NET;if(N.shut&&performance.now()>=N.until)N.shut=false}
async function finderShardBytes(url,paced){
  const c=FINDER.cache;
  /* speed: asking the phone's saved parts takes about a millisecond each, so only those known to be there are asked for */
  const full=new URL(url,location.href).href;
  if(c&&(!FINDER.have||FINDER.have.has(full))){try{const hit=await c.match(url);if(hit)return hit.arrayBuffer()}catch(e){}}
  let err,busy=0;
  /* the site answers "busy" (503/429) when a phone asks for too many parts at once (Dec 2026: one 35 s clip asks for
     about 6,000; on a phone so many failed that the search stopped with "Part of the index couldn't be downloaded").
     A busy answer waits a little longer (about 1 to 4 s) before its next try */
  for(let k=0;k<(busy===2?30:4);k++){
    if(k&&!(paced&&busy===2))await new Promise(r=>setTimeout(r,(busy?500:200)*2**k+Math.random()*(busy?800:300)));
    if(paced)await finderTurn(busy===2);
    const ac=window.AbortController?new AbortController():null;const to=ac&&setTimeout(()=>ac.abort(),20000);
    try{
      const r=await fetch(url,ac?{signal:ac.signal}:{});
      if(r.status===404)return FINDER_EMPTY;
      if(r.status===503||r.status===429)busy=1;
      if(paced&&r.status===429){busy=2;finderRefused()}
      if(!r.ok)throw new Error("http "+r.status);
      if(paced)finderAnswered();
      const buf=await r.arrayBuffer();
      if(c)finderSave(url,full,buf);
      return buf;
    }catch(e){err=e}finally{if(to)clearTimeout(to);if(paced)finderTurnEnd()}
  }
  throw err;
}
/* the parts just downloaded are saved on the phone after the search, not during it */
const FINDER_SAVE=[];let finderSaving=false;
function finderSave(url,full,buf){FINDER_SAVE.push([url,full,buf]);if(!finderSaving){finderSaving=true;finderSaveRun()}}
async function finderSaveRun(){
  while(FINDER_SAVE.length){
    if(FINDER.busy){await new Promise(r=>setTimeout(r,500));continue}
    await Promise.all(FINDER_SAVE.splice(0,16).map(async([url,full,buf])=>{try{await FINDER.cache.put(url,new Response(buf,{headers:{"content-type":"application/octet-stream"}}));if(FINDER.have)FINDER.have.add(full)}catch(e){}}));
  }
  finderSaving=false;
}
const finderParse=buf=>{const dv=new DataView(buf),start=new Uint32Array(17);let o=32;for(let i=0;i<16;i++){start[i]=o;o+=4*dv.getUint16(i*2,true)}start[16]=o;return {dv,start,u32:new Uint32Array(buf,0,buf.byteLength>>2)}};
function finderShard(s){
  if(!FINDER.shards.has(s))FINDER.shards.set(s,finderShardBytes(FINDER.base+"s/"+hex2(s>>8)+"/"+hex2(s&255)+".bin?b="+FINDER.build,true)
    .then(finderParse)
    .catch(e=>{FINDER.shards.delete(s);throw e}));
  return FINDER.shards.get(s);
}
/* a few parts that still can't be downloaded only remove a few landmarks: the search goes on without them.
   Only when many are missing (no connection) does it stop */
async function finderFetchAll(hashes,onProgress,fuzz){
  /* fuzz: with the index parts of each landmark's time neighbours (finderVote, FINDER_FUZZ); most are the same part */
  const need=[...new Set(fuzz?hashes.flatMap(h=>FINDER_FUZZ.map(d=>finderNb(h,d)).filter(v=>v>=0).map(v=>v>>4)):hashes.map(h=>h>>4))];
  /* the finder saved on this phone (js/finder-local.js): every part it has is read at once, without downloading */
  if(typeof flShards==="function"){const got=await flShards(need.filter(s=>!FINDER.shards.has(s)));for(const [s,buf] of got)FINDER.shards.set(s,Promise.resolve(finderParse(buf)))}
  /* parts that still fail after their retries only remove their landmarks (a later search asks for them again); the
     search stops only when most fail (no connection). It was 10 %, which a busy site reached on a phone */
  let done=0,i=0;const total=need.length,m=new Map();let failed=0;const limit=Math.max(3,total*0.5);
  async function worker(){while(i<need.length&&failed<=limit){const s=need[i++];try{m.set(s,await finderShard(s))}catch(e){failed++}done++;if(onProgress&&failed<=limit&&(done%20===0||done===total))onProgress(done,total)}}
  /* 64 at a time: the site serves over HTTP/2, so many small parts share one connection and the wait for each (the
     round trip) overlaps; 8 at a time left a phone waiting on round trips (each search needs about 500 parts).
     Dec 2026, 4x CPU throttling and 80 ms round trips, 596 parts: 24 at a time 2.4 s, 48 1.6 s, 96 1.3 s; 64 stays
     under the 100 streams browsers and the site allow on one connection */
  await Promise.all(Array.from({length:Math.min(64,need.length)},worker));
  if(failed>limit)throw Object.assign(new Error("net"),{code:navigator.onLine===false?"offline":"net"});
  return m;
}

/* decode any audio or video file the browser can play; the fingerprint uses mono 8 kHz, the verse recognition
   reads 16 kHz stretches from the decoded audio (ab) */
async function finderDecode(blob){
  const buf=await blob.arrayBuffer();
  const AC=window.AudioContext||window.webkitAudioContext;const ac=new AC();
  let ab;try{ab=await new Promise((res,rej)=>{const p=ac.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej)})}finally{try{ac.close()}catch(e){}}
  const maxS=600,dur=Math.min(ab.duration,maxS),sr=FPRINT.FP.sr,n=Math.max(1,Math.ceil(dur*sr));
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const oc=new OAC(1,n,sr);const src=oc.createBufferSource();src.buffer=ab;src.connect(oc.destination);src.start(0,0,dur);
  const out=await oc.startRendering();
  return {x:out.getChannelData(0).slice(0),ab,cut:ab.duration>maxS};
}

/* the first secs seconds of a decoded clip as 16 kHz mono WAV */
async function finderWav(ab,secs){
  const sr=16000,dur=Math.min(ab.duration,secs),n=Math.max(1,Math.ceil(dur*sr));
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;const oc=new OAC(1,n,sr);
  const src=oc.createBufferSource();src.buffer=ab;src.connect(oc.destination);src.start(0,0,dur);
  const x=(await oc.startRendering()).getChannelData(0),b=new ArrayBuffer(44+n*2),v=new DataView(b);
  const w=(o,str)=>{for(let i=0;i<str.length;i++)v.setUint8(o+i,str.charCodeAt(i))};
  w(0,"RIFF");v.setUint32(4,36+n*2,true);w(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-32768,Math.min(32767,Math.round(x[i]*32767))),true);
  return b;
}
/* send the clip to the finder server as 16 kHz mono WAV (at most 5 minutes: about 9 MB); null when it can't answer */
async function finderServer(url,dec){
  try{
    finderStatus(t("fServer"));
    const b=await finderWav(dec.ab,300);
    const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),90000);
    try{const r=await fetch(url.replace(/\/$/,"")+"/find",{method:"POST",body:new Blob([b],{type:"audio/wav"}),signal:ctl.signal});
      if(!r.ok)return null;return await r.json()}finally{clearTimeout(tm)}
  }catch(e){return null}
}
/* candidates for one block of the clip. A recording scores by how many DIFFERENT moments of the clip agree on
   the same time offset (±1 frame), and over how many seconds of the clip they are spread: a real match agrees all
   along the clip, while chance agreement comes from one or two moments only. */
/* TIME NEIGHBOURS (Dec 2026): reverb, a crowd, a phone in a room or music under the voice smear a landmark's second
   peak by one frame (32 ms), so its exact hash is lost. Each landmark is also looked up with the time between its two
   peaks one frame shorter and longer. A clip moment still counts once per recording and offset, so the vote stays a
   count of distinct moments. Hard-edit set, one plain search, 91 clips: found 37 -> 50 (room+phone+crowd 1 -> 7, hall
   2 s 0 -> 3, nasheed 7 -> 10); with the original hidden, 0 wrong confirmed either way. The pitch neighbours too gave
   51, at twice the downloads, so they are not used.
   In every search it made the finder a third slower (new-recordings set, 12.3 -> 17.8 s a clip), so it runs in ONE
   search only: the plain clip, mode "f", when the first search confirmed nothing (finderRun) */
const FINDER_FUZZ=[0,1,-1],FINDER_FUZZ_MIN=10;
const finderNb=(h,d)=>{if(!d)return h;const dt=(h&63)+d;return dt<FPRINT.FP.dtmin||dt>FPRINT.FP.dtmax?-1:h+d};
/* speed (24 Dec 2026): the votes are counted in flat number tables, not in a Map of Sets (which took most of a search's
   time on a phone). The landmarks come in time order, so a cell counts a clip moment once by remembering the last one it
   got. Same candidates, same order (tools/engine/eval/test_speed.mjs compares it with the plain version) */
let FV=null;
function finderVote(lms,shards,tunit,fuzz){
  /* only for 10 s of audio or more: a 5 s clip with its recording hidden was confirmed as another recording with the
     neighbours (few landmarks, three times the chances); every clip of 20 s gave no wrong one */
  let t0=Infinity,t1=-Infinity,sorted=true,pv=-Infinity;for(const l of lms){const q=l[1];if(q<t0)t0=q;if(q>t1)t1=q;if(q<pv)sorted=false;pv=q}
  if(!sorted)lms=lms.slice().sort((a,b)=>a[1]-b[1]);
  const fz=fuzz&&(t1-t0)*FPRINT.FP.hop/FPRINT.FP.sr>=FINDER_FUZZ_MIN?FINDER_FUZZ:[0];
  const jobs=[];let tot=0;
  for(const [h0,tq] of lms)for(const d of fz){
    const h=finderNb(h0,d);if(h<0)continue;
    const sh=shards.get(h>>4);if(!sh)continue;
    const lo=h&15,a=sh.start[lo],b=sh.start[lo+1];
    if(b-a>4*600||b<=a)continue;   /* a landmark found in hundreds of places says almost nothing */
    jobs.push(sh.u32,a>>2,b>>2,tq);tot+=(b-a)>>2;
  }
  if(!tot)return [];
  /* first a rough count of the hits per recording and 4 neighbouring offsets: a hit with fewer than 3 around it cannot be
     in a cell that counts (3+ moments), and nearly all are such chance hits, so only the others go into the exact table */
  let rs=1<<18;while(rs<tot*8&&rs<1<<23)rs<<=1;
  if(!FV||FV.rs<rs)FV={...FV,rs,rough:new Uint16Array(rs)};
  const R=FV.rough,rm=rs-1,ex=finderEx();R.fill(0,0,rs);
  for(let j=0;j<jobs.length;j+=4){const u=jobs[j],b=jobs[j+2],tq=jobs[j+3];
    for(let o=jobs[j+1];o<b;o++){const e=u[o];R[(Math.imul(e>>>18,0x9E3779B1)+(((e&262143)*tunit-tq+1048576)>>2))&rm]++}}
  const hits=[];
  for(let j=0;j<jobs.length;j+=4){const u=jobs[j],b=jobs[j+2],tq=jobs[j+3];
    for(let o=jobs[j+1];o<b;o++){const e=u[o],rec=e>>>18,off=(e&262143)*tunit-tq+1048576,i=(Math.imul(rec,0x9E3779B1)+(off>>2))&rm;
      if(R[i]+R[(i-1)&rm]+R[(i+1)&rm]>=3&&!(ex&&ex.has(rec)))hits.push(rec*2097152+off-1,tq)}}
  /* cell = rec*2^21 + offset; an open hash table at most half full. n: distinct clip moments, a/z: the first and last,
     sec/sp: the last second counted and how many */
  const span=tunit>1?4:3;let size=1024,sft=22;while(size<hits.length*span){size<<=1;sft--}
  if(!FV.size||FV.size<size)FV={...FV,size,key:new Float64Array(size),n:new Uint16Array(size),a:new Int32Array(size),z:new Int32Array(size),sec:new Int32Array(size),sp:new Uint16Array(size),order:new Int32Array(size>>1)};
  const {key:K,n:N,a:A,z:Z,sec:SEC,sp:SP,order}=FV,mask=size-1;let cells=0;K.fill(-1,0,size);
  for(let j=0;j<hits.length;j+=2){const k0=hits[j],tq=hits[j+1],s=Math.floor(tq/31);
    for(let d=0;d<span;d++){const k=k0+d;let i=Math.imul(k|0,0x9E3779B1)>>>sft;
      while(K[i]!==k&&K[i]!==-1)i=(i+1)&mask;
      if(K[i]===-1){K[i]=k;N[i]=1;A[i]=Z[i]=tq;SEC[i]=s;SP[i]=1;order[cells++]=i}
      else if(Z[i]!==tq){Z[i]=tq;N[i]++;if(SEC[i]!==s){SEC[i]=s;SP[i]++}}}}
  const best=new Map();
  for(let c=0;c<cells;c++){const i=order[c],s=N[i];if(s<3)continue;
    const rec=Math.floor(K[i]/2097152),b=best.get(rec);
    if(b&&b.s>=s)continue;
    best.set(rec,{rec,off:K[i]%2097152-1048576,s,sp:SP[i],a:A[i],b:Z[i]})}
  return [...best.values()].sort((x,y)=>y.s-x.s||y.sp-x.sp).slice(0,12);
}

/* ---------- the verse-narrowed search (Dec 2026, the user's design) ----------
   Once the speech model has heard the surah and ayat, only the recordings that recite them can be the answer: about 8
   of the 1,791 for a typical ayah. Their sound points near those ayat come from small per-recording files (recfp/:
   the sound index turned around by recording, in 2-minute pieces: uint32 (hash << 11) | time in the piece,
   tools/fingerprint/invert_index.py), so every edit
   search (speed, pitch, both) runs on the phone against those few recordings without downloading index parts. An edit
   that confirms there is then searched once in the full index, whose own confirmation (every recording a rival) decides,
   exactly as in the ladder: the narrowed search only finds which edit to try */
/* the per-recording pieces live on the finder-recs branch (too big for the site, which is near GitHub Pages' 1 GB limit);
   a local test server serves them from recfp/ */
const FINDER_REC={base:/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"recfp/":"https://raw.githubusercontent.com/zainxali1390/tilawat-abdulbasit-adbusamad/finder-recs/",chunk:120,piece:1875,maxCands:40,maxReal:3};
function finderRecChunk(ri,c){
  const k=ri*100000+c;if(!FINDER.recc)FINDER.recc=new Map();
  if(!FINDER.recc.has(k))FINDER.recc.set(k,finderShardBytes(FINDER_REC.base+ri+"/"+c+".bin?b="+FINDER.build)
    .then(b=>b===FINDER_EMPTY||b.byteLength<4?new Uint32Array(0):new Uint32Array(b,0,b.byteLength>>2))
    .catch(e=>{FINDER.recc.delete(k);throw e}));
  return FINDER.recc.get(k);
}
/* the sound points of the candidate recordings around the places the ayat are recited, in the index parts' own format
   (so finderVote reads them unchanged) */
async function finderNarrowShards(cands,dur){
  const man=await finderManifest();
  if(!FINDER.recIdx)FINDER.recIdx=new Map(man.recs.map((r,i)=>[r[0],i]));
  const want=new Set();
  for(const c of cands){const ri=FINDER.recIdx.get(c.code);if(ri==null)continue;
    for(const t of (c.ts&&c.ts.length?c.ts:[c.t])){if(t==null||!isFinite(t))continue;
      const a=Math.max(0,Math.floor((t-40)/FINDER_REC.chunk)),b=Math.floor((t+dur*1.6+40)/FINDER_REC.chunk);
      for(let k=a;k<=b;k++)want.add(ri*100000+k)}}
  if(!want.size)return null;
  const got=await Promise.all([...want].map(k=>finderRecChunk(Math.floor(k/100000),k%100000).then(u=>[Math.floor(k/100000),k%100000,u]).catch(()=>null)));
  const per=new Map();let n=0,miss=0;
  for(const g of got){if(!g){miss++;continue}const [ri,c,u]=g,t0=c*FINDER_REC.piece;
    for(let i=0;i<u.length;i++){const e=u[i],h=e>>>11,sh=h>>>4,lo=h&15;let A=per.get(sh);if(!A){A=Array.from({length:16},()=>[]);per.set(sh,A)}A[lo].push(((ri<<18)|(t0+(e&2047)))>>>0);n++}}
  if(!n)return null;
  const shards=new Map();
  for(const [sh,A] of per){let m=0;for(const x of A)m+=x.length;const buf=new ArrayBuffer(32+4*m),dv=new DataView(buf);let o=32;
    for(let lo=0;lo<16;lo++){dv.setUint16(lo*2,A[lo].length,true);for(const e of A[lo]){dv.setUint32(o,e,true);o+=4}}
    shards.set(sh,finderParse(buf))}
  return {shards,man,pieces:want.size,points:n,miss};
}
/* the exact change (v230, 29 Dec 2026): the melody names the recording and the second, but measures speed only to about 0.5 % and pitch to
   0.1 semitone, and the sound points need it closer (a 3 % slow Al-Haqqah clip: measured 0.977, truly 0.973; nothing at the
   first, 28 s confirmed at the second). So the speeds and pitches around the measured ones are tried on that one recording's own sound
   points, near that second (1-3 small files). The best one that confirms there is then searched in the whole index, which decides */
const FINDER_EXACT={near:[0,0.0015,-0.0015,0.003,-0.003,0.0045,-0.0045,0.006,-0.006,0.0075,-0.0075,0.009,-0.009],pitch:[0,0.05,-0.05,0.1,-0.1,0.15,-0.15],kpt:[0,0.003,-0.003,0.006,-0.006]};
async function finderExact(x,dur,at,m,f){
  if(dur>90||!await finderRecOk())return undefined;   // undefined: it couldn't be checked; null: checked, and nothing confirms there
  const loc=await finderNarrowShards([{code:at.code,t:at.start}],dur);if(!loc||loc.miss)return undefined;
  const E=FINDER_EXACT,l=m==="pt"||m==="e"?E.kpt.flatMap(k=>E.pitch.map(p=>[+(f[0]+p).toFixed(2),+(f[1]*(1+k)).toFixed(4)])):E.near.map(k=>+(f*(1+k)).toFixed(4));
  let best=null;
  for(let i=0;i<l.length;i++){if(i%4===3)await new Promise(r=>setTimeout(r,0));
    const {blocks}=finderPlan(x,l[i],m,900,finderEditDens(3));for(const b of blocks)b.c=finderVote(b.lms,loc.shards,loc.man.tunit||1,true);
    const r=finderSections({man:loc.man,blocks,whole:false},true).find(r=>r.level==="confirmed"&&r.code===at.code&&Math.abs(r.start-(r.clipA||0)-(at.start-(at.clipA||0)))<8);
    if(r){const n=blocks.reduce((a,b)=>a+((b.c||[])[0]?b.c[0].s:0),0);if(!best||n>best.n)best={f:l[i],n}}}
  return best&&best.f;
}
/* three independent signs of one recording at one second are an answer by themselves ("High"), without the whole index (v230): the
   ayat heard clearly are the very ones recited there; his melody fits over nearly the whole clip (0.75 or more, and 0.15 above every other
   recording of these ayat; in 336 passages of 28 s no other performance passed 0.70 with that lead); and the clip's sound points confirm that second
   at the speed the melody measured (finderExact). log: the engine's places (ENGINE.run lineLog); → ENGINE.stretches' form, or null */
const FINDER_SURE={mel:0.75,lead:0.15,cover:0.8,secs:15};
async function finderSure(x,dur,eng,places,TM){
  const R=FINDER_SURE,l=(eng.lineLog||[]).slice().sort((a,b)=>b.mel-a.mel),a=l[0];
  if(!a||!(a.mel>=R.mel)||!a.vexact||a.verse==="contradict"||!a.k||Math.abs(a.k-1)>=0.3||!places.some(p=>p.level==="confirmed"))return null;
  const len=a.clipB-a.clipA;if(len<R.secs||len<R.cover*dur)return null;
  const part=(eng.parts||[]).find(p=>p.code===a.code),cop=new Set(((part&&part.copies)||[]).map(c=>c.code||c));
  if(l.some(b=>b.code!==a.code&&!cop.has(b.code)&&b.mel>a.mel-R.lead))return null;
  const [m,f]=finderEditOf(a),ex=await finderExact(x,dur,a,m,f);TM.sure=[a.code,+a.mel.toFixed(2),ex||0];if(!ex)return null;
  return {code:a.code,n:1,of:1,win:Math.round(len),high:true,clipA:a.clipA,clipB:a.clipB,start:a.start,end:a.start+len*a.k,k:a.k,shift:a.shift,score:a.mel,copies:(part&&part.copies)||[]};
}
/* the melody guide's three best recordings, also when its melody is too weak to be trusted (under 0.75): each is checked closely at its own
   second and change (finderExact, 1-3 small files), and only a search of the whole index that confirms is an answer. An 86 s Al-Baqarah clip
   (63695) had the right recording and second first, at 0.49 (v236, 31 Dec 2026) */
async function finderLeads(x,dur,TM,stop){
  if(finderRepeats(x))return null;
  for(const a of (FINDER.leads||[]).slice().sort((a,b)=>b.score-a.score).slice(0,3)){
    if(stop())return null;const [m,f0]=finderEditOf(a),f=await finderExact(x,dur,a,m,f0).catch(()=>null);if(!f||stop())continue;
    const res2=await finderSearch(x,null,f,m,900,finderEditDens(3)),r2=finderSections(res2,true);
    if(r2.some(r=>r.level==="confirmed")){TM.lead=a.code;return {res2,r2,m,f,note:finderEditNote(m,f)}}}
  return null}
/* which edit to search for (v235, 30 Dec 2026). The fixed edit searches each need 400-900 index parts of their own, and at the pace the site
   allows (FINDER_NET) only about 18 of the 64 fit in the time. So one set of parts is chosen that serves all the edits at once: those holding
   most of the sound points of the edits that have the fewest so far. Trying all 64 on the parts already here takes well under a second.
   A chance match gets 3 points (seldom 4), and only 3-23 recordings a clip get that far, so each is looked at closely on its own sound
   points (1-3 small files; at that edit first, then finderExact), and what
   confirms there is searched in the whole index, which alone decides. late(): time to stop; wait(): waits
   for enough turns to download. Returns like fixSearch, or null. echo: the echo removed and every
   whole semitone, for a clip with a clear echo and no beat (echoLook 0.1 or more: 15 of 15 echo clips; music alone gave 0.06) */
const FINDER_POINT={minDur:10,step:250,look:2,max:3000,votes:3,secs:3,close:30,gate:5,real:3,until:95,skip:1500,echo:0.1};   // until: seconds from the start; skip: from so many parts on the fixed searches are left out
/* a sound that only repeats itself (steady tones, a beat): nearly all points of a clip with a voice are different ones (0.92 or more in 60
   clips, with echo, a nasheed or music under it too), those of a tone with a beat 0.47, and 64 edits of so few points agree with some
   recording by chance (v236: a Confirmed card for 20 s of tones). Such a clip is left to the searches that ask for more */
function finderRepeats(x){
  if(FINDER.rep&&FINDER.rep.x===x)return FINDER.rep.r;
  const l=FPRINT.fingerprint(x,FPRINT.QUERY),r=l.length>0&&new Set(l.map(q=>q[0])).size<.7*l.length;FINDER.rep={x,r};return r}
async function finderPointed(x,dur,man,late,TM,wait,echo,max){
  const R={...FINDER_POINT,max:max||FINDER_POINT.max};if(dur<R.minDur||dur>90||finderRepeats(x)||!await finderRecOk())return null;
  const seen=new Set(),L=(echo?[0,1,2,3,4,5,6,7,8].flatMap(q=>q?[["e",[q,1]],["e",[-q,1]]]:[["e",[0,1]]]):finderEditList(dur)).filter(([m,f])=>{const k=m+JSON.stringify(f);if(seen.has(k))return false;seen.add(k);return true}),A=[];
  /* over 30 s: 22 s of its middle, since a small error in the speed spreads the points of a long clip over many offsets */
  const sr=FPRINT.FP.sr,y=dur>30?x.slice(Math.floor((dur/2-11)*sr),Math.floor((dur/2+11)*sr)):x,yd=y.length/sr;
  for(const [m,f] of L){A.push(finderPlan(y,f,m,1e9,[...FPRINT.QUERY,1]).blocks[0].lms);if(A.length%6===0)await new Promise(r=>setTimeout(r,0))}
  /* the parts already here (one still on its way counts as missing) */
  const have=new Map(),no={};for(const [s,q] of FINDER.shards){const v=await Promise.race([q.catch(()=>no),Promise.resolve(no)]);if(v!==no)have.set(s,v)}
  const cov=A.map(l=>{let n=0;for(const q of l)if(have.has(q[0]>>4))n++;return n}),left=new Map();
  A.forEach((l,j)=>{const u=new Map();for(const [h] of l)if(!have.has(h>>4))u.set(h>>4,(u.get(h>>4)||0)+1);for(const [s,n] of u){let q=left.get(s);if(!q)left.set(s,q=[]);q.push([j,n])}});
  const done=new Set();let real=0;
  const look=async()=>{const C=[];
    for(let j=0;j<L.length;j++){for(const c of finderVote(A[j],have,man.tunit||1,false).slice(0,3))if(c.s>=R.votes&&c.sp>=2)C.push({...c,m:L[j][0],f:L[j][1]});if(j%8===7)await new Promise(r=>setTimeout(r,0))}
    const near=(await Promise.all(C.sort((a,b)=>b.s-a.s).slice(0,R.close).map(async c=>{
      const code=man.recs[c.rec]&&man.recs[c.rec][0],k=c.rec+"|"+Math.round(c.off/31)+"|"+c.m+JSON.stringify(c.f);if(!code||done.has(k))return null;done.add(k);
      const at={code,start:c.off*SEC_PER_FRAME},loc=await finderNarrowShards([{code,t:at.start}],yd).catch(()=>null);return loc&&{...c,at,loc}}))).filter(Boolean);
    for(const c of near){const {blocks}=finderPlan(y,c.f,c.m,900,finderEditDens(3)),v=finderVote(blocks[0].lms,c.loc.shards,man.tunit||1,true).find(v=>v.rec===c.rec&&Math.abs(v.off-c.off)<250);c.n=v&&v.sp>=R.secs?v.s:0;c.loc=null;await new Promise(r=>setTimeout(r,0))}
    for(const c of near.filter(c=>c.n>=R.gate).sort((a,b)=>b.n-a.n)){const code=c.at.code;
      const m=c.m==="p"?"pt":c.m,f=await finderExact(y,yd,c.at,m,c.m==="p"?[c.f,1]:c.f).catch(()=>null);if(!f)continue;
      real++;const res2=await finderSearch(x,(a,b)=>finderStatus(t("fChecking"),"",a/b),f,m,900,finderEditDens(3)),r2=finderSections(res2,true);
      if(r2.some(r=>r.level==="confirmed")){TM.point=[code,c.s,c.n,n];return {res2,r2,m,f,note:finderEditNote(m,f)}}
      if(real>=R.real)return null}
    return null};
  let n=0,h=await look();
  while(!h&&n<R.max&&real<R.real&&left.size&&!late()){
    if(wait)await wait();if(late())break;
    const w=[...left].map(([s,q])=>{let g=0;for(const [j,k] of q)g+=k/(60+cov[j]);return [g,s]}).sort((a,b)=>b[0]-a[0]).slice(0,R.step);
    const got=await finderFetchAll(w.map(z=>z[1]<<4),(a,b)=>finderStatus(t("fSpeed"),"",Math.min(1,(n+a)/R.max)),false);
    for(const [,s] of w){if(got.has(s))have.set(s,got.get(s));for(const [j,k] of left.get(s))cov[j]+=k;left.delete(s)}
    n+=w.length;if(n%(R.step*R.look)===0)h=await look()}
  {const k=echo?"pointE":"pointN";TM[k]=(TM[k]||0)+n}return h}
/* the search that undoes the change the melody measured: speed with pitch ("r"), speed alone ("t"), or both apart ("pt") */
function finderEditOf(x){
  return Math.abs(-x.shift-12*Math.log2(x.k))<0.35?["r",+(1/x.k).toFixed(4)]:Math.abs(x.shift)<0.5?["t",+x.k.toFixed(4)]:["pt",[+(-x.shift).toFixed(2),+x.k.toFixed(4)]]}
const FINDER_WHOLE={all:130,left:35};   // seconds from the start, and at least so many for these searches
function finderEditNote(m,f){
  if(m==="r"){const pct=numFmt(Math.round(Math.abs(1/f-1)*100));return fx("fSpeedNote",{n:pct})}
  if(m==="t"){const pct=numFmt(Math.round(Math.abs(f-1)*100));return fx("fSpeedTempo",{n:pct})}
  const sm=m==="p"?f:f[0];
  if(m==="e"&&Math.abs(sm)<0.25)return t("fEchoNote");
  if(m==="pt"&&Math.abs(f[1]-1)>=0.04&&Math.abs(f[0]-12*Math.log2(f[1]))<0.6)return fx("fSpeedNote",{n:numFmt(Math.round(Math.abs(f[1]-1)*100))});
  return fx("fPitchNote",{n:(sm>0?"+":"−")+numFmt(Math.abs(sm))})+(m==="pt"&&Math.abs(f[1]-1)>=0.02?" "+fx("fSpeedTempo",{n:numFmt(Math.round(Math.abs(f[1]-1)*100))}):"");
}
async function finderRecOk(){
  /* up to three tries, and only a real answer is kept: one failed download used to turn the close checks off for the rest of the visit */
  for(let k=0;k<3&&FINDER.recOk===undefined;k++){
    if(k)await new Promise(r=>setTimeout(r,500*2**k));
    try{const r=await fetch(FINDER_REC.base+"manifest.json?b="+FINDER.build);if(r.ok)FINDER.recOk=(await r.json()).build===FINDER.build;else if(r.status===404)FINDER.recOk=false}catch(e){}}
  return !!FINDER.recOk;
}
/* nothing found: the seconds the searches pointed at most (4+ points), each checked closely (docs/RECOGNITION-VOTES.md).
   Hall echo or singing under the voice leaves the right second 4-7 points, too few to tell from chance among 1,829
   recordings. Against ONE recording and ONE second, all the clip's sound points can be used, both as it sounds and with the
   echo removed (the searches must thin them), and the seconds around show what chance gives there. Accepted from 9
   different moments over 5 different seconds of the clip, three times the best of the other places within 45 s.
   123 runs with nothing right to find, 2,431 such seconds: none passes. Returns an engine part ("possible") or null */
/* evenly spaced (about 1.6 %) between the other speed searches: 0.92-0.985, 1.015-1.08, 1.08-1.15 */
const FINDER_FINE=[1.047,0.952,1.031,0.968,1.0635,0.936,1.097,0.88,1.1145,1.132,0.865,1.175];
/* for clips over 90 s, on 22 s of the clip: about 2 % apart, between and beyond the 3 % steps */
const FINDER_LONG=[1.015,0.985,1.045,0.955,1.08,0.925,1.1,0.905,1.12,1.14,0.885,1.16,0.865,1.18,1.2,1.22];
const FINDER_SPOT={minDur:7,max:60,votes:4,pts:9,secs:5,lead:3,around:45,
  near:[-0.012,-0.008,-0.004,0.004,0.008,0.012],nearPts:12,nearLead:4,nearMax:16};
/* the change a search undoes, as [semitones, tempo] of the echo search */
const finderSpotEdit=(m,f)=>m==="f"?[0,1]:m==="r"?[f===1?0:-12*Math.log2(f),1/f]:m==="t"?[0,f]:m==="p"?[f,1]:f;
/* hits: [[cell, clip moment]] (cell 0: the second pointed at; 2 frames each); half: the cells looked at on either side */
function finderSpotScore(hits,half){
  const cells=new Map();for(const [k,tq] of hits){let q=cells.get(k);if(!q)cells.set(k,q=new Set());q.add(tq)}
  const at=k=>{const s=new Set();for(let d=-1;d<=1;d++)for(const t of cells.get(k+d)||[])s.add(t);return s};
  let top=new Set(),cell=0;for(let k=-5;k<=5;k++){const s=at(k);if(s.size>top.size){top=s;cell=k}}
  let other=0;for(const k of cells.keys())if(Math.abs(k-cell)>=30&&Math.abs(k)<half)other=Math.max(other,at(k).size);
  const secs=new Set([...top].map(t=>Math.floor(t/31))).size,R=FINDER_SPOT;
  return {n:top.size,secs,cell,other,ok:top.size>=R.pts&&secs>=R.secs&&top.size>=R.lead*other};
}
async function finderSpots(x,dur,votes,man,places,TM){
  const R=FINDER_SPOT;if(dur>90||dur<R.minDur||typeof MATCH==="undefined")return null;
  const H=new Map();
  for(const v of votes){const e=finderSpotEdit(v.mode,v.f);
    for(const b of v.blocks)for(const c of (b.c||[]).slice(0,6)){if(c.s<R.votes)continue;
      const k=c.rec+"|"+Math.round(c.off/31)+"|"+e.map(y=>y.toFixed(2)).join(),h=H.get(k);if(!h||c.s>h.s)H.set(k,{rec:c.rec,off:c.off,s:c.s,sp:c.sp,e,mode:v.mode,f:v.f})}}
  const L=[...H.values()].sort((a,b)=>b.s-a.s||b.sp-a.sp).slice(0,R.max);TM.spots=L.length;
  if(!L.length||!await finderRecOk())return null;
  const S=Math.round(R.around/SEC_PER_FRAME),half=S>>1,by=new Map();for(const h of L){const k=JSON.stringify(h.e);if(!by.has(k))by.set(k,[]);by.get(k).push(h)}
  const part=h=>{const a=Math.max(0,Math.floor((h.off-S)*SEC_PER_FRAME/FINDER_REC.chunk)),b=Math.floor(((h.off+S)*SEC_PER_FRAME+dur*1.6)/FINDER_REC.chunk);return Array.from({length:Math.max(0,b-a+1)},(_,i)=>a+i)};
  await Promise.all(L.map(h=>Promise.all(part(h).map(c=>finderRecChunk(h.rec,c).catch(()=>null)))));
  let best=null,i=0;const D=[20,8],tu=man.tunit||1,near=[];
  const check=async(g,again)=>{const [sm,k]=g[0].e,m=g[0].mode,f=g[0].f;
    finderStatus(t("fChecking"),"",Math.min(1,i++/by.size));await new Promise(r=>setTimeout(r,0));
    const plain=m==="r"&&f!==1?FPRINT.fingerprint(FPRINT.resample(x,f),D):sm?FPRINT.fingerprintShift(x,D,sm,k):k!==1?FPRINT.fingerprintTempo(x,D,k):FPRINT.fingerprint(x,D);
    const Q=new Map();for(const l of [plain,FPRINT.fingerprintDerev(x,D,sm,k)])for(const [h0,tq] of l)for(const d of FINDER_FUZZ){const h=finderNb(h0,d);if(h<0)continue;const q=Q.get(h);if(q)q.push(tq);else Q.set(h,[tq])}
    for(const h of g){const hits=[];
      for(const c of part(h)){const u=await finderRecChunk(h.rec,c).catch(()=>null);if(!u)continue;const t0=c*FINDER_REC.piece;
        for(let j=0;j<u.length;j++){const q=Q.get(u[j]>>>11);if(!q)continue;const d0=(t0+(u[j]&2047))*tu-h.off;for(const tq of q)if(Math.abs(d0-tq)<S)hits.push([Math.round((d0-tq)/2),tq])}}
      const r=finderSpotScore(hits,half),ok=r.ok&&(!again||(r.n>=R.nearPts&&r.n>=R.nearLead*r.other));if(ok&&(!best||r.n>best.n))best={...r,h,k,sm};
      if(!ok&&!again&&m==="r"&&f!==1&&r.n>=5&&r.n>=1.5*r.other)near.push([r.n,h])}};
  for(const g of by.values())await check(g);
  /* the speed searches step by 2-4 %, but a clip's sound points only line up within about 0.4 % of its true speed: a second that
     stood out a little is checked again at speeds up to 1.2 % either side, with a higher bar since chance gets more tries
     (26 Dec 2026: an 18 s TikTok of al-Ḥashr 21, Kuwait 1970s, 5.2 % faster: 6 points at the search's 6 %, 27 at 5.2 %, 2 elsewhere) */
  if(!best){const G2=new Map();for(const [,h] of near.sort((a,b)=>b[0]-a[0]).slice(0,R.nearMax))for(const d of R.near){const f=+(h.f*(1+d)).toFixed(5);if(!G2.has(f))G2.set(f,[]);G2.get(f).push({...h,f,e:finderSpotEdit("r",f)})}
    TM.near=near.length;i=0;for(const g of G2.values())await check(g,true);if(best)TM.nearF=best.h.f}
  if(!best)return null;
  const code=man.recs[best.h.rec][0],start=Math.max(0,(best.h.off+best.cell*2)*SEC_PER_FRAME),end=Math.min(man.recs[best.h.rec][1],start+dur*best.k);
  if(MATCH.verseCheck(await vmOf(code),start,end,places)==="contradict")return null;
  TM.spot=[code,best.n,best.secs,best.other];
  return {level:"possible",code,clipA:0,clipB:dur,start,end,k:best.k,shift:-best.sm,reasons:[{k:"points",inl:best.n}],copies:[]};
}
/* places: the ayat heard [{su, ay, su2, ay2, level}]; returns {res2, r2, m, f, note} like the ladder's exact search, or
   null. TM: narrow (pieces downloaded), narrowTried, narrowReal */
async function finderNarrow(x,dur,places,TM){
  if(dur>90||typeof CAND==="undefined"||typeof ARCHIVE==="undefined"||!ARCHIVE.verses)return null;
  const sus=[...new Set(places.flatMap(p=>[p.su,p.su2]).filter(Boolean))],vis={};
  for(const su of sus)vis[su]=await ARCHIVE.verses(su);
  const cands=CAND.verses(places,su=>vis[su],2).slice(0,FINDER_REC.maxCands);if(!cands.length)return null;
  /* only files made from this very index (their recording numbers follow its list) */
  if(!await finderRecOk()){TM.narrow=-1;return null}
  const loc=await finderNarrowShards(cands,dur);if(!loc)return null;TM.narrow=loc.pieces;
  const tries=finderEditList(dur);let real=0;
  const bud=dn=>dn>=3?900:dn===2?1800:dn?4000:600;
  /* on the phone the neighbours cost nothing, so every edit uses them */
  for(let i=0;i<tries.length;i++){const [m,f]=tries[i],dn=tries[i][2]||3;
    if(i%4===0){finderStatus(t("fChecking"),"",i/tries.length);await new Promise(r=>setTimeout(r,0))}
    const {blocks}=finderPlan(x,f,m,bud(dn),finderEditDens(dn));
    for(const b of blocks)b.c=finderVote(b.lms,loc.shards,loc.man.tunit||1,dn>=3);
    if(!finderSections({man:loc.man,blocks,whole:dn===2&&dur>25},true).some(r=>r.level==="confirmed"))continue;
    TM.narrowTried=i+1;
    /* the full index decides */
    const res2=await finderSearch(x,(a,b)=>finderStatus(t("fChecking"),"",a/b),f,m,bud(dn),finderEditDens(dn)),r2=finderSections(res2,true);real++;TM.narrowReal=real;
    if(r2.some(r=>r.level==="confirmed"))return {res2,r2,m,f,note:finderEditNote(m,f)};
    if(real>=FINDER_REC.maxReal)break;
  }
  return null;
}

/* sound points and density of an edit search, from its third element: none: thinned; 1: dense; 2: the whole clip as one
   piece, with all its ordinary sound points (finderPlan dens[2]); 3: 900 ordinary sound points, each also looked up with its
   time neighbours (dens[3]). Measured 24 Dec 2026 on 44 edited clips, mostly with music: 40 found by 3 against 36 by 1, for
   half the index parts, and none wrong in 3,300 searches with the recording hidden. So 3 runs first and 1 only at the end */
/* 4 (26 Dec 2026): as 3 at a changed speed, half of the 900 points from the clip as it sounds and half with its echo removed. On 48 short
   echo clips searched 0.5 % / 0.75 % from their true speed, the right second was pointed at for 96 % / 85 % of them (3: 88 % / 70 %;
   echo removed only: 89 % / 64 %), with 1.5 times the points and the same number looked up */
const finderEditDens=dn=>dn===4?[...FPRINT.QUERY,0,1,1]:dn===3?[...FPRINT.QUERY,0,1]:dn===2?[...FPRINT.QUERY,1]:dn?[20,8]:null;
/* the fixed edit searches, in order (finderRun's ladder, and the verse-narrowed search finderNarrow) */
function finderEditList(dur){
  const tries=[["r",1/1.03],["t",1.03],["r",1/0.97],["t",0.97],["p",1],["p",-1],["r",1/1.06],["t",1.06],["r",1/0.94],["t",0.94],["p",2],["p",-2]];
  /* half-way between no change and the 3 % steps (Dec 2026): a TikTok of Al-Haqqah 21-24 (Imam al-Shafi'i Mosque) sped up
     1.5 % under hall reverb had 0 points at 0 % and 3 %; at 1.5 %, over the whole 54 s at once, 14 against 3 for the next
     recording, but only 3-6 in each 15 s block. So these two search the clip as one piece */
  const nf=dur<=90?2:0;if(nf)tries.unshift(["r",1/1.015,2],["r",1/0.985,2]);
  tries.common=12+nf;   // the common searches, before the time limit and the verse check
  if(dur<=90){tries.push(["t",1.1],["t",1/1.1],["t",1.25],["t",0.8],["r",1/1.1],["r",1/0.9],["r",1/1.25],["r",1/0.8],["p",3],["p",-3],["p",4],["p",-4]);
    for(const sm of [1,-1,2,-2])for(const k of [1.1,1/1.1])tries.push(["pt",[sm,k]]);
    /* TikTok speeds (Dec 2026): sped up 15-20 %, the pitch rising with it, kept, or raised 2-3 semitones. Between the
       10 % and 25 % steps nothing matched: a TikTok set of 60 clips (15-30 s, music, AAC) found 2 of 12 at x1.15 and 5 of
       12 at x1.2 with +3 semitones */
    /* their candidates go to the engine only when the step itself confirmed: unconfirmed, the 6 extra searches' candidates
       together gave the engine 2 wrong confirmed cards on clips whose recording was hidden (no one step alone did) */
    /* with the dense landmarks and larger index budget of the echo follow-up search (the third element): the clip's music
       leaves few sound points, and denser ones found 55 of the 60 TikTok clips instead of 47 */
    /* tape speeds between the 6 % and 10 % steps (Dec 2026): a clip slowed down like a tape to x0.92 under a music bed with
       its top cut at 3 kHz (social-media set) fell between x0.94 and x0.90; dense, own like the TikTok steps: 7 -> 26 of 28 */
    for(const x of [["r",1/0.92,1],["r",1/1.08,1]]){x.own=1;tries.push(x)}
    for(const x of [["r",1/1.15,1],["r",1/1.2,1],["t",1.15,1],["t",1.2,1],["pt",[3,1.2],1],["pt",[2,1.15],1]]){x.own=1;tries.push(x)}
    /* larger edits, last: a voice raised or lowered 5-8 semitones, and "chipmunk" videos sped up 1.33-1.5 times
       (pitch and speed together) */
    tries.push(["p",5],["p",6],["p",-5],["p",-6],["p",7],["p",8],["p",-7],["p",-8],["r",1/1.33],["r",1/1.5]);
    for(const x of tries.filter(x=>x[2]===1)){x[2]=x[0]==="r"?4:3;const y=[x[0],x[1],1];y.own=1;tries.push(y)}}
  /* the edits that found the most heavily edited social-media clips run first after the 12 common ones (Dec 2026). In
     the saved runs of the earlier edited sets, 76 of 87 clips found only by the later searches were found by one of the
     first 8 (sped up 15 % or 25 %, slowed to 92 %, +3 semitones and 20 % faster, +2 and 10 % faster, +4 or +7
     semitones, 15 % faster with the pitch kept); on a fresh set of 60 edited clips the next 4 (25 % faster with the
     pitch kept, slowed to 90 %, -3 or +5 semitones) found the rest. Like the TikTok steps, their candidates go to the
     engine only when the step itself confirmed: unconfirmed, they gave the engine 2 wrong confirmed cards on 30 clips
     whose recording was hidden */
  const PRIO=[["r",1/1.15],["r",1/0.92],["pt",[3,1.2]],["pt",[2,1.1]],["r",1/1.25],["p",4],["t",1.25],["r",1/0.9],["p",-3],["p",7],["t",1.15],["p",5]],
    same=(x,y)=>x[0]===y[0]&&JSON.stringify(x[1])===JSON.stringify(y[1]);
  if(dur<=90){const pr=[];for(const q of PRIO){const j=tries.findIndex((x,k)=>k>=tries.common&&same(x,q));if(j>=0){const x=tries.splice(j,1)[0];x.own=1;x[2]=x[0]==="r"?4:3;pr.push(x)}}
    /* the speeds between the steps above (26 Dec 2026): a search still sees the recording up to about 0.7 % from the clip's true
       speed, and the steps were 2-5 % apart. 9 of 24 short echo clips (13-17 s) at chance speeds were missed; at its true speed
       each had the right recording first, with 5-30 points against 4. What these point at is checked by finderSpots */
    for(const r of FINDER_FINE){const x=["r",1/r,4];x.own=1;pr.push(x)}
    tries.splice(tries.common,0,...pr)}
  return tries;
}
/* search: the whole clip if short, otherwise 15 s blocks every 7.5 s (to find several sections in a long video).
   mode "r": the clip resampled by factor (speed and pitch changed together); mode "t": times stretched by factor
   (speed changed, pitch kept) */
/* two lists of sound points of the same clip, taken in turns (by time), without repeats */
function finderMix(a,b){
  const thin=(l,n)=>l.length<=n?l:Array.from({length:n},(_,i)=>l[Math.floor(i*l.length/n)]),n=Math.min(a.length,b.length),seen=new Set(),o=[];
  for(const l of [n?thin(a,n):a,n?thin(b,n):b])for(const y of l){const k=y[0]*65536+y[1];if(!seen.has(k)){seen.add(k);o.push(y)}}
  return o.sort((p,q)=>p[1]-q[1]);
}
function finderPlan(x,factor,mode,budget,dens){
  const sr=FPRINT.FP.sr,dur=x.length/sr;
  let all,ydur,T;
  /* mode "p": pitch shifted by factor semitones (tempo kept); mode "pt": factor=[semitones, tempo k] */
  const ps=mode==="p"?factor:mode==="pt"||mode==="e"||mode==="ef"?factor[0]:0,pk=mode==="pt"||mode==="e"||mode==="ef"?factor[1]:1;
  /* mode "e": echo removed (js/fp.js fingerprintDerev), factor=[semitones, tempo k] (0, 1: neither changed) */
  if(mode==="ef")mode="e";
  if(mode==="e"){all=FPRINT.fingerprintDerev(x,dens||FPRINT.QUERY,ps,pk);ydur=dur*pk;T=Math.ceil(x.length/FPRINT.FP.hop*pk)}
  else if(ps){all=FPRINT.fingerprintShift(x,FPRINT.QUERY,ps,pk);ydur=dur*pk;T=Math.ceil(x.length/FPRINT.FP.hop*pk)}
  else if(mode==="t"&&factor!==1){all=FPRINT.fingerprintTempo(x,FPRINT.QUERY,factor);ydur=dur*factor;T=Math.ceil(x.length/FPRINT.FP.hop*factor)}
  else{const y=factor&&factor!==1?FPRINT.resample(x,factor):x;all=FPRINT.fingerprint(y,FPRINT.QUERY);ydur=y.length/sr;T=Math.ceil(y.length/FPRINT.FP.hop);
    if(dens&&dens[4]&&mode==="r"&&factor!==1)all=finderMix(all,FPRINT.fingerprintDerev(x,FPRINT.QUERY,-12*Math.log2(factor),1/factor))}
  const blocks=[];
  const whole=!!(dens&&dens[2]);
  if(ydur<=25||whole)blocks.push({t0:0,t1:Infinity,lms:all});
  else{const W=Math.round(15/SEC_PER_FRAME),H=Math.round(7.5/SEC_PER_FRAME);
    for(let s=0;s<T;s+=H){const lms=all.filter(([h,tq])=>tq>=s&&tq<s+W);if(lms.length>=20)blocks.push({t0:s,t1:s+W,lms});if(s+W>=T)break}}
  /* long clips: fewer landmarks per block, so the download stays small */
  const per=blocks.length>1?Math.max(90,Math.round((budget||2400)/blocks.length)):Math.min(dens?4000:900,budget||900);
  for(const b of blocks)if(b.lms.length>per){const step=b.lms.length/per;b.lms=Array.from({length:per},(_,i)=>b.lms[Math.floor(i*step)])}
  return {blocks,all,ydur,T,ps,pk,dur,whole:whole&&ydur>25};
}
/* speed: the index parts the next search will need are downloaded while the current one is checked (they are kept in
   FINDER.shards, so that search then finds them ready). Only the downloads move earlier; what is matched is unchanged.
   The plan is kept for that search (key: mode and change), so its sound points are not computed twice */
const FINDER_PLANS=new Map();
function finderPrefetch(x,mode,factor,budget,dens){
  try{
    const k=mode+":"+JSON.stringify(factor)+":"+budget+":"+(dens?dens.join("/"):""),fuzz=mode==="f"||mode==="ef"||!!(dens&&dens[3]);
    if(FINDER_PLANS.has(k))return;
    const plan=finderPlan(x,factor,mode==="f"?"r":mode,budget,dens);FINDER_PLANS.set(k,{x,plan});
    const nb=h=>fuzz?FINDER_FUZZ.map(d=>finderNb(h,d)).filter(v=>v>=0).map(v=>v>>4):[h>>4];
    const need=[...new Set(plan.blocks.flatMap(b=>b.lms.flatMap(l=>nb(l[0]))))].filter(s=>!FINDER.shards.has(s));
    let i=0;const work=async()=>{while(i<need.length){const s=need[i++];try{await finderShard(s)}catch(e){}}};
    for(let j=0;j<Math.min(24,need.length);j++)work();
  }catch(e){}
}
async function finderSearch(x,onStep,factor,mode,budget,dens){
  const man=await finderManifest();
  const k=mode+":"+JSON.stringify(factor)+":"+budget+":"+(dens?dens.join("/"):""),pre=FINDER_PLANS.get(k);
  /* mode "f": the plain clip, with each landmark's time neighbours (FINDER_FUZZ) */
  /* mode "ef": the echo removed and the time neighbours together (24 Dec 2026). Hall reverb both hides the peaks and smears
     them, and each search alone undoes only one: 28 hall clips, 13 confirmed against 6 (neighbours) and 4 (echo), none
     wrong with the recording hidden, for one search of about 700 parts */
  const fuzz=mode==="f"||mode==="ef"||!!(dens&&dens[3]);if(mode==="f")mode="r";else if(mode==="ef")mode="e";
  const {blocks,all,ydur,T,ps,pk,dur,whole}=pre&&pre.x===x?pre.plan:finderPlan(x,factor,mode,budget,dens);FINDER_PLANS.delete(k);
  const shards=await finderFetchAll(blocks.flatMap(b=>b.lms.map(l=>l[0])),onStep,fuzz);
  for(const b of blocks){b.c=finderVote(b.lms,shards,man.tunit||1,fuzz)}
  /* denser landmarks of the same signal, made only when a cut between two recordings has to be placed */
  const dense=()=>mode==="e"?FPRINT.fingerprintDerev(x,[20,8],ps,pk):ps?FPRINT.fingerprintShift(x,[20,8],ps,pk):mode==="t"&&factor!==1?FPRINT.fingerprintTempo(x,[20,8],factor):FPRINT.fingerprint(factor&&factor!==1?FPRINT.resample(x,factor):x,[20,8]);
  /* the signal in the search's time frame (time-stretched clips: times scaled by k), for finding cuts */
  const sig=ps||mode==="e"?{x,k:pk,semis:ps}:mode==="t"&&factor!==1?{x,k:factor}:{x:factor&&factor!==1?FPRINT.resample(x,factor):x,k:1};
  return {man,blocks,shards,dur,ydur,all,T,dense,sig,whole};
}
/* blocks agreeing on the same recording and offset become one section; scored against the best other recording */
/* strict: a search with the clip's speed changed. Trying several speeds gives chance agreement several chances, so
   only a confirmed result counts from such a search (a "possible" one is not shown); measured with 150 clips whose
   recording was hidden, the confirmed bar itself gave no false identification at any speed */
function finderSections(res,strict){
  const {man,blocks}=res;const secs=[];
  for(const b of blocks){
    const top=b.c[0];if(!top)continue;
    let last=secs[secs.length-1];
    if(last&&last.rec===top.rec&&Math.abs(last.off-top.off)<=3){last.blocks.push(b);continue}
    secs.push({rec:top.rec,off:top.off,blocks:[b]});
  }
  const out=[];
  for(const sc of secs){
    let s=0,sp=0,s2=0,nb=0,copies=new Map(),a=Infinity,bb=-Infinity;
    for(const b of sc.blocks){
      const me=b.c.find(c=>c.rec===sc.rec&&Math.abs(c.off-sc.off)<=3);if(!me)continue;s+=me.s;sp+=me.sp;nb++;
      /* another file that agrees almost as well in this block may be a copy of the same recording: not a rival */
      for(const c of b.c){if(c===me)continue;if(c.s>=me.s*.5&&c.s>=6&&c.sp>=3){const p=copies.get(c.rec)||{rec:c.rec,off:c.off,s:0,n:0,best:0};if(c.s>p.best){p.best=c.s;p.off=c.off}p.s+=c.s;p.n++;copies.set(c.rec,p);continue}s2=Math.max(s2,c.s)}
      a=Math.min(a,me.a);bb=Math.max(bb,me.b);
    }
    /* a copy is only shown as "the same recording" (and can be shown first) when it agrees in every block of the
       section and nearly as strongly overall; a file that agrees only partly may be a different performance */
    const sure=[...copies.values()].filter(c=>c.n===nb&&c.s>=0.7*s).map(c=>({rec:c.rec,off:c.off,s:c.s}));
    const rival=s2*Math.max(1,nb*.6),need=res.whole?8:6,ratio=2.5;   /* a long clip searched as one piece has more chances of a chance agreement */
    let level=s>=need*Math.min(nb,2)&&sp>=(res.whole?6:3)&&s>=ratio*Math.max(rival,2)?"confirmed":(!strict&&s>=4&&sp>=2&&s>=1.8*Math.max(rival,2)?"possible":null);
    /* a weak match whose points all fall within a moment is chance (v236): of 14 "possible" sections in the plain search of 175 test clips,
       the 5 right ones spread over 7 s or more, and 7 of the 9 wrong ones over less than 2 s (one became a wrong card on a 39 s clip) */
    if(level==="possible"&&(bb-a)*SEC_PER_FRAME<Math.min(4,0.4*res.ydur))level=null;
    if(!level||!isFinite(a))continue;
    const code=man.recs[sc.rec]&&man.recs[sc.rec][0];const tr=code&&trFromCode(code);if(!tr)continue;
    /* first estimate; finderRefine() then finds where the section really starts and ends, and the exact offset */
    const whole=blocks.length===1;
    const r={tr,code,level,s,s2,conf:Math.max(1,Math.min(99,Math.round(100*(1-Math.max(rival,1.5)/s)))),
      _rec:sc.rec,_off:sc.off,_a:a,_b:bb,_whole:whole,_cA:whole?0:a*SEC_PER_FRAME,_cB:whole?res.ydur:Math.min(res.ydur,bb*SEC_PER_FRAME+1.5),_copies:sure};
    finderPlace(res,r);
    out.push(r);
  }
  return out;
}

/* times in the recording (start, end) and in the clip (clipA, clipB) of a section, for its recording and each copy.
   offsets are in clip frames (32 ms); cA / cB are seconds in the (speed-corrected) clip */
function finderPlace(res,r){
  const man=res.man,k=res.dur/res.ydur;
  const place=(rec,off)=>{const recDur=(man.recs[rec]&&man.recs[rec][1])||Infinity;return [Math.max(0,off*SEC_PER_FRAME+r._cA),Math.min(recDur,off*SEC_PER_FRAME+r._cB)]};
  [r.start,r.end]=place(r._rec,r._off);
  r.clipA=r._cA*k;r.clipB=r._cB*k;
  r.copies=[];
  for(const c of r._copies){const cc=man.recs[c.rec]&&man.recs[c.rec][0],ct=cc&&trFromCode(cc);if(!ct||ct.k===r.tr.k)continue;const [st,en]=place(c.rec,c.off);r.copies.push({tr:ct,code:cc,start:st,end:en,s:c.s})}
}
/* exact placing. The search works on a thinned-out sample of the clip's landmarks (to keep downloads small), and
   long clips are searched in 15 s blocks. The earlier version took a long clip's start from the first SAMPLED
   landmark that agreed with the recording. That landmark is always late: each moment of sound is "whitened" against
   the 1.5 s around it (js/fp.js), so for about 1.5–2.5 s after the clip's start or a cut, the clip's landmarks don't
   agree with the recording's, and thinning out the landmarks adds more delay. Start times were about a second late
   (up to several seconds). Now:
   - the offset (clip time → recording time) is the median of the exact offsets of all agreeing landmarks, plus half
     of the index's 64 ms time step (times are stored rounded down), accurate to a few hundredths of a second
   - a section with nothing found before it starts at the clip's first moment (the rule short clips have always
     used), unless the clip's sound clearly changes before the first agreeing landmark (an intro); one with nothing
     found after it ends at the clip's last moment
   - a cut between two recordings lies between the last landmark that agrees with the first recording and the first
     that agrees with the second; it is placed at the first clear change in the clip's sound in between
     (finderCut), so it is never late. Without a clear change, at that first agreeing landmark */
/* the moment between frames a and b (search frames) where the clip's sound clearly changes: the average spectrum
   of the 0.75 s before against the 0.75 s after. Returned only when it clearly stands out (a cut, the end of an intro,
   a voice starting after silence); otherwise null */
function finderCut(res,a,b){
  const {x,k}=res.sig,hop=FPRINT.FP.hop,W=24;
  const fa=Math.max(0,Math.floor(a/k)-W),fb=Math.ceil(b/k)+W;
  const seg=x.subarray(fa*hop,Math.min(x.length,fb*hop+FPRINT.FP.nfft));
  const S=FPRINT.spectrogram(seg),NB=S.L.length/Math.max(1,S.T);
  if(S.T<2*W+2)return null;
  const cs=new Float64Array((S.T+1)*NB);for(let t=0;t<S.T;t++)for(let f=0;f<NB;f++)cs[(t+1)*NB+f]=cs[t*NB+f]+S.L[t*NB+f];
  const D=[];
  for(let t=W;t<=S.T-W;t++){let d=0;for(let f=0;f<NB;f++)d+=Math.abs((cs[t*NB+f]-cs[(t-W)*NB+f])-(cs[(t+W)*NB+f]-cs[t*NB+f]));D.push([t,d/(W*NB)])}
  const lo=Math.floor(a/k)-fa,hi=Math.ceil(b/k)-fa,inside=D.filter(([t])=>t>=lo&&t<=hi);
  if(!inside.length)return null;
  /* the EARLIEST clear change (a peak at least 60 % of the strongest one): when a recording begins with a pause, the
     voice starting after it is a second, later change, and the cut itself is the first */
  const top=Math.max(...inside.map(v=>v[1])),med=D.map(v=>v[1]).sort((p,q)=>p-q)[D.length>>1];
  if(!(top>=1.6*med&&top>=0.35))return null;
  for(let i=0;i<inside.length;i++){const v=inside[i][1];if(v>=0.6*top&&v>=(inside[i-1]||[0,-1])[1]&&v>=(inside[i+1]||[0,-1])[1])return (inside[i][0]+fa)*k}
  return null;
}
/* the edges need only the found recordings' own sound points near the places found: their own files (finderNarrowShards, one or two each)
   hold the same points as 1,500 or more parts of the whole index, which took 45 s at the pace the site allows (v230) */
async function finderOwnShards(res,secs,lms){
  const parts=new Set(lms.map(l=>l[0]>>4));let miss=0;for(const s of parts)if(!FINDER.shards.has(s))miss++;
  if(miss<300||(typeof FLOCAL!=="undefined"&&FLOCAL.fp)||!await finderRecOk())return null;
  const by=new Map(),add=(rec,off)=>{const code=res.man.recs[rec][0];if(!by.has(code))by.set(code,{code,ts:[]});by.get(code).ts.push(off*SEC_PER_FRAME)};
  for(const r of secs){add(r._rec,r._off);for(const c of r._copies)add(c.rec,c.off)}
  const loc=await finderNarrowShards([...by.values()],res.T*SEC_PER_FRAME);return loc&&!loc.miss?loc.shards:null;
}
async function finderRefine(res,list){
  if(!list.length)return list;
  const tunit=res.man.tunit||1,F=SEC_PER_FRAME,T=res.T,S1=Math.round(1.5/F),S10=Math.round(10/F),GAP=Math.round(6/F);
  const secs=list.slice().sort((x,y)=>x._a-y._a);
  const cuts=secs.length>1;
  const L=cuts?res.dense():res.all;
  const inWin=[];
  for(const r of secs){if(r._whole)inWin.push([0,T]);else{inWin.push([r._a-S10,r._a+S10]);inWin.push([r._b-S10,r._b+S10])}}
  const lms=L.filter(([,tq])=>inWin.some(([a,b])=>tq>=a&&tq<=b));
  let shards=await finderOwnShards(res,secs,lms).catch(()=>null);
  if(!shards)try{shards=await finderFetchAll(lms.map(l=>l[0]))}catch(e){return list}
  /* landmarks (clip time, exact offset, pair distance) that agree with recording rec at about offset off */
  const agree=(rec,off,a,b)=>{const out=[];
    for(const [h,tq] of lms){if(tq<a||tq>b)continue;const sh=shards.get(h>>4);if(!sh)continue;const lo=h&15;
      for(let o=sh.start[lo];o<sh.start[lo+1];o+=4){const e=sh.dv.getUint32(o,true);if(e>>>18!==rec)continue;const d=(e&262143)*tunit-tq;if(Math.abs(d-off)<=tunit+1){out.push([tq,d,h&63]);break}}}
    return out.sort((x,y)=>x[0]-y[0])};
  const exact=(rec,off,a,b)=>{const g=agree(rec,off,a,b);if(g.length<3)return off;const d=g.map(x=>x[1]).sort((x,y)=>x-y);return d[d.length>>1]+(tunit-1)/2};
  /* first / last agreeing landmark that has another one within 1.5 s (a lone chance agreement is ignored) */
  const first=g=>{for(let j=0;j+1<g.length;j++)if(g[j+1][0]-g[j][0]<=S1)return g[j][0];return null};
  const last=g=>{for(let j=g.length-1;j>0;j--)if(g[j][0]-g[j-1][0]<=S1)return g[j][0]+g[j][2];return null};
  for(const r of secs){
    const w=r._whole?[0,T]:[Math.max(0,r._a-S10),Math.min(T,r._b+S10)];
    r._off=exact(r._rec,r._off,w[0],w[1]);for(const c of r._copies)c.off=exact(c.rec,c.off,w[0],w[1]);
  }
  for(let i=0;i<secs.length;i++){
    const r=secs[i],prev=secs[i-1];
    if(r._whole){finderPlace(res,r);continue}
    const cs=first(agree(r._rec,r._off,Math.max(prev?prev._a:0,r._a-S10),r._a+S10))??r._a;
    if(i===secs.length-1)r._cB=res.ydur;
    if(!prev){
      /* nothing before: the clip starts with this recording, unless its sound clearly changes before the first
         agreeing landmark (an intro, or silence before the voice starts) */
      const c=cs*F>=1?finderCut(res,0,cs):null;r._cA=c!=null&&c*F>=1?c*F:0;
    }else{
      /* a cut between two recordings: where the sound changes, between the last evidence of the first recording
         and the first evidence of the second; without a clear change, the first evidence of the second */
      const pe=last(agree(prev._rec,prev._off,prev._b-S10,r._a+S10))??prev._b;
      const c=cs>pe?finderCut(res,Math.max(pe,cs-GAP),cs):null,m=(c!=null?c:cs)*F;
      if(cs-pe<=GAP){prev._cB=m;r._cA=m}else{prev._cB=Math.min(res.ydur,pe*F);r._cA=m}
    }
  }
  for(const r of secs)finderPlace(res,r);
  return list;
}

/* ---------- the library's verse map (vm/, built for every recording by tools/verses/analyse.mjs) ----------
   For each recording: one entry per 30 s stretch every 60 s, [time, surah, ayah, surah2, ayah2, confidence, level]
   (level 2 confirmed, 1 possible, 0 not recognised). Downloaded in 64 small parts, only the parts needed. */
const VMAP={man:null,sh:new Map()};
function vmShard(code){let h=0x811c9dc5;for(const b of new TextEncoder().encode(code)){h^=b;h=Math.imul(h,0x01000193)>>>0}return h%64}
async function vmManifest(){if(VMAP.man!==null)return VMAP.man;try{const r=await fetch("vm/manifest.json",{cache:"no-cache"});VMAP.man=r.ok?await r.json():false}catch(e){VMAP.man=false}return VMAP.man}
function vmPart(s){if(!VMAP.sh.has(s))VMAP.sh.set(s,(typeof flVm==="function"?flVm(s,VMAP.man&&VMAP.man.built):Promise.resolve(null)).then(v=>v||fetch("vm/"+hex2(s)+".json?b="+encodeURIComponent((VMAP.man&&VMAP.man.built)||"")).then(r=>r.ok?r.json():{})).catch(()=>({})));return VMAP.sh.get(s)}
async function vmOf(code){const m=await vmManifest();if(!m||!m.recs[code])return null;return (await vmPart(vmShard(code)))[code]||null}
/* the stretches of a recording between a and b seconds that the analysis placed with at least this level */
const vmPlaces=(w,a,b,lvl)=>(w||[]).filter(x=>x[0]<b&&x[0]+30>a&&x[6]>=lvl&&x[1]);
/* recordings whose analysis places this passage (surah su, about ayah ay), with the time: all parts are read */
async function vmFind(su,ay){
  const m=await vmManifest();if(!m)return [];
  const parts=await Promise.all(Array.from({length:64},(_,i)=>vmPart(i))),out=[];
  for(const p of parts)for(const [code,ws] of Object.entries(p)){
    const hit=ws.find(x=>x[6]===2&&((x[1]===su&&x[2]<=ay+3&&(x[3]!==su||x[4]>=ay-3))||(x[3]===su&&x[1]!==su&&x[4]>=ay-3)));
    if(hit)out.push({code,at:hit[0]});
  }
  return out;
}

/* ---------- categories and the copy shown first ---------- */
/* from the library's own filing (country and section, as labelled by the source), never guessed */
function finderCat(tr){
  if(!tr.eg){const r=RECITATIONS.find(x=>x.id===tr.rec);return {rank:7,k:"cStudio",extra:r?rt(r):""}}
  const a=AREAS.find(x=>x.en===tr.aEn),id=a?a.id:"",sec=tr.sEn||"",pl=tr.pEn||"",radio=/\bRadio\b/i.test(sec);
  if(id==="egypt"&&radio)return {rank:1,k:"cEgRadio"};
  if(id==="egypt")return {rank:2,k:"cEgHist"};
  if(id==="aqsa"||/\b(Mosque|Masjid|Ḥaram|Haram)\b/i.test(pl+" "+sec))return {rank:3,k:"cMosque"};
  if(radio&&id&&id!=="radio_unknown")return {rank:4,k:"cIntlRadio"};
  if(id==="radio_unknown")return {rank:5,k:"cRadioUn"};
  return {rank:6,k:"cOther"};
}
const finderCatTx=tr=>{const c=finderCat(tr);return t(c.k)+(c.extra?" · "+c.extra:"")};
function finderRiwaya(tr){
  if(tr.eg)return "";
  const r=RECITATIONS.find(x=>x.id===tr.rec);if(!r)return "";
  return (isAr()?(r.styleAr||"").split("·").pop():(r.style||"").split("·").pop()).trim();
}
/* every copy of one recording becomes one result: the copy shown first by category order, then the best match */
function finderGroup(list){
  for(const r of list){
    const all=[{tr:r.tr,code:r.code,start:r.start,end:r.end,s:r.s}].concat(r.copies);
    all.sort((x,y)=>finderCat(x.tr).rank-finderCat(y.tr).rank||y.s-x.s);
    const top=all[0];
    r.tr=top.tr;r.code=top.code;r.start=top.start;r.end=top.end;r.copies=all.slice(1);
  }
  /* no duplicate results: the same recording (or a copy of it) at the same place is shown once */
  const out=[];
  for(const r of list){
    const keys=new Set([r.code,...r.copies.map(c=>c.code)]);
    const dup=out.find(o=>(keys.has(o.code)||o.copies.some(c=>keys.has(c.code)))&&Math.abs(o.clipA-r.clipA)<2&&Math.abs(o.clipB-r.clipB)<2);
    if(dup){if(r.s>dup.s)Object.assign(dup,r);continue}
    out.push(r);
  }
  return out;
}

/* ---------- verses ---------- */
/* the stretches of the clip to transcribe: each section found by sound, or (no match) the clip itself */
function finderVerseWins(list,dur,x){
  const w=[];
  if(list.length){for(const r of list.slice(0,6)){let a=r.clipA,b=Math.min(r.clipB,a+28);if(b-a<4){a=Math.max(0,b-4)}w.push([a,Math.max(4,b-a)])}}
  else if(dur<=30)w.push([0,dur]);
  else if(x&&x.length){
    /* the clearest parts first (Dec 2026, the user's idea): each second's loudness against the clip's quiet floor; a
       28 s stretch scores by how much of it is clear voice. Up to 4 stretches that don't overlap, best first; the very
       start counts a little less in a long clip (an announcer, or the opening every recording shares) */
    const sr=FPRINT.FP.sr,n=Math.floor(x.length/sr),rms=new Float32Array(n);
    for(let i=0;i<n;i++){let e=0;for(let j=i*sr;j<(i+1)*sr;j++)e+=x[j]*x[j];rms[i]=Math.sqrt(e/sr)}
    const floor=Math.max(1e-4,[...rms].sort((a,b)=>a-b)[Math.floor(n*0.1)]);
    const clear=[...rms].map(v=>Math.min(1,Math.max(0,Math.log10(v/floor)/1.2)));
    const cand=[];for(let a=0;a+28<=n;a+=4){let sc=0;for(let i=a;i<a+28;i++)sc+=clear[i];cand.push([a,sc/28-(a===0&&dur>40?0.05:0)])}
    if(n-28>0&&!cand.some(c=>c[0]===n-28)){let sc=0;for(let i=n-28;i<n;i++)sc+=clear[i];cand.push([n-28,sc/28])}
    cand.sort((p,q)=>q[1]-p[1]);
    for(const [a] of cand){if(w.length>=Math.min(4,Math.ceil(dur/28)))break;if(w.every(([b])=>Math.abs(b-a)>=24))w.push([a,28])}
    w.sort((p,q)=>p[0]-q[0]);
  }
  else{const n=Math.min(4,Math.ceil(dur/28));for(let i=0;i<n;i++){const a=n===1?0:Math.round(i*(dur-28)/(n-1));w.push([a,28])}}
  return w;
}
function finderVerseHTML(p,label){
  if(!p)return `<div class="fverse none"><small>${t("fVLbl")}</small><span>${t("fVersesNone")}</span></div>`;
  const R=ayahRange(p),one=p.surah===p.surah2&&p.ayah===p.ayah2;
  return `<div class="fverse ${p.level}">${p.level==="confirmed"?"":`<small>${t("fVersesPoss")}</small>`}
    <b class="fsura"><span lang="ar" dir="rtl">${fEsc(R.ar)}</span><span>${fEsc(R.en)}</span></b>
    <span class="fay">${fx(one?"fAyat":"fAyatN",{a:R.ayat})}</span>
    <p class="fayt" lang="ar" dir="rtl" data-su="${p.surah}" data-ay="${p.ayah}" hidden></p>
    ${p.alts&&p.alts.length?`<small class="falts">${t("fOrPlace")} ${p.alts.map(x=>fEsc((isAr()?SURAHS[x.surah-1][0]:SURAHS[x.surah-1][1])+" "+numFmt(x.ayah))).join(" · ")}</small>`:""}
  </div>`;
}

/* ---------- screen ---------- */
const fmtT=s=>{s=Math.max(0,Math.floor(s+1e-6));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};
function finderStatus(step,sub,frac){
  const st=$("#fStatus");if(!step){st.hidden=true;return}st.hidden=false;$("#fStep").textContent=step;const ss=$("#fStepSub");ss.textContent=sub||"";ss.hidden=!sub;
  const pb=$("#fProg");if(pb){pb.hidden=frac==null;if(frac!=null)pb.firstElementChild.style.width=Math.round(Math.min(1,frac)*100)+"%"}
}
function finderSurah(tr){
  if(!tr.eg&&tr.n)return tr.n;
  const ss=trSurahs(tr);return ss[0]||0;
}
let finderLast=[],finderOthers=[];
function finderRowHTML(c,i,j){
  return `<div class="fcopy"><div class="tx"><span>${trTitle(c.tr)}</span><small>${finderSubTx(c.tr)} · ${fmtT(c.start)} – ${fmtT(c.end)}</small></div>
    <button class="playc" data-fact="copy" data-fi="${i}" data-fj="${j}" aria-label="${t("fPlayFrom")}">${ic("play")}</button></div>`;
}
/* said only when it helps: a very noisy clip (below 8 dB signal-to-noise, measured reliable: docs/RECOGNITION-UPGRADE.md) */
function finderQualityTx(q){return q&&q.snr<8?t("fQNoisy"):""}
Object.assign(I18N.en,{fYt:"Watch on YouTube",fYtSend:"Send YouTube link",fYtCopy:"Copy YouTube link"});
Object.assign(I18N.ar,{fYt:"شاهد على يوتيوب",fYtSend:"أرسل رابط يوتيوب",fYtCopy:"انسخ رابط يوتيوب"});
Object.assign(I18N.ur,{fYt:"یوٹیوب پر دیکھیں",fYtSend:"یوٹیوب لنک بھیجیں",fYtCopy:"یوٹیوب لنک کاپی کریں"});
Object.assign(I18N.fr,{fYt:"Voir sur YouTube",fYtSend:"Envoyer le lien YouTube",fYtCopy:"Copier le lien YouTube"});
Object.assign(I18N.de,{fYt:"Auf YouTube ansehen",fYtSend:"YouTube-Link senden",fYtCopy:"YouTube-Link kopieren"});
Object.assign(I18N.tr,{fYt:"YouTube'da izle",fYtSend:"YouTube bağlantısını gönder",fYtCopy:"YouTube bağlantısını kopyala"});
/* the video of this recording on the user's YouTube channel, at the moment found; if only a copy of the same audio is
   posted, that copy's own time is used. null when it isn't posted (data/youtube.js) */
function finderYt(r){
  if(typeof YT_VIDEOS==="undefined")return null;
  const c=[{code:r.code,start:r.start}].concat(r.copies||[]).find(x=>Object.hasOwn(YT_VIDEOS,x.code));
  return c?"https://youtu.be/"+YT_VIDEOS[c.code]+(c.start>=1?"?t="+Math.floor(c.start):""):null;
}
function finderCardHTML(r,i,n){
  const sub=trSub(r.tr),su=r.verse&&r.verse.place?r.verse.place.surah:finderSurah(r.tr),cat=finderCat(r.tr),riw=finderRiwaya(r.tr);
  const vp=r.verse?r.verse.place:null;
  return `<div class="card fres ${r.level}">
      ${n>1?`<div class="fsecn">${fx("fSec",{n:numFmt(i+1)})} · ${fx("fClip",{a:fmtT(r.clipA),b:fmtT(r.clipB)})}</div>`:""}
      <div class="fhead"><span class="fbadge">${t(r.level==="confirmed"?"fConfirmed":r.level==="high"?"fHigh":"fPossible")}</span></div>
      ${vp?finderVerseHTML(vp):(r.mapVerse?finderVerseHTML(r.mapVerse):"")}
      <b class="ftitle">${trTitle(r.tr)}</b><small class="fsub">${sub}</small>
      ${(()=>{const sx=String(sub).replace(/<[^>]*>/g,""),ct=finderCatTx(r.tr),m=[];if(ct&&!sx.includes(ct))m.push(`<span class="fcat c${cat.rank}">${fEsc(ct)}</span>`);
        if(r.tr.y&&!sx.includes(r.tr.y))m.push(`<span>${fEsc(r.tr.y)}</span>`);if(riw)m.push(`<span>${t("fRiwaya")}: ${fEsc(riw)}</span>`);return m.length?`<div class="fmeta">${m.join("")}</div>`:""})()}
      <div class="ftime"><span>${t("fStart")} ${fmtT(r.start)}</span><span>${t("fEnd")} ${fmtT(r.end)}</span></div>
      ${r.eng?(r.tempo&&Math.abs(r.tempo-1)>=0.02?`<div class="fpts">${fx(r.tempo>1?"fEngFaster":"fEngSlower",{n:numFmt(Math.round(Math.abs(r.tempo-1)*100))})}</div>`:"")
        +(r.shift!=null&&Math.abs(r.shift)>=0.75?`<div class="fpts">${fx("fEngPitch",{n:(r.shift>0?"−":"+")+numFmt(Math.round(Math.abs(r.shift)))})}</div>`:"")
        :""}
      ${r.vmAgree===false?`<div class="fpts fwarn">${fx("fVmDisagree",{s:fEsc(isAr()?SURAHS[vp.surah-1][0]:SURAHS[vp.surah-1][1])})}</div>`:""}
      ${r.agree===false&&vp?`<div class="fpts fwarn">${fx("fDisagree",{s:fEsc(isAr()?SURAHS[vp.surah-1][0]:SURAHS[vp.surah-1][1])})}</div>`:""}
      <div class="facts">
        <button class="btn-gold" data-fact="from" data-fi="${i}">${ic("play")}${t("fPlayFrom")}</button>
        <button data-fact="sec" data-fi="${i}">${ic("repeat")}${t("fPlaySec")}</button>
        <button data-fact="full" data-fi="${i}">${ic("list")}${t("fFull")}</button>
        ${su?`<button data-fact="verses" data-fi="${i}" data-su="${su}" data-ay="${vp&&vp.surah===su?vp.ayah:""}">${ic("mushaf")}${t("fVerses")}</button>`:""}
        <button data-fact="link" data-fi="${i}">${ic("share")}${t(navigator.share?"fShare":"fCopy")}</button>
        <a class="fbtnlink" href="${fEsc(r.tr.url)}" target="_blank" rel="noopener">${ic("upload")}${t("fOrig")}</a>
        <button data-fact="save" data-fi="${i}">${ic("heart")}${t("fSave")}</button>
      </div>
      ${(u=>u?`<div class="facts fyt"><a class="fbtnlink" href="${fEsc(u)}" target="_blank" rel="noopener">${ic("yt")}${t("fYt")}</a><button data-fact="ytsend" data-fi="${i}">${ic("share")}${t(navigator.share?"fYtSend":"fYtCopy")}</button></div>
        <a class="fytlink" dir="ltr" href="${fEsc(u)}" target="_blank" rel="noopener">${fEsc(u.replace("https://",""))}</a>`:"")(finderYt(r))}
      ${su?`<div class="facts fmorebtns">${vp?`<button data-fact="sameayah" data-fi="${i}">${ic("list")}${t("fSameAyah")}</button>`:""}<button data-fact="surahrecs" data-fi="${i}" data-su="${su}">${ic("list")}${t("fSurahRecs")}</button></div><div class="fmorebox" hidden></div>`:""}
      ${r.copies.length?`<div class="fcopies"><small>${t("fSame")}</small>${r.copies.map((c,j)=>finderRowHTML(c,i,j)).join("")}</div>`:""}
      ${typeof learnRowHTML==="function"?learnRowHTML(r,i):""}
    </div>`;
}
/* no recording found by sound, but the verses were recognised: say so plainly, and list the library's other
   recordings of that surah as OTHER recordings (never as the original) */
function finderNotFoundHTML(verses,searched){
  /* no recording found: a surah is named only from CONFIRMED verse places, and only when the stretches of the clip
     that were recognised agree with each other (one surah, verses in order) */
  const places=[];for(const v of verses){const p=v.place;if(p&&p.level==="confirmed"&&!places.some(q=>q.surah===p.surah&&Math.abs(q.ayah-p.ayah)<=2))places.push(p)}
  if(places.length>1&&new Set(places.map(p=>p.surah)).size>1&&!places.every((p,i)=>!i||p.surah>=places[i-1].surah))places.length=0;
  /* Dec 2026: says plainly that the recording may not be in the app yet (the most common reason when the verses are
     clear), and the other reasons (a noisy or heavily edited clip) */
  let h=`<div class="card fres fnone"><b>${t("fNotIn")}</b><p>${fx("fNotInTx",{n:numFmt(searched||0)})}</p></div>`;
  if(!places.length)return h;
  h+=`<div class="card fres verses">${places.map(p=>finderVerseHTML(p)).join("")}
    <div class="facts"><button data-fact="mushaf" data-su="${places[0].surah}" data-ay="${places[0].ayah}">${ic("mushaf")}${t("fVerses")}</button></div></div>`;
  const su=places[0].surah;
  finderOthers=finderSurahRecs(su,places[0].ayah).map(tr=>({tr,at:0}));
  /* recordings the library's analysis heard reciting this passage come first, with where in them */
  const seen=new Set(finderOthers.map(o=>o.tr.k)),byMap=[];
  for(const x of FINDER.vmFound||[]){const tr=trFromCode(x.code);if(!tr)continue;byMap.push({tr,at:x.at,map:true});seen.delete(tr.k)}
  if(byMap.length){const ks=new Set(byMap.map(o=>o.tr.k));byMap.sort((x,y)=>finderCat(x.tr).rank-finderCat(y.tr).rank);finderOthers=byMap.concat(finderOthers.filter(o=>!ks.has(o.tr.k)))}
  if(finderOthers.length){
    const nm=isAr()?SURAHS[su-1][0]:SURAHS[su-1][1];
    h+=`<div class="card fres fothers"><small>${fx("fOthers",{s:fEsc(nm),n:numFmt(finderOthers.length)})}</small>
      <div class="foth">${finderOthers.slice(0,6).map((o,k)=>finderOtherHTML(o,k)).join("")}</div>
      ${finderOthers.length>6?`<button class="fmore" data-fact="allothers">${fx("fShowAll",{n:numFmt(finderOthers.length)})}</button>`:""}</div>`;
  }
  return h;
}
function finderOtherHTML(o,k){return `<div class="fcopy"><div class="tx"><span>${trTitle(o.tr)}</span><small>${finderSubTx(o.tr)}${o.map?" · "+fx("fAround",{t:fmtT(o.at)}):""}</small></div><button class="playc" data-fact="other" data-fk="${k}">${ic("play")}</button></div>`}
/* does a recording's label say it contains ayah ay of surah su? true / false / null (the label gives no verses) */
function finderCovers(tr,su,ay){
  if(!tr.eg)return tr.n===su?true:false;
  for(const part of (tr.tEn||"").split(/\s*·\s*/)){
    const p=part.replace(/^(Sūrah|Surah)\s+/i,"");
    const n=SURAHS.findIndex(s=>p.startsWith(s[1])&&!/[a-zāīūḥʿʾ]/i.test(p.charAt(s[1].length)||" "))+1;if(n!==su)continue;
    let m=p.match(/\((\d+)\s*[–-]\s*(\d+)\)/);if(m)return ay>=+m[1]&&ay<=+m[2];
    m=p.match(/\(from (\d+)\)/);if(m)return ay>=+m[1];
    return null;
  }
  return false;
}
/* the library's recordings that contain the passage by their labels: those whose verses include it first, then those
   whose label names only the surah (by category order), then the full sets */
function finderSurahRecs(su,ay){
  const yes=[],maybe=[];
  AREAS.forEach((a,ai)=>a.secs.forEach((sc,si)=>sc.items.forEach((it,ii)=>{const tr=egTrack(ai,si,ii);const c=finderCovers(tr,su,ay||1);if(c===true)yes.push(tr);else if(c===null)maybe.push(tr)})));
  const byCat=(x,y)=>finderCat(x).rank-finderCat(y).rank;
  const out=yes.sort(byCat).concat(maybe.sort(byCat));
  for(const r of RECITATIONS)if(r.surahs[su])out.push(surahTrack(r,su));
  return out;
}
/* category and place without saying the same thing twice ("Egyptian Radio · Egyptian Radio") */
function finderSubTx(tr){const c=finderCatTx(tr),sub=trSub(tr);return sub.startsWith(c)?sub:c+" · "+sub}
function finderRender(list,notes,verses,searched){
  finderLast=list;
  const box=$("#fResults");
  const nt=(notes||[]).filter(Boolean).map(n=>`<p class="fnote">${n}</p>`).join("");
  if(!list.length){
    box.innerHTML=nt+(verses&&verses.some(v=>v.place)?finderNotFoundHTML(verses,searched):`<div class="card fres fnone"><b>${t("fNone")}</b><p>${searched?fx("fNoneIn",{n:numFmt(searched)}):t("fNoneTx")}</p></div>`);
    return;
  }
  box.innerHTML=nt+list.map((r,i)=>finderCardHTML(r,i,list.length)).join("");
  finderAyahTexts(box);
}
/* the words of the ayah heard at the start of the clip, as the Telegram finders show it */
async function finderAyahTexts(box){
  const els=[...box.querySelectorAll(".fayt")];if(!els.length)return;
  try{await loadQuran()}catch(e){return}
  for(const el of els){const su=+el.dataset.su,ay=+el.dataset.ay;if(!su||!ay||ay>SURAHS[su-1][2])continue;
    let off=0;for(let k=0;k<su-1;k++)off+=SURAHS[k][2];const tx=QLINES[off+ay-1];if(!tx)continue;
    el.textContent=qFix(tx).trim()+" "+String(ay).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);el.hidden=false}
}
/* "this ayah in other recordings" and "other recitations of this surah", listed inside the result's card */
async function finderMore(r,i,kind,su,box){
  const vp=r.verse&&r.verse.place?r.verse.place:r.mapVerse;
  const skip=new Set([r.tr.k,...r.copies.map(c=>c.tr.k)]);
  if(box.dataset.kind===kind&&!box.hidden){box.hidden=true;return}
  box.dataset.kind=kind;box.hidden=false;box.innerHTML=`<small>${t("fMoreLoading")}</small>`;
  let list=[],head="";
  if(kind==="sameayah"&&vp){
    su=vp.surah;const ay=vp.ayah,seen=new Set();
    let found=[];try{found=await vmFind(su,ay)}catch(e){}
    for(const x of found){const tr=trFromCode(x.code);if(!tr||skip.has(tr.k)||seen.has(tr.k))continue;seen.add(tr.k);list.push({tr,at:x.at,map:true})}
    list.sort((x,y)=>finderCat(x.tr).rank-finderCat(y.tr).rank);
    for(const tr of finderSurahRecs(su,ay))if(!skip.has(tr.k)&&!seen.has(tr.k)&&finderCovers(tr,su,ay)===true){seen.add(tr.k);list.push({tr,at:0})}
    head=fx("fSameAyahH",{a:numFmt(ay),n:numFmt(list.length)});
  }else{
    list=finderSurahRecs(su).filter(tr=>!skip.has(tr.k)).map(tr=>({tr,at:0}));
    head=fx("fSurahRecsH",{s:fEsc(isAr()?SURAHS[su-1][0]:SURAHS[su-1][1]),n:numFmt(list.length)});
  }
  r.more=list;
  if(!list.length){box.innerHTML=`<small>${t("fMoreNone")}</small>`;return}
  const row=(o,k)=>`<div class="fcopy"><div class="tx"><span>${trTitle(o.tr)}</span><small>${finderSubTx(o.tr)}${o.map?" · "+fx("fAround",{t:fmtT(o.at)}):""}</small></div><button class="playc" data-fact="morep" data-fi="${i}" data-fk="${k}">${ic("play")}</button></div>`;
  box.innerHTML=`<small>${head}</small>${list.slice(0,8).map(row).join("")}${list.length>8?`<button class="fmore" data-fact="moreall" data-fi="${i}">${fx("fShowAll",{n:numFmt(list.length)})}</button>`:""}`;
  box._row=row;
}
/* play only the matched section */
let finderStopAt=null;
au.addEventListener("timeupdate",()=>{if(finderStopAt!=null&&cur&&cur.k===finderStopAt.k&&au.currentTime>=finderStopAt.t){au.pause();finderStopAt=null}});
async function finderOpenVerse(su,ay){
  S.mMode="read";save();go("mushaf");
  let pg=SURAH_PAGE[su-1],key=null;
  if(ay>1&&typeof versePage==="function"){key=su+":"+ay;try{pg=await versePage(key)}catch(e){key=null}}
  setTimeout(()=>goPage(pg,key,su),60);
}
$("#fResults").addEventListener("click",async e=>{
  const b=e.target.closest("[data-fact]");if(!b)return;const a=b.dataset.fact;
  if(a==="other"){const o=finderOthers[+b.dataset.fk];if(o){finderStopAt=null;playTrack(o.tr,{at:Math.max(0,o.at-5),quiet:true});go("player")}return}
  if(a==="allothers"){const box=b.closest(".fothers");box.querySelector(".foth").innerHTML=finderOthers.map((o,k)=>finderOtherHTML(o,k)).join("");b.remove();return}
  if(a==="mushaf"){finderOpenVerse(+b.dataset.su,+b.dataset.ay||1);return}
  const r=finderLast[+b.dataset.fi];if(!r)return;
  if(a==="sameayah"||a==="surahrecs"){finderMore(r,+b.dataset.fi,a,+b.dataset.su||0,b.closest(".fres").querySelector(".fmorebox"));return}
  if(a==="morep"){const o=(r.more||[])[+b.dataset.fk];if(o){finderStopAt=null;playTrack(o.tr,{at:Math.max(0,o.at-5),quiet:true});go("player")}return}
  if(a==="moreall"){const box=b.closest(".fmorebox");box.innerHTML=box.firstElementChild.outerHTML+(r.more||[]).map(box._row).join("");return}
  if(a==="copy"){const c=r.copies[+b.dataset.fj];if(c){finderStopAt=null;playTrack(c.tr,{at:c.start,quiet:true});go("player")}}
  else if(a==="from"){finderStopAt=null;playTrack(r.tr,{at:r.start,quiet:true});go("player")}
  else if(a==="sec"){playTrack(r.tr,{at:r.start,quiet:true});finderStopAt={k:r.tr.k,t:r.end}}
  else if(a==="full"){finderStopAt=null;playTrack(r.tr,{at:0,quiet:true});go("player")}
  else if(a==="verses"){finderOpenVerse(+b.dataset.su,+b.dataset.ay||1)}
  else if(a==="link"){const url=shareLink(r.tr,r.start);
    if(navigator.share){const vp=r.verse&&r.verse.place?r.verse.place:r.mapVerse,sx=vp?(R=>R[isAr()?"ar":"en"]+" · "+R.ayat)(ayahRange(vp)):trTitle(r.tr).replace(/<[^>]*>/g,"");
      try{await navigator.share({title:t("fShare"),text:fx("fShareTx",{s:sx,t:fmtT(r.start)}),url});return}catch(err){if(err&&err.name==="AbortError")return}}
    try{await navigator.clipboard.writeText(url);toast(fx("fLinkCopied",{t:fmtT(r.start)}))}catch(err){toast(url)}}
  else if(a==="ytsend"){const url=finderYt(r);if(!url)return;
    if(navigator.share){try{await navigator.share({title:trTitle(r.tr).replace(/<[^>]*>/g,""),url});return}catch(err){if(err&&err.name==="AbortError")return}}
    try{await navigator.clipboard.writeText(url);toast(t("linkCopied"))}catch(err){toast(url)}}
  else if(a==="save"){
    if(!S.favs.some(x=>x&&x.k===r.tr.k))S.favs.unshift(r.tr);
    if(S.pins){const at=Math.floor(r.start),e2=S.pins[r.tr.k]||{tr:r.tr,m:[]};if(!e2.m.some(x=>Math.abs(x-at)<=3))e2.m=e2.m.concat(at).sort((x,y)=>x-y);S.pins[r.tr.k]=e2}
    save();toast(t("fSaved"));if(typeof renderFavs==="function")renderFavs();
  }
});

/* ---------- remembered results ---------- */
/* results of a clip already searched (same file contents, same index) are shown again without searching */
const FCACHE_KEY="abq-fcache";
async function finderKey(blob){
  try{const buf=await blob.arrayBuffer();const d=await crypto.subtle.digest("SHA-256",buf);return [...new Uint8Array(d)].slice(0,12).map(hex2).join("")}catch(e){return null}
}
function finderCacheGet(k){try{const c=JSON.parse(localStorage.getItem(FCACHE_KEY)||"{}");return c[k]||null}catch(e){return null}}
function finderCachePut(k,v){
  try{const c=JSON.parse(localStorage.getItem(FCACHE_KEY)||"{}");c[k]=Object.assign(v,{at:Date.now()});
    const ks=Object.keys(c).sort((a,b)=>c[b].at-c[a].at);for(const x of ks.slice(25))delete c[x];
    localStorage.setItem(FCACHE_KEY,JSON.stringify(c))}catch(e){}
}
const finderPack=list=>list.map(r=>Object.assign({},r,{tr:undefined,_copies:undefined,copies:r.copies.map(c=>({code:c.code,start:c.start,end:c.end,s:c.s}))}));
function finderUnpack(list){
  return list.map(r=>{const tr=trFromCode(r.code);if(!tr)return null;return Object.assign({},r,{tr,copies:r.copies.map(c=>{const ct=trFromCode(c.code);return ct?Object.assign({},c,{tr:ct}):null}).filter(Boolean)})}).filter(Boolean);
}

/* the engine's parts as result cards: the sound search's card for the same recording and stretch is kept (its verses
   and verse-map check), with the engine's level, place, copies and reasons; a part the sound search did not find gets a
   new card. Parts at "none" are left out. If the engine has no part at all, the sound search's answer stays. */
function finderFromEngine(parts,list){
  const good=(parts||[]).filter(p=>p.level!=="none"&&p.code&&p.start!=null);
  /* the engine ran and found nothing reliable: only the sound search's CONFIRMED results stay (0 false in the tests);
     its weak "possible" ones are dropped (measured, docs/RECOGNITION-FINAL.md: in the hidden runs they were 6 of the 8
     false "possible" answers, for 1 right one) */
  if(!good.length)return list.filter(r=>r.level==="confirmed");
  const out=[];
  for(const p of good){
    const tr=trFromCode(p.code);if(!tr)continue;
    const old=list.find(r=>(r.code===p.code||(r.copies||[]).some(c=>c.code===p.code))&&r.clipA!=null&&Math.min(r.clipB,p.clipB)-Math.max(r.clipA,p.clipA)>0);
    const r=Object.assign({},old||{},{tr,code:p.code,level:p.level,start:p.start,end:p.end,clipA:p.clipA,clipB:p.clipB,eng:true,
      reasons:p.reasons,tempo:p.k,shift:p.shift,conf:old?old.conf:null});
    const cs=new Map();
    for(const c of p.copies||[]){const ct=trFromCode(c.code);if(ct&&ct.k!==tr.k)cs.set(c.code,{tr:ct,code:c.code,start:c.start,end:c.end})}
    for(const c of (old&&old.copies)||[])if(c.code!==p.code&&!cs.has(c.code))cs.set(c.code,c);
    if(old&&old.code!==p.code&&!cs.has(old.code))cs.set(old.code,{tr:old.tr,code:old.code,start:old.start,end:old.end});
    r.copies=[...cs.values()];
    out.push(r);
  }
  return out.length?out:list;
}
/* the clip's pitch and speed change, measured by melody against the archive (js/engine: melody hash vote, then the
   alignment around the best places): {semis, k, code, score} when a recording matches the melody well (>= 0.75) and the
   clip is clearly changed (>= 0.75 semitone or >= 4 % speed), else null. Needs the melody index; any failure gives null. */
/* the verses a recording recites at the matched point, from the library's analysis (vm/), for a card without heard verses */
function finderMapVerseFrom(r,rp){
  const inside=rp.filter(x=>x[0]<r.end&&x[0]+30>r.start),use=inside.length?inside:rp,su=use[0][1];
  const same=use.filter(x=>x[1]===su);
  r.mapVerse={surah:su,ayah:Math.min(...same.map(x=>x[2])),surah2:same[same.length-1][3],ayah2:Math.max(...same.filter(x=>x[3]===same[same.length-1][3]).map(x=>x[4])),level:"confirmed",conf:Math.round(same.reduce((a,x)=>a+x[5],0)/same.length),alts:[]};
}
async function finderMapVerse(r){if(r.start==null)return;const w=await vmOf(r.code);if(!w)return;const rp=vmPlaces(w,r.start-5,r.end+5,2);if(rp.length)finderMapVerseFrom(r,rp)}
/* the engine's quick check during the edit searches: true when its confirmed parts cover >= 80 % of the clip */
async function finderQuick(blob,searches,man,dur){
  if(typeof ENGINE==="undefined"||!ENGINE.run||S.fEngine===false)return false;
  try{const eng=await ENGINE.run({blob,pre:FINDER.pre&&FINDER.pre.blob===blob?FINDER.pre:null,searches,places:[],man,secPerFrame:SEC_PER_FRAME,vmOf,quick:true,K:5,finder:[],
      exclude:finderEx()?[...finderEx()].map(i=>man.recs[i]&&man.recs[i][0]).filter(Boolean):[]});
    const cov=eng.parts.filter(p=>p.level==="confirmed").reduce((a,p)=>a+Math.max(0,p.clipB-p.clipA),0);
    return cov>=0.8*dur}catch(e){return false}
}
/* the semitone echo search (tries[from..to]) whose best recording led most clearly: votes >= 5 and >= 1.6 times the next */
function finderEchoBest(tries,searches,from,to){
  let best=null;
  for(let i=from;i<=to&&i<tries.length;i++){const r=searches[i+1];if(!r)continue;
    for(const b of r.blocks){const c=b.c||[];if(!c.length)continue;const s=c[0].s,s2=c[1]?c[1].s:0;
      if(s>=5&&s>=1.6*Math.max(s2,1)&&(!best||s>best.s))best={s,f:tries[i][1]}}}
  return best&&best.f;
}
/* the follow-up echo search's change [semitones, tempo]: from the pitch or tempo search whose best recording led most
   clearly (votes >= 4 and at least twice the next recording's); null when none did. searches[i+1] is tries[i] */
function finderFollowUp(tries,searches){
  let best=null;
  tries.forEach(([m,f],i)=>{
    if(m!=="p"&&m!=="pt"&&m!=="t")return;const r=searches[i+1];if(!r)return;
    for(const b of r.blocks){const c=b.c||[];if(!c.length)continue;const s=c[0].s,s2=c[1]?c[1].s:0;
      if(s>=4&&s>=2*s2&&(!best||s-s2>best.lead))best={lead:s-s2,f:m==="p"?[f,1]:m==="pt"?f:[0,f]}}
  });
  return best&&best.f;
}
async function finderGuide(blob,ingP){
  FINDER.leads=[];   // never those of the clip before
  try{
    if(!window.ENGINE||!ENGINE.ingest||!window.MELODY||!window.ARCHIVE)return null;
    const ing=(ingP&&await ingP)||await ENGINE.ingest(blob,{maxSecs:90}),q=MELODY.unpack(MELODY.pack(MELODY.f0(ing.pcm)));
    /* the whole clip decoded and its melody: the engine reuses them (js/engine/pipeline.js o.pre) instead of doing both again */
    if(!ing.cut)FINDER.pre={blob,ing,q};
    const mhm=await ARCHIVE.mhManifest(),look=await ARCHIVE.melodyLookup(MELODY.hashes(q,{expand:true}).map(x=>x[0]));
    const ex=finderEx()?new Set([...finderEx()].map(i=>FINDER.man&&FINDER.man.recs[i]&&FINDER.man.recs[i][0])):null;
    /* the tempo grid widened to 1.56 (Dec 2026): "chipmunk" videos sped up about 1.5 times were outside the melody's usual
       0.78-1.28 and were found only by the very last fixed search; with it the guide names the change for 4 of the 13
       hard-set chipmunk clips (0 before), so one search confirms them. The melody hashes themselves are tempo-free */
    const TT=[...MELODY.TEMPI,1.33,1.39,1.45,1.5,1.56],FPS=MELODY.FPS;
    const vote=MELODY.hashVote(q,look,{top:20,avgPost:mhm.entries/mhm.hashes,tempi:TT}).list.filter(v=>!ex||!ex.has(mhm.recs[v.rec])).slice(0,8);
    const W=ing.dur*1.6+30;let best=null;
    if(ARCHIVE.melodyAhead)await ARCHIVE.melodyAhead(vote.map(v=>[mhm.recs[v.rec],v.t-W,v.t+W]));
    for(const v of vote){const code=mhm.recs[v.rec],ref=await ARCHIVE.melodyAround(code,v.t-W,v.t+W);if(!ref)continue;
      const a0=Math.max(0,Math.round((v.t-15)*FPS)),z0=Math.min(ref.length,Math.round((v.t+q.length/FPS*1.6+15)*FPS));
      if(z0-a0<q.length*0.8)continue;
      const r=MELODY.match(q,ref.subarray(a0,z0),{tempi:TT}),a=r.score>0?{...r,at:a0/FPS+r.at}:{score:0};
      if(a.score>=0.4)FINDER.leads.push({code,start:a.at,k:a.k,shift:a.shift,score:a.score});
      if(a.score>0&&(!best||a.score>best.score))best={...a,code}}
    if(!best||best.score<0.75)return null;
    /* shift = recording minus clip; a clip raised by s semitones gives -s (octave errors folded) */
    let semis=-best.shift;while(semis>9)semis-=12;while(semis<-9)semis+=12;
    semis=Math.round(semis*4)/4;
    /* a small speed change of pitch and speed together (a video sped up 1-4 %, common on TikTok): below the fixed
       searches' 3 % steps and too small for the pitch/speed search, but it smears the sound points (Dec 2026: a Sayyida
       Zaynab Yusuf clip sped up 1.7 % under music had 3 points; searched at exactly that speed, 27 and confirmed). One
       search at that speed; it needs the same confirmation as every other speed search */
    const kr=best.k,rs=12*Math.log2(kr);
    if(Math.abs(kr-1)>=0.008&&Math.abs(kr-1)<0.04&&Math.abs(-best.shift-rs)<0.35)return {semis:0,k:1,r:+(1/kr).toFixed(4),code:best.code,score:best.score};
    if(Math.abs(semis)<0.75&&Math.abs(best.k-1)<0.04)return null;
    return {semis,k:Math.abs(best.k-1)<0.02?1:+best.k.toFixed(3),code:best.code,score:best.score};
  }catch(e){return null}
}
/* ---------- the search ---------- */
/* part: a second search of a long clip's first 35 s (below); it neither shows nor remembers anything, and returns its answer.
   It is a function: given the votes so far, it compares the whole clip piece by piece at the seconds they point at */
async function finderRun(blob,part){
  if(!part){if(FINDER.busy)return;FINDER.busy=true;FINDER.last=blob;FINDER.run=(FINDER.run||0)+1;FINDER.bg=null;
  finderHold("run",true)}
  /* how long each stage took (ms), for measurement only (tools/engine/eval/run_finder.js) */
  const T0=performance.now(),TM=part?{}:(FINDER.times={}),mark=k=>{TM[k]=Math.round(performance.now()-T0)};FINDER_PLANS.clear();
  if(!part)$("#fResults").innerHTML="";
  const useVerses=S.fVerses!==false;
  try{
    finderStatus(t("fReading"));
    const man=await finderManifest();
    /* results are remembered per index build ("p4": none remembered by earlier versions is reused, some of which
       were wrong because index parts of two builds were mixed; "p12": the verse route, so a clip answered "no match" before is
       searched again) */
    const vmm=await vmManifest(),key=part?null:await finderKey(blob),ck=key&&key+":"+FINDER.build+":"+((vmm&&vmm.built)||"")+":"+(useVerses?1:0)+":p12";
    /* a remembered answer below "confirmed" (or none) is kept only for the finder version that gave it: after a finder
       change the clip is searched again (Dec 2026: a Baghdad 1956 clip answered "no match" by a slow version kept
       showing that answer after the fix, because answers were remembered per index build only) */
    let hit=ck&&finderCacheGet(ck);
    if(hit&&hit.algo!==FINDER_ALGO&&!(hit.list||[]).some(r=>r.level==="confirmed"))hit=null;
    if(hit){FINDER.vmFound=hit.vmFound||[];finderStatus();finderRender(finderUnpack(hit.list),hit.notes||[],hit.verses,hit.searched);return}
    if(blob.size>400e6)toast(t("fBigFile"));
    let dec;try{dec=await finderDecode(blob)}catch(e){finderStatus();$("#fResults").innerHTML=`<div class="card fres fnone"><p>${t(blob.size>150e6?"fTooLong":"fBad")}</p></div>`;return}
    if(dec.x.length<4*FPRINT.FP.sr){finderStatus();$("#fResults").innerHTML=`<div class="card fres fnone"><p>${t("fTooShort")}</p></div>`;return}
    const dur=dec.x.length/FPRINT.FP.sr;mark("decode");if(!part)FINDER.lastX={blob,x:dec.x};
    /* the same audio as a clip marked ✓ on this phone (js/learn.js): its card again at once, at the level it had */
    if(!part&&typeof learnLookup==="function"&&!FINDER.exclude&&S.fLearn!==false){
      let lh=null;try{lh=await learnLookup(dec.x,dur,blob)}catch(e){}
      if(lh&&lh.length){TM.learned=1;mark("total");FINDER.vmFound=[];finderStatus();finderRender(lh,[],null,0);return}}
    /* the finder server first: one upload, the search runs there with everything loaded; its answer is the app's own */
    const srvUrl=S.fServerUrl||FINDER_SERVER;
    if(!part&&srvUrl&&!window.__FINDER_SERVER_OFF&&S.fServer!==false&&navigator.onLine!==false){
      const srv=await finderServer(srvUrl,dec);mark("server");
      if(srv&&Array.isArray(srv.list)){TM.server=1;FINDER.vmFound=srv.vmFound||[];
        const list=finderUnpack(srv.list);finderStatus();finderRender(list,srv.notes||[],srv.verses||null,srv.searched);
        if(ck)finderCachePut(ck,{list:srv.list,notes:srv.notes||[],verses:srv.verses||null,searched:srv.searched,vmFound:FINDER.vmFound,algo:FINDER_ALGO});
        return}
    }
    const warm=!part&&useVerses&&typeof ayahWarm==="function"?ayahWarm():null;
    finderStatus(t("fListening"));
    await new Promise(r=>setTimeout(r,30));
    const prog=(a,b)=>finderStatus(t("fSearching"),"",a/b);
    /* speed: the clip is decoded for the melody guide (below, for clips the first search doesn't confirm) while the first
       search waits for its index parts; the guide's melody step itself waits, since running it alongside slowed the
       first search of clean clips by about 1 s on a slow phone (Dec 2026, §5) */
    FINDER.pre=null;const ingP=window.ENGINE&&ENGINE.ingest?ENGINE.ingest(blob,{maxSecs:90}).catch(()=>null):null;
    let res=await finderSearch(dec.x,prog,1,"r"),list=finderSections(res);const notes=[dec.cut?t("fLong"):""];if(!part&&FINDER.liveStop===blob)notes.push(t("fLiveFound"));let edit=null,quick=false;
    /* one search at exactly the pitch and speed change the engine measured, at a place where the recording recites the
       ayat the speech model heard (vexact), melody 0.55+ over 8 s+: pitch rising with the speed ("r"), kept ("t") or not
       matching it ("pt"). Only that search's own confirmation counts. Used early in the edit searches and after the engine */
    const fixSearch=async(log)=>{
      const pe=(log||[]).filter(x=>(x.vexact||(x.agree&&x.inl>=4))&&x.verse!=="contradict"&&(x.mel>=0.55||(x.vexact&&x.verse==="agree"&&x.mel>=0.5))&&x.k&&Math.abs(x.k-1)<0.3&&(Math.abs(x.shift)>=0.5||Math.abs(x.k-1)>=0.04)&&(x.clipB-x.clipA)>=8).sort((a,b)=>b.mel-a.mel).slice(0,2);
      for(const x of pe){
        const [m,f]=finderEditOf(x);
        /* the search at the measured change, then (pitch and tempo changed apart) 0.04 and 0.08 semitone either side: the
           sound points confirm only within about 0.02 semitone of the true change, closer than the melody measures it
           (Dec 2026: a 100 s Johannesburg 1966 clip measured +1.07; +1.08 to +1.12 confirmed, +1.05 and +1.14 found nothing). A long clip (over 60 s, often cut and
           joined by its editor) is also searched over its first 35 s, as the second chance below */
        const ex=await finderExact(dec.x,dur,x,m,f).catch(()=>undefined);TM.exact=ex?[m,ex]:0;
        /* checked closely on that very recording, at 35 pitches or 13 speeds around, and nothing there: five whole searches more (15 s each at
           the site's pace) don't find it either */
        if(ex===null&&dur<=60)continue;
        if(ex)try{const res2=await finderSearch(dec.x,(a,b)=>finderStatus(t("fChecking"),"",a/b),ex,m,900,finderEditDens(3)),r2=finderSections(res2,true);
          if(r2.some(r=>r.level==="confirmed"))return {res2,r2,m,f:ex,note:finderEditNote(m,ex)}}catch(e){}
        const fs=m==="pt"?[0,0.04,-0.04,0.08,-0.08].map(d=>d?[+(f[0]+d).toFixed(2),f[1]]:f):[f];
        const xs=dur>60?[dec.x,dec.x.subarray(0,35*FPRINT.FP.sr)]:[dec.x];
        for(let vi=0;vi<fs.length;vi++)for(const xx of vi?xs.slice(-1):xs){const fv=fs[vi];
        try{const res2=await finderSearch(xx,(a,b)=>finderStatus(t("fChecking"),"",a/b),fv,m),r2=finderSections(res2,true);
          if(r2.some(r=>r.level==="confirmed")){const pct=numFmt(Math.max(1,Math.round(Math.abs(x.k-1)*100)));
            return {res2,r2,m,f:fv,note:m==="r"?fx("fSpeedNote",{n:pct}):m==="t"?fx("fSpeedTempo",{n:pct}):fx("fPitchNote",{n:(fv[0]>0?"+":"−")+numFmt(Math.abs(Math.round(fv[0]*2)/2))})+(Math.abs(fv[1]-1)>=0.02?" "+fx("fSpeedTempo",{n:numFmt(Math.round(Math.abs(fv[1]-1)*100))}):"")}}}catch(e){}}}
      return null};
    /* a beat or pad under the voice (FPRINT.echoLook): the four changes most common in videos with music come first */
    let look=null;const lookOf=()=>look||(look=FPRINT.echoLook(dec.x)),musOf=l=>lookOf().beat&&dur<=90?l.splice(l.findIndex(x=>x.own),4):[];
    /* the echo search at every whole semitone, for a clip with a clear echo (see below); g: the guide's change, already searched */
    const ladOf=g=>{const l=[];if(!lookOf().beat&&lookOf().score>=0.06)for(const s of [1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8,-8])if(!(g&&Math.abs(g.semis-s)<0.3&&Math.abs(g.k-1)<0.02))l.push(["e",[s,1]]);return l};
    let hearing=null;   // what the speech model is listening to
    let stretch=null;const exCodes=()=>new Set(finderEx()?[...finderEx()].map(i=>man.recs[i]&&man.recs[i][0]):[]);
    let early=null,probed=false,vstop=false;   // vstop: the sound searches run meanwhile (ahead) answered first
    /* the verses heard, then only the recordings that recite them (the user's design, Dec 2026): the speech model hears
       the ayat once, the engine checks every recording holding them by his melody (which survives pitch, speed and echo
       edits) and measures the edit there; one search at exactly that edit must then confirm it (fixSearch). Used first,
       before the 40-60 fixed edit searches (thousands of index downloads, minutes on a phone), and again in the middle of
       them if not yet tried. The verses are kept, so the speech model never runs twice */
    const verseProbe=async(rate)=>{rate=rate||1;
      if(typeof ENGINE==="undefined"||!ENGINE.run||S.fEngine===false)return null;
      /* a long clip (over 60 s, often cut and joined by its editor): only its first 35 s, as the second chance below; the
         melody measured over a cut clip blurs the edit (Dec 2026: a 100 s Johannesburg 1966 clip measured x1.032 over the
         whole clip, x1.037 over its start, and only the second confirmed). Its verses are then not kept for the whole clip */
      const long=dur>60;
      try{AYAH.onModel=f=>{if(!vstop)finderStatus(t("fModel"),Math.round(f*100)+"%",f)};
        const vb=long?new Blob([await finderWav(dec.ab,35)],{type:"audio/wav"}):blob;probed=true;
        /* a clip heard in several stretches: as soon as one gives clear verses, the recordings that recite them are searched
           while the next stretch is listened to (24 Dec 2026) */
        const wins=finderVerseWins([],dec.ab.duration,dec.x),heard=[],pOf=l=>l.map(v=>v&&v.place).filter(Boolean).map(p=>({su:p.surah,ay:p.ayah,su2:p.surah2,ay2:p.ayah2,level:p.level}));
        const hear=i=>{const p=ayahRecognise(dec.ab,[wins[i]],()=>{if(AYAH.ready&&!vstop)finderStatus(t("fVersesStep"),"",wins.length>1?i/wins.length:null)},rate);p.catch(()=>{});if(wins.length===1&&rate===1)hearing=p;return p};
        let next=wins.length?hear(0):null,tried=0;
        for(let i=0;i<wins.length;i++){const cur=await next;if(vstop)return null;next=i+1<wins.length?hear(i+1):null;heard.push(...cur);
          const pl=pOf(cur);if(next&&!S.fNarrowOff&&pl.some(p=>p.level==="confirmed")){tried++;const nr=await finderNarrow(dec.x,dur,pl,TM);if(vstop)return null;if(nr)return nr}}
        AYAH.onModel=null;if(rate===1||(heard||[]).some(v=>v&&v.place))early=heard;
        const places=pOf(heard);TM.early=places.length;TM.heard=places.map(p=>p.su+":"+p.ay+"-"+p.su2+":"+p.ay2+(p.level==="confirmed"?"":"?")).join(" ");
        /* nothing clear: what the words hint at is looked at too, but only the strict checks may answer from it (the melody piece by piece,
           or an edit the whole index confirms) */
        let hint=false;if(!places.length){for(const v of heard){const a=v&&v.text&&ayahHint(v.text);if(a){hint=true;places.push({su:a.surah,ay:a.ayah,su2:a.surah2,ay2:a.ayah2,level:"possible"})}}
          if(!hint)return null;TM.hint=places.map(p=>p.su+":"+p.ay).join(" ")}
        /* a longer clip: its melody piece by piece in the recordings of these ayat (js/engine/pipeline.js ENGINE.stretches) */
        if(dur>=ENGINE.STRETCH.minDur&&!stretch){const s0=performance.now();try{stretch=await ENGINE.stretches({blob,pre:FINDER.pre&&FINDER.pre.blob===blob?FINDER.pre:null,places,ex:exCodes(),stop:()=>vstop,onStep:f=>{if(!vstop)finderStatus(t("fChecking"),"",f)}})}catch(e){if(!vstop)console.warn("stretches",e)}
          TM.stretchMs=Math.round(performance.now()-s0);if(vstop)return null;if(stretch&&hint&&!stretch.high)stretch=null;if(stretch){TM.stretch=[stretch.code,stretch.n,stretch.of,stretch.win];return {stretch}}}
        if(hint)return S.fNarrowOff?null:await finderNarrow(dec.x,dur,places,TM);
        /* the melody first (about 3 s, a few dozen small files), then every edit tried on those recordings (v230) */
        const eng=await ENGINE.run({blob:vb,pre:!long&&FINDER.pre&&FINDER.pre.blob===blob?FINDER.pre:null,searches:long?[]:searches,places,man,echo:TM.echo||0,secPerFrame:SEC_PER_FRAME,vmOf,finder:[],
          exclude:finderEx()?[...finderEx()].map(i=>man.recs[i]&&man.recs[i][0]).filter(Boolean):[],onStep:(k,f)=>finderStatus(t("fChecking"),"",f)});
        if(vstop)return null;
        if(!long){stretch=await finderSure(dec.x,dur,eng,places,TM).catch(()=>null);if(vstop)return null;if(stretch){TM.stretch=[stretch.code,1,1,stretch.win,"sure"];return {stretch}}}
        const fx1=await fixSearch(eng.lineLog);if(vstop)return null;if(fx1)return fx1;
        /* the recordings that recite these ayat first, every edit tried on them (finderNarrow) */
        if(!S.fNarrowOff){const nr=await finderNarrow(dec.x,dur,places,TM);if(vstop)return null;if(nr)return nr}
        return null;
      }catch(e){if(!vstop)AYAH.onModel=null;return null}finally{if(!vstop)finderStatus(t("fSpeed"))}};
    /* the answer of ENGINE.stretches as the card (High or Possible, by how many pieces agree) */
    const showStretch=async p=>{
      list=finderFromEngine([{level:p.high?"high":"possible",code:p.code,clipA:p.clipA,clipB:p.clipB,start:p.start,end:p.end,k:p.k,shift:p.shift,reasons:[{k:"melody",mel:Math.round(p.score*100)}],copies:p.copies}],[]);
      for(const r of list)await finderMapVerse(r).catch(()=>{});
      const pct=Math.round(Math.abs(p.k-1)*100),tape=Math.abs(-p.shift-12*Math.log2(p.k))<0.5;
      if(pct>=2)notes.push(fx(tape?"fSpeedNote":"fSpeedTempo",{n:numFmt(pct)}));
      const searched=man.recs.filter(r=>r[1]>0).length;FINDER.lastVerses=early;FINDER.vmFound=[];
      mark("total");finderStatus();finderRender(list,notes,null,searched);
      if(ck)finderCachePut(ck,{list:finderPack(list),notes,verses:null,searched,vmFound:[],algo:FINDER_ALGO})};
    /* the same from the sound votes so far: cheap (about 0.2 s), so it is asked again every few searches */
    const voteStretch=async(vs)=>{if(typeof part==="function")return part(votes);if(part||dur<ENGINE.STRETCH.minDur)return null;const s0=performance.now();
      try{stretch=await ENGINE.stretches({blob,pre:FINDER.pre&&FINDER.pre.blob===blob?FINDER.pre:null,votes:vs||votes,ex:exCodes()})}catch(e){console.warn("stretches",e)}
      TM.stretch2Ms=(TM.stretch2Ms||0)+Math.round(performance.now()-s0);if(stretch)TM.stretch=[stretch.code,stretch.n,stretch.of,stretch.win,"votes"];return stretch};
    mark("search");TM.tries=0;
    const pointLate=ec=>performance.now()-T0>(FINDER_POINT.until+(ec?20:0))*1000;
    const ahead=new Map(),aKey=(m,f,dn)=>m+":"+JSON.stringify(f)+":"+(dn||0);   // edit searches run while the verses were heard
    const budOf=(dn,m)=>m==="ef"||dn>=3?(dur>90?1800:900):dn===2?1800:dn?(dur>90?4800:4000):(dur>90?1200:600);
    /* every search's votes, also of those the engine's shortlist leaves out (js/engine/pipeline.js ENGINE.votes) */
    const votes=[],keepVotes=(r,mode,f)=>votes.push({mode,f,man,spf:SEC_PER_FRAME,blocks:r.blocks.map(b=>({c:b.c}))});keepVotes(res,"r",1);
    const searches=[res];   // every search, for the recognition engine (js/engine/pipeline.js)
    /* nothing certain: the clip may have been sped up or slowed down (common on social media), with the pitch
       changed too (resampled) or kept (time-stretched) */
    /* a long clip first by its tune alone (ENGINE.tuneSeeds): 2-4 s, where the speeds and the verses take a minute or more */
    if(!part&&dur>=ENGINE.STRETCH.minDur&&!list.some(r=>r.level==="confirmed"))try{const s0=performance.now(),o={blob,pre:null,ex:exCodes(),onStep:f=>finderStatus(t("fChecking"),"",f)};
      const seeds=await ENGINE.tuneSeeds(o);if(seeds.length)stretch=await ENGINE.stretches({...o,seeds});
      TM.tuneMs=Math.round(performance.now()-s0);if(stretch){TM.stretch=[stretch.code,stretch.n,stretch.of,stretch.win,"tune"];return await showStretch(stretch)}}catch(e){console.warn("tune",e)}
    /* verse-first (above): when it confirms, the fixed edit searches below are skipped */
    if(!list.some(r=>r.level==="confirmed")&&!part&&useVerses){
      /* speed (24 Dec 2026): the speech model listens in its own worker for 5 s to half a minute, and the phone used to wait
         for it. Now the first edit searches of the list below run meanwhile (the melody guide and the change it measured,
         the time-neighbour search, the echo search, the two 1.5 % searches). Whichever confirms first ends it; what they
         found is used by the list below, which then doesn't repeat them */
      let stopAhead=false,heardAll=false;
      /* enough turns are left for the recordings of the verses being heard (FINDER_NET) */
      const turns=async()=>{while(!stopAhead&&!heardAll&&finderTokens()<FINDER_NET.keep)await new Promise(r=>setTimeout(r,250))};
      const run=async()=>{
        ahead.g=await finderGuide(blob,ingP);ahead.guided=true;const g=ahead.g;
        const l=[...(g?[g.r?["r",g.r]:["pt",[g.semis,g.k]]]:[]),{lead:1},...(lookOf().beat?[{max:1500}]:[]),...musOf(finderEditList(dur)),["f",1],["ef",g?[g.semis,g.k]:[0,1]],["e",g?[g.semis,g.k]:[0,1]]];
        {const e=finderEditList(dur);l.push(...e.slice(0,e.common-12))}
        const lad=ladOf(g),ec=lad.length&&lookOf().score>=FINDER_POINT.echo;l.push(...(ec?[{echo:1,max:1500},{max:2000},{echo:1,max:1500},...lad]:[{},...lad]));   // {}: every edit at once (finderPointed). The echo ladder: an echo mostly hides the verses from the speech model too
        for(const it of l){
          if(it.lead){const h=await finderLeads(dec.x,dur,TM,()=>stopAhead).catch(()=>null);if(stopAhead)return false;if(h){ahead.point=h;return true}continue}
          if(!Array.isArray(it)){if(S.fPointOff)continue;
            const h=await finderPointed(dec.x,dur,man,()=>stopAhead||pointLate(ec),TM,turns,it.echo,it.max).catch(()=>null);if(stopAhead)return false;
            if(!it.echo)ahead.pointed=true;if(h){ahead.point=h;return true}continue}
          if((ec?performance.now()-T0>FINDER_WHOLE.all*1000:ahead.pointed&&pointLate())&&heardAll)break;   // the 16 echo searches had no time limit: over 200 s for a clip with music (v234)
          const [m,f,dn]=it;
          await turns();if(stopAhead)return false;
          const r=await finderSearch(dec.x,null,f,m,budOf(dn,m),finderEditDens(dn));ahead.set(aKey(m,f,dn),r);
          if(finderSections(r,true).some(r=>r.level==="confirmed"))return true;
          await new Promise(r=>setTimeout(r,0))}
        return false};
      const h=await new Promise(res=>{let n=2;const end=v=>{if(v)res(v);else if(!--n)res(null)};
        /* nothing recognised: heard once more 9 % slower and lower, which undoes the usual raised voice (v236: an Ar-Rahman clip, +1.6 semitones
           and 5 % faster under hall echo, named no ayah as it was and 55:12-13 slowed down). The searches go on meanwhile */
        verseProbe().then(h=>h||vstop||stopAhead||(early&&early.some(v=>v&&v.place))?h:verseProbe(0.91)).then(h=>{heardAll=true;if(h)stopAhead=true;end(h)},()=>{heardAll=true;end(null)});
        run().then(w=>{if(w){vstop=true;AYAH.onModel=null;TM.ahead=1}if(w)res(null);else end(null)},()=>end(null))});mark("vfirst");
      if(h&&!h.stretch){TM.vfirst=1;searches.push(h.res2);list=h.r2;res=h.res2;edit={mode:h.m,f:h.f};TM.pitchFix=h.f;notes.push(h.note)}}
    if(!list.some(r=>r.level==="confirmed")&&!stretch){
      /* edits seen on social media, most common first: small speed changes; tempo changes (pitch kept); pitch
         shifts (tempo kept), detected by reading the spectrum back at the original frequencies; larger speed changes
         (pitch and tempo together); pitch shift and tempo change together */
      /* the searches with all the sound points (the third element 1) only for clips with music, which need them */
      const all=finderEditList(dur),tries=all.filter(x=>x[2]!==1||lookOf().beat);tries.common=all.common;
      /* a melody-guided search first: the clip's melody (key- and tempo-free) finds the recording and measures how far
         the pitch and speed were changed, even beyond the fixed steps below (a voice raised 5-8 semitones, a "chipmunk"
         video); one search at exactly that change can then confirm it */
      /* the first fixed search's index parts download while the melody guide listens */
      if(!ahead.guided)finderPrefetch(dec.x,tries[0][0],tries[0][1],budOf(tries[0][2]),finderEditDens(tries[0][2]));
      /* the two 1.5 % searches of the whole clip run right after the echo search, before the semitone echo searches */
      const fine=tries.splice(0,tries.common-12);
      const g=ahead.guided?ahead.g:await finderGuide(blob,ingP);mark("guide");
      /* echo or hall reverb added (or played in a room): the same search with the echo removed, early, since it costs
         one search; with the melody's pitch and speed change when there is one */
      tries.unshift(["ef",g?[g.semis,g.k]:[0,1]],["e",g?[g.semis,g.k]:[0,1]]);
      /* reverb, a crowd, a phone in a room or music: the plain clip once more, each landmark also looked up with its time
         neighbours (finderVote) */
      const mus=musOf(tries);
      tries.unshift(...mus,["f",1]);
      if(g&&g.r)tries.unshift(["r",g.r]);else if(g)tries.unshift(["pt",[g.semis,g.k]]);
      /* speed: after the echo search and after the common edits, a quick check by the recognition engine (landmark lines
         and melody on one timeline, the first 5 candidates). When it already confirms most of the clip, the remaining
         searches cannot add to it and are skipped; the full engine run below still checks everything again */
      /* echo and a raised or lowered voice together: the echo search only finds these at the exact pitch change (half a
         semitone off finds nothing; hard-edit set, Dec 2026), and the echo hides the melody the guide would measure it
         from. So when the clip clearly carries an echo (FPRINT.echoScore >= 0.06), the echo search runs at every whole
         semitone from -8 to +8, right after the plain echo search. Clips without an echo never run these */
      /* a beat or pad under the voice looks like an echo, and used to start these 16 searches for nothing (15 s). For such a
         clip the changes most common in videos with music (musOf) have already run instead */
      const el=lookOf();TM.echo=+el.score.toFixed(3);if(el.beat)TM.beat=1;
      const eAt=tries.findIndex(x=>x[0]==="e"),lad=ladOf(g);
      tries.splice(eAt+1,0,...fine,...lad);const lAt=eAt+fine.length;
      const checks=new Set([eAt,lAt+lad.length,lAt+lad.length+12]);let followed=false;const probeAt=lAt+lad.length+12;let tB=0;const tL=performance.now();
      /* every edit at once first (finderPointed); the searches below only when it points at nothing */
      /* not when one of the searches run ahead confirmed (TM.ahead): it is read from there. For the first 35 s of a long clip: up to 40 s */
      if(!S.fPointOff){let h=ahead.point||null;if(!h&&!ahead.pointed&&!TM.ahead)try{h=await finderPointed(dec.x,dur,man,part?()=>performance.now()-T0>40000:pointLate,TM)}catch(e){console.warn("point",e)}mark("point");
        if(h){searches.push(h.res2);list=h.r2;res=h.res2;edit={mode:h.m,f:h.f};TM.pitchFix=h.f;notes.push(h.note);if(h.m==="e"&&Math.abs(h.f[0])>=0.25)notes.push(t("fEchoNote"));tries.length=0}}
      for(let i=0;i<tries.length;i++){
        /* a time limit for the searches after the 12 common ones (Dec 2026, at the user's request): first all of them ran
           (a minute or more and up to 60 MB on a phone for a clip that is not in the app), then none (71 of 87 heavily
           edited test clips lost). Now they run, most useful first, for at most FINDER_EDIT_SECS seconds after the verse
           check below; a laptop gets through nearly all of them, a slow phone through the first ones */
        if(!part&&i>probeAt){if(!tB)tB=performance.now();else if(performance.now()-tB>FINDER_EDIT_SECS*1000){TM.cut=i;break}}
        /* and for the whole search: with the downloads paced (FINDER_NET) a clip that is not in the app took over 3 minutes to say so */
        if(!part&&i>2&&performance.now()-Math.max(T0+FINDER_WHOLE.all*1000,tL+FINDER_WHOLE.left*1000)>0){TM.cut=i;break}
        /* the first 35 s of a long clip had no limit at all: 160 s more after the clip's own search */
        if(part&&i>2&&performance.now()-T0>60000){TM.cut=i;break}
        const [m,f,dn]=tries[i];
        /* every edit was tried at once (finderPointed): only what the searches run ahead already have is read here */
        if((TM.pointN||0)>=FINDER_POINT.skip&&!TM.pointE&&!ahead.has(aKey(m,f,dn))){TM.cut=i;break}
        /* the next two searches' index parts download meanwhile */
        for(const nx of tries.slice(i+1,i+3))if(!ahead.has(aKey(...nx))&&!ahead.has(aKey(m,f,dn))){const [m1,f1,d1]=nx;finderPrefetch(dec.x,m1,f1,budOf(d1,m1),finderEditDens(d1))}
        const res2=ahead.get(aKey(m,f,dn))||await finderSearch(dec.x,(a,b)=>finderStatus(t("fSpeed"),"",Math.min(1,Math.max((i+a/b)/tries.length,tB?(probeAt+1)/tries.length+(1-(probeAt+1)/tries.length)*(performance.now()-tB)/(FINDER_EDIT_SECS*1000):0))),f,m,budOf(dn,m),finderEditDens(dn)),r2=finderSections(res2,true);TM.tries=i+1;keepVotes(res2,m,f);
        /* the neighbour search goes to the engine only when it confirmed: its own sound points are those of the first
           search (the same clip and landmarks), so it gives only its candidates (no point counts twice). Unconfirmed, its
           extra candidates only crowded the engine's shortlist (2 sped-up clips lost their "possible" card), so it then
           keeps its place empty (searches[i+1] is tries[i]: finderEchoBest, finderFollowUp) */
        const conf=r2.some(r=>r.level==="confirmed");
        searches.push(m==="f"||m==="ef"?{...res2,blocks:conf?res2.blocks.map(b=>({...b,lms:[]})):[]}:tries[i].own&&!conf?{...res2,blocks:[]}:res2);
        if(conf){list=r2;res=res2;edit=m==="f"?null:{mode:m==="ef"?"e":m,f};if(m==="f"){TM.fuzz=1;break}if(m==="ef")TM.ef=1;
          /* a pitch change that equals the speed change is a plain speed-up or slow-down (both changed together) */
          const e=m==="e"||m==="ef";if(e)notes.push(t("fEchoNote"));
          if((m==="pt"||e)&&Math.abs(f[1]-1)>=0.04&&Math.abs(f[0]-12*Math.log2(f[1]))<0.6)notes.push(fx("fSpeedNote",{n:numFmt(Math.round(Math.abs(f[1]-1)*100))}));
          else if(m==="p"||m==="pt"||(e&&f[0])){const sm=m==="p"?f:f[0];notes.push(fx("fPitchNote",{n:(sm>0?"+":"−")+numFmt(Math.abs(sm))})+(m!=="p"&&Math.abs(f[1]-1)>=0.02?" "+fx("fSpeedTempo",{n:numFmt(Math.round(Math.abs(f[1]-1)*100))}):""))}
          else if(!e){const pct=numFmt(Math.round(Math.abs((m==="r"?1/f:f)-1)*100));notes.push(fx(m==="r"?"fSpeedNote":"fSpeedTempo",{n:pct}))}
          break}
        if(i%4===3&&await voteStretch()){if(part)return {list:[],notes,verses:null};break}
        if(checks.has(i)&&await finderQuick(blob,searches,man,dur)){quick=true;TM.quick=i+1;break}
        /* speed (Dec 2026): a clip the 12 common edit searches did not find and whose sound points are mostly lost (music,
           heavy processing) is often found only by the exact search above, after the engine, which used to wait for the
           remaining 30-40 edit searches (80 s on a laptop, minutes on a phone; a Baghdad 1956 Al-Waqi'ah clip +2
           semitones and 7 % faster gave no sound point in any of them). So here the verses are heard once and the engine
           checks the places that recite them; when it measures the change there, that one search runs now. The verses
           are kept for the step below, so the speech model never runs twice */
        if(i===probeAt&&useVerses&&!early&&!probed&&i<tries.length-1){const h=await verseProbe();
          if(h&&h.stretch)break;
          if(h){searches.push(h.res2);list=h.r2;res=h.res2;edit={mode:h.m,f:h.f};TM.pitchFix=h.f;TM.earlyFix=i+1;notes.push(h.note);break}}
        /* after the semitone echo searches: the one whose best recording led most clearly (5+ votes, 1.6 times the next)
           once more with four times the sound points; the same confirmation bar applies (hard-edit set: 6-7 votes at the
           right pitch become 9-14, wrong pitches stay at 0) */
        if(lad.length&&i===lAt+lad.length){const b=finderEchoBest(tries,searches,lAt+1,lAt+lad.length);if(b){tries.splice(i+1,0,["e",b,1]);checks.clear();checks.add(i+1).add(i+13)}}
        /* echo and a pitch shift together: the echo hides most of the sound points, and the melody too, so neither the
           echo search nor the pitch searches alone confirm it. After the last search, when one pitch or tempo search
           clearly pointed at one recording (4+ votes, twice the next), the echo search once more at that change */
        if(i===tries.length-1&&!followed){followed=true;const fu=finderFollowUp(tries,searches);if(fu)tries.push(["e",fu])}
      }
    }
    /* a clip over 90 s gets only the 3 % speed steps above: the speeds between and beyond them are tried on 22 s from its middle, and
       the whole clip is searched at the one speed that confirms there. That search alone decides, by the usual bar */
    if(!part&&!stretch&&!quick&&dur>90&&!list.some(r=>r.level==="confirmed")){
      const sr=FPRINT.FP.sr,a=Math.floor((dur/2-11)*sr),mid=dec.x.slice(a,a+22*sr);let n=0;
      for(let i=0;i<FINDER_LONG.length;i++){const f=1/FINDER_LONG[i];
        for(const r of FINDER_LONG.slice(i+1,i+3))finderPrefetch(mid,"r",1/r,budOf(4,"r"),finderEditDens(4));
        const r1=finderSections(await finderSearch(mid,null,f,"r",budOf(4,"r"),finderEditDens(4)),true);TM.long=++n;finderStatus(t("fSpeed"),"",i/FINDER_LONG.length);
        if(!r1.some(r=>r.level==="confirmed"))continue;
        const res2=await finderSearch(dec.x,null,f,"r",budOf(4,"r"),finderEditDens(4)),r2=finderSections(res2,true);keepVotes(res2,"r",f);searches.push(res2);TM.longAt=FINDER_LONG[i];
        if(r2.some(r=>r.level==="confirmed")){list=r2;res=res2;edit={mode:"r",f};notes.push(fx("fSpeedNote",{n:numFmt(Math.round(Math.abs(FINDER_LONG[i]-1)*100))}));break}
      }
      mark("long");
    }
    if(stretch&&!list.some(r=>r.level==="confirmed"))return await showStretch(stretch);
    mark("edits");
    await finderRefine(res,list);mark("refine");
    list=finderGroup(list);
    if(edit)list.forEach(r=>{r.edit=edit.mode+":"+(Array.isArray(edit.f)?edit.f.join("/"):edit.f)});
    /* speed: when the sound search alone confirmed most of the clip, its cards are shown at once while the engine still
       checks them (about 2 s on a mid-range phone); the engine's answer then replaces them. Nothing is decided earlier:
       the final cards are the same as before (Dec 2026, docs/RECOGNITION-LEARNING.md §5) */
    {const cc=list.filter(r=>r.level==="confirmed"&&r.clipA!=null).reduce((a,r)=>a+Math.max(0,r.clipB-r.clipA),0);
     if(!part&&cc>=0.5*dur&&list.length){TM.first=Math.round(performance.now()-T0);finderRender(list.map(r=>Object.assign({},r)),notes,null,0);finderStatus(t("fChecking"))}}
    /* the verses: what the clip recites, checked against each recording's label */
    let verses=null;
    const sm=!edit?0:edit.mode==="p"?edit.f:edit.mode==="pt"||edit.mode==="e"?edit.f[0]:0;
    const rate=!edit?1:edit.mode==="r"?edit.f:Math.abs(sm)>=3?Math.pow(2,-sm/12):1;
    /* speed: the speech model (4-10 s, and a 77 MB download the first time) only runs when the sound has not already
       confirmed most of the clip (>= 80 % of its length, by the sound search or the engine's quick check). Its verses are
       then not needed to find or check the recording; the card shows the verses from the library's analysis of that
       recording at that point (vm/). Measured on the hard-edit set, docs/RECOGNITION-SPEED.md */
    const confCover=list.filter(r=>r.level==="confirmed"&&r.clipA!=null).reduce((a,r)=>a+Math.max(0,r.clipB-r.clipA),0);
    const needVerses=!(quick||confCover>=0.8*dur);TM.asr=needVerses?1:0;
    if(useVerses&&needVerses){
      try{
        AYAH.onModel=f=>finderStatus(t("fModel"),Math.round(f*100)+"%",f);
        const wins=finderVerseWins(list,dec.ab.duration);
        /* undo the edit the sound match found before listening for the verses */
        /* measured (docs/RECOGNITION-TRANSFORMS.md): undoing a speed change helps a lot, and a pitch shift of 3 semitones
           or more; a shift of 1-2 semitones is left as it is (the speech model copes, and resampling costs as much as it gains) */
        /* an edit search answered while the model was still listening to the whole clip: what it hears then is used when it
           is clear, and it listens again (the edit undone) only when it is not */
        let hv=null;if(vstop&&hearing&&list.length===1){try{const h=await hearing;if(h[0]&&h[0].place&&h[0].place.level==="confirmed")hv=h}catch(e){}}
        verses=hv?hv:early&&!list.length&&rate===1?early:await ayahRecognise(dec.ab,wins,(i,n)=>{if(AYAH.ready)finderStatus(t("fVersesStep"),"",n>1?i/n:null)},rate);
        AYAH.onModel=null;
        if(list.length){
          let dropped=false;
          list.forEach((r,i)=>{r.verse=verses[i]||{place:null};const ss=trSurahs(r.tr).concat(...r.copies.map(c=>trSurahs(c.tr)));
            if((!r.verse.place||r.verse.place.level!=="confirmed")&&r.verse.text){const w=ayahPlaceIn(r.verse.text,ss);if(w&&(!r.verse.place||w.score>=r.verse.place.score*0.6))r.verse.place=w}
                        /* only a CONFIRMED verse place (or one placed within the recording's own surahs) names a surah on the card:
               an unconfirmed guess from the speech model could be a completely different surah */
            if(r.verse.place&&r.verse.place.level==="possible"&&!r.verse.place.within)r.verse.place=null;
            const p=r.verse.place;if(p&&p.within){return}
            if(p&&ss.length){const inL=ss.includes(p.surah)||ss.includes(p.surah2);if(inL)r.agree=true;else if(p.level==="confirmed")r.agree=false}
            /* a weak sound match that contradicts clearly recognised verses is left out */
            if(r.level==="possible"&&r.agree===false){r.drop=true;dropped=true}});
          list=list.filter(r=>!r.drop);
        }
      }catch(e){AYAH.onModel=null;notes.push(t("fVerseErr"));verses=null}
    }
    /* the library's analysis of each recording found (vm/): what that recording recites at the matched point. It is
       checked against the verses heard in the clip: a sound match they contradict is shown only as possible, or left
       out if it was weak. When the clip's own verses weren't recognised, the analysis tells which verses they are. */
    try{
      let vmDropped=false;
      for(const r of list){
        const w=await vmOf(r.code);if(!w)continue;
        const rp=vmPlaces(w,r.start-5,r.end+5,2);if(!rp.length)continue;
        const rs=new Set(rp.flatMap(x=>[x[1],x[3]])),p=r.verse&&r.verse.place;
        if(p&&p.level==="confirmed"&&!p.within){
          r.vmAgree=rs.has(p.surah)||rs.has(p.surah2);
          if(!r.vmAgree){if(r.level==="possible"){r.drop=true;vmDropped=true}else{r.level="possible";r.conf=Math.min(r.conf,49)}}
        }else if(!p)finderMapVerseFrom(r,rp);
      }
      if(vmDropped){list=list.filter(r=>!r.drop)}
    }catch(e){}
    /* the recognition engine (docs/RECOGNITION-APP.md): melody, verse and landmark candidates, two independent
       alignments per recording, the clip's parts, each with a measured confidence level. Its answer replaces the sound
       search's when it has one; if it fails (offline, an index missing) the sound search's answer stays. */
    FINDER.lastVerses=verses;   // (read by the tests)
    mark("verses");
    let engPcm=null,engLog=null;
    const runEngine=async()=>{
    if(typeof ENGINE!=="undefined"&&ENGINE.run&&S.fEngine!==false){
      try{
        const places=(verses||[]).map(v=>v&&v.place).filter(Boolean).map(p=>({su:p.surah,ay:p.ayah,su2:p.surah2,ay2:p.ayah2,level:p.level}));
        const eng=await ENGINE.run({blob,pre:FINDER.pre&&FINDER.pre.blob===blob?FINDER.pre:null,searches,votes,places,man,echo:TM.echo||0,secPerFrame:SEC_PER_FRAME,vmOf,exclude:finderEx()?[...finderEx()].map(i=>man.recs[i]&&man.recs[i][0]).filter(Boolean):[],
          finder:list.map(r=>({code:r.code,level:r.level,start:r.start,end:r.end,clipA:r.clipA,clipB:r.clipB})),
          onStep:(k,f)=>finderStatus(t("fChecking"),"",f)});
        engPcm=eng.pcm;TM.voted=eng.voted?eng.voted.code:0;engLog=eng.lineLog||null;
        list=finderFromEngine(eng.parts,list);
        for(const r of list)if(!(r.verse&&r.verse.place)&&!r.mapVerse)try{await finderMapVerse(r)}catch(e){}
        /* the clip's own sound, measured (js/engine/features.js): kept apart from the identification, and never read as the
           age of the original (an old recording can be clear, a new one noisy) */
        if(ENGINE.transforms){try{const q=ENGINE.transforms(eng.pcm.subarray(0,16000*120));const tx=finderQualityTx(q);if(tx&&!notes.includes(tx))notes.push(tx)}catch(e){}}
      }catch(e){console.warn("engine",e)}
    }
    };
    await runEngine();
    /* a small speed-up the full check measured (Dec 2026): when nothing is confirmed and the engine's melody matched one
       recording strongly with pitch and speed raised together by 1-4 % (a sped-up video; the fixed searches step by 3 %,
       and music can hide the clip's melody from the guide), the sound is searched once more at exactly that speed. Only
       that search's own confirmation counts, as for every speed search, and the engine then checks it again. It uses all
       the clip's sound points, as the first search does. A Sayyida Zaynab Yusuf clip sped up 1.7 % under music: 3 sound
       points before; 10 at that speed with the edit searches' smaller set, 39 and confirmed with all of them */
    if(engLog&&!list.some(r=>r.level==="confirmed")){
      const sp=engLog.filter(x=>x.mel>=0.8&&Math.abs(x.k-1)>=0.008&&Math.abs(x.k-1)<0.04&&Math.abs(-x.shift-12*Math.log2(x.k))<0.35&&(x.clipB-x.clipA)>=8).sort((a,b)=>b.mel-a.mel)[0];
      if(sp){try{const f=+(1/sp.k).toFixed(4),res2=await finderSearch(dec.x,(a,b)=>finderStatus(t("fChecking"),"",a/b),f,"r"),r2=finderSections(res2,true);
        if(r2.some(r=>r.level==="confirmed")){searches.push(res2);list=r2;res=res2;edit={mode:"r",f};TM.speedFix=+sp.k.toFixed(4);
          notes.push(fx("fSpeedNote",{n:numFmt(Math.max(1,Math.round(Math.abs(sp.k-1)*100)))}));await runEngine()}
        /* still nothing: hall reverb leaves too few points in each 15 s block, so the whole clip once more as one piece, at
           that speed and 0.15 % either side (over a minute, 0.15 % is already 0.1 s). Accepted only when it confirms the
           very recording and moment the melody found: two independent measurements */
        else if(dur>25&&dur<=90)for(const d of [0,-0.0015,0.0015]){const k2=sp.k+d,f2=+(1/k2).toFixed(4),r3=await finderSearch(dec.x,(a,b)=>finderStatus(t("fChecking"),"",a/b),f2,"r",4000,finderEditDens(2)),
            l3=finderSections(r3,true).filter(r=>r.level==="confirmed"&&r.code===sp.code&&Math.abs(r.start-sp.start)<=3);
          if(l3.length){searches.push(r3);list=l3;res=r3;edit={mode:"r",f:f2};TM.speedFix=+k2.toFixed(4);
            notes.push(fx("fSpeedNote",{n:numFmt(Math.max(1,Math.round(Math.abs(k2-1)*100)))}));await runEngine();break}}}catch(e){}}
      /* a pitch change the full check measured (Dec 2026): the voice lowered or raised by a fraction of a semitone or more,
         with or without a tempo change, which the fixed searches only try in whole steps. When nothing is confirmed and,
         at the place the engine matched, the recording recites exactly the ayat the speech model heard (vexact), the sound
         is searched once more at that pitch and tempo, with all the clip's sound points; again only that search's own
         confirmation counts. A TikTok clip of Ash-Shu'ara 63 (Al-Aqsa 1965) lowered 3 semitones and 2 % faster: 5 sound
         points at the original pitch, 18 at that change over the 3 minutes around it */
      /* also any speed change it measured there (4-30 %: TikTok), pitch rising with it (search "r"), kept ("t") or not
         matching it ("pt") */
      else{const h=await fixSearch(engLog);
        if(h){searches.push(h.res2);list=h.r2;res=h.res2;edit={mode:h.m,f:h.f};TM.pitchFix=h.f;notes.push(h.note);await runEngine()}}
    }
    if(!part&&!list.some(r=>r.level==="confirmed"||r.level==="high")&&await voteStretch())return await showStretch(stretch);
    if(!list.length&&!part)try{const s0=performance.now(),p=await finderSpots(dec.x,dur,votes,man,(verses||[]).map(v=>v&&v.place).filter(Boolean).map(p=>({su:p.surah,ay:p.ayah,su2:p.surah2,ay2:p.ayah2,level:p.level})),TM);TM.spotMs=Math.round(performance.now()-s0);
      if(p){list=finderFromEngine([p],[]);for(const r of list)await finderMapVerse(r).catch(()=>{})}}catch(e){console.warn("spots",e)}
    mark("engine");
    /* a long clip (over 60 s) with nothing confirmed: its first 35 s searched again as a clip of its own, and that answer
       used only when it is confirmed. Over a long clip each 15 s block keeps only about 90 sound points (the budget is
       shared) and the quick check needs 80 % of the whole clip, while an edited TikTok also cuts the reciter's pauses, so no
       single alignment spans it. A 100 s TikTok of a Johannesburg 1966 recording, 6 % faster with the pauses cut, was not
       found; its first 35 s was confirmed in 20 s (Dec 2026). Searching only the 35 s instead of the whole clip lost 5 of 25
       long clips the whole clip finds, so it runs after, and only when nothing was confirmed */
    if(!part&&dur>60&&!list.some(r=>r.level==="confirmed")){
      try{finderStatus(t("fSpeed"));const p=await finderRun(new Blob([await finderWav(dec.ab,35)],{type:"audio/wav"}),voteStretch);TM.part=p?1:0;
        if(stretch)return await showStretch(stretch);
        if(p&&p.list.some(r=>r.level==="confirmed")){TM.part=2;list=p.list;verses=p.verses;notes.length=0;notes.push(...p.notes,t("fPart"))}}catch(e){}
      mark("partEnd")}
    /* nothing found: the voice check (js/engine/voice.js, Step 7) may add that the voice is unlike Abdul Basit's
       recordings. It downloads its model (8.6 MB) only now, and is skipped offline */
    if(!part&&!list.length&&engPcm&&typeof VOICE!=="undefined"&&VOICE.check&&navigator.onLine!==false){
      try{finderStatus(t("fVoiceCheck"));const v=await VOICE.check(engPcm.subarray(0,16000*60));if(v&&v.verdict==="unlike")notes.push(t("fVoiceUnlike"))}catch(e){}
    }
    /* no recording found but the verses are clear: which recordings the analysis heard reciting them */
    if(part)return {list,notes,verses};
    FINDER.vmFound=[];
    if(!list.length&&verses){const p=verses.map(v=>v.place).find(p=>p&&p.level==="confirmed");if(p){try{FINDER.vmFound=await vmFind(p.surah,p.ayah)}catch(e){}}}
    const searched=man.recs.filter(r=>r[1]>0).length;
    mark("total");finderStatus();finderRender(list,notes,verses,searched);
    if(ck)finderCachePut(ck,{list:finderPack(list),notes,verses,searched,vmFound:FINDER.vmFound,algo:FINDER_ALGO});
    /* the speech model was skipped (the sound confirmed the clip) but a card has no verses from the library's analysis
       (some recordings are not analysed at every point): the card is shown at once, and the speech model then listens
       to that card's stretch only, in the background, and adds the verses to it. The identification is already decided.
       A new search started meanwhile wins: this result is then dropped. FINDER.bg: for the tests */
    const miss=useVerses&&!needVerses?list.filter(r=>!(r.verse&&r.verse.place)&&!r.mapVerse&&r.clipA!=null):[];
    if(warm&&!needVerses&&!miss.length)warm.then(w=>{if(w&&!FINDER.busy)ayahRest()});
    if(miss.length){const run=FINDER.run;FINDER.bg=(async()=>{try{
      const vs=await ayahRecognise(dec.ab,finderVerseWins(miss,dec.ab.duration),null,rate);
      if(FINDER.run!==run)return;let any=false;
      miss.forEach((r,i)=>{const v=vs[i];if(!v)return;let p=v.place;
        if(v.text&&(!p||p.level!=="confirmed")){const w=ayahPlaceIn(v.text,trSurahs(r.tr));if(w)p=w}
        if(p&&(p.level==="confirmed"||p.within)){r.verse={...v,place:p};any=true}});
      TM.bg=Math.round(performance.now()-T0);
      if(any&&FINDER.run===run&&!FINDER.busy){finderRender(list,notes,verses,searched);if(ck)finderCachePut(ck,{list:finderPack(list),notes,verses,searched,vmFound:FINDER.vmFound,algo:FINDER_ALGO})}
    }catch(e){}})()}
  }catch(e){
    if(part)return null;
    finderStatus();
    const k=e&&e.code==="noindex"?"fNoIndex":(e&&e.code==="net"?"fNet":"fOffline");
    $("#fResults").innerHTML=`<div class="card fres fnone"><p>${t(k)}</p>${k!=="fNoIndex"?`<div class="facts"><button class="btn-gold" data-fretry>${ic("repeat")}${t("fRetry")}</button></div>`:""}</div>`;
  }finally{if(!part){FINDER.busy=false;
    /* the screen may turn off again once the verses have been added (or a newer search has taken over) */
    const me=FINDER.run;Promise.resolve(FINDER.bg).catch(()=>{}).then(()=>{if(!FINDER.busy&&FINDER.run===me){finderHold("run",false);finderRelease()}})}}
}
/* memory (Dec 2026, phone test): every index part a search reads stayed in memory for the rest of the visit, up to about
   125 MB after one search that found nothing, which an older phone may not have. Once a search and its background work
   are done, all but the last 3,000 parts read (about 15 MB, which the next search often needs again) are let go; they
   stay saved on the phone (FINDER.cache), so a later search reads them from there instead of downloading them again.
   Nothing saved is deleted. */
const FINDER_KEEP=3000;
function finderRelease(){try{const m=FINDER.shards;for(const k of m.keys()){if(m.size<=FINDER_KEEP)break;m.delete(k)}
  FINDER_PLANS.clear();FV=null;if(FPRINT.release)FPRINT.release();if(window.ARCHIVE&&ARCHIVE.release)ARCHIVE.release()}catch(e){}}
for(const id of ["#fFile","#fFileA"])$(id).addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(f)finderRun(f)});
$("#fResults").addEventListener("click",e=>{if(e.target.closest("[data-fretry]")&&FINDER.last)finderRun(FINDER.last)});
/* a video or audio shared to the app from the gallery or another app (Android: Share → Abdul Basit).
   The service worker keeps the file for a moment and opens this screen (manifest share_target, sw.js) */
async function finderShared(){
  if(!/[?&]shared=1/.test(location.search))return;
  history.replaceState(null,"",location.pathname+location.hash);
  try{const c=await caches.open("abdulbasit-share");const r=await c.match("shared-file");if(!r)return;
    const blob=await r.blob();await c.delete("shared-file");
    go("finder");toast(t("fShared"));setTimeout(()=>finderRun(blob),300)}catch(e){}
}
Object.assign(I18N.ur,{fLiveCheck:"ریکارڈنگ کے دوران تلاش جاری ہے",fLiveFound:"ریکارڈنگ کے دوران مل گئی، اس لیے ریکارڈنگ خود بخود رک گئی۔"});
window.addEventListener("load",finderShared);
/* reloading or closing the app while the finder works (Dec 2026 crash): the phone had to start the new page while the
   speech and voice models (in workers) and the index parts of the old one were still in memory, and ran out of memory.
   Everything heavy is let go at once when the page is left. Nothing saved on the phone is touched (the saved finder,
   the index cache and remembered answers stay). */
window.addEventListener("pagehide",()=>{
  try{if(typeof AYAH!=="undefined"&&AYAH.w){AYAH.w.terminate();AYAH.w=null;AYAH.ready=false;AYAH.wait.clear()}}catch(e){}
  try{if(window.VOICE&&VOICE.stop)VOICE.stop()}catch(e){}
  try{FINDER.shards.clear();FINDER_PLANS.clear();FINDER_SAVE.length=0;FV=null;if(FPRINT.release)FPRINT.release();FINDER.lastX=null;if(window.ARCHIVE&&ARCHIVE.release)ARCHIVE.release()}catch(e){}
  try{if(typeof FLOCAL!=="undefined"&&FLOCAL.db){FLOCAL.db.close();FLOCAL.db=null}}catch(e){}
});
$("#fVerseOpt").addEventListener("change",e=>{S.fVerses=e.target.checked;save()});
/* record the clip with the microphone */
/* the screen stays on while the finder works: listening, searching, and adding verses to the cards afterwards
   (Screen Wake Lock). A phone releases the lock when the app is hidden, so it is asked again when the app comes
   back while work remains. Phones without it simply carry on as before. FINDER.wake: for the tests */
const finderWake={why:new Set(),lock:null};FINDER.wake=finderWake;
async function finderWakeSet(){
  const W=finderWake,want=W.why.size>0&&!document.hidden;
  if(want&&!W.lock&&navigator.wakeLock){try{const l=await navigator.wakeLock.request("screen");if(W.why.size&&!W.lock){W.lock=l;l.addEventListener("release",()=>{if(W.lock===l)W.lock=null})}else l.release().catch(()=>{})}catch(e){}}
  else if(!W.why.size&&W.lock){const l=W.lock;W.lock=null;l.release().catch(()=>{})}
}
function finderHold(k,on){if(on)finderWake.why.add(k);else finderWake.why.delete(k);finderWakeSet()}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)finderWakeSet()});
let finderRec=null;
/* search while recording (Dec 2026): from 8 s, every 4 s, up to 45 s of recording */
const FINDER_LIVE={from:8,every:4,until:45};
async function finderLive(blob){
  try{if(FINDER.busy)return false;await finderManifest();const dec=await finderDecode(blob);if(dec.x.length<6*FPRINT.FP.sr)return false;
    const res=await finderSearch(dec.x,null,1,"r");return finderSections(res).some(r=>r.level==="confirmed")}catch(e){return false}}
function finderRecLabel(){$("#fRecTx").textContent=t(finderRec?"fStop":"fRecord");$("#fRec").classList.toggle("on",!!finderRec)}
$("#fRec").addEventListener("click",async()=>{
  if(finderRec){finderRec.stop();return}
  if(!navigator.mediaDevices||!window.MediaRecorder){toast(t("fMicNo"));return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){toast(t("fMicNo"));return}
  const chunks=[];const mr=new MediaRecorder(stream);finderRec=mr;finderRecLabel();finderHold("rec",true);
  const t0=Date.now();let live=false,found=false;
  const tick=setInterval(()=>{const s=(Date.now()-t0)/1000;finderStatus(t("fListening"),fmtT(s)+(s>=FINDER_LIVE.from?" · "+t("fLiveCheck"):""))},500);
  mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);
    /* search while recording: once 8 s are in, the recording so far is searched by sound every few seconds (one search at
       a time); a confirmed match stops the recording, and the full search of the whole clip then finds it again at once
       from the index parts already read */
    const s=(Date.now()-t0)/1000;
    if(!live&&!found&&finderRec===mr&&s>=FINDER_LIVE.from&&s<=FINDER_LIVE.until&&(!mr._next||s>=mr._next)){live=true;mr._next=s+FINDER_LIVE.every;
      finderLive(new Blob(chunks,{type:mr.mimeType||"audio/webm"})).then(ok=>{live=false;if(ok&&finderRec===mr){found=true;mr.stop()}})}};
  mr.onstop=()=>{clearInterval(tick);finderHold("rec",false);stream.getTracks().forEach(x=>x.stop());finderRec=null;finderRecLabel();
    const b=new Blob(chunks,{type:mr.mimeType||"audio/webm"});if(found)FINDER.liveStop=b;finderRun(b)};
  mr.start(1000);setTimeout(()=>{if(finderRec===mr)mr.stop()},60000);
});
/* the finder screen is opened */
function finderAbout(){
  finderRecLabel();
  $("#fVerseOpt").checked=S.fVerses!==false;
  /* the list of recordings is read while the person picks a clip, so the search finds it ready */
  finderManifest().then(()=>vmManifest()).catch(()=>{});
}
const _showF=show;show=function(id){_showF(id);if(id==="finder")finderAbout()};
/* labels set from code follow a change of language */
const _applyLangF=applyLang;applyLang=function(){_applyLangF.apply(this,arguments);try{finderRecLabel()}catch(e){}};
