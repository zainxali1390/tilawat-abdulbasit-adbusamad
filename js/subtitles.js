/* Ayah subtitles: the ayah being recited, shown in a floating bar above the bottom navigation on every screen.
   The timings are measured, never guessed: every recording was listened to by a Quran speech model and each stretch of
   recitation aligned letter by letter to the Quran text (tools/subs/, docs/SUBTITLES.md). A stretch whose alignment was
   not clearly right has no subtitle, so the bar hides there rather than show a wrong ayah.
     at/manifest.json   {v, built, recs: {code: [file, pieces]}}
     at/<ff>/<file>.json  {p: [[start, end, surah, ayah, first word, last word], ...]}  times in 1/100 s, in order
   surah 0 = the isti'adha (ayah 0) or the basmala said before a surah (ayah 1). */
const SUBS={man:null,manP:null,files:new Map(),lines:null,linesP:null,code:null,p:null,key:"",shown:null,timer:0};
/* a piece is shown from 0.25 s before its first letter (the model hears a letter about 0.2 s after the voice starts) until the next
   piece starts; after its last words it stays through a short pause (HOLD s), then the bar fades */
const SUB_LEAD=0.25,SUB_HOLD=2.5;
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
  if(typeof QLINES!=="undefined"&&QLINES)return Promise.resolve(SUBS.lines=QLINES);
  return SUBS.linesP||(SUBS.linesP=fetch("data/quran-uthmani.txt").then(r=>r.ok?r.text():Promise.reject()).then(tx=>SUBS.lines=tx.trim().split("\n")).catch(()=>{SUBS.linesP=null;return null}));
}
async function subLoad(code){
  if(SUBS.files.has(code))return SUBS.files.get(code);
  const m=await subManifest(),e=m.recs&&m.recs[code];if(!e){SUBS.files.set(code,null);return null}
  const f=e[0];
  const p=await fetch("at/"+f.slice(0,2)+"/"+f+".json?b="+encodeURIComponent(m.built||"")).then(r=>r.ok?r.json():null).then(j=>j&&j.p||null).catch(()=>undefined);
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
/* the text shown for a piece: the whole ayah when it fits the bar, otherwise the words recited in this stretch */
function subText(x){
  const [,,s,a,w0,w1]=x;
  if(s===0)return {text:a===0?SUB_ISTI:subLine(1,1),num:""};
  const line=subLine(s,a);if(!line)return null;
  const words=line.split(" ");
  if(line.length<=74)return {text:line,num:SUB_AR_DIG(a)};
  const part=words.slice(w0,w1+1).join(" ");
  return {text:(w0>0?"… ":"")+part+(w1<words.length-1?" …":""),num:w1>=words.length-1?SUB_AR_DIG(a):""};
}
/* the piece playing at time t (binary search on the start times) */
function subAt(p,t){
  let lo=0,hi=p.length-1,i=-1;
  while(lo<=hi){const m=(lo+hi)>>1;if(p[m][0]/100-SUB_LEAD<=t){i=m;lo=m+1}else hi=m-1}
  if(i<0)return null;
  const x=p[i],nx=p[i+1];
  const until=Math.min(x[1]/100+SUB_HOLD,nx?nx[0]/100-SUB_LEAD:Infinity);
  return t<until?x:null;
}
function subEls(){return {bar:$("#subBar"),a:$("#subA"),b:$("#subB")}}
function subRender(x){
  const {bar,a,b}=subEls();if(!bar)return;
  const key=x?x[2]+":"+x[3]+":"+x[4]+":"+x[5]:"";
  if(key===SUBS.key)return;
  SUBS.key=key;
  const tx=x&&subText(x);
  if(!tx){bar.classList.remove("on");document.body.classList.remove("subs-on");return}
  /* two layers: the new ayah fades in over the old one, so the bar never blinks empty between ayahs */
  const front=a.classList.contains("on")?a:b,back=front===a?b:a;
  back.querySelector(".subtx").textContent=tx.text;
  const n=back.querySelector(".subnum");n.textContent=tx.num||"";n.hidden=!tx.num;
  back.setAttribute("aria-label",x[2]?(SURAHS[x[2]-1][0]+" "+x[3]):"");
  front.classList.remove("on");back.classList.add("on");
  /* long text: the font shrinks so the ayah fits in two lines */
  back.classList.toggle("long",tx.text.length>48);back.classList.toggle("xlong",tx.text.length>74);
  bar.classList.add("on");document.body.classList.add("subs-on");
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
  SUBS.code=code;SUBS.p=null;subRender(null);
  if(!code)return;
  const [p]=await Promise.all([subLoad(code),subQuran()]);
  if(SUBS.code!==code)return;     // the track changed while loading
  if(p===null&&!SUBS.files.has(code))SUBS.code=null;   // could not load (offline): try again on the next play
  SUBS.p=p&&SUBS.lines?p:null;
  subLoop();
}
au.addEventListener("play",()=>{subTrack();subLoop()});
au.addEventListener("pause",subTick);
au.addEventListener("seeked",subTick);
au.addEventListener("loadedmetadata",subTrack);
au.addEventListener("emptied",()=>subRender(null));
document.addEventListener("click",e=>{if(e.target.closest('[data-tg="subs"]'))setTimeout(()=>{SUBS.code=undefined;subTrack()},0)});
