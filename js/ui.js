/* Theme, language and the surah list */
/* theme */
function mixHex(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return "#"+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0")).join("")}
/* light theme text colour: a deep shade of the chosen background colour (same hue) */
function deepOf(hex){let[r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
  if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}
  const s=d?Math.min(.5,d/(1-Math.abs(mx+mn-1))):0,l=.27,c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const[a,b2,e]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return "#"+[a,b2,e].map(v=>Math.round((v+m)*255).toString(16).padStart(2,"0")).join("")}
/* a pale shade (82% light) of a colour's hue; greys stay grey */
function paleOf(hex){
  const [R,G,B]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),mx=Math.max(R,G,B),mn=Math.min(R,G,B),d=mx-mn,L=(mx+mn)/2;
  const sat=d?d/(1-Math.abs(2*L-1)):0;let h=0;
  if(d){h=mx===R?((G-B)/d)%6:mx===G?(B-R)/d+2:(R-G)/d+4;h=Math.round(h*60+360)%360}
  const S=sat<.12?Math.round(sat*100):62;
  return {c:`hsl(${h} ${S}% 82%)`,c2:`hsl(${h} ${S}% 90%)`,l:`hsl(${h} ${S}% 82% / .24)`,l2:`hsl(${h} ${S}% 82% / .12)`};
}
function applyTheme(){
  const sysLight=window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches;
  const light=S.theme==="light"||(S.theme==="system"&&sysLight);
  document.body.classList.toggle("light",light);
  const b=BGS.find(x=>x[0]===S.bgc)||BGS[0], o=light?5:1;
  const r=document.body.style;
  /* light theme: cards are a lighter tint of the chosen colour (not near-white), so the page and cards stay one colour family */
  const vals=light?[b[5],b[6],mixHex(b[5],"#ffffff",.42),mixHex(b[5],"#ffffff",.26)]:b.slice(1,5);
  ["--bg","--bg2","--card","--card2"].forEach((k,i)=>r.setProperty(k,vals[i]));
  /* opening screen follows the theme too (light or dark); clear values older versions set on it */
  const sp=$("#splash").style;["--bg","--bg2","--card","--card2","--gold","--gold2","--text","--muted","--line","--line2"].forEach(k=>sp.removeProperty(k));
  /* light theme: a soft deep bronze for gold text and icons (readable on pale backgrounds), a brighter gold for gradients */
  /* dark theme: the opposite of light — a pale shade of the chosen colour for text, icons and borders
     (the main play button stays gold in both) */
  const pale=paleOf(deepOf(b[6]));
  r.setProperty("--gold",light?deepOf(b[6]):pale.c);r.setProperty("--gold-ic",light?deepOf(b[6]):pale.c);r.setProperty("--gold2",light?"#cdb373":pale.c2);
  if(light){r.removeProperty("--line");r.removeProperty("--line2")}else{r.setProperty("--line",pale.l);r.setProperty("--line2",pale.l2)}
  $('meta[name="theme-color"]').content=b[o];
  $$("#themeChips .chip").forEach(c=>c.classList.toggle("on",c.dataset.theme===S.theme));
  renderSwatches();
  $("#curTheme").textContent="("+t(S.theme)+")";
}
try{matchMedia("(prefers-color-scheme: light)").addEventListener("change",()=>S.theme==="system"&&applyTheme())}catch(e){}

