/* Theme, language and the surah list */
/* theme */
function applyTheme(){
  const sysLight=window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches;
  const light=S.theme==="light"||(S.theme==="system"&&sysLight);
  document.body.classList.toggle("light",light);
  const b=BGS.find(x=>x[0]===S.bgc)||BGS[0], o=light?5:1;
  const r=document.body.style;
  ["--bg","--bg2","--card","--card2"].forEach((k,i)=>r.setProperty(k,b[o+i]));
  const sp=$("#splash").style; /* opening screen always uses the dark version, like the design */
  ["--bg","--bg2","--card","--card2"].forEach((k,i)=>sp.setProperty(k,b[1+i]));
  sp.setProperty("--gold","#cdb280");sp.setProperty("--gold2","#e6d3a8");sp.setProperty("--text","#ece7dd");sp.setProperty("--muted","#a8a294");sp.setProperty("--line","rgba(205,178,128,.24)");sp.setProperty("--line2","rgba(205,178,128,.12)");
  /* light theme: a soft deep bronze for gold text and icons (readable on pale backgrounds), a brighter gold for gradients */
  r.setProperty("--gold",light?"#7d5f2c":"#cdb280");r.setProperty("--gold2",light?"#b8975e":"#e6d3a8");
  $('meta[name="theme-color"]').content=b[o];
  $$("#themeChips .chip").forEach(c=>c.classList.toggle("on",c.dataset.theme===S.theme));
  renderSwatches();
  $("#curTheme").textContent="("+t(S.theme)+")";
}
try{matchMedia("(prefers-color-scheme: light)").addEventListener("change",()=>S.theme==="system"&&applyTheme())}catch(e){}

/* language */
function applyLang(){
  const l=S.lang||"en";
  document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr";
  document.body.classList.toggle("lang-ar",l==="ar");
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
  const SEL='button,a[href],[data-go],[data-play],[data-act],[data-tab],[data-back],[role=button],label,select,input[type=checkbox],input[type=radio]';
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
