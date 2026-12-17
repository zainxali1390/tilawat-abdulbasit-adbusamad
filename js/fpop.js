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
/* "not in the app yet" wording when nothing matches (js/finder.js) */
Object.assign(I18N.en,{fNotIn:"This recording may not be in the app yet",fNotInTx:"The verses were recognised, but none of the app's {n} recordings matches the sound of your clip. It may be a recording the app doesn't have yet, or your clip may be too noisy or heavily edited.",fNoneIn:"None of the app's {n} recordings matches this clip. The recording may not be in the app yet, or the clip may be too short or noisy: try 15–30 seconds of clear recitation."});
Object.assign(I18N.ar,{fNotIn:"قد لا يكون هذا التسجيل في التطبيق بعد",fNotInTx:"عُرفت الآيات، لكن لم يطابق أيٌّ من تسجيلات التطبيق ({n}) صوتَ مقطعك. قد يكون تسجيلًا ليس في التطبيق بعد، أو قد يكون مقطعك كثير الضجيج أو معدّلًا كثيرًا.",fNoneIn:"لم يطابق أيٌّ من تسجيلات التطبيق ({n}) هذا المقطع. قد لا يكون التسجيل في التطبيق بعد، أو قد يكون المقطع قصيرًا أو كثير الضجيج: جرّب ١٥–٣٠ ثانية من تلاوة واضحة."});
Object.assign(I18N.ur,{fNotIn:"ہو سکتا ہے یہ ریکارڈنگ ابھی ایپ میں نہ ہو",fNotInTx:"آیات پہچان لی گئیں، لیکن ایپ کی {n} ریکارڈنگز میں سے کوئی آپ کی کلپ کی آواز سے نہیں ملی۔ ہو سکتا ہے یہ ریکارڈنگ ابھی ایپ میں نہ ہو، یا آپ کی کلپ میں شور یا بہت زیادہ ترمیم ہو۔",fNoneIn:"ایپ کی {n} ریکارڈنگز میں سے کوئی اس کلپ سے نہیں ملی۔ ہو سکتا ہے ریکارڈنگ ابھی ایپ میں نہ ہو، یا کلپ چھوٹی یا شور والی ہو: صاف تلاوت کے ۱۵–۳۰ سیکنڈ آزمائیں۔"});
Object.assign(I18N.fr,{fNotIn:"Cet enregistrement n'est peut-être pas encore dans l'application",fNotInTx:"Les versets ont été reconnus, mais aucun des {n} enregistrements de l'application ne correspond au son de votre extrait. Il s'agit peut-être d'un enregistrement que l'application n'a pas encore, ou votre extrait est trop bruyant ou très modifié.",fNoneIn:"Aucun des {n} enregistrements de l'application ne correspond à cet extrait. L'enregistrement n'est peut-être pas encore dans l'application, ou l'extrait est trop court ou bruyant : essayez 15 à 30 secondes de récitation claire."});
Object.assign(I18N.de,{fNotIn:"Diese Aufnahme ist vielleicht noch nicht in der App",fNotInTx:"Die Verse wurden erkannt, aber keine der {n} Aufnahmen der App passt zum Klang deines Ausschnitts. Vielleicht hat die App diese Aufnahme noch nicht, oder dein Ausschnitt ist zu verrauscht oder stark bearbeitet.",fNoneIn:"Keine der {n} Aufnahmen der App passt zu diesem Ausschnitt. Die Aufnahme ist vielleicht noch nicht in der App, oder der Ausschnitt ist zu kurz oder verrauscht: versuche 15–30 Sekunden klarer Rezitation."});
Object.assign(I18N.tr,{fNotIn:"Bu kayıt henüz uygulamada olmayabilir",fNotInTx:"Ayetler tanındı, ancak uygulamadaki {n} kaydın hiçbiri klibinizin sesiyle eşleşmedi. Uygulamada henüz olmayan bir kayıt olabilir ya da klibiniz çok gürültülü veya çok düzenlenmiş olabilir.",fNoneIn:"Uygulamadaki {n} kaydın hiçbiri bu klible eşleşmedi. Kayıt henüz uygulamada olmayabilir ya da klip çok kısa veya gürültülü olabilir: 15–30 saniyelik net bir kıraat deneyin."});
