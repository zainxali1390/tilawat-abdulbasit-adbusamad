// Changing the background colour changes everything (Dec 2026): every screen is opened with each background colour, in the
// dark and the light theme, and every visible element's painted background (colour and gradient) is recorded. An element
// whose background is the same for every colour choice, while it is not gold, white, black, text-coloured or transparent,
// is reported: it ignores the user's choice.
//   node tools/ui/test_theme_colours.js            the app served at http://localhost:8765/
const {chromium}=require('playwright');
const SCREENS=['home','surahs','collections','khatam','favourites','more','appearance','finder','about','prefs','audio','mushaf','player','language','translation'];
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(/archive\.org|mp3quran|githubusercontent|youtube/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.waitForTimeout(500);
 const bgcs=await p.evaluate(()=>BGS.map(x=>x[0]));let fails=0;
 for(const theme of ['dark','light']){
  const seen={};   // key (screen + element path) -> Set of backgrounds
  for(const c of bgcs){
   await p.evaluate(([c,th])=>{S.lang='en';S.bgc=c;S.theme=th;save();applyTheme()},[c,theme]);
   for(const id of SCREENS){
    await p.evaluate(id=>{try{go(id)}catch(e){show(id)}},id);await p.waitForTimeout(800);
    const got=await p.evaluate(id=>{
     const root=document.getElementById(id),out={};if(!root)return out;
     const path=el=>{const a=[];for(let e=el;e&&e!==root;e=e.parentElement){let i=0,s=e;while((s=s.previousElementSibling))i++;a.push(e.tagName+(e.id?'#'+e.id:'')+':'+i)}return a.reverse().join('>')};
     const els=[root,...root.querySelectorAll('*'),...document.querySelectorAll('.nav.on,.nav.on *')];
     for(const el of els){const r=el.getBoundingClientRect();if(r.width<8||r.height<8||r.bottom<0||r.top>900)continue;
      const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0)continue;
      const bg=cs.backgroundColor,img=cs.backgroundImage;if((bg==='rgba(0, 0, 0, 0)'||bg==='transparent')&&img==='none')continue;
      out[path(el)]={bg,img,cls:(el.className&&el.className.baseVal===undefined?el.className:'')+'',tag:el.tagName}}
     return out},id);
    for(const [k,v] of Object.entries(got)){const key=id+' '+k;(seen[key]=seen[key]||{v,set:new Set(),n:0});seen[key].set.add(v.bg+'|'+v.img);seen[key].n++}
   }
  }
  // neutral backgrounds that are meant to stay: gold accents, white/black, the gold-tinted chips and the colour swatches
  const neutral=s=>{const m=[...(s.match(/rgba?\([^)]*\)/g)||[]).map(x=>x.replace(/rgba?\(|\)/g,'').split(',').map(Number)),
      ...(s.match(/color\(srgb [^)]*\)/g)||[]).map(x=>x.replace(/color\(srgb |\)/g,'').split(/[ /]+/).filter(Boolean).map((v,i)=>i<3?+v*255:+v))];
    return m.every(([r,g,bb,a=1])=>{const gold=r>g&&g>bb&&r>bb+50&&(r>110||a<0.3);const grey=Math.abs(r-g)<6&&Math.abs(g-bb)<6&&(r>235||r<12);return a<0.03||gold||grey})};
  const bad=Object.entries(seen).filter(([k,x])=>x.n===bgcs.length&&x.set.size===1&&!neutral([...x.set][0])&&!/data-bgc|swatch|#swatches/.test(k));
  const byCls={};for(const [k,x] of bad){const c=k.split(' ')[0]+' .'+(x.v.cls||x.v.tag).trim().split(/\s+/).join('.');byCls[c]=(byCls[c]||0)+1}
  const per={};for(const k of Object.keys(seen))per[k.split(' ')[0]]=(per[k.split(' ')[0]]||0)+1;
  const parch=Object.keys(seen).some(k=>k.startsWith('translation ')&&seen[k].v.cls.includes('parch'));
  console.log(`${parch?'PASS':'FAIL'} ${theme}: the translation page's parchment is checked; elements per screen: ${JSON.stringify(per)}`);if(!parch)fails++;
  console.log(`${bad.length?'FAIL':'PASS'} ${theme}: ${Object.keys(seen).length} painted elements checked over ${bgcs.length} colours; ignoring the colour choice: ${bad.length}`);
  for(const [c,n] of Object.entries(byCls).slice(0,40))console.log('   ',c,n>1?'×'+n:'',[...bad.find(([k,x])=>(k.split(' ')[0]+' .'+(x.v.cls||x.v.tag).trim().split(/\s+/).join('.'))===c)[1].set][0].slice(0,120));
  if(bad.length)fails++;
 }
 console.log(errs.length?'FAIL page errors: '+errs.slice(0,3).join(' | '):'PASS no page errors');
 await b.close();process.exit(fails||errs.length?1:0);
})();
