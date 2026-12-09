// Playlists: node tools/test_playlists.js TONE.mp3   (app served at :8765, e.g. node tools/engine/eval/serve.js 8765 .)
// Every recording is replaced by TONE (a short sound file). Auto-next is off while recitations are added (a short
// tone would otherwise end and move on mid-step) and on for the playback checks. Makes a playlist from the player, adds and removes
// recitations, reorders, plays it in order (next and auto-next follow the playlist), renames, keeps it after a
// reload, checks Arabic, and deletes it.
const {chromium}=require('playwright');const fs=require('fs');
const tone=fs.readFileSync(process.argv[2]);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route(u=>/\.mp3(\?|$)/i.test(u.pathname),r=>r.fulfill({body:tone,contentType:'audio/mpeg'}));
 await ctx.route(/archive\.org\/metadata|googleapis|gstatic|mp3quran\.net\/api/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/');await p.evaluate(()=>{S.lang='en';S.autoNext=false;S.repeat=false;S.pls=[];S.pos={};save()});
 await p.goto('http://localhost:8765/#home');await p.waitForTimeout(2600);
 const W=ms=>p.waitForTimeout(ms);
 const state=()=>p.evaluate(()=>({pls:S.pls.map(x=>({name:x.name,ks:x.items.map(t=>t.k)})),cur:cur&&cur.k,q:Q.list.map(t=>t.k)}));
 ok(await p.isVisible('#home .grid [data-go="playlists"]'),'home has a Playlists shortcut next to Favourites');
 ok(!(await p.$('#home .coll[data-go="playlists"]')),'not in Collections');

 // empty state
 await p.click('#home .grid [data-go="playlists"]');await W(400);
 ok(await p.isVisible('#playlists #plsList .empty'),'Playlists screen: empty message');

 // play surah 1, add it to a new playlist from the player
 await p.evaluate(()=>{startPlay('surah:1');go('player')});await W(600);
 const k1=(await state()).cur;
 await p.click('#plAddBtn');await W(400);
 ok(await p.isVisible('#sheet.on [data-plnewfor]'),'add sheet offers "New playlist"');
 await p.click('[data-plnewfor]');await W(450);
 await p.fill('#plNameIn','  Morning  ');await p.click('.plsave');await W(300);
 let s=await state();
 ok(s.pls.length===1&&s.pls[0].name==='Morning'&&s.pls[0].ks.join()===k1,'new playlist "Morning" holds the current recitation');
 ok(await p.evaluate(()=>$("#plAddBtn").classList.contains("on")),'player button shows it is in a playlist');
 ok(!(await p.isVisible('#sheet.on')),'sheet closed');

 // empty name is refused
 await p.click('#plAddBtn');await W(350);await p.click('[data-plnewfor]');await W(450);
 await p.fill('#plNameIn','   ');await p.click('.plsave');await W(200);
 ok((await state()).pls.length===1&&await p.isVisible('#sheet.on'),'blank name: nothing made, sheet stays');
 await p.evaluate(()=>closeSheet());await W(300);

 // add surah 2 and 3 with the toggle
 for(const n of [2,3]){await p.evaluate(n=>startPlay('surah:'+n),n);await W(400);await p.click('#plAddBtn');await W(350);await p.click('[data-pltoggle]');await W(200);
   await p.evaluate(()=>closeSheet());await W(250)}
 s=await state();const ks=s.pls[0].ks;
 ok(ks.length===3,'three recitations in the playlist');
 // toggle again removes; toggle once more adds back (at the end)
 await p.click('#plAddBtn');await W(350);await p.click('[data-pltoggle]');await W(200);
 ok((await state()).pls[0].ks.length===2&&!(await p.evaluate(()=>$('[data-pltoggle] .plchk').classList.contains('on'))),'tapping a ticked playlist removes the recitation');
 await p.click('[data-pltoggle]');await W(200);await p.evaluate(()=>closeSheet());await W(250);
 ok((await state()).pls[0].ks.join()===ks.join(),'tapping again adds it back');

 // playlists screen and the playlist screen
 await p.evaluate(()=>go('playlists'));await W(400);
 ok((await p.textContent('#plsList .plrow small')).trim()==='3 recitations','list shows "3 recitations"');
 await p.click('#plsList .plrow .tx');await W(400);
 ok(await p.evaluate(()=>location.hash)==='#playlist','tapping it opens the playlist');
 ok((await p.textContent('#plName')).trim()==='Morning','title is the playlist name');
 ok((await p.$$('#plItems .row')).length===3,'three rows');

 // reorder: move the third up, then remove the first
 await p.click('#plItems [data-plitem="2"]');await W(350);
 ok(await p.evaluate(()=>$('[data-plact="up"]').disabled===false&&$('[data-plact="down"]').disabled===true),'last row: up allowed, down not');
 await p.click('[data-plact="up"]');await W(300);
 ok((await state()).pls[0].ks.join()===[ks[0],ks[2],ks[1]].join(),'move up reorders');
 await p.click('#plItems [data-plitem="0"]');await W(350);await p.click('[data-plact="rm"]');await W(300);
 s=await state();ok(s.pls[0].ks.join()===[ks[2],ks[1]].join(),'remove takes it out');
 // put the first back so the playlist is 3 long again, in a known order: ks2, ks1, ks0
 await p.evaluate(k=>{const t=S.pls[0];t.items.push(Object.assign({},S.recent.find(x=>x.k===k)));save();renderPlaylist()},ks[0]);await W(200);
 const order=[ks[2],ks[1],ks[0]];

 // play all follows the playlist, next and auto-next too
 await p.evaluate(()=>{S.autoNext=true;save()});
 await p.click('#plPlayAll');await W(700);
 s=await state();ok(s.cur===order[0]&&s.q.join()===order.join(),'Play all starts the first and queues the playlist');
 await p.evaluate(()=>step(1));await W(600);
 ok((await state()).cur===order[1],'next plays the playlist\'s second recitation');
 await p.evaluate(()=>au.dispatchEvent(new Event('ended')));await W(600);
 ok((await state()).cur===order[2],'at the end, auto-next plays the third');
 await p.evaluate(()=>go('playlist'));await W(400);
 ok(await p.evaluate(()=>$$('#plItems .row')[2].classList.contains('playing')),'the playing row is marked');
 // playing a row in the middle
 await p.click('#plItems .row:nth-child(2) .playc');await W(600);
 s=await state();ok(s.cur===order[1]&&s.q.join()===order.join(),'a row\'s play button starts there, in the playlist');

 // rename
 await p.evaluate(()=>go('playlist'));await W(300);
 await p.click('#plMenuBtn');await W(350);await p.click('[data-plact="rename"]');await W(450);
 await p.fill('#plNameIn','Evening');await p.click('.plsave');await W(300);
 ok((await state()).pls[0].name==='Evening'&&(await p.textContent('#plName')).trim()==='Evening','rename');

 // a second playlist; both show on the list
 await p.evaluate(()=>go('playlists'));await W(300);await p.click('#plsNew');await W(450);
 await p.fill('#plNameIn','Empty one');await p.press('#plNameIn','Enter');await W(300);
 ok((await p.$$('#plsList .plrow')).length===2,'+ makes a second playlist (Enter works)');
 ok((await p.$$('#plsList .plrow')).length===2&&(await p.$$('#plsList .plrow:nth-child(1) .playc')).length===0,'an empty playlist has no play button');

 // survives a reload
 await p.reload();await W(2600);await p.evaluate(()=>go('playlists'));await W(400);
 s=await state();ok(s.pls.length===2&&s.pls[1].name==='Evening'&&s.pls[1].ks.join()===order.join(),'kept after reloading the app');
 ok(await p.evaluate(()=>!!cur&&cur.pl===S.pls[1].id),'the recitation reopened after the reload still knows its playlist');
 ok((await p.textContent('#npMoreTx')).trim()==='Open this playlist','Now Playing offers "Open this playlist"');
 await p.evaluate(()=>step(1));await W(700);
 ok((await state()).cur===order[2],'after the reload, next still follows the playlist');
 await p.evaluate(()=>openSource(cur));await W(500);
 ok(await p.evaluate(()=>location.hash)==='#playlist'&&(await p.textContent('#plName')).trim()==='Evening','tapping Now Playing opens the playlist');
 s=await state();ok(s.pls.every(x=>true)&&(await p.evaluate(()=>S.pls.every(x=>x.items.every(t=>!t.pl)))),'saved playlist items carry no playlist mark');

 // Arabic
 await p.evaluate(()=>{S.lang='ar';save();applyLang();go('playlists')});await W(500);
 ok((await p.textContent('#playlists h1')).trim()==='القوائم','Arabic title');
 ok((await p.textContent('#plsList .plrow:nth-child(2) small')).trim()==='3 تلاوات','Arabic count');
 await p.evaluate(()=>{S.lang='en';save();applyLang()});await W(300);

 // delete needs two taps, then goes back to the list
 await p.evaluate(()=>go('playlists'));await W(300);await p.click('#plsList .plrow:nth-child(2) .tx');await W(400);
 await p.click('#plMenuBtn');await W(350);await p.click('[data-plact="del"]');await W(200);
 ok((await state()).pls.length===2&&(await p.textContent('[data-plact="del"] .tx')).includes('again'),'first tap only asks');
 await p.click('[data-plact="del"]');await W(600);
 s=await state();ok(s.pls.length===1&&s.pls[0].name==='Empty one','second tap deletes');
 ok(await p.evaluate(()=>location.hash)==='#playlists','and goes back to the list');

 // the Now Playing card on the home screen has its own Add to playlist button
 await p.evaluate(()=>{startPlay('surah:112');go('home')});await W(600);
 ok(await p.isVisible('#npPlAdd'),'Now Playing card: Add to playlist button shown');
 ok(!(await p.evaluate(()=>$('#npPlAdd').classList.contains('on'))),'not marked before adding');
 await p.click('#npPlAdd');await W(400);
 ok(await p.isVisible('#sheet.on [data-pltoggle]'),'it opens the add sheet');
 await p.click('[data-pltoggle]');await W(200);await p.evaluate(()=>closeSheet());await W(250);
 s=await state();ok(s.pls[0].ks.includes(s.cur),'the recitation is added from the home screen');
 ok(await p.evaluate(()=>$('#npPlAdd').classList.contains('on')),'button marked once added');
 ok(await p.evaluate(()=>location.hash)==='#home','stays on the home screen');
 // More menu has it too
 await p.evaluate(()=>go('more'));await W(300);ok(await p.isVisible('#more [data-go="playlists"]'),'More menu has Playlists');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
