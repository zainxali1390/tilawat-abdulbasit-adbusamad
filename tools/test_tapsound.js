// Tap sounds: node tools/test_tapsound.js TONE.mp3   (app served at :8765)
// Checks that a tap (with no recitation playing) on a tile, a button or a switch makes one click (a Web Audio sound is really started),
// that the slider and plain text make none, that the switch in Audio Settings turns it off and on, that a
// recitation keeps playing while clicks sound, in English and Arabic, with no page errors.
const {chromium}=require('playwright');const fs=require('fs');const tone=fs.readFileSync(process.argv[2]);
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 for(const lang of ['en','ar']){
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route(u=>/\.mp3(\?|$)/i.test(u.pathname),r=>r.fulfill({body:tone,contentType:'audio/mpeg'}));
  await ctx.route(/googleapis|gstatic/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{window.__osc=0;const s=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.__osc++;return s.apply(this,a)}});
  await p.goto('http://localhost:8765/');await p.evaluate(l=>{localStorage.removeItem('abq');S=Object.assign({},DEF,{lang:l});save()},lang);
  await p.goto('http://localhost:8765/');await p.waitForTimeout(700);
  const n=()=>p.evaluate(()=>({tap:TAP.n,osc:window.__osc}));
  ok(await p.evaluate(()=>S.tapSnd===true),`${lang}: tap sounds on by default`);
  await p.click('#home [data-go="surahs"]');await p.waitForTimeout(150);
  let a=await n();ok(a.tap===1&&a.osc===1,`${lang}: tile tap → one click (${a.tap}/${a.osc})`);
  await p.click('#surahs [data-play]');await p.waitForTimeout(400);
  a=await n();ok(a.tap===2,`${lang}: surah row tap → click (${a.tap})`);
  /* while the recitation plays: no click; paused: clicks again */
  await p.waitForFunction(()=>!au.paused);
  await p.click('#player [data-ptab="info"]').catch(()=>{});await p.click('#favBtn');await p.waitForTimeout(150);
  ok((await n()).tap===2,`${lang}: no click while a recitation is playing`);
  await p.evaluate(()=>au.pause());await p.click('#favBtn');await p.waitForTimeout(150);
  ok((await n()).tap===3,`${lang}: paused → clicks again`);
  await p.evaluate(()=>au.play());await p.waitForTimeout(200);
  const playing=await p.evaluate(()=>!au.paused);
  await p.locator('#plSeek').click({force:true}).catch(()=>{});await p.waitForTimeout(150);
  ok((await n()).tap===3,`${lang}: the seek slider makes no click`);
  await p.click('#player [data-back]').catch(()=>{});await p.waitForTimeout(150);
  ok(playing&&await p.evaluate(()=>!au.paused||au.ended),`${lang}: the recitation keeps playing while clicks sound`);
  await p.evaluate(()=>go('audio'));await p.waitForTimeout(300);
  ok((await p.locator('#audio .note').innerText()).length>10,`${lang}: note shown: "${await p.locator('#audio .note').innerText()}"`);
  const before=(await n()).tap;
  await p.click('[data-tg="tapSnd"]');await p.waitForTimeout(150);
  ok((await n()).tap===before&&await p.evaluate(()=>S.tapSnd===false),`${lang}: switching off makes no click`);
  await p.click('[data-tg="autoNext"]');await p.click('[data-tg="autoNext"]');await p.waitForTimeout(150);
  ok((await n()).tap===before,`${lang}: off → other taps are silent`);
  await p.reload();await p.waitForTimeout(500);ok(await p.evaluate(()=>S.tapSnd===false),`${lang}: off is remembered`);
  await p.evaluate(()=>go('audio'));await p.waitForTimeout(300);
  await p.click('[data-tg="tapSnd"]');await p.waitForTimeout(150);
  ok(await p.evaluate(()=>S.tapSnd&&TAP.n===1),`${lang}: switching on clicks`);
  await p.click('#audio .tx');await p.waitForTimeout(150);ok(await p.evaluate(()=>TAP.n===1),`${lang}: plain text makes no click`);
  ok(!errs.length,`${lang}: no page errors ${errs.join('; ')}`);
  await ctx.close();
 }
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
})();
