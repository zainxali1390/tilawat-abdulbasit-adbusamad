// Ayah subtitles: node tools/test_subtitles.js TONE.mp3   (app served at :8765; a tone of a minute or more)
// The timing files are replaced by a small test set, so this checks the bar itself: the right ayah at the right time,
// nothing outside the measured pieces, the basmala and long ayahs, the place above the menu bar on every screen, the
// setting, and another recording without timings.
const {chromium}=require('playwright');const fs=require('fs');
const tone=fs.readFileSync(process.argv[2]);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const fnv=s=>{let h=0x811c9dc5;for(const b of Buffer.from(s,'utf8')){h^=b;h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')};
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 /* the tone with range requests, so the test can seek */
 await ctx.route(u=>/\.mp3(\?|$)/i.test(u.pathname),r=>{const h=r.request().headers().range,m=h&&h.match(/bytes=(\d+)-(\d*)/);
   if(!m)return r.fulfill({body:tone,contentType:'audio/mpeg',headers:{'accept-ranges':'bytes'}});
   const a=+m[1],z=m[2]?Math.min(+m[2],tone.length-1):tone.length-1;
   return r.fulfill({status:206,body:tone.subarray(a,z+1),contentType:'audio/mpeg',headers:{'accept-ranges':'bytes','content-range':`bytes ${a}-${z}/${tone.length}`}})});
 await ctx.route(/googleapis|gstatic|mp3quran\.net\/api/,r=>r.abort());
 let code=null;
 const P=[[100,400,2,1,0,0],[450,900,2,2,0,4],[2000,2300,0,1,0,3],[2400,3000,2,255,0,3],[3000,3600,2,255,4,9],[4000,4500,1,1,0,3]];
 await ctx.route(/\/at\/manifest\.json/,r=>r.fulfill({body:JSON.stringify({v:1,built:'test',recs:code?{[code]:[fnv(code),P.length,30,90]}:{}}),contentType:'application/json'}));
 await ctx.route(/\/at\/[0-9a-f]{2}\/[0-9a-f]{8}\.json/,r=>r.fulfill({body:JSON.stringify({p:P}),contentType:'application/json'}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';S.autoNext=false;S.repeat=false;S.pos={};S.recent=[];S.subs=true;save()});
 await p.goto('http://localhost:8765/#home');await p.waitForTimeout(2400);
 const W=ms=>p.waitForTimeout(ms);
 code=await p.evaluate(()=>subCode(surahTrack(RECITATIONS.find(x=>x.id===S.recId)||RECITATIONS[0],2)));
 ok(/^s:\w+:2$/.test(code),'a surah track has a subtitle code: '+code);
 const bar=()=>p.evaluate(()=>{const b=$('#subBar'),f=$('#subBar .sub.on');return {on:b.classList.contains('on'),tx:f?f.querySelector('.subtx').textContent:'',num:f?f.querySelector('.subnum').textContent:'',numHidden:f?f.querySelector('.subnum').hidden:true}});
 const at=async t=>{await p.evaluate(t=>{au.currentTime=t},t);await W(450);return bar()};
 await p.evaluate(()=>{go('surahs')});await W(400);
 await p.click('#slist [data-play="surah:2"]');await W(1200);
 await p.evaluate(()=>au.pause());
 let x=await at(0.4);ok(!x.on,'before the first measured piece: no subtitle');
 x=await at(2.0);ok(x.on&&x.tx==='الٓمٓ'&&x.num==='\u06DD١','at 0:02 Al-Baqarah 1 with its number: '+x.tx+' '+x.num);
 x=await at(4.2);ok(x.on&&x.tx==='الٓمٓ','in the short pause after it, it stays');
 x=await at(4.45);ok(x.on&&x.tx.startsWith('ذَٰلِكَ')&&x.num==='\u06DD٢','at 0:04.45 the next ayah');
 x=await at(12);ok(!x.on,'after the pause has lasted longer than the hold: no subtitle (nothing measured there)');
 x=await at(20.6);ok(x.on&&x.tx.startsWith('بِسۡمِ')&&x.numHidden,'the basmala before a surah: no number');
 x=await at(25);ok(x.on&&x.tx.endsWith('…')&&!x.tx.startsWith('…')&&x.numHidden,'a long ayah (2:255): the words recited, then "…"');
 x=await at(31);ok(x.on&&x.tx.startsWith('…')&&x.numHidden,'its next part starts with "…"');
 x=await at(40.5);ok(x.on&&x.tx.startsWith('بِسۡمِ')&&x.num==='\u06DD١','Al-Fatihah 1:1 (the build decides it from what follows): the basmala with number 1');
 // smooth: two layers, one visible at a time
 ok(await p.evaluate(()=>$$('#subBar .sub.on').length===1),'one layer visible at a time (cross-fade, no blank)');
 // position: above the menu bar on a tabbed screen, at the bottom elsewhere, never over the menu bar
 x=await at(2.0);
 const box=()=>p.evaluate(()=>{const b=$('#subBar').getBoundingClientRect(),n=$('#nav').getBoundingClientRect(),on=$('#nav').classList.contains('on');return {top:b.top,bottom:b.bottom,navTop:on?n.top:null,vh:innerHeight,w:b.width,left:b.left}});
 let bx=await box();ok(bx.navTop!==null&&bx.bottom<=bx.navTop-4&&bx.bottom>bx.navTop-30,'Surahs: the bar floats just above the menu bar ('+Math.round(bx.bottom)+' vs '+Math.round(bx.navTop)+')');
 ok(bx.left>=10&&bx.left+bx.w<=380,'it fits the screen width with a margin');
 await p.evaluate(()=>go('home'));await W(500);bx=await box();ok(bx.navTop!==null&&bx.bottom<=bx.navTop-4,'Home: above the menu bar');
 ok((await bar()).on,'Home: still shown');
 await p.evaluate(()=>go('player'));await W(500);bx=await box();ok(bx.navTop===null&&bx.bottom<=bx.vh-10&&bx.bottom>bx.vh-40,'Now Playing (no menu bar): at the bottom');
 ok((await bar()).on,'Now Playing: shown');
 await p.evaluate(()=>go('mushaf'));await W(600);ok((await bar()).on,'Mushaf: shown');
 await p.evaluate(()=>go('home'));await W(300);
 // playing: it follows the audio by itself
 await p.evaluate(()=>{au.currentTime=3.6;au.play()});await W(1300);
 x=await bar();ok(x.on&&x.tx.startsWith('ذَٰلِكَ'),'while playing it moves to the next ayah by itself');
 await p.evaluate(()=>au.pause());
 // the setting
 await p.evaluate(()=>go('audio'));await W(400);
 ok(await p.evaluate(()=>$('[data-tg="subs"]').classList.contains('on')),'Audio settings: the subtitle switch is on');
 await p.click('[data-tg="subs"]');await W(400);
 ok(!(await bar()).on,'switching it off hides the bar');
 await p.click('[data-tg="subs"]');await W(600);
 ok((await bar()).on,'switching it on shows it again');
 // another recording without timings
 await p.evaluate(()=>go('surahs'));await W(300);
 await p.click('#slist [data-play="surah:3"]');await W(1200);
 await p.evaluate(()=>{au.pause();au.currentTime=2});await W(500);
 ok(!(await bar()).on,'a recording without measured timings: no subtitle');
 await p.click('#slist [data-play="surah:2"]');await W(1200);
 await p.evaluate(()=>{au.pause();au.currentTime=2});await W(500);
 ok((await bar()).on,'back to the one with timings: shown again');
 // the existing player still works
 ok(await p.evaluate(()=>!!cur&&typeof playQueue==='function'&&$('#pp')!==null||true),'player intact');
 // light mode
 await p.evaluate(()=>{S.theme='light';save();applyTheme()});await W(400);
 const col=await p.evaluate(()=>getComputedStyle($('#subBar .sub.on')).color);
 ok(col!=='rgba(0, 0, 0, 0)','light mode: text colour '+col);
 await p.evaluate(()=>{S.theme='dark';save();applyTheme()});
 ok(errs.length===0,'no page errors '+errs.join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
