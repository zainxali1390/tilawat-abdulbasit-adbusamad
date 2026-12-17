/* Find a recitation opens as a small pop-up over the screen you are on: Gallery, Audio or Record.
   The search and its results show inside the pop-up. */
P.close='<path d="M6 6l12 12M18 6L6 18"/>';
document.body.insertAdjacentHTML("beforeend",`<div class="fpop" id="fPop" hidden><div class="fbox" role="dialog" aria-modal="true">
<button class="fx" id="fPopX" aria-label="Close">${ic("close")}</button>
<h3 data-i18n="fTitle"></h3><p data-i18n="fpSub"></p>
<div class="ft"><button data-fp="gal">${ic("upload")}<span data-i18n="fpGal"></span></button><button data-fp="aud">${ic("wave")}<span data-i18n="fpAud"></span></button><button data-fp="rec">${ic("mic")}<span data-i18n="fpRec"></span></button></div>
<label class="fo"><input type="checkbox" id="fPopV"><span data-i18n="fpVerse"></span></label></div></div>`);
const fPop=$("#fPop");
function fPopOpen(){$("#fPopV").checked=$("#fVerseOpt").checked;fPop.hidden=false;applyLang&&$$("#fPop [data-i18n]").forEach(e=>e.textContent=t(e.dataset.i18n))}
function fPopClose(){fPop.hidden=true}
/* the finder button opens the pop-up instead of the page */
document.addEventListener("click",e=>{const b=e.target.closest('[data-go="finder"]');if(!b||b.closest("#fPop"))return;e.preventDefault();e.stopImmediatePropagation();fPopOpen()},true);
fPop.addEventListener("click",e=>{if(e.target===fPop)fPopClose()});
$("#fPopX").addEventListener("click",fPopClose);
$("#fPopV").addEventListener("change",e=>{const o=$("#fVerseOpt");o.checked=e.target.checked;o.dispatchEvent(new Event("change"))});
/* everything happens inside the floating pop-up: the search progress and results show in it too */
const fBox=fPop.querySelector(".fbox"),fOut=document.createElement("div");fOut.id="fOut";
fOut.append($("#fStatus"),$(".fagain"),$("#fResults"));fBox.append(fOut);
function fBusy(on){fBox.classList.toggle("busy",on);if(!on){$("#fResults").innerHTML="";finderStatus()}}
fPop.addEventListener("click",e=>{const b=e.target.closest("[data-fp]");if(!b)return;const k=b.dataset.fp;
  if(k==="gal")$("#fFile").click();else if(k==="aud")$("#fFileA").click();
  else{fBusy(true);$("#fRec").click()}});
