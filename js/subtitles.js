/* Ayah subtitles: the ayah being recited, shown in a floating bar above the bottom navigation on every screen.
   The timings are measured, never guessed: every recording was listened to by a Quran speech model and each stretch of
   recitation aligned letter by letter to the Quran text (tools/subs/, docs/SUBTITLES.md). A stretch whose alignment was
   not clearly right has no subtitle, so the bar hides there rather than show a wrong ayah.
     at/manifest.json   {v, built, recs: {code: [file, pieces]}}
     at/<ff>/<file>.json  {p: [[start, end, surah, ayah, first word, last word, [start of each later word]], ...],
                           u: [[start, end], ...]}  times in 1/100 s (word starts: after the piece start), in order
   An ayah is always shown on one line: one that does not fit is shown in parts, each from the moment its first word is
   recited.
   surah 0 = the isti'adha (ayah 0) or the basmala said before a surah (ayah 1). */
const SUBS={man:null,manP:null,files:new Map(),lines:null,linesP:null,code:null,p:null,u:null,key:"",shown:null,timer:0,parts:new Map(),cur:null};
/* a piece is shown from 0.25 s before its first letter (the model hears a letter about 0.2 s after the voice starts). It then
   stays through any silence until the next piece starts, so the bar does not keep disappearing; only where something is
   recited that could not be named (the "u" stretches) is the text taken away, and the bar stays empty */
const SUB_LEAD=0.25,SUB_PX=22,SUB_MIN=19/22;
function subCode(tr){
  if(!tr)return null;
  if(tr.kh!=null&&tr.ki!=null)return "k:"+tr.kh+":"+tr.ki;
  const c=trCode(tr);return c&&!c.startsWith("j:")?c:null;
}
function subHash(s){let h=0x811c9dc5;for(const b of new TextEncoder().encode(s)){h^=b;h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,"0")}
function subManifest(){
  if(SUBS.man)return Promise.resolve(SUBS.man);
  return SUBS.manP||(SUBS.manP=fetch("at/manifest.json").then(r=>r.ok?r.json():null).then(m=>SUBS.man=m||{recs:{}}).catch(()=>{SUBS.manP=null;return {recs:{}}}));
}
function subQuran(){
  if(SUBS.lines)return Promise.resolve(SUBS.lines);
  if(typeof QLINES!=="undefined"&&QLINES)return Promise.resolve(SUBS.lines=QLINES.map(qFix));
  return SUBS.linesP||(SUBS.linesP=fetch("data/quran-uthmani.txt").then(r=>r.ok?r.text():Promise.reject()).then(tx=>SUBS.lines=qFix(tx).trim().split("\n")).catch(()=>{SUBS.linesP=null;return null}));
}
async function subLoad(code){
  if(SUBS.files.has(code))return SUBS.files.get(code);
  const m=await subManifest(),e=m.recs&&m.recs[code];if(!e){SUBS.files.set(code,null);return null}
  const f=e[0];
  const p=await fetch("at/"+f.slice(0,2)+"/"+f+".json?b="+encodeURIComponent(m.built||"")).then(r=>r.ok?r.json():null).then(j=>j&&j.p?{p:j.p,u:j.u||[]}:null).catch(()=>undefined);
  if(p===undefined)return null;   // offline: tried again next time
  SUBS.files.set(code,p);return p;
}
/* the global ayah index of surah s, ayah a (1-based) */
let SUB_START=null;
function subLine(s,a){
  if(!SUB_START){SUB_START=[0];for(const x of SURAHS)SUB_START.push(SUB_START[SUB_START.length-1]+x[2])}
  return SUBS.lines?SUBS.lines[SUB_START[s-1]+a-1]:null;
}
const SUB_ISTI="أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيۡطَٰنِ ٱلرَّجِيمِ";
const SUB_AR_DIG=n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
/* the words of a piece's ayah (surah 0: the isti'adha or the basmala) */
function subWords(x){
  const [,,s,a]=x;
  const line=s===0?(a===0?SUB_ISTI:subLine(1,1)):subLine(s,a);
  return line?line.split(" "):null;
}
/* text width in the bar's font (canvas: the same shaping as the page) */
let SUB_CTX=null;
function subW(tx){
  if(!SUB_CTX)SUB_CTX=document.createElement("canvas").getContext("2d");
  SUB_CTX.font=SUB_PX+"px 'Uthmanic Hafs','Scheherazade New',serif";SUB_CTX.direction="rtl";
  return SUB_CTX.measureText(tx).width;
}
function subRoom(){const l=$("#subBar .sublayers");return Math.max(120,(l&&l.clientWidth||300)-14)}
/* the lines a piece is shown in: the whole ayah when it fits one line; otherwise the words recited in this stretch, cut into
   lines of about equal length, each shown from the moment its first word is recited (the measured word starts) */