/* language */
function applyLang(){
  const l=S.lang||"en";
  document.documentElement.lang=l;document.documentElement.dir=(l==="ar"||l==="ur")?"rtl":"ltr";
  document.body.classList.toggle("lang-ar",l==="ar"||l==="ur");document.body.classList.toggle("lang-ur",l==="ur");
  $$("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
  $$("[data-i18n-ph]").forEach(el=>el.placeholder=t(el.dataset.i18nPh));
  $("#curLang").textContent=(LANGS.find(x=>x[0]===l)||LANGS[0])[1];
  applyTheme();renderAll();
}
let pickLang=null;
function renderLangs(){
  const selL=pickLang||S.lang||"en";
  $("#langs").innerHTML=LANGS.map(([c,n,f])=>`<button class="lang${c===selL?" pick":""}" data-lang="${c}"><span class="flag">${f}</span><span class="n">${n}</span><span class="ck">${ic("check")}</span></button>`).join("");
}
$("#langs").addEventListener("click",e=>{const b=e.target.closest("[data-lang]");if(!b)return;pickLang=b.dataset.lang;renderLangs()});
$("#langGo").addEventListener("click",()=>{
  const first=!S.lang;S.lang=pickLang||S.lang||"en";pickLang=null;save();applyLang();
  if(first){navDepth=0;go("home",true)}else back();
});

/* rendering */
function surahRow(i){
  const [a,e,v]=SURAHS[i];
  return `<div class="s"><span class="num">${i+1}.</span><div class="nm"><div class="a">${a}</div><div class="e">${e}</div><small>${v} ${t("verses")}</small></div><button class="playc" data-play="surah:${i+1}" aria-label="Play ${e}">${ic("play")}</button></div>`;
}
function renderSurahs(){
  const q=norm($("#sq").value||"");
  const idx=SURAHS.map((s,i)=>i).filter(i=>!q||String(i+1)===q||norm(SURAHS[i][0]).includes(q)||norm(SURAHS[i][1]).includes(q));
  $("#slist").innerHTML=idx.length?idx.map(surahRow).join(""):`<div class="empty">${t("noResults")}</div>`;
}
$("#sq").addEventListener("input",renderSurahs);

/* ---- tap sounds ----
   A soft click on each tap (Settings → Audio → Tap Sounds). A web app can't read the phone's sound settings, so
   the click is made with Web Audio, which an iPhone mutes in silent mode (and Android plays at the media volume).
   It is made in code (no file), started only after the first tap, and the audio is put to sleep again when idle.
   No click while a recitation is playing. */
const TAP=(()=>{
  let ctx=null,idle=0;
  const SEL='button,a[href],[data-go],[data-play],[data-act],[data-tab],[data-back],[role=button],label,select,input[type=checkbox],input[type=radio],.row:has(>[data-play]),.row:has(>[data-kplay]),.s:has(>[data-play]),.plrow';
  /* silent while a recitation is playing (the app's player, or a YouTube khatma) */
  function reciting(){
    try{if(typeof au!=="undefined"&&!au.paused&&!au.ended)return true}catch(e){}
    try{if(typeof ytP!=="undefined"&&ytP&&ytP.getPlayerState&&ytP.getPlayerState()===1)return true}catch(e){}
    return false;
  }
  function click(){
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    try{
      if(!ctx)ctx=new AC();
      if(ctx.state==="suspended")ctx.resume();
      const t=ctx.currentTime+0.005,o=ctx.createOscillator(),g=ctx.createGain();
      o.type="sine";o.frequency.setValueAtTime(1500,t);o.frequency.exponentialRampToValueAtTime(700,t+0.03);
      g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.12,t+0.003);g.gain.exponentialRampToValueAtTime(0.0001,t+0.045);
      o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+0.05);
      clearTimeout(idle);idle=setTimeout(()=>{try{ctx.suspend()}catch(e){}},1500);
      TAP.n++;
    }catch(e){}
  }
  /* after the tap's own handler, so turning the switch on clicks and turning it off doesn't */
  document.addEventListener("click",e=>{
    const el=e.target&&e.target.closest&&e.target.closest(SEL);
    if(!el||el.disabled||el.matches("input[type=range]"))return;
    /* "playing?" is taken at the moment of the tap: the tap that starts a recitation still clicks, the one that pauses it doesn't */
    const quiet=reciting();
    setTimeout(()=>{if(S.tapSnd&&!quiet)click()},0);
  },true);
  return {n:0,click};
})();
