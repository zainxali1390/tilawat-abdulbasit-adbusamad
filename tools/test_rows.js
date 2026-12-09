// List rows: node tools/test_rows.js TONE.mp3   (app served at :8765; use a tone of a minute or more)
// A row's play button plays right there (the screen stays), shows pause while it plays, and pauses/resumes the
// recitation already loaded. Tapping the rest of the row opens it in Now Playing (without restarting it if it is
// the one loaded). Checked on Surahs, a library place, Recently played, a playlist and a khatma.
const {chromium}=require('playwright');const fs=require('fs');
const tone=fs.readFileSync(process.argv[2]);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(u=>/\.mp3(\?|$)/i.test(u.pathname),r=>r.fulfill({body:tone,contentType:'audio/mpeg'}));
 await ctx.route(/googleapis|gstatic|mp3quran\.net\/api/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';S.autoNext=false;S.repeat=false;S.pls=[];S.pos={};S.recent=[];save()});
 await p.goto('http://localhost:8765/#home');await p.waitForTimeout(2600);
 const W=ms=>p.waitForTimeout(ms);
 const st=()=>p.evaluate(()=>({hash:location.hash,cur:cur&&cur.k,paused:au.paused,t:au.currentTime,src:au.src}));
 const ico=sel=>p.evaluate(s=>{const e=document.querySelector(s);return e&&e.dataset.ico},sel);

 // Surahs
 await p.evaluate(()=>go('surahs'));await W(500);
 await p.click('#slist [data-play="surah:2"]');await W(700);
 let s=await st();
 ok(s.hash==='#surahs','surah play button: stays on Surahs');
 ok(/:2$/.test(s.cur)&&!s.paused,'it plays surah 2');
 ok(await ico('#slist [data-play="surah:2"]')==='pause','its button shows pause');
 ok(await p.evaluate(()=>$('#slist [data-play="surah:2"]').parentElement.classList.contains('playing')),'its row is marked');
 await p.click('#slist [data-play="surah:2"]');await W(300);
 s=await st();ok(s.paused&&/:2$/.test(s.cur),'tapping it again pauses');
 ok(await ico('#slist [data-play="surah:2"]')==='play','button back to play');
 await p.click('#slist [data-play="surah:2"]');await W(400);
 ok(!(await st()).paused,'and again resumes');
 await p.click('#slist [data-play="surah:3"]');await W(600);
 s=await st();ok(/:3$/.test(s.cur)&&await ico('#slist [data-play="surah:2"]')==='play'&&await ico('#slist [data-play="surah:3"]')==='pause','another row\'s button switches to it; the old one shows play');
 // row tap
 await p.click('#slist [data-play="surah:4"] >> xpath=.. >> .nm');await W(600);
 s=await st();ok(s.hash==='#player'&&/:4$/.test(s.cur),'tapping a surah row opens Now Playing with it');
 await p.evaluate(()=>go('surahs'));await W(400);const before=await st();
 await p.click('#slist [data-play="surah:4"] >> xpath=.. >> .nm');await W(500);
 s=await st();ok(s.hash==='#player'&&s.src===before.src&&s.t>=before.t,'tapping the row of the one playing opens it without restarting');

 // a library place
 await p.evaluate(()=>{openSource(egTrack(0,0,0))});await W(900);
 ok((await st()).hash==='#loc','library place opened');
 const rows=await p.$$('#locList .row>[data-play]');ok(rows.length>=3,'place has rows ('+rows.length+')');
 const sp=await Promise.all(rows.slice(0,3).map(r=>r.getAttribute('data-play')));
 await p.click(`#locList [data-play="${sp[1]}"]`);await W(700);
 s=await st();const k1=await p.evaluate(x=>specKey(x),sp[1]);
 ok(s.hash==='#loc'&&s.cur===k1&&!s.paused,'library play button: plays and stays on the place');
 ok(await ico(`#locList [data-play="${sp[1]}"]`)==='pause','shows pause');
 await p.click(`#locList [data-play="${sp[2]}"] >> xpath=.. >> .tx`);await W(700);
 s=await st();ok(s.hash==='#player'&&s.cur===await p.evaluate(x=>specKey(x),sp[2]),'library row tap opens Now Playing with it');

 // Recently played on home
 await p.evaluate(()=>go('home'));await W(500);
 const r1=await p.getAttribute('#recentList .row:nth-child(2)>[data-play]','data-play');const rk=await p.evaluate(x=>specKey(x),r1);
 await p.click('#recentList .row:nth-child(2)>[data-play]');await W(600);
 s=await st();ok(s.hash==='#home'&&s.cur===rk,'recent play button plays and stays on Home');
 ok(await ico('#recentList .row:nth-child(1)>[data-play]')==='pause','the one now playing (moved to the top) shows pause');
 await p.click('#recentList .row:nth-child(2) .tx');await W(600);
 ok((await st()).hash==='#player','recent row tap opens Now Playing');

 // a playlist
 await p.evaluate(()=>{const P=plNew('T',S.recent[0]);P.items.push(S.recent[1],S.recent[2]);save();openPlaylist(P.id)});await W(500);
 await p.click('#plItems .row:nth-child(2)>[data-play]');await W(600);
 s=await st();ok(s.hash==='#playlist'&&await ico('#plItems .row:nth-child(2)>[data-play]')==='pause','playlist play button plays and stays');
 await p.click('#plItems .row:nth-child(1) [data-plitem]');await W(400);
 ok(await p.isVisible('#sheet.on [data-plact="up"]')&&(await st()).hash==='#playlist','the ⋮ button still opens its menu (no Now Playing)');
 await p.evaluate(()=>closeSheet());await W(300);
 await p.click('#plPlayAll');await W(600);
 s=await st();ok(s.hash==='#playlist'&&!s.paused&&s.cur===await p.evaluate(()=>plGet(plCur).items[0].k),'Play all starts the first');
 await p.click('#plPlayAll');await W(400);ok(!(await st()).paused,'Play all again does not pause');
 await p.click('#plItems .row:nth-child(3) .tx');await W(600);
 ok((await st()).hash==='#player','playlist row tap opens Now Playing');

 // a khatma (its list comes from a local file for most khatmas)
 const kid=await p.evaluate(()=>{const K=KHATMAS.find(k=>!k.yt);if(!K)return null;S.kid=K.id;save();go('khatma');return K.id});
 await W(2500);
 const kr=await p.$$('#kList [data-kplay]');
 if(kid&&kr.length>2){
   await p.click('#kList [data-kplay="1"]');await W(700);
   s=await st();ok(s.hash==='#khatma'&&!s.paused&&await ico('#kList [data-kplay="1"]')==='pause','khatma play button plays and stays');
   await p.click('#kList [data-kplay="1"]');await W(300);ok((await st()).paused,'tapping it again pauses');
   await p.click('#kList [data-kplay="2"] >> xpath=.. >> .tx');await W(700);
   ok((await st()).hash==='#player','khatma row tap opens Now Playing');
 }else console.log('SKIP khatma: its list did not load here');

 ok(!errs.length,'no page errors '+errs.join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