function subParts(i){
  const room=subRoom(),k=i+":"+room;
  if(SUBS.parts.has(k))return SUBS.parts.get(k);
  const x=SUBS.p[i],words=subWords(x);let out=null;
  if(words){
    const [t0,t1,s,a,w0,w1,wt]=x,num=s?SUB_AR_DIG(a):"",numW=num?SUB_PX*1.25:0,full=words.join(" ");
    /* a whole ayah a little too long for one line is shown a little smaller (down to 19 px) rather than cut */
    const fw=subW(full)+numW;
    if(fw<=room/SUB_MIN||s===0)out=[{t:t0/100,text:full,num,sc:Math.min(1,room/fw)}];
    else{
      const ws=words.slice(w0,w1+1),last=w1>=words.length-1;
      const wid=ws.map(subW),sp=subW(" "),total=wid.reduce((q,v)=>q+v,0)+sp*(ws.length-1)+(last?numW:0);
      /* the fewest lines that fit, made as equal as possible: the smallest line width that still needs no more lines
         than that (the number goes with the last word) */
      const wl=wid.map((v,j)=>v+(last&&j===ws.length-1?numW:0));
      const greedy=lim=>{const L=[];let cur=[],w=0;wl.forEach((v,j)=>{const add=(cur.length?sp:0)+v;if(cur.length&&w+add>lim){L.push(cur);cur=[];w=0}cur.push(j);w+=(cur.length>1?sp:0)+v});L.push(cur);return L};
      const n=greedy(room).length;let lo=Math.max(...wl),hi=room;
      for(let it=0;it<24;it++){const mid=(lo+hi)/2;if(greedy(mid).length<=n)hi=mid;else lo=mid}
      const lines=greedy(hi);
      /* the start of word j of the piece: measured, or (older files) in proportion to the letters before it */
      const len=ws.map(v=>v.length),all=len.reduce((q,v)=>q+v,0);
      const at=j=>{if(!j)return t0/100;if(wt&&wt[j-1]!=null)return (t0+wt[j-1])/100;let c=0;for(let q=0;q<j;q++)c+=len[q];return (t0+(t1-t0)*c/all)/100};
      out=lines.map((L,q)=>{const text=L.map(j=>ws[j]).join(" "),n=q===lines.length-1&&last?num:"",w=subW(text)+(n?numW:0);
        return {t:at(L[0]),text,num:n,sc:Math.max(SUB_MIN,Math.min(1,room/w))}});
    }
  }
  SUBS.parts.set(k,out);return out;
}
/* what is shown at time t: {i: piece, k: line}; {i, blank} while a stretch that could not be named is recited; null before
   the first ayah */