for(const id of ["#fFile","#fFileA"])$(id).addEventListener("change",e=>{if(e.target.files&&e.target.files[0]){fPop.hidden=false;fBusy(true)}},true);
$("#fAgain").addEventListener("click",()=>fBusy(false));
$("#fStop").addEventListener("click",()=>$("#fRec").click());
$("#fDeepStop").addEventListener("click",()=>{FINDER.deepStop=FINDER.run;$("#fDeepStop").hidden=true});
const _recLabelP=finderRecLabel;finderRecLabel=function(){_recLabelP();const r=!!finderRec;$("#fStop").hidden=!r;$("#fAgain").hidden=r};
/* closing while recording stops the recording */
const _fPopClose=fPopClose;fPopClose=function(){if(finderRec)$("#fRec").click();_fPopClose()};
/* opening the finder (shared clip, links) shows the pop-up; leaving for the player or Mushaf closes it */
const _goP=go;go=function(n,...a){if(n==="finder"){fPopOpen();if(!$("#fResults").innerHTML)fBusy(true);return}if(!fPop.hidden)_fPopClose();return _goP(n,...a)};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!fPop.hidden)fPopClose()});
Object.assign(I18N.en,{fpAgain:"Find another clip",fpStop:"Stop recording",fpSub:"Pick or record a clip to find its recording",fpGal:"Gallery",fpAud:"Audio",fpRec:"Record",fpVerse:"Also find the verses (77 MB once)"});
Object.assign(I18N.ar,{fpAgain:"ابحث عن مقطع آخر",fpStop:"إيقاف التسجيل",fpSub:"اختر مقطعًا أو سجّله لمعرفة تسجيله",fpGal:"المعرض",fpAud:"صوت",fpRec:"تسجيل",fpVerse:"تعرّف على الآيات أيضًا (77 ميغابايت مرة واحدة)"});
Object.assign(I18N.ur,{fpAgain:"ایک اور کلپ تلاش کریں",fpStop:"ریکارڈنگ روکیں",fpSub:"کلپ چنیں یا ریکارڈ کریں تاکہ اس کی ریکارڈنگ ملے",fpGal:"گیلری",fpAud:"آڈیو",fpRec:"ریکارڈ",fpVerse:"آیات بھی پہچانیں (77 MB ایک بار)"});
Object.assign(I18N.fr,{fpAgain:"Chercher un autre extrait",fpStop:"Arrêter l'enregistrement",fpSub:"Choisissez ou enregistrez un extrait pour trouver son enregistrement",fpGal:"Galerie",fpAud:"Audio",fpRec:"Enregistrer",fpVerse:"Trouver aussi les versets (77 Mo, une fois)"});
Object.assign(I18N.de,{fpAgain:"Anderen Ausschnitt suchen",fpStop:"Aufnahme stoppen",fpSub:"Wähle oder nimm einen Ausschnitt auf, um die Aufnahme zu finden",fpGal:"Galerie",fpAud:"Audio",fpRec:"Aufnehmen",fpVerse:"Auch die Verse finden (77 MB, einmalig)"});
Object.assign(I18N.tr,{fpAgain:"Başka bir klip bul",fpStop:"Kaydı durdur",fpSub:"Kaydını bulmak için bir klip seç veya kaydet",fpGal:"Galeri",fpAud:"Ses",fpRec:"Kaydet",fpVerse:"Ayetleri de bul (77 MB, bir kez)"});
/* "Stop searching" while the deeper edit searches run (js/finder.js) */
Object.assign(I18N.en,{fDeepStop:"Stop searching",fDeep:"No match yet",fDeepSub:"Still checking for edited versions (sped up, pitch changed, music added)…",fStoppedNote:"The search was stopped early, so a heavily edited clip may not have been found."});
Object.assign(I18N.ar,{fDeepStop:"إيقاف البحث",fDeep:"لا يوجد تطابق بعد",fDeepSub:"لا يزال البحث جاريًا عن نسخ معدّلة (مسرّعة، أو بطبقة صوت مغيّرة، أو مع موسيقى)…",fStoppedNote:"أُوقف البحث مبكرًا، فقد لا يُعثر على مقطع معدّل كثيرًا."});
Object.assign(I18N.ur,{fDeepStop:"تلاش روکیں",fDeep:"ابھی کوئی مماثلت نہیں",fDeepSub:"ترمیم شدہ ورژن (تیز، آواز بدلی ہوئی، موسیقی کے ساتھ) ابھی تلاش ہو رہے ہیں…",fStoppedNote:"تلاش جلد روک دی گئی، اس لیے بہت زیادہ ترمیم شدہ کلپ شاید نہ ملا ہو۔"});
Object.assign(I18N.fr,{fDeepStop:"Arrêter la recherche",fDeep:"Pas encore de correspondance",fDeepSub:"Recherche de versions modifiées en cours (accélérées, hauteur changée, musique ajoutée)…",fStoppedNote:"La recherche a été arrêtée tôt : un extrait très modifié peut ne pas avoir été trouvé."});
Object.assign(I18N.de,{fDeepStop:"Suche stoppen",fDeep:"Noch kein Treffer",fDeepSub:"Suche nach bearbeiteten Versionen läuft noch (schneller, Tonhöhe geändert, Musik hinzugefügt)…",fStoppedNote:"Die Suche wurde früh gestoppt, daher wurde ein stark bearbeiteter Ausschnitt eventuell nicht gefunden."});
Object.assign(I18N.tr,{fDeepStop:"Aramayı durdur",fDeep:"Henüz eşleşme yok",fDeepSub:"Düzenlenmiş sürümler hâlâ aranıyor (hızlandırılmış, perdesi değiştirilmiş, müzik eklenmiş)…",fStoppedNote:"Arama erken durduruldu; çok düzenlenmiş bir klip bulunamamış olabilir."});
