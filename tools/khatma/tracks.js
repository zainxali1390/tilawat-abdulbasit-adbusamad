// Writes data/khatma-tracks.json: every track of every khatma that has its own audio, exactly as the app lists it
// (the app's own kTracks(), archive.org lists included). The recording indexes (fp/, mf/, mh/, vm/) take these
// tracks from this file (tools/fingerprint/build_index.py list_recs), so "Find a recitation" can recognise them;
// the finder reads it to show and play a found track inside its khatma.
//   node tools/khatma/tracks.js        (app served at :8765, e.g. node tools/engine/eval/serve.js 8765 .)
// Codes are k:<khatma id>:<place in the khatma>. Khatmas that are the surah sets (rec) or YouTube are not included:
// their audio is already in the index (s:…) or can't be fetched.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const OUT=path.join(__dirname,'..','..','data','khatma-tracks.json');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage();
 await p.goto('http://localhost:8765/');await p.waitForTimeout(800);
 const kh=await p.evaluate(async()=>{const o={};
  for(const K of KHATMAS){if(K.rec||K.yt||K.empty)continue;
   try{localStorage.removeItem('ia2:'+K.ia);localStorage.removeItem('ia2:'+K.ia2)}catch(e){}
   const L=await kTracks(K,true);   // the ones taken out too: places must not moveif(!L.length)throw new Error('empty list: '+K.id);
   const c=L[0];o[K.id]={pAr:c.pAr,pEn:c.pEn,sAr:c.sAr,sEn:c.sEn,t:L.map((x,i)=>[x.k,x.url,x.tAr,x.tEn,x.q==null?null:x.q])}}
  return o});
 await b.close();
 const seen=new Set();let n=0;
 for(const id in kh)for(const t of kh[id].t){if(seen.has(t[1]))throw new Error('same audio twice: '+t[1]);seen.add(t[1]);n++}
 fs.writeFileSync(OUT,JSON.stringify({v:1,built:new Date().toISOString().slice(0,10),n,kh})+'\n');
 console.log(n,'tracks in',Object.keys(kh).length,'khatmas →',path.relative(process.cwd(),OUT));
 for(const id in kh)console.log(' ',id,kh[id].t.length);
})();
