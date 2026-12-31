/* Recognition engine, stage "verification and confidence" (docs/RECOGNITION-DESIGN.md §4.4, docs/RECOGNITION-VERIFY.md).
   From the evidence of every shortlisted recording (js/engine/match.js) and the app's own finder result, one answer:
     level: "confirmed" | "high" | "possible" | "none"
     top: the recording, with its timestamp; copies: other recordings that hold the same audio (shown as "also in");
     reasons: why, in plain terms (shown under the result).
   The thresholds are measured (tools/engine/eval/verify_eval.mjs on the 640 test clips with the original present and
   hidden): "confirmed" gave no false match in the hidden runs; "high" stays at or above 98 % precision. Pure function. */
(function(G){
const V=G.VERIFY||(G.VERIFY={});
V.RULES={confirmInl:6,highInl:4,highMel:0.8,possibleMel:0.8,possibleSpan:10,copyInl:6,verseMel:0.78,verseSpan:10,verseMargin:0.15,verseMarginAny:0.08,verseMelLow:0.6,verseMarginLow:0.2,possibleShift:5,bareMel:0.3,bareInl:12,echoMin:0.06,echoSpan:8,echoInl:10,oddShift:3,oddK:0.04,oddFit:1.5,highShortSpan:12,highShortShift:4,bigK:0.15,bigShift:3,bigMel:0.5,bigInl:14,openStart:20,openSpan:6,thinInl:8,thinSpan:8,thinMel:0.8};
const spanOf=x=>x.ts&&x.ts.clipB!=null&&x.ts.clipA!=null?x.ts.clipB-x.ts.clipA:Infinity;
/* an edit people don't make: the melody alignment puts the clip at a changed speed AND a changed pitch that don't belong
   together (a clip sped up like a tape changes its pitch by 12·log2(k) semitones, x.mel.shift being the opposite sign;
   apps change one of the two, or both a little). Dec 2026, new hard set: the only wrong "confirmed" card (a 4 s hall
   reverb, k 0.79 with pitch -12.25 over 7 s) and the only wrong "possible" one (a nasheed bed, k 0.88 with pitch +8.25)
   were such lines; of the 307 cards in the saved runs no right one decided by the engine's own evidence was */
const oddEdit=(x,R)=>{const k=x.mel&&x.mel.k,s=(x.mel&&x.mel.shift)||0;return !!k&&Math.abs(s)>R.oddShift&&Math.abs(k-1)>R.oddK&&Math.abs(s+12*Math.log2(k))>R.oddFit};
/* a big change of both speed and pitch with weak evidence (Dec 2026): with the deeper edit searches cut, a +5-semitone
   clip whose recording was hidden got a confirmed card for another recording at x1.31 and -5.75 semitones, 10 points and
   melody 0.31. In every saved run the right cards decided by the engine with such a change (over 15 % and 3 semitones)
   had 16+ points and melody 0.61+, so such a line needs 14 points or melody 0.5 to confirm on its own */
const bigWeak=(x,R)=>{const k=x.mel&&x.mel.k,s=(x.mel&&x.mel.shift)||0;return !!k&&Math.abs(k-1)>R.bigK&&Math.abs(s)>R.bigShift&&(x.mel.score||0)<R.bigMel&&x.lm.inl<R.bigInl};
V.bigWeak=bigWeak;
/* a short, thin match (Dec 2026): a clip whose recording was hidden got a confirmed card for another recording of the
   same ayat from 6 points over 5 s with melody 0.75. In the saved runs (970 cards the engine confirmed) every right one
   with under 8 points over under 8 s had melody 0.83 or more, and 12 wrong ones had less, so such a line needs melody
   0.8 to confirm on its own */
const thinWeak=(x,R)=>x.lm.inl<R.thinInl&&spanOf(x)<R.thinSpan&&(x.mel.score||0)<R.thinMel;
V.thinWeak=thinWeak;
/* a line with an odd edit ranks after every agreeing line without one */
const strength=x=>[x.agree&&!oddEdit(x,V.RULES)?1:0,x.lm.inl,x.mel.score];
const cmp=(a,b)=>{const A=strength(a),B=strength(b);for(let i=0;i<3;i++)if(A[i]!==B[i])return B[i]-A[i];return 0};
/* list: [{code, lm:{inl, span, k, b}, mel:{score, k, at, shift}, agree, verse, ts}] (run_exact.js / MATCH);
   finder: the app finder's results [{code, level}] ("confirmed" or "possible", today's rules, measured before);
   opt.rules: override thresholds (calibration). */
V.oddEdit=oddEdit;
V.decide=function(list,finder,opt){
  opt=opt||{};const R=Object.assign({},V.RULES,opt.rules||{});
  const fin=new Map((finder||[]).map(f=>[f.code,f.level]));
  /* a clip with a clear echo (opt.echo: FPRINT.echoScore, js/finder.js; plain sound about 0.025): the echo repeats the
     sound, so chance sound points pile up; a line covering less than 8 s of the clip then needs 10 points to count at all
     (Dec 2026, hard-edit set, original hidden: 7 points over 6 s with melody 0.86 confirmed a recording of another surah;
     of the 53 cards from echo clips in saved runs it was the only one under 8 s). The sound search's own confirmation is
     kept */
  const L=(list||[]).filter(x=>!(opt.echo>=R.echoMin&&spanOf(x)<R.echoSpan&&x.lm.inl<R.echoInl&&fin.get(x.code)!=="confirmed")).sort(cmp);
  if(!L.length)return {level:"none",reasons:opt.voice&&opt.voice.verdict==="unlike"?[{k:"noEvidence"},{k:"voiceUnlike"}]:[{k:"noEvidence"}],top:null,copies:[]};
  /* the finder's own confirmed result comes first when the engine's evidence does not clearly prefer another recording */
  let top=L[0];
  const fc=L.find(x=>fin.get(x.code)==="confirmed");
  if(fc&&fc!==top&&!(top.agree&&top.lm.inl>=R.confirmInl))top=fc;
  /* copies: other recordings whose two alignments agree with many landmark inliers, i.e. the same audio */
  const copies=L.filter(x=>x!==top&&x.agree&&x.lm.inl>=R.copyInl).map(x=>({code:x.code,ts:x.ts||null}));
  const copySet=new Set(copies.map(c=>c.code));
  const rival=L.find(x=>x!==top&&!copySet.has(x.code))||null;
  /* reasons as codes with values (shown in the user's language by V.describe) */
  const odd=oddEdit(top,R),reasons=[],strong=top.agree&&top.lm.inl>=R.confirmInl&&!odd&&!bigWeak(top,R)&&!thinWeak(top,R),contra=top.verse==="contradict";
  const fl=fin.get(top.code);
  if(top.agree)reasons.push({k:"agree",inl:top.lm.inl,span:top.lm.span,mel:Math.round(top.mel.score*100)});
  else{if(top.lm.inl>=3)reasons.push({k:"points",inl:top.lm.inl});if(top.mel.score>0)reasons.push({k:"melody",mel:Math.round(top.mel.score*100)})}
  if(fl)reasons.push({k:fl==="confirmed"?"finderConfirmed":"finderPossible"});
  if(top.verse==="agree")reasons.push({k:"verseAgree"});
  if(contra)reasons.push({k:"verseContradict"});
  let level="none";
  if(!contra&&(strong||fl==="confirmed"))level="confirmed";
  /* "high" also needs melody >= 0.8 (Step 15, fresh test set: agreement with 3-5 points but melody 0.70-0.79 gave 4 right
     and 5 wrong recordings, copies settled; on both sets High went 87 right / 7 wrong -> 78 / 2; the rest stay Possible) */
  /* nor for a short match that only fits with a big pitch change (Dec 2026, 30-clip phone test: a 10 s clip of the opening
     "aʿūdhu billāh" played through a speaker was given High for another recording's opening, 10 semitones apart; the
     same opening sounds alike in many recordings). In every saved run, High cards under 12 s with more than 4 semitones
     were 4, all wrong; such a card can still be "possible" */
  else if(!contra&&!odd&&top.agree&&top.mel.score>=R.highMel&&(top.lm.inl>=R.highInl||(top.lm.inl>=3&&top.verse==="agree"))
    &&!(spanOf(top)<R.highShortSpan&&Math.abs(top.mel.shift||0)>R.highShortShift)
    /* nor for a match of under 6 s in a recording's first 20 s (Dec 2026): the opening (aʿūdhu billāh, the basmala)
       sounds alike in many recordings; a 10 s clip whose recording was hidden got High for another recording's
       opening over 5 s. The two right High cards at an opening in the saved runs covered 8 and 10 s */
    &&!(top.ts&&top.ts.start!=null&&top.ts.start<R.openStart&&spanOf(top)<R.openSpan))level="high";
  /* "possible": measured per route (verify_eval.mjs). Agreement on only 3 points gave 1 right and 26 wrong in the hidden
     runs, so it is not enough on its own; the finder's own "possible" and a strong melody with landmark support are */
  /* the melody route without agreement also needs the match to cover at least 8 s of the clip (Dec 2026, hard-edit set with
     the full melody index: all 4 wrong "possible" cards in the hidden runs were short sub-lines of 2-6 s at odd pitch shifts;
     the right ones covered 10 s or more). Raised from 8 to 10 s when the 924 khatma tracks were added to the indexes:
     with twice the hours to match against, the hidden runs gave 2 wrong "possible" cards of 8.2 and 9.0 s on this route;
     no right card of this route in any saved run covered less than 10 s (docs/RECOGNITION-KHATMAS.md) */
  /* Dec 2026, all saved runs (12,381): without agreement, the melody route's right cards all had a pitch change of 4
     semitones or less, while 2 wrong ones claimed 7 and 8 (a slowed clip and a nasheed clip, originals hidden): above
     possibleShift it needs agreement. A strong match the verses contradict stays "possible" only with a strong melody:
     the 7 such cards in the saved runs were all wrong, melody 0.61 (a phone clip, original hidden) */
  /* the sound search's own "possible" with no melody at all for that recording (every line under bareMel) needs bareInl
     points: right ones of this kind in the saved runs had 18-32 (crowds, a nasheed), the one wrong one 7 (a TikTok clip,
     tempo 1.15, shown in both the present and hidden runs) */
  /* nor a weak one whose best line needs an edit people don't make (oddEdit), under bareInl points (26 Dec 2026: a 99 s echo clip
     with its recording hidden, 6 points, tempo 1.11 with -12.3 semitones; no right card of this kind among 58 in the saved runs) */
  /* and those 10 s are the ones the melody was really compared over (v236, mel.secs): a line of 3 points has it compared over its own few
     seconds, while its place covers the clip (0.84 for a 56 s clip whose recording was hidden, 0.30 over the whole of it) */
  else if((fl==="possible"&&!(odd&&top.lm.inl<R.bareInl)&&!(L.filter(x=>x.code===top.code).every(x=>x.mel.score<R.bareMel)&&Math.max(...L.filter(x=>x.code===top.code).map(x=>x.lm.inl))<R.bareInl))||(!odd&&top.mel.score>=R.possibleMel&&top.lm.inl>=3&&(top.agree||(Math.min(spanOf(top),top.mel.secs??Infinity)>=R.possibleSpan&&Math.abs(top.mel.shift||0)<=R.possibleShift)))||(strong&&contra&&top.mel.score>=R.possibleMel))level="possible";
  /* the verse route (Dec 2026): no sound points are needed when the speech model heard the ayat, the recording recites
     exactly those ayat at the matched place (its measured ayah times, vexact), the melody matches strongly over most of
     the clip, and no other recording comes near it. Built for clips whose sound was changed too much for sound points
     (sped up and raised together, cut to 2 kHz, compressed): the melody and the words survive such edits. Thresholds
     measured on the real-world, hard-edit and social-media sets with the original hidden (docs/RECOGNITION-VERSES.md) */
  let vRoute=null;
  if(level==="none"&&!fc){
    /* a weaker melody (verseMelLow, 0.6-0.78) needs a wider lead over every other line (verseMarginLow): a recitation under a
       loud nasheed bed keeps its words but loses melody (Dec 2026, TikTok set: the right line 0.62, every other below 0.42).
       In 2,107 hidden runs of the saved test sets with such a line, none in that band led by 0.2 */
    const vr=L.filter(x=>x.vexact&&x.verse!=="contradict"&&!oddEdit(x,R)&&x.mel.score>=Math.min(R.verseMel,R.verseMelLow)&&spanOf(x)>=R.verseSpan).sort((a,b)=>b.mel.score-a.mel.score)[0];
    /* the margin: 0.15 over every other recording that recites the heard ayat there (the real rivals, as calibrated);
       0.08 over any other line (a melody that fits anywhere says little) */
    if(vr){const others=L.filter(x=>x.code!==vr.code&&!copySet.has(x.code)),best=f=>others.filter(f).reduce((m,x)=>Math.max(m,x.mel.score),0);
      const lo=vr.mel.score<R.verseMel;
      if(vr.mel.score-best(x=>x.vexact&&x.verse!=="contradict")>=(lo?R.verseMarginLow:R.verseMargin)&&vr.mel.score-best(()=>true)>=(lo?R.verseMarginLow:R.verseMarginAny)){vRoute=vr;top=vr;level="possible";reasons.length=0;
        reasons.push({k:"melody",mel:Math.round(vr.mel.score*100)},{k:"verseExact"})}}}
  if(level==="none"){reasons.length=0;reasons.push({k:"noEvidence"});
    /* the voice check (js/engine/voice.js, Step 7) is only ever a reason here: "unlike" = the voice does not resemble
       Abdul Basit's recordings (about 28 % of other reciters, 0.5-0.6 % of his own clips) */
    if(opt.voice&&opt.voice.verdict==="unlike")reasons.push({k:"voiceUnlike"})}
  /* a strong rival lowers a confirmed answer: two different recordings both fully matching is never shown as certain */
  if(level==="confirmed"&&rival&&rival.agree&&rival.lm.inl>=R.confirmInl&&!fc){level="high";reasons.push({k:"rival"})}
  /* the time: the engine's timestamp when its two alignments agree; otherwise the finder's own (refined) place for
     that recording when it has one (an answer the finder confirmed on its own), else the engine's best */
  const fe=(finder||[]).find(f=>f.code===top.code&&f.start!=null);
  const ts=top.agree&&top.ts?top.ts:fe?{start:fe.start,end:fe.end,clipA:fe.clipA,clipB:fe.clipB,src:"finder"}:(top.ts||null);
  return {level,top:level==="none"?null:{code:top.code,ts,evidence:{lm:top.lm,mel:top.mel,agree:top.agree,verse:top.verse,finder:fl||null}},
    copies:level==="none"?[]:copies,reasons,rival:rival?{code:rival.code,agree:rival.agree,inl:rival.lm.inl,mel:rival.mel.score}:null};
};
/* English text of a reason (the app translates by the same codes, js/i18n.js, Step 14) */
V.describe=function(r){switch(r.k){
  case "agree":return `sound and melody agree on one timeline (${r.inl} matching points over ${r.span} s, melody ${r.mel} %)`;
  case "points":return `${r.inl} matching sound points`;
  case "melody":return `melody match ${r.mel} %`;
  case "finderConfirmed":return "confirmed by the sound search";
  case "finderPossible":return "found by the sound search";
  case "verseAgree":return "the verses heard match the recording at that point";
  case "verseExact":return "the verses heard are recited at exactly that point of the recording";
  case "verseContradict":return "the verses heard do not match the recording at that point";
  case "rival":return "another recording also matches";
  case "noEvidence":return "no recording in the archive has enough matching evidence";
  case "voiceUnlike":return "the voice does not resemble Abdul Basit's recordings; this may be another reciter";
  default:return r.k}};
})(typeof window!=="undefined"?window:globalThis);
