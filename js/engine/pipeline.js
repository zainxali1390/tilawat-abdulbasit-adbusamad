/* Recognition engine: the whole pipeline after the app's sound search (docs/RECOGNITION-APP.md, Step 14).
   ENGINE.run({blob, searches, places, finder, man, secPerFrame, vmOf, onStep}) → {parts:[…], pcm, dur}
     blob      the clip as chosen (decoded again at 16 kHz for the melody)
     searches  every finderSearch result of this search (as is, pitch, speed, tempo), with their landmark hits
     places    the verses heard in the clip [{su, ay, su2, ay2, level}] (js/ayah.js)
     finder    the finder's own results [{code, level, start, end, clipA, clipB}]
     man, secPerFrame, vmOf   the recording index manifest, its frame length, and the verse-map reader (js/finder.js)
   Steps: the clip's melody → melody candidates (hash vote on the whole archive, the first 30 re-ranked by alignment) →
   landmark and verse candidates → shortlist (≤ 30) → every line in every shortlisted recording, each checked on its own
   stretch (landmarks + melody agreement, verse check, timestamp) → the clip's parts, each with its own level
   (VERIFY.decide). The same code as the in-page test (tools/engine/eval/run_exact.js), measured on 640 clips. */
(function(G){
const E=G.ENGINE||(G.ENGINE={});
E.clipOf=async function(o){
  if(E._clip&&E._clip.blob===o.blob)return E._clip;
  /* the finder's melody guide decoded the whole clip already (js/finder.js FINDER.pre) */
  if(o.pre&&o.pre.blob===o.blob&&o.pre.ing&&!o.pre.ing.cut)return E._clip={blob:o.blob,ing:o.pre.ing,q:o.pre.q};
  const ing=await E.ingest(o.blob,{maxSecs:600});return E._clip={blob:o.blob,ing,q:G.MELODY.unpack(G.MELODY.pack(G.MELODY.f0(ing.pcm)))};
};
E.run=async function(o){
  /* from js/finder.js (its top-level constants are not on window, so they are passed in) */
  const step=o.onStep||(()=>{}),secPF=o.secPerFrame,man=o.man,vmOf=o.vmOf||(()=>null);
  /* o.exclude: recordings to leave out (the tests' hidden runs; the app passes the sound search's own exclusion, which
     is empty in normal use) */
  const ex=o.exclude instanceof Set?o.exclude:new Set(o.exclude||[]);
  step("melody",0);
  /* the clip decoded at 16 kHz and its melody are kept for the same clip: the finder may run the engine twice (a quick
     check during the edit searches, then the full run) */
  const {ing,q}=await E.clipOf(o);
  /* the melody window fetched around a suggested place: the clip at any tempo from 0.75, the 15 s search pad, margin */
  const W=ing.dur/0.75+30;
  /* the melody at the sound's own timeline (Dec 2026, real-world set): on a short clip the free alignment can settle on
     the right place at a wrong tempo (h08: start right, k 0.88 against the landmarks' 1.00), so the two never agree.
     When a line has >= 4 landmark inliers and the free alignment puts the clip at the SAME place (start within 0.5 s) at
     another tempo, the melody is aligned again at that line's tempo (refined within 2 %) and place; taken when it agrees.
     The place must come from the free alignment: a first try aligned at the line's place alone (together with an extra
     line fitted at tempo 1) and made the melody "agree" with chance lines of 5-9 hits in other recordings (hidden runs:
     7 wrong cards), so it only ever corrects the tempo (docs/RECOGNITION-REALWORLD.md). */
  const guided=(L,M,sub,sa,ref)=>{
    if(!ref||!L||L.k==null||!(L.inliers>=4)||!(M.score>0)||G.MATCH.agree(L,M)||sub.length<40)return M;
    if(Math.abs(M.at-L.b)>0.5)return M;
    const g=G.MELODY.alignNear(sub,ref,L.b+L.k*sa,1.5,{tempi:[L.k]});if(!(g.score>0))return M;
    const g2={...g,at:g.at-g.k*sa,guided:true};return G.MATCH.agree(L,g2)?g2:M};
  /* melody candidates */
  step("candidates",0.2);
  let mel=[];
  /* speed: when the sound search has already confirmed results covering most of the clip (>= 80 % of its length), the
     melody candidate search (a hash vote and 30 alignments, about 1 s and 30 small downloads) is skipped; the other
     candidates, both alignments and the levels still run. Measured on the fresh test set (docs/RECOGNITION-FINAL.md). */
  const covered=(o.finder||[]).filter(f=>f.level==="confirmed"&&f.clipA!=null).reduce((s,f)=>s+Math.max(0,f.clipB-f.clipA),0);
  /* o.quick (the finder's check during the edit searches): only the landmark candidates, the first few (K=o.K) */
  const skipMel=o.quick||(o.full!==true&&covered>=0.8*ing.dur);
  if(!skipMel)try{
    const mhm=await G.ARCHIVE.mhManifest(),look=await G.ARCHIVE.melodyLookup(G.MELODY.hashes(q,{expand:true}).map(x=>x[0]));
    const vote=G.MELODY.hashVote(q,look,{top:60,avgPost:mhm.entries/mhm.hashes}).list.filter(v=>!ex.has(mhm.recs[v.rec])).slice(0,30);
    if(G.ARCHIVE.melodyAhead)await G.ARCHIVE.melodyAhead(vote.map(v=>[mhm.recs[v.rec],v.t-W,v.t+W]));
    for(const v of vote){const code=mhm.recs[v.rec],ref=await G.ARCHIVE.melodyAround(code,v.t-W,v.t+W),a=ref?G.MELODY.alignNear(q,ref,v.t):{score:0};
      mel.push({code,score:a.score||0,t:a.score>0?a.at:v.t,k:a.k})}
  }catch(e){mel=[]}   // the melody index is optional: without it the landmark and verse candidates remain
  const lm=G.CAND.landmarks(o.searches,secPF).filter(x=>!ex.has(x.code));
  const sus=[...new Set((o.places||[]).flatMap(p=>[p.su,p.su2]).filter(Boolean))],vis={};
  for(const s of sus)vis[s]=await G.ARCHIVE.verses(s);
  const verse=G.CAND.verses(o.places||[],s=>vis[s],2).filter(x=>!ex.has(x.code));
  const short=G.CAND.fuse({lm,verse,mel:G.CAND.melody(mel)},{K:o.K||30});
  /* every recording where the heard ayat are recited is checked, not only those the fusion kept (Dec 2026: a popular
     passage is in 30-50 recordings, and the right one, found by neither sound nor melody hashes in a sped-up, pitch-raised
     clip, came 12th of them and fell outside the 30). Each costs one small melody download and alignment */
  const vOf=new Map(verse.map(v=>[v.code,v]));
  /* (not when the sound search already confirmed most of the clip: skipMel) */
  if(!skipMel)for(const v of verse.slice(0,60))if(!short.some(s=>s.code===v.code))short.push({code:v.code,t:v.t,src:{verse:verse.indexOf(v)},extra:true});
  /* the verse check of the verse route: one of the heard ayat starts (per the verse index, js/engine/archive.js: the
     measured ayah times) within 45 s of the place matched in this recording. It decides on its own: the verse map's
     check (MATCH.verseCheck) trusts only the 30 s windows the speech model was sure of, and missed right places that
     the ayah times hold (social-media set: 2 of 2); a contradiction by the verse map still rules the place out */
  const heard=(o.places||[]).filter(p=>p&&p.su);
  const vExact=(code,start)=>{if(start==null)return false;
    for(const p of heard)for(const [su,a,b] of (p.su2&&p.su2!==p.su?[[p.su,p.ay,p.ay+3],[p.su2,Math.max(1,p.ay2-3),p.ay2]]:[[p.su,p.ay,p.ay2||p.ay]])){
      const V=vis[su];if(!V)continue;const ri=V.recs.indexOf(code);if(ri<0)continue;
      for(let ay=a-1;ay<=b+1;ay++)for(const [r,t,lv] of (V.a[ay]||[]))if(r===ri&&lv===2&&Math.abs(t-start)<=45)return true}
    return false};
  /* speed: the melody windows of the verse route download together first, 12 at a time (on a phone each is a network
     round trip, and there can be dozens); the loop below then finds them ready. Only the downloads move earlier */
  if(!skipMel){const jobs=short.filter(s=>vOf.has(s.code)).flatMap(s=>{const v=vOf.get(s.code);return (v.ts&&v.ts.length?v.ts:[v.t]).slice(0,4).map(t=>[s.code,t])});
    let ji=0;const work=async()=>{while(ji<jobs.length){const [c,t]=jobs[ji++];try{await G.ARCHIVE.melodyAround(c,t-W,t+W)}catch(e){}}};
    await Promise.all(Array.from({length:Math.min(12,jobs.length)},work))}
  /* the same for the place each shortlisted recording was suggested at, and its verse map (24 Dec 2026) */
  if(G.ARCHIVE.melodyAhead)await Promise.all([G.ARCHIVE.melodyAhead(short.filter(s=>s.t!=null).map(s=>{const t=Math.round(s.t);return [s.code,t-W,t+W]})),
    ...short.map(async s=>{try{await vmOf(s.code)}catch(e){}})]);
  /* every line in every shortlisted recording */
  step("checking",0.5);
  const recOf=new Map(man.recs.map((r,i)=>[r[0],i])),lines=[];
  for(let n=0;n<short.length;n++){
    const s=short[n],rec=recOf.get(s.code);if(rec==null)continue;step("checking",0.5+0.5*n/short.length);
    const lists=o.searches.map(res=>G.MATCH.lmPairs(res,rec,secPF)),pairs=lists.flat();
    let found=G.MATCH.lines(pairs,{maxLines:3,minInl:4});
    const B0=G.MATCH.lmBest(o.searches,rec,secPF,lists);
    /* the melody around every place this recording may hold the clip: the shortlist's time, the landmark line(s) */
    const spots=[s.t,B0.inliers>=3?B0.b:null,...found.map(L=>L.b)].filter(x=>x!=null);let ref=null;
    for(const t of [...new Set(spots.map(x=>Math.round(x)))])ref=await G.ARCHIVE.melodyAround(s.code,t-W,t+W)||ref;
    const vm=await vmOf(s.code),recDur=man.recs[rec][1];
    /* a recording found by melody or verses alone (no landmark line): its melody alignment over the whole clip */
    if(!found.length&&ref&&s.t!=null){const a=G.MELODY.alignNear(q,ref,s.t);if(a.score>0)found=[{inliers:0,n:0,k:null,b:null,lo:null,hi:null,_mel:a}]}
    /* the verse route: the melody at each place where the heard ayat start in this recording (the best of them), as a line
       of its own, even when sound points put the recording elsewhere */
    const vc0=vOf.get(s.code);
    if(vc0&&!skipMel){let best={score:0};
      for(const vt of (vc0.ts&&vc0.ts.length?vc0.ts:[vc0.t]).slice(0,4)){const r2=await G.ARCHIVE.melodyAround(s.code,vt-W,vt+W);if(!r2)continue;ref=r2;
        const a=G.MELODY.alignNear(q,r2,vt);if(a.score>best.score)best=a}
      if(best.score>0&&!found.some(L=>L._mel&&Math.abs(L._mel.at-best.at)<1))found.push({inliers:0,n:0,k:null,b:null,lo:null,hi:null,_mel:best,_verse:true})}
    /* the whole-clip evidence too (Step 10: the best search's line, the melody over the whole clip), so the parts are
       never weaker than the single answer: a pitch-shifted clip's hits can be clearer in one search than in all together */
    {const B=B0;
      if(B.inliers>=3&&ref){let M={score:0};for(const h of [...new Set([B.b,s.t].filter(x=>x!=null).map(x=>Math.round(x)))]){const a=G.MELODY.alignNear(q,ref,h);if(a.score>M.score)M=a}
        M=guided(B,M,q,0,ref);
        const ag=G.MATCH.agree(B,M),ts=G.MATCH.timestamp(B,M,ing,recDur,{q,ref});
        if(ts){lines.push({code:s.code,line:B,lm:{inl:B.inliers,span:+(B.span||0).toFixed(1),k:B.k,b:B.b},mel:{score:M.score||0,k:M.k||null,at:M.score>0?M.at:null,shift:M.shift},agree:ag,verse:G.MATCH.verseCheck(vm,ts.start,ts.end,o.places||[]),ts});const l=lines[lines.length-1];l.vexact=l.verse!=="contradict"&&vExact(s.code,ts.start)}}}
    for(const L of found){
      let M={score:0},ms=null;   // ms: the seconds the melody was compared over, when not the whole clip
      if(L._mel)M=L._mel;
      else{const sa=Math.max(0,L.lo-0.5),sb=Math.min(ing.dur,L.hi+0.5),sub=q.subarray(Math.round(sa*20),Math.round(sb*20));ms=sub.length/20;
        if(ref&&sub.length>=40){const a=G.MELODY.alignNear(sub,ref,L.b+L.k*sa);if(a.score>0)M={...a,at:a.at-a.k*sa}}
        M=guided(L,M,sub,sa,ref)}
      const ag=G.MATCH.agree(L,M),ts=G.MATCH.timestamp(L,M,ing,recDur,{q,ref});
      const vc=ts?G.MATCH.verseCheck(vm,ts.start,ts.end,o.places||[]):"none";
      lines.push({code:s.code,line:L,lm:{inl:L.inliers,span:+(L.span||0).toFixed(1),k:L.k,b:L.b},mel:{secs:ms,score:M.score||0,k:M.k||null,at:M.score>0?M.at:null,shift:M.shift},agree:ag,verse:vc,vexact:!!(ts&&vc!=="contradict"&&vExact(s.code,ts.start)),ts});
    }
  }
  /* the parts, each with its own level */
  let parts=G.MATCH.parts(lines).map(p=>{
    const over=lines.filter(l=>l.ts&&Math.min(l.ts.clipB,p.ts.clipB)-Math.max(l.ts.clipA,p.ts.clipA)>0.5*(p.ts.clipB-p.ts.clipA));
    const fin=(o.finder||[]).filter(f=>{if(f.clipA==null)return false;const ov=Math.min(f.clipB,p.ts.clipB)-Math.max(f.clipA,p.ts.clipA);return ov>0.5*(p.ts.clipB-p.ts.clipA)&&ov>0.5*(f.clipB-f.clipA)});
    const d=G.VERIFY.decide(over,fin,{echo:o.echo||0});
    /* the time (VERIFY.decide's rule): the part's own line when its sound and melody agree; when the answer rests on the
       sound search's confirmation instead (decide returns the finder's own place, src "finder"), that place and its clip
       stretch, not a weaker line of the same recording elsewhere (Dec 2026: a chipmunk clip got the right recording at
       the wrong time this way once the verses were no longer there to favour the right line) */
    const fts=d.top&&d.top.ts&&d.top.ts.src==="finder"?d.top.ts:null;
    const ts=fts||(d.top&&d.top.code===p.code?p.ts:(d.top&&d.top.ts));
    const copies=d.copies.map(c=>{const l=lines.find(x=>x.code===c.code&&x.ts);return {code:c.code,start:l?l.ts.start:null,end:l?l.ts.end:null}}).filter(c=>c.start!=null);
    return {level:d.level,code:d.top?d.top.code:null,clipA:fts?fts.clipA:p.ts.clipA,clipB:fts?fts.clipB:p.ts.clipB,start:ts?ts.start:null,end:ts?ts.end:null,
      k:p.ts.k,shift:p.mel.shift!=null?p.mel.shift:null,reasons:d.reasons,copies};
  });
  /* one recording cannot be the source of two overlapping stretches at two speeds: weak parts ("possible") that claim the
     same stretch of one recording at speeds over 5 % apart are both chance (benchmark, h05 hidden: x0.77 and x1.15) */
  const clash=(p,r)=>p!==r&&p.level==="possible"&&r.level==="possible"&&p.code===r.code&&p.k&&r.k&&p.start!=null&&r.start!=null&&
    Math.abs(p.k/r.k-1)>0.05&&Math.min(p.end,r.end)>Math.max(p.start,r.start)-5;
  parts=parts.filter((p,i,all)=>!all.some(r=>clash(p,r)));
  let voted=null;
  if(o.votes&&!parts.some(p=>p.level==="confirmed"||p.level==="high")){
    try{voted=await E.votes(o.votes,q,{ing,ex,W})}catch(e){voted=null}
    if(voted){const e=man.recs.find(r=>r[0]===voted.code),dur=e?e[1]:Infinity,vm=await vmOf(voted.code),end=Math.min(dur,voted.at+voted.k*ing.dur);
      if(G.MATCH.verseCheck(vm,voted.at,end,o.places||[])==="contradict")voted=null;
      else if(!parts.some(p=>p.code===voted.code&&p.start!=null&&Math.abs(p.start-p.clipA*voted.k-voted.at)<2))
        parts=[{level:"possible",code:voted.code,clipA:0,clipB:ing.dur,start:voted.at,end,k:voted.k,shift:voted.shift,
          reasons:[{k:"points",inl:voted.s},{k:"melody",mel:Math.round(voted.score*100)}],copies:[]}]}
  }
  step("done",1);
  /* every line compared, for measurement (tools/engine/eval/run_finder.js); not shown */
  const lineLog=lines.map(l=>({code:l.code,inl:l.lm.inl,mel:+(l.mel.score||0).toFixed(3),k:l.mel.k,shift:l.mel.shift,agree:!!l.agree,verse:l.verse,vexact:!!l.vexact,vr:!!l.line._verse,start:l.ts?+l.ts.start.toFixed(2):null,clipA:l.ts?l.ts.clipA:null,clipB:l.ts?l.ts.clipB:null}));
  return {parts,pcm:ing.pcm,dur:ing.dur,skippedMelody:skipMel,lineLog,voted,short:short.map(s=>({code:s.code,t:s.t,src:s.src}))};
};
/* A longer clip compared piece by piece (docs/RECOGNITION-VOTES.md). Videos cut out the reciter's pauses, so no single
   timeline fits the whole clip, and echo with a speed change leaves too few sound points in any one part. The melody of a
   20 s piece survives all of that, and what the pieces say must fit together: in every recording that recites the ayat
   heard, each piece is aligned on its own (any speed, any key, anywhere near those ayat). Pieces of the true recording
   agree on ONE speed (1.5 %) and ONE pitch change (0.4 semitone) and follow each other in order (cuts only skip ahead).
   Measured on 110 passages of 110 s against 1,156 other recordings of the same ayat (20 s pieces): another performance
   never had more than 2 such pieces; every pair with 3 or more was one recording stored twice.
   o: {blob, pre, places (the ayat heard), votes (as for ENGINE.votes) or seeds (ENGINE.tuneSeeds), ex} → {code, n, clipA, clipB, start, end, k, shift, score, copies} or null */
/* two lengths of piece: 20 s (under echo) and 12 s, overlapping (a cut spoils fewer of them). n: pieces needed, apart: of
   them not overlapping; high: the same for "high". 12 s pieces: 1,900 more pairs, again none but one recording stored twice */
E.STRETCH={guide:true,sizes:[{win:20,hop:15,n:3,apart:2,high:4,first:3,keep:0.65},{win:12,hop:6,n:5,apart:3,high:7,first:4,keep:0.7}],minDur:50,maxDur:180,min:0.65,dk:0.015,ds:0.4,skip:60,votes:60};
/* pieces: [{c (clip s), t (recording s), k, sh, s}] → the longest run in order that agrees on speed and pitch change */
E.chain=function(pieces){
  const R=E.STRETCH,P=pieces.filter(p=>p.s>=R.min);let best=[];
  for(const p of P){
    const S=P.filter(x=>Math.abs(x.k/p.k-1)<=R.dk&&Math.abs(x.sh-p.sh)<=R.ds).sort((a,b)=>a.c-b.c),L=S.map(()=>1),pr=S.map(()=>-1);
    for(let i=0;i<S.length;i++)for(let j=0;j<i;j++){const d=S[i].t-S[j].t-p.k*(S[i].c-S[j].c);if(d>=-1.5&&d<=R.skip&&L[j]+1>L[i]){L[i]=L[j]+1;pr[i]=j}}
    let i=L.indexOf(Math.max(...L));const run=[];while(i>=0){run.unshift(S[i]);i=pr[i]}
    if(run.length>best.length)best=run}
  return best;
};
E.stretches=async function(o){
  const R=E.STRETCH,M=G.MELODY,F=M.FPS,{ing,q}=await E.clipOf(o),dur=Math.min(ing.dur,R.maxDur);if(ing.dur<R.minDur)return null;
  const vis={};for(const su of new Set((o.places||[]).flatMap(p=>[p.su,p.su2]).filter(Boolean)))vis[su]=await G.ARCHIVE.verses(su);
  let cands=G.CAND.verses(o.places||[],s=>vis[s],2).filter(c=>!o.ex.has(c.code)).slice(0,60);
  /* echo and speed can make the speech model hear another ayah (a 124 s TikTok of ar-Raʿd 4: "al-Aḥzāb 27"); the seconds the
     sound searches pointed at (4+ points) are places to look as well */
  if(o.votes){const V=new Map();
    for(const v of o.votes){const [k]=E.voteEdit(v.mode,v.f);for(const b of v.blocks)for(const c of (b.c||[]).slice(0,3)){if(c.s<4)continue;const code=v.man.recs[c.rec][0];if(o.ex.has(code))continue;
      const t=c.off*v.spf,key=code+"|"+Math.round(t/60),h=V.get(key);if(!h||c.s>h.s||(c.s===h.s&&c.sp>h.sp))V.set(key,{code,t,k,s:c.s,sp:c.sp})}}
    const by=new Map();for(const h of [...V.values()].sort((a,b)=>b.s-a.s||b.sp-a.sp).slice(0,R.votes)){const c=by.get(h.code);if(c)c.ts.push(h.t);else by.set(h.code,{code:h.code,ts:[h.t]})}
    cands=[...by.values()]}
  if(o.seeds)cands=o.seeds.map(c=>({...c,ts:c.ts.slice()}));
  if(!cands.length)return null;
  /* where to look: around every start of the ayat heard, places near each other joined */
  const pad=dur*1.3+30;for(const c of cands){const ts=(c.ts&&c.ts.length?c.ts:[c.t]).filter(t=>t!=null).slice(0,6).sort((a,b)=>a-b);c.reg=[];
    for(const t of ts){const l=c.reg[c.reg.length-1];if(l&&t-pad<l[1])l[1]=t+pad;else c.reg.push([Math.max(0,t-pad),t+pad])}}
  if(G.ARCHIVE.melodyAhead)await G.ARCHIVE.melodyAhead(cands.flatMap(c=>c.reg.map(([a,b])=>[c.code,Math.floor(a),Math.ceil(b)])));
  const sets=R.sizes.map(z=>{const at=[];for(let c=0;c+z.win<=dur;c+=z.hop){const w=q.subarray(c*F,(c+z.win)*F);let v=0;for(const x of w)if(!isNaN(x))v++;if(v>=0.4*w.length)at.push([c,w])}
    /* a few pieces spread over the clip first; only a recording where at least one fits is compared with the others */
    const n1=Math.min(z.first,at.length);return {z,at,one:new Set(Array.from({length:n1},(_,i)=>Math.round(i*(at.length-1)/(n1-1||1))))}}).filter(x=>x.at.length>=x.z.n);
  if(!sets.length)return null;
  const res=[];let done=0;
  for(const c of cands){if(o.onStep)o.onStep(done++/cands.length);
    const run=async (S,i)=>{const [cs,w]=S.at[i];let b=null;for(const [a,z] of c.reg){const ref=await G.ARCHIVE.melodyAround(c.code,Math.floor(a),Math.ceil(z)).catch(()=>null);if(!ref)continue;
        const x0=Math.floor(a)*F,x1=Math.min(ref.length,Math.ceil(z)*F);if(x1-x0<w.length*1.4)continue;const g=M.match(w,ref.subarray(x0,x1),{});if(g.score>0&&(!b||g.score>b.s))b={c:cs,t:x0/F+g.at,k:g.k,sh:g.shift,s:g.score}}
      if(b)S.P.push(b);await new Promise(r=>setTimeout(r,0));if(o.stop&&o.stop())throw new Error("stopped")};
    let any=false;for(const S of sets){S.P=[];for(const i of S.one)await run(S,i);if(S.P.some(p=>p.s>=S.z.keep))any=true}
    if(!any)continue;let best=null;
    for(const S of sets){for(let i=0;i<S.at.length;i++)if(!S.one.has(i))await run(S,i);
      let ch=E.chain(S.P);
      /* two pieces agree but too few in all: the others once more, only where that agreement puts them (under echo a piece often
         fits another phrase of the same ayah slightly better) */
      if(R.guide&&ch.length>1&&ch.length<S.z.high&&E.apart(ch,S.z.win)>1){const k=ch[ch.length>>1].k,sh=ch[ch.length>>1].sh,on=new Set(ch.map(p=>p.c)),more=[];
        for(const [cs,w] of S.at){if(on.has(cs))continue;const a=ch.filter(p=>p.c<cs).pop(),b=ch.find(p=>p.c>cs),ta=a?a.t+k*(cs-a.c):null,tb=b?b.t-k*(b.c-cs):null,lo=Math.max(0,a?ta-1.5:tb-15),hi=(b?tb+1.5:ta+15)+S.z.win*k+1;
          if(hi-lo<S.z.win*k)continue;const ref=await G.ARCHIVE.melodyAround(c.code,Math.floor(lo),Math.ceil(hi)).catch(()=>null);if(!ref)continue;const x0=Math.floor(lo)*F,g=M.match(w,ref.subarray(x0,Math.min(ref.length,Math.ceil(hi)*F)),{});
          if(g.score>=R.min&&Math.abs(g.k/k-1)<=R.dk&&Math.abs(g.shift-sh)<=R.ds)more.push({c:cs,t:x0/F+g.at,k:g.k,sh:g.shift,s:g.score})}
        if(more.length)ch=E.chain([...ch,...more])}
      const r={code:c.code,ch,z:S.z,of:S.at.length,secs:E.apart(ch,S.z.win)*S.z.win,mel:ch.reduce((s,p)=>s+p.s,0)/(ch.length||1)};
      if(ch.length>=S.z.n&&E.apart(ch,S.z.win)>=S.z.apart){r.high=ch.length>=S.z.high;r.rank=r.secs*r.mel;if(!best||r.high>best.high||(r.high===best.high&&r.rank>best.rank))best=r}}
    if(best)res.push(best)}
  if(!res.length)return null;
  res.sort((a,b)=>(b.high-a.high)||(b.rank-a.rank));const {code,ch,z,of}=res[0],med=f=>ch.map(f).sort((a,b)=>a-b)[ch.length>>1],l=ch[ch.length-1],k=med(p=>p.k);
  return {code,n:ch.length,of,win:z.win,high:res[0].high,clipA:ch[0].c,clipB:l.c+z.win,start:ch[0].t,end:l.t+z.win*k,k,shift:med(p=>p.sh),score:res[0].mel,
    copies:res.slice(1).map(r=>({code:r.code,start:r.ch[0].t,end:r.ch[r.ch.length-1].t+r.z.win*k}))};
};
/* places to look, from the tune alone, before any speed is tried or any verse heard (26 Dec 2026): each 25 s piece votes in the
   melody index of the whole library (key- and tempo-free), and each of its best places is checked by aligning a 20 s piece just
   there. In 17 long cut clips the right place was among the first 20 of some piece in 14.
   o: {blob, pre, ex} → [{code, ts}] for ENGINE.stretches({seeds}) */
E.TUNE={win:25,hop:15,top:60,min:0.7,max:12};
E.tuneSeeds=async function(o){
  const R=E.TUNE,M=G.MELODY,F=M.FPS,{ing,q}=await E.clipOf(o),dur=Math.min(ing.dur,E.STRETCH.maxDur);if(ing.dur<E.STRETCH.minDur)return [];
  const mh=await G.ARCHIVE.mhManifest(),qs=q.subarray(0,Math.round(dur*F)),look=await G.ARCHIVE.melodyLookup(M.hashes(qs,{expand:true}).map(x=>x[0])),V=[];
  for(let a=0;a+20<=dur;a+=R.hop){if(o.stop&&o.stop())return [];
    for(const v of M.hashVote(qs.subarray(a*F,(a+R.win)*F),look,{top:R.top,avgPost:mh.entries/mh.hashes}).list){const code=mh.recs[v.rec];if(!o.ex.has(code))V.push({code,a,t:v.t})}
    await new Promise(r=>setTimeout(r,0))}
  const W=v=>[v.code,Math.floor(v.t-20),Math.ceil(v.t+50)];if(G.ARCHIVE.melodyAhead)await G.ARCHIVE.melodyAhead(V.map(W));
  const by=new Map();let n=0;
  for(const v of V){if(o.stop&&o.stop())return [];if(n++%10===9)await new Promise(r=>setTimeout(r,0));
    const ref=await G.ARCHIVE.melodyAround(...W(v)).catch(()=>null);if(!ref)continue;const g=M.alignNear(qs.subarray(v.a*F,(v.a+20)*F),ref,v.t,10,{refine:false});
    if(!(g.score>=R.min))continue;const c=by.get(v.code)||{code:v.code,ts:[],s:0};c.ts.push(Math.max(0,g.at-g.k*v.a));c.s=Math.max(c.s,g.score);by.set(v.code,c)}
  return [...by.values()].sort((x,y)=>y.ts.length-x.ts.length||y.s-x.s).slice(0,R.max);
};
/* how many pieces of a run don't overlap each other */
E.apart=(ch,win)=>{let n=0,e=-1;for(const p of ch)if(p.c>=e){n++;e=p.c+win}return n};
/* The weak votes of the sound searches, each checked by the melody (docs/RECOGNITION-VOTES.md). A heavily changed clip can
   leave its recording only 3 matching points in the one search that undoes the change: far too few to confirm, and it
   then drowns among hundreds of chance votes outside the shortlist. But such a vote is a full statement: this recording,
   this second, this speed and this pitch change. The melody measures the same four things from other evidence, so:
     1. quick check at the vote's own place and speed; nearly all chance votes end here;
     2. the melody aligned freely (any speed, any key, 15 s around): it must land by itself on the vote's second (1 s),
        speed (2 %) and pitch change (half a semitone), with a score of 0.7 or more.
   Measured: 28,286 votes of 99 runs without the recording in the library: highest chance score 0.59.
   votes: [{mode, f, blocks:[{c:[{rec,off,s,sp}]}], man}] → {code, at, k, shift, score, s} or null */
E.VOTES={max:300,minDur:12,quick:0.45,min:0.7,dt:1,dk:0.02,ds:0.5};
/* [speed, pitch change] of recording against clip that a search undoes */
E.voteEdit=(m,f)=>m==="r"||m==="f"?[1/f,-12*Math.log2(1/f)]:m==="t"?[1/f,0]:m==="p"?[1,-f]:[f[1],-f[0]];
E.votes=async function(votes,q,o){
  const R=E.VOTES,M=G.MELODY,H=new Map();if(o.ing.dur<R.minDur)return null;
  for(const v of votes){const [k,sh]=E.voteEdit(v.mode,v.f);
    for(const b of v.blocks)for(const c of b.c||[]){if(!(c.s>=3))continue;const code=v.man.recs[c.rec][0];if(o.ex.has(code))continue;
      const t=c.off*v.spf,key=code+"|"+Math.round(t)+"|"+k.toFixed(2)+"|"+Math.round(sh),h=H.get(key);
      if(!h||c.s>h.s)H.set(key,{code,t,k,sh,s:c.s,sp:c.sp})}}
  const L=[...H.values()].sort((a,b)=>b.s-a.s||b.sp-a.sp).slice(0,R.max),win=h=>{const t=Math.round(h.t);return [h.code,t-o.W,t+o.W]};
  if(G.ARCHIVE.melodyAhead)await G.ARCHIVE.melodyAhead(L.map(win));
  let best=null;
  for(const h of L){const ref=await G.ARCHIVE.melodyAround(...win(h)).catch(()=>null);if(!ref)continue;
    const g=M.alignNear(q,ref,h.t,1.5,{tempi:[h.k],refine:false});if(!(g.score>=R.quick)||Math.abs(g.shift-h.sh)>2*R.ds)continue;
    const a=M.alignNear(q,ref,h.t);
    if(a.score>=R.min&&Math.abs(a.k/h.k-1)<=R.dk&&Math.abs(a.shift-h.sh)<=R.ds&&Math.abs(a.at-h.t)<=R.dt&&(!best||a.score>best.score))
      best={code:h.code,at:a.at,k:a.k,shift:a.shift,score:a.score,s:h.s}}
  return best;
};
})(typeof window!=="undefined"?window:globalThis);