function subAt(p,t){
  let lo=0,hi=p.length-1,i=-1;
  while(lo<=hi){const m=(lo+hi)>>1;if(p[m][0]/100-SUB_LEAD<=t){i=m;lo=m+1}else hi=m-1}
  if(i<0)return null;
  /* recitation that could not be placed, after this piece: from there until the next piece no ayah is shown */
  const u=SUBS.u;
  /* except when the next named piece is the same ayah: the reciter is still inside it (a word heard unclearly, a
     repeat), so it stays up (Dec 2026) */
  const nx=p[i+1],same=nx&&p[i][2]&&nx[2]===p[i][2]&&nx[3]===p[i][3];
  if(u&&u.length&&!same){const after=p[i][1];for(const [a,b] of u){if(a/100>t)break;if(a>=after-5)return {i,blank:true}}}
  const parts=subParts(i);if(!parts)return null;
  let k=0;while(k+1<parts.length&&parts[k+1].t-SUB_LEAD<=t)k++;
  return {i,k};
}
/* the player screen shows the whole ayah being recited, with its translation, under the controls (same timings as the bar) */
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#plAyah .pa-tr");if(t){e.stopPropagation();t.classList.toggle("open")}},true);
const SUB_ISTI_EN="I seek refuge in Allah from Satan, the accursed.";
let PA_KEY="";
function plAyah(x){
  const boxes=["#plAyah"].map(q=>$(q)).filter(Boolean);
  if(!x){PA_KEY="";NP_KEY="";NP_AY="";boxes.forEach(b=>b.hidden=true);const h=$("#npAyah");if(h)h.hidden=true;return}
  const [,,s,a]=x,key=s+":"+a;if(key===PA_KEY)return;PA_KEY=key;
  const words=subWords(x);if(!words){boxes.forEach(b=>b.hidden=true);return}
  boxes.forEach(box=>paFill(box,x,words,key));
}
/* Home: only the line being recited (the same line as the subtitle bar, at most 2 lines), with the ayah's translation
   (at most 2 lines) */
