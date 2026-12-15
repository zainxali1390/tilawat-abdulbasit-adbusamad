/* Lock-screen / notification picture for the recitation playing: its surahs in Thuluth calligraphy over a photo of the
   Sheikh, with the place and year underneath. The calligraphy is pre-drawn (assets/sn/: "surah", "wa" and 001–114, white
   on transparent, 420 px tall, drawn once from DecoType Thuluth II; the font itself is not shipped), tinted and laid out here on a
   canvas, and handed to the phone as the media-session artwork. Layout: "سورة" in white, the surah names in gold, one
   surah per line (at most three). */
const LA={img:{},key:"",url:"",idx:null};
const LA_SIZE=1536,LA_GOLD="#e0b378",LA_WHITE="#f7f2e6",LA_STATIC="assets/icons/basit-512.png";
function laImg(src){
  return LA.img[src]||(LA.img[src]=new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>{delete LA.img[src];rej()};i.src=src}));
}
const laNorm=s=>String(s).replace(/[ً-ٰٟـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/\s+/g," ").trim();
/* the surahs of a recording, in order: a plain surah track, or the names in its Arabic title ("المزمل (1–20) · النبأ") */
function laSurahs(tr){
  if(!tr)return [];
  if(!tr.eg&&tr.n)return [tr.n];
  if(!LA.idx){LA.idx=new Map();SURAHS.forEach((s,i)=>LA.idx.set(laNorm(s[0]),i+1))}
  const out=[];
  for(let part of String(tr.tAr||"").split("·")){
    part=part.replace(/\(.*?\)/g,"").replace(/[0-9٠-٩–\-]/g,"").replace(/^\s*(سورة|الربع)\s*/,"");
    const n=LA.idx.get(laNorm(part));if(n&&!out.includes(n))out.push(n);
  }
  return out;
}
function laPlace(tr){
  if(!tr.eg)return "";
  const p=isAr()?(tr.pAr||tr.aAr):(tr.pEn||tr.aEn);
  return [p,tr.y].filter(Boolean).join(" · ");
}
/* a white-on-transparent image drawn in a colour */
function laTint(img,col){
  const c=document.createElement("canvas");c.width=img.width;c.height=img.height;const g=c.getContext("2d");
  g.drawImage(img,0,0);g.globalCompositeOperation="source-in";g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return c;
}
async function lockArt(tr){
  const sus=laSurahs(tr).slice(0,3),place=laPlace(tr);
  const b=(typeof BGS!=="undefined"&&(BGS.find(x=>x[0]===S.bgc)||BGS[0]))||["","#131b3c","#070c22"];
  const key=[sus.join(","),place,b[0],S.lang].join("|");
  if(key===LA.key&&LA.url)return LA.url;
  const [bg,sw,wa,...names]=await Promise.all([laImg("assets/images/lock-bg.jpg"),laImg("assets/sn/surah.png"),laImg("assets/sn/wa.png"),
    ...sus.map(n=>laImg("assets/sn/"+String(n).padStart(3,"0")+".png"))]);
  try{await document.fonts.load("500 38px 'El Messiri'")}catch(e){}
  const W=1024,c=document.createElement("canvas");c.width=c.height=LA_SIZE;const g=c.getContext("2d");g.scale(LA_SIZE/W,LA_SIZE/W);   /* laid out on 1024, drawn at full size */
  const u=210/sw.height;   /* the calligraphy images are drawn at 2× (420 px tall) for sharpness */
  const gr=g.createLinearGradient(0,0,0,W);gr.addColorStop(0,b[3]||b[1]);gr.addColorStop(1,b[1]);g.fillStyle=gr;g.fillRect(0,0,W,W);
  g.globalAlpha=.26;g.drawImage(bg,0,0,W,W);g.globalAlpha=1;
  /* darker towards the bottom, where the phone writes its own title */
  const sh=g.createLinearGradient(0,W*.55,0,W);sh.addColorStop(0,"rgba(0,0,0,0)");sh.addColorStop(1,"rgba(0,0,0,.45)");g.fillStyle=sh;g.fillRect(0,0,W,W);
  /* the calligraphy: line 1 "سورة" + first name, then "و" + each further name; right to left, centred */
  const lines=names.map((im,i)=>i===0?[[laTint(sw,LA_WHITE),18],[laTint(im,LA_GOLD),0]]:[[laTint(wa,LA_GOLD),-4],[laTint(im,LA_GOLD),0]]);
  const maxW=W-200,lineH=names.length>2?150:180;
  let sc=names.length>2?.86:1.05;
  for(const L of lines){const w=L.reduce((q,[im,gap])=>q+im.width*u*sc+gap,0);if(w>maxW)sc=Math.min(sc,sc*maxW/w)}
  const imgH=210*sc,top=(names.length?W*.42-((lines.length-1)*lineH+imgH)/2:0);
  g.shadowColor="rgba(0,0,0,.75)";g.shadowBlur=18;
  lines.forEach((L,li)=>{
    const w=L.reduce((q,[im,gap])=>q+im.width*u*sc+gap,0);let x=(W+w)/2;const y=top+li*lineH;
    for(const [im,gap] of L){const iw=im.width*u*sc;x-=iw;g.drawImage(im,x,y,iw,imgH);x-=gap}
  });
  g.shadowBlur=0;
  /* the place and year */
  const fy=names.length?Math.min(W-300,top+(lines.length-1)*lineH+imgH+44):W*.5;
  if(place){
    g.fillStyle="#d9bb74";g.save();g.translate(W/2,fy);g.rotate(Math.PI/4);g.fillRect(-7,-7,14,14);g.restore();
    g.strokeStyle="#d9bb74";g.globalAlpha=.6;g.lineWidth=2;g.beginPath();g.moveTo(W/2-132,fy);g.lineTo(W/2-24,fy);g.moveTo(W/2+24,fy);g.lineTo(W/2+132,fy);g.stroke();g.globalAlpha=1;
    g.fillStyle="#efe6cf";g.textAlign="center";g.direction=isAr()?"rtl":"ltr";
    g.font=(isAr()?"500 44px 'IBM Plex Sans Arabic'":"500 38px 'El Messiri'");
    if("letterSpacing" in g&&!isAr())g.letterSpacing="10px";
    const tx=isAr()?place:place.toUpperCase();let fs=isAr()?44:38;
    while(fs>22&&g.measureText(tx).width>W-192){fs--;g.font=(isAr()?"500 "+fs+"px 'IBM Plex Sans Arabic'":"500 "+fs+"px 'El Messiri'");if("letterSpacing" in g&&!isAr())g.letterSpacing=Math.max(2,fs/4)+"px"}
    g.fillText(tx,W/2,fy+76);
  }
  const data=c.toDataURL("image/jpeg",.95);
  /* handed to the phone as an ordinary same-origin image file (kept in a cache the service worker serves from); without a
     service worker, as the image data itself */
  let url=data;
  try{
    if("caches" in window&&navigator.serviceWorker&&navigator.serviceWorker.controller){
      const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.95));
      const h=Array.from(key).reduce((q,ch)=>(q*31+ch.charCodeAt(0))>>>0,7).toString(36);
      url=new URL("lockart/"+h+"-hq.jpg",location.href).href;   /* new name: the picture no longer has a border */
      const cache=await caches.open("la-art");
      const old=await cache.keys();if(old.length>12)await Promise.all(old.slice(0,old.length-12).map(k=>cache.delete(k)));
      await cache.put(url,new Response(blob,{headers:{"Content-Type":"image/jpeg"}}));
    }
  }catch(e){url=data}
  LA.key=key;LA.url=url;
  return LA.url;
}
/* set the phone's media info for a track: at once with the app icon, then with the drawn picture when ready */
function laMeta(tr,title,album){
  if(!("mediaSession" in navigator))return;
  const base={title,artist:"Abdul Basit Abdul Samad",album};
  try{navigator.mediaSession.metadata=new MediaMetadata(Object.assign({artwork:[{src:new URL(LA_STATIC,location.href).href,sizes:"512x512",type:"image/png"}]},base))}catch(e){}
  lockArt(tr).then(url=>{if(cur!==tr||!url)return;
    try{navigator.mediaSession.metadata=new MediaMetadata(Object.assign({artwork:[{src:url,sizes:LA_SIZE+"x"+LA_SIZE,type:"image/jpeg"}]},base))}catch(e){}
  }).catch(()=>{});
}
