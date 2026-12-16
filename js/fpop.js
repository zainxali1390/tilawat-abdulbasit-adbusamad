/* Find a recitation opens as a small pop-up over the screen you are on: Gallery, Audio or Record.
   Once a clip is chosen (or recording starts) the pop-up closes and the results show on the finder page. */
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
fPop.addEventListener("click",e=>{const b=e.target.closest("[data-fp]");if(!b)return;const k=b.dataset.fp;
  if(k==="gal")$("#fFile").click();else if(k==="aud")$("#fFileA").click();
  else{fPopClose();go("finder");setTimeout(()=>$("#fRec").click(),50)}});
/* a chosen clip: close the pop-up and show the finder page, where the search runs */
for(const id of ["#fFile","#fFileA"])$(id).addEventListener("change",e=>{if(e.target.files&&e.target.files[0]){fPopClose();go("finder")}},true);
/* the finder page shows only the search and its results: the big choose/record card is replaced by the pop-up */
$("#fAgain").addEventListener("click",fPopOpen);
$("#fStop").addEventListener("click",()=>$("#fRec").click());
const _recLabelP=finderRecLabel;finderRecLabel=function(){_recLabelP();const r=!!finderRec;$("#fStop").hidden=!r;$("#fAgain").hidden=r};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!fPop.hidden)fPopClose()});
Object.assign(I18N.en,{fpAgain:"Find another clip",fpStop:"Stop recording",fpSub:"Pick or record a clip to find its recording",fpGal:"Gallery",fpAud:"Audio",fpRec:"Record",fpVerse:"Also find the verses (77 MB once)"});
Object.assign(I18N.ar,{fpAgain:"ابحث عن مقطع آخر",fpStop:"إيقاف التسجيل",fpSub:"اختر مقطعًا أو سجّله لمعرفة تسجيله",fpGal:"المعرض",fpAud:"صوت",fpRec:"تسجيل",fpVerse:"تعرّف على الآيات أيضًا (77 ميغابايت مرة واحدة)"});
Object.assign(I18N.ur,{fpAgain:"ایک اور کلپ تلاش کریں",fpStop:"ریکارڈنگ روکیں",fpSub:"کلپ چنیں یا ریکارڈ کریں تاکہ اس کی ریکارڈنگ ملے",fpGal:"گیلری",fpAud:"آڈیو",fpRec:"ریکارڈ",fpVerse:"آیات بھی پہچانیں (77 MB ایک بار)"});
Object.assign(I18N.fr,{fpAgain:"Chercher un autre extrait",fpStop:"Arrêter l'enregistrement",fpSub:"Choisissez ou enregistrez un extrait pour trouver son enregistrement",fpGal:"Galerie",fpAud:"Audio",fpRec:"Enregistrer",fpVerse:"Trouver aussi les versets (77 Mo, une fois)"});
Object.assign(I18N.de,{fpAgain:"Anderen Ausschnitt suchen",fpStop:"Aufnahme stoppen",fpSub:"Wähle oder nimm einen Ausschnitt auf, um die Aufnahme zu finden",fpGal:"Galerie",fpAud:"Audio",fpRec:"Aufnehmen",fpVerse:"Auch die Verse finden (77 MB, einmalig)"});
Object.assign(I18N.tr,{fpAgain:"Başka bir klip bul",fpStop:"Kaydı durdur",fpSub:"Kaydını bulmak için bir klip seç veya kaydet",fpGal:"Galeri",fpAud:"Ses",fpRec:"Kaydet",fpVerse:"Ayetleri de bul (77 MB, bir kez)"});