let NP_KEY="",NP_AY="";
function npAyah(x,part,v){
  const box=$("#npAyah");if(!box||!part)return;
  const key=v.i+":"+v.k;if(key===NP_KEY)return;NP_KEY=key;
  const [,,s,a]=x,ay=s+":"+a;
  box.querySelector(".pa-ar").innerHTML=part.text+(part.num?` <span class="pa-n">${part.num}</span>`:"");
  box.hidden=false;
  if(ay===NP_AY)return;NP_AY=ay;
  box.classList.remove("in");void box.offsetWidth;box.classList.add("in");
  const tr=box.querySelector(".pa-tr");tr.textContent="";tr.hidden=S.lang==="ar";
  if(S.lang==="ar")return;
  if(s===0&&a===0){tr.textContent=S.lang==="en"?SUB_ISTI_EN:"";return}
  if(typeof trData!=="function")return;
  trData(s||1).then(j=>{if(NP_AY!==ay)return;const vv=j.verses&&j.verses[(s?a:1)-1];tr.textContent=vv&&vv.translation||""}).catch(()=>{});
}
function paFill(box,x,words,key){
  const [,,s,a]=x;
  const ar=box.querySelector(".pa-ar");ar.style.fontSize=words.length<=14?"":words.length<=28?"22px":words.length<=45?"19.5px":"17.5px";
  box.querySelector(".pa-tr").classList.remove("open");
  ar.innerHTML=words.join(" ")+(s?` <span class="pa-n">${SUB_AR_DIG(a)}</span>`:"");
  const tr=box.querySelector(".pa-tr");tr.textContent="";tr.hidden=S.lang==="ar";
  box.hidden=false;box.classList.remove("in");void box.offsetWidth;box.classList.add("in");
  if(S.lang==="ar")return;
  if(s===0&&a===0){tr.textContent=S.lang==="en"?SUB_ISTI_EN:"";return}
  const su=s||1,ay=s?a:1;
  if(typeof trData!=="function")return;
  trData(su).then(j=>{if(PA_KEY!==key)return;const v=j.verses&&j.verses[ay-1];tr.textContent=v&&v.translation||""}).catch(()=>{});
}
function subEls(){return {bar:$("#subBar"),a:$("#subA"),b:$("#subB")}}
function subShow(on){const {bar}=subEls();bar.classList.toggle("on",on);bar.tabIndex=on?0:-1;document.body.classList.toggle("subs-on",on)}
function subRender(v){
  const {bar,a,b}=subEls();if(!bar)return;
  /* no subtitles, or before the first ayah: no bar. After that it stays up through silence */
  if(!v||!SUBS.p||!S.subs){SUBS.key="";SUBS.cur=null;subShow(false);if(!SUBS.p||!S.subs)plAyah(null);return}
  const key=v.i+":"+(v.blank?"-":v.k)+":"+subRoom();
  if(key===SUBS.key)return;
  SUBS.key=key;
  const x=SUBS.p[v.i],part=v.blank?null:subParts(v.i)[v.k];
  if(part){plAyah(x);npAyah(x,part,v)}
  SUBS.cur=part?x:null;
  if(!part&&!bar.classList.contains("on"))return;
  /* two layers: the new line fades in over the old one, so the bar never blinks between ayahs */
  const front=a.classList.contains("on")?a:b,back=front===a?b:a;
  back.querySelector(".subtx").textContent=part?part.text:"";
  back.style.fontSize=part&&part.sc<1?(SUB_PX*part.sc).toFixed(1)+"px":"";
  const n=back.querySelector(".subnum");n.textContent=part&&part.num||"";n.hidden=!(part&&part.num);
  bar.setAttribute("aria-label",x&&x[2]?(SURAHS[x[2]-1][0]+" "+x[3]):"");
  front.classList.remove("on");back.classList.add("on");
  subShow(true);
}
/* tapping the bar opens the Mushaf at the ayah shown (the basmala: the surah it comes before) */
function subOpen(){
  const p=SUBS.p,x=SUBS.cur;if(!p||!x)return;
  let su=x[2],ay=x[3];
  if(!su){const nx=p.slice(p.indexOf(x)+1).find(q=>q[2]);if(!nx)return;su=nx[2];ay=1}
  if(typeof finderOpenVerse==="function")finderOpenVerse(su,ay);
}
function subTick(){
  if(!S.subs||!SUBS.p||!cur){subRender(null);return}
  subRender(subAt(SUBS.p,au.currentTime||0));
}
/* while playing: checked 8 times a second (the timings are to 1/25 s; a change shows within 1/8 s) */
function subLoop(){clearTimeout(SUBS.timer);subTick();if(!au.paused)SUBS.timer=setTimeout(subLoop,125)}
async function subTrack(){
  const code=S.subs?subCode(cur):null;
  if(code===SUBS.code&&(SUBS.p||!code)){subTick();return}
  SUBS.code=code;SUBS.p=null;SUBS.u=null;SUBS.parts.clear();subRender(null);
  if(!code)return;
  const [d]=await Promise.all([subLoad(code),subQuran()]);
  if(SUBS.code!==code)return;     // the track changed while loading
  if(d===null&&!SUBS.files.has(code))SUBS.code=null;   // could not load (offline): try again on the next play
  SUBS.p=d&&SUBS.lines?d.p:null;SUBS.u=d?d.u:null;
  subLoop();
}
au.addEventListener("play",()=>{subTrack();subLoop()});
au.addEventListener("pause",subTick);
au.addEventListener("seeked",subTick);
au.addEventListener("loadedmetadata",subTrack);
au.addEventListener("emptied",()=>{SUBS.p=null;subRender(null);plAyah(null)});
$("#subBar").addEventListener("click",subOpen);
$("#subBar").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();subOpen()}});
/* new bar width or the real font loaded: the lines are cut again */
window.addEventListener("resize",()=>{SUBS.parts.clear();SUBS.key="";subTick()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{SUBS.parts.clear();SUBS.key="";subTick()});
document.addEventListener("click",e=>{if(e.target.closest('[data-tg="subs"]'))setTimeout(()=>{SUBS.code=undefined;subTrack()},0)});

/* a new app language: the ayah cards are filled again, with the translation in that language */
if(typeof applyLang==="function"){const _alS=applyLang;applyLang=function(){_alS.apply(this,arguments);PA_KEY="";NP_KEY="";NP_AY="";SUBS.key="";try{subTick()}catch(e){}}}
