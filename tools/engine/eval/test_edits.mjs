// Functional tests for the edit handling (docs/RECOGNITION-EDITS.md): echo removal (js/fp.js fingerprintDerev), large
// pitch shifts read back (fingerprintShift up to 8 semitones), and the finder's search plan (js/finder.js tries).
// Synthetic voice-like audio (a sung line of harmonic notes with vibrato), so no archive audio is needed.   node test_edits.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
globalThis.window = undefined; await import(path.join(ROOT, 'js/fp.js')); const F = globalThis.FPRINT;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const SR = 8000;
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
/* a line of notes: 0.25-0.6 s each, 150-330 Hz, 8 harmonics with a falling envelope, vibrato, short gaps */
const notes = []; { let t = 0; while (t < 12) { const d = 0.25 + 0.35 * rnd(); notes.push({t, d, f: 150 * Math.pow(2, rnd() * 1.15)}); t += d + (rnd() < 0.2 ? 0.15 : 0.02); } }
function sing(semis = 0, speed = 1) {
  const n = Math.round(12 * SR / speed), x = new Float32Array(n), r = Math.pow(2, semis / 12);
  for (const no of notes) {
    const a = Math.round(no.t * SR / speed), b = Math.min(n, Math.round((no.t + no.d) * SR / speed));
    let ph = 0;
    for (let i = a; i < b; i++) {
      const tt = (i - a) / SR, f = no.f * r * (1 + 0.006 * Math.sin(2 * Math.PI * 5.5 * tt));
      ph += 2 * Math.PI * f / SR;
      const env = Math.min(1, tt / 0.03, (b - i) / SR / 0.05);
      let v = 0; for (let h = 1; h <= 8; h++) if (f * h < SR / 2) v += Math.sin(h * ph) / h;
      x[i] += 0.3 * env * v;
    }
  }
  for (let i = 0; i < n; i++) x[i] += 0.003 * (rnd() - 0.5);
  return x;
}
const echo = (x, taps) => { const y = Float32Array.from(x); for (const [d, g] of taps) { const k = Math.round(d * SR); for (let i = k; i < x.length; i++) y[i] += g * x[i - k]; } return y; };
/* matching points: query landmarks agreeing with the index on one time offset (±1 frame), as the finder's vote */
function score(q, ix) {
  const m = new Map(); for (const [h, t] of ix) { if (!m.has(h)) m.set(h, []); m.get(h).push(t); }
  const hist = new Map(); for (const [h, tq] of q) for (const ti of m.get(h) || []) hist.set(ti - tq, (hist.get(ti - tq) || 0) + 1);
  let best = 0; for (const [d, n] of hist) best = Math.max(best, n + (hist.get(d - 1) || 0) + (hist.get(d + 1) || 0)); return best;
}
const clean = sing(), index = F.fingerprint(clean, F.INDEX);   // synthetic: for the pitch tests
const sClean = score(F.fingerprint(clean, F.QUERY), index);
ok(sClean >= 40, `clean clip matches its own index (${sClean} points)`);

/* echo removal, on real recitation (the recording in audio/, decoded with ffmpeg; echoes added here): synthetic notes
   hold perfectly still, which echo removal takes for echo, so they are not a fair test of it */
const REAL = path.join(ROOT, 'audio/al-qamar-49-55-ar-rahman-1-27-egyptian-radio-1950s.mp3');
const {spawnSync} = await import('node:child_process');
const dec = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', REAL, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {maxBuffer: 1 << 28});
if (dec.status !== 0 || !dec.stdout || !dec.stdout.length) console.log('SKIP echo tests on real audio: ffmpeg is not available');
else {
  const all = new Float32Array(dec.stdout.buffer, dec.stdout.byteOffset, dec.stdout.length >> 2);
  const tot = {plainE: 0, derevE: 0, plainH: 0, derevH: 0, clean: 0, cleanD: 0, pitchE: 0, pitchED: 0};
  for (const t0 of [60, 140, 220, 300, 380]) {
    const seg = all.subarray(t0 * SR, (t0 + 26) * SR), ix = F.fingerprint(seg, F.INDEX), clip = seg.slice(3 * SR, 23 * SR);
    const e = echo(clip, [[0.18, 0.7], [0.36, 0.5], [0.54, 0.35]]), h = echo(clip, Array.from({length: 14}, (_, i) => [0.04 + 0.07 * i, 0.75 * Math.pow(0.84, i)]));
    tot.plainE += score(F.fingerprint(e, F.QUERY), ix); tot.derevE += score(F.fingerprintDerev(e, F.QUERY, 0, 1), ix);
    tot.plainH += score(F.fingerprint(h, F.QUERY), ix); tot.derevH += score(F.fingerprintDerev(h, F.QUERY, 0, 1), ix);
    tot.clean += score(F.fingerprint(clip, F.QUERY), ix); tot.cleanD += score(F.fingerprintDerev(clip, F.QUERY, 0, 1), ix);
  }
  ok(tot.derevE > 1.15 * tot.plainE, `strong echo (real recitation, 5 clips): echo removal gives more matching points (${tot.plainE} -> ${tot.derevE})`);
  ok(tot.derevH >= tot.plainH, `hall reverb (real recitation): echo removal does not lose points (${tot.plainH} -> ${tot.derevH})`);
  ok(tot.cleanD > 0.4 * tot.clean, `clean clips with echo removal still match (${tot.cleanD} of ${tot.clean}); it is only an extra search`);
}

/* large pitch shifts, read back at the original frequencies */
for (const s of [5, 6, 8, -6]) {
  const x = sing(s), plain = score(F.fingerprint(x, F.QUERY), index), back = score(F.fingerprintShift(x, F.QUERY, s), index);
  ok(back >= 12 && back > 2 * plain, `pitch ${s > 0 ? '+' : ''}${s}: read back ${back} points (as is: ${plain})`);
}
/* "chipmunk": pitch and speed together (×1.33), as a resampled search */
{ const x = sing(12 * Math.log2(1.33), 1.33), plain = score(F.fingerprint(x, F.QUERY), index), back = score(F.fingerprint(F.resample(x, 1 / 1.33), F.QUERY), index);
  ok(back >= 8 && back > 4 * plain, `sped up ×1.33 (pitch and speed): resampled back ${back} points (as is: ${plain})`); }
/* the finder's search plan contains the new steps (source check: the plan is inside finderRun) */
const src = fs.readFileSync(path.join(ROOT, 'js/finder.js'), 'utf8');
ok(/\["p",8\]/.test(src) && /\["p",-8\]/.test(src) && /\["r",1\/1\.5\]/.test(src), 'the finder tries pitch ±5…±8 and speed ×1.33/×1.5');
ok(/tries\.unshift\(\["ef",g\?\[g\.semis,g\.k\]:\[0,1\]\],\["e",/.test(src), 'the finder tries an echo-removed search early');
ok(/engLog\.filter\(x=>x\.mel>=0\.8&&Math\.abs\(x\.k-1\)>=0\.008&&Math\.abs\(x\.k-1\)<0\.04/.test(src) && /finderSearch\(dec\.x,\([^)]*\)=>[^,]*,"",a\/b\),f,"r"\)/.test(src), 'a small speed-up measured by the engine (1-4 %) gets one search at that speed, with all the sound points');
ok(/finderGuide\(blob(,\s*\w+)?\)/.test(src), 'the finder tries the melody-guided pitch/speed search first');
/* the echo detector (Dec 2026): a slap-back echo is seen, plain speech-like sound is not. A quickly changing line of short
   syllables (60-180 ms), as recitation is: the long steady notes above hide an echo from this measure, as they would */
{ let sd = 7; const r2 = () => (sd = (sd * 1103515245 + 12345) % 2147483648) / 2147483648;
  const n = SR * 20, y = new Float32Array(n); let t = 0;
  while (t < n) { const d = Math.round(SR * (0.06 + 0.12 * r2())), f0 = 120 + 200 * r2(), k = Math.floor(1 + 6 * r2()); let ph = 0;
    for (let i = 0; i < d && t + i < n; i++) { ph += 2 * Math.PI * f0 / SR; let v = 0; for (let h = 1; h <= 10; h++) v += Math.sin(h * ph) * (h === k ? 1 : 0.25 / h); y[t + i] = 0.3 * v * Math.min(1, i / 80, (d - i) / 80); }
    t += d + (r2() < 0.15 ? Math.round(SR * 0.1) : 0); }
  const e0 = F.echoScore(y), e1 = F.echoScore(echo(y, [[0.18, 0.7], [0.36, 0.5], [0.54, 0.35]])), e2 = F.echoScore(echo(y, [[0.25, 0.8]]));
  ok(e0 < 0.06 && e1 >= 0.06 && e2 >= 0.06, `echo detector: plain ${e0.toFixed(3)}, repeated echo ${e1.toFixed(3)}, single echo ${e2.toFixed(3)} (threshold 0.06)`);
  /* the same bump at every repeat (a beat), against repeats that fade (an echo) */
  const st = [0, 2, 3, 5, 7, 5, 3, 2], pad = Float32Array.from(y, (v, i) => { const t = i / SR, f = 196 * 2 ** (st[Math.floor(t * 1.6) % 8] / 12) * (1 + 0.006 * Math.sin(2 * Math.PI * 5.5 * t));
    return 0.3 * v + (0.35 * Math.sin(2 * Math.PI * f * t) + 0.2 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t) + 0.07 * Math.sin(8 * Math.PI * f * t)) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 1.7 * t)) + 0.5 * Math.exp(-30 * (t % 0.75)) * Math.sin(2 * Math.PI * 90 * t); });
  ok(F.echoLook(pad).beat && !F.echoLook(echo(y, [[0.18, 0.7], [0.36, 0.5], [0.54, 0.35]])).beat && !F.echoLook(y).beat, `a beat under the voice is not taken for an echo (${JSON.stringify(F.echoLook(pad))})`); }
ok(/!lookOf\(\)\.beat&&lookOf\(\)\.score>=0\.06\)for\(const s of \[1,-1,2,-2/.test(src), 'with an echo, the finder runs the echo search at every whole semitone -8..+8');
/* the dense echo search (Dec 2026): picked from the semitone echo searches where one recording led clearly */
{ const m = src.match(/function finderEchoBest\([\s\S]*?\n}\n/); ok(!!m, 'finderEchoBest exists');
  const eb = new Function(m[0] + 'return finderEchoBest;')();
  const S = (s, s2) => ({blocks: [{c: [{s}, ...(s2 != null ? [{s: s2}] : [])]}]});
  const tr = [['e', [0, 1]], ['e', [1, 1]], ['e', [-1, 1]], ['e', [5, 1]], ['e', [-5, 1]]];
  ok(JSON.stringify(eb(tr, [S(1), S(3), S(3, 3), S(3), S(6, 3), S(3, 2)], 1, 4)) === '[5,1]', 'dense echo search: +5 led 6 to 3 -> [5, 1]');
  ok(eb(tr, [S(1), S(3), S(4, 3), S(3), S(4, 4), S(3, 2)], 1, 4) === null, 'dense echo search: no step with 5+ votes -> none');
  ok(eb(tr, [S(1), S(3), S(3, 3), S(3), S(6, 5), S(3, 2)], 1, 4) === null, 'dense echo search: 6 vs 5 is no clear lead -> none'); }
ok(/finderSearch\(x,onStep,factor,mode,budget,dens\)/.test(src) && /tries\.splice\(i\+1,0,\["e",b,1\]\)/.test(src), 'the dense echo search runs once, right after the semitone searches');
/* the follow-up echo search (Dec 2026): taken from the pitch/tempo search whose best recording led clearly */
{ const m = src.match(/function finderFollowUp\([\s\S]*?\n}\n/); ok(!!m, 'finderFollowUp exists');
  const fu = new Function(m[0] + 'return finderFollowUp;')();
  const S = (s, s2) => ({blocks: [{c: [{s}, ...(s2 != null ? [{s: s2}] : [])]}]});
  const tries = [['e', [0, 1]], ['r', 1 / 1.03], ['p', 5], ['t', 1.1], ['pt', [2, 1.1]]];
  ok(JSON.stringify(fu(tries, [S(1), S(3), S(3, 1), S(6, 3), S(4, 3), S(3, 2), ])) === '[5,1]', 'follow-up: pitch +5 led 6 to 3 -> echo search at [5, 1]');
  ok(fu(tries, [S(1), S(3), S(3, 1), S(14, 13), S(9, 8), S(3, 2)]) === null, 'follow-up: no clear lead (14 vs 13) -> none (the hidden runs\' near ties)');
  ok(fu(tries, [S(1), S(3), S(12, 0), S(3, 3), S(2), S(2)]) === null, 'follow-up: a lead in a plain speed search is not used');
  ok(JSON.stringify(fu(tries, [S(1), S(3), S(3), S(3, 3), S(5, 1), S(2)])) === '[0,1.1]', 'follow-up: a tempo search lead -> [0, k]');
  ok(JSON.stringify(fu(tries, [S(1), S(3), S(3), S(3, 3), S(2), S(8, 2)])) === '[2,1.1]', 'follow-up: a pitch+tempo search lead -> its change'); }
{ const m = src.match(/function finderVote\([\s\S]*?\n}\n/), c = src.match(/const FINDER_FUZZ=[^\n]*\nconst finderNb=[^\n]*\n/); ok(!!m && !!c, 'finderVote and finderNb exist');
  const FPRINT = {FP: {dtmin: 2, dtmax: 48, hop: 256, sr: 8000}}, FINDER = {};
  const vote = new Function('FPRINT', 'FINDER', 'let FV=null;' + c[0] + m[0] + 'return finderVote;')(FPRINT, FINDER);
  /* recording 7 holds 6 landmarks whose time between peaks is one frame longer than in the clip (reverb smeared them),
     the clip spread over 20 s (625 frames); recording 7 is at offset 100 */
  const H = i => (i << 12) | ((3 + 32) << 6) | 10, shards = new Map();
  for (let i = 0; i < 6; i++) { const h = H(i) + 1, dv = new DataView(new ArrayBuffer(4)); dv.setUint32(0, ((7 << 18) | (100 + i * 120)) >>> 0, true);
    const start = new Array(17).fill(0); for (let k = (h & 15) + 1; k < 17; k++) start[k] = 4; shards.set(h >> 4, {start, dv, u32: new Uint32Array(dv.buffer)}); }
  const lms = Array.from({length: 6}, (_, i) => [H(i), i * 120]);
  const ex = vote(lms, shards, 1, false), fz = vote(lms, shards, 1, true);
  ok(ex.length === 0, 'exact landmarks: the smeared landmarks are not found');
  ok(fz.length === 1 && fz[0].rec === 7 && fz[0].s === 6 && Math.abs(fz[0].off - 100) <= 1, 'time neighbours: all 6 found, recording 7 at offset 100 (the vote\'s ±1 frame)');
  const short = lms.map(([h, t]) => [h, t / 10]);
  ok(vote(short, shards, 1, true).length === 0, 'time neighbours: not used for under 10 s of audio'); }
ok(/\(x\.vexact\|\|\(x\.agree&&x\.inl>=4\)\)&&x\.verse!=="contradict"&&\(x\.mel>=0\.55\|\|\(x\.vexact&&x\.verse==="agree"&&x\.mel>=0\.5\)\)/.test(src) && src.includes('const fs=m==="pt"?[0,0.04,-0.04,0.08,-0.08]') && /\["pt",\[\+\(-x\.shift\)\.toFixed\(2\),\+x\.k\.toFixed\(4\)\]\]/.test(src) && /TM\.pitchFix=h\.f/.test(src), 'a pitch change the engine measured where the heard ayat are recited gets one search at exactly that pitch and tempo');
ok(/if\(i===probeAt&&useVerses&&!early&&!probed/.test(src) && /const fx1=await fixSearch\(eng\.lineLog\);if\(vstop\)return null;if\(fx1\)return fx1;/.test(src) && /verses=hv\?hv:early&&!list\.length&&rate===1\?early:/.test(src), 'early verse check after the 12 common edit searches runs the exact search at once; its verses are reused');
ok(/if\(!list\.some\(r=>r\.level==="confirmed"\)&&!part&&useVerses\)\{/.test(src) && /verseProbe\(\)\.then\(/.test(src) && src.indexOf('mark("vfirst")')<src.indexOf('const all=finderEditList(dur),tries='), 'verse-first: the verses heard, then only the recordings reciting them, before the fixed edit searches');
ok(/if\(finderSections\(r,true\)\.some\(r=>r\.level==="confirmed"\)\)return true/.test(src) && /ahead\.get\(aKey\(m,f,dn\)\)\|\|await finderSearch/.test(src) && /const \[m,f,dn\]=it;\s*await turns\(\);if\(stopAhead\)return false;/.test(src), 'while the verses are heard, the first edit searches run; only a confirmed one ends the wait, and the list below reuses them');
{ const i = src.indexOf('async function finderPointed('), fn = src.slice(i, src.indexOf('\n  TM[echo?"pointE":"pointN"]=n;return h}', i));
  ok(i > 0 && /const res2=await finderSearch\([^\n]*r2=finderSections\(res2,true\);\s*if\(r2\.some\(r=>r\.level==="confirmed"\)\)\{[^\n]*return \{res2,r2,m,f/.test(fn) && (fn.match(/return \{/g) || []).length === 1, 'every edit at once (finderPointed): only a search of the whole index that confirms is an answer');
  ok(/while\(!h&&n<R\.max&&real<R\.real&&left\.size&&!late\(\)\)/.test(fn) && /if\(\(ahead\.pointed\?pointLate\(\):performance\.now\(\)-T0>FINDER_WHOLE\.all\*1000\)&&heardAll\)break;/.test(src), 'every edit at once: parts, whole searches and time are limited, and so are the echo searches run ahead');
  ok(/\.catch\(\(\)=>undefined\);TM\.exact=/.test(src) && src.includes('if(ex===null&&dur<=60)continue;') && src.includes('if(!loc||loc.miss)return undefined;'), 'a change is ruled out only when it was really checked, never after a failed download'); }
ok(/const xs=dur>60\?\[dec\.x,dec\.x\.subarray\(0,35\*FPRINT\.FP\.sr\)\]:\[dec\.x\]/.test(src) && /blob:vb,pre:!long/.test(src), 'a long clip: verse-first measures the edit on its first 35 s and also searches them');
ok(/const FINDER_ALGO="v\d+"/.test(src) && /hit\.algo!==FINDER_ALGO&&!\(hit\.list\|\|\[\]\)\.some\(r=>r\.level==="confirmed"\)\)hit=null/.test(src) && (src.match(/algo:FINDER_ALGO\}/g)||[]).length===4, 'a remembered weak answer is reused only by the finder version that gave it');
ok(src.includes('for(const x of [["r",1/1.15,1],["r",1/1.2,1],["t",1.15,1],["t",1.2,1],["pt",[3,1.2],1],["pt",[2,1.15],1]]){x.own=1;tries.push(x)}'), 'TikTok speeds: x1.15 and x1.2 (pitch with it, kept, or +2/+3 semitones) among the fixed searches, dense, marked own');
ok(src.includes('tries[i].own&&!conf?{...res2,blocks:[]}:res2'), 'TikTok steps give the engine candidates only when they confirmed themselves');
{ const eo = new Function(src.match(/function finderEditOf\([\s\S]*?\]\]\}\n/)[0] + 'return finderEditOf;')(), J = x => JSON.stringify(eo(x));
  ok(J({k: 1.25, shift: -12 * Math.log2(1.25)}) === '["r",0.8]' && J({k: 1.1, shift: 0.1}) === '["t",1.1]' && J({k: 1.1, shift: 2}) === '["pt",[-2,1.1]]', 'a speed change the engine measured (up to 30 %) is searched as a tape speed-up, a tempo change or pitch and tempo'); }
ok(/const FINDER_FUZZ=\[0,1,-1\],FINDER_FUZZ_MIN=10;/.test(src) && src.includes('tries.unshift(...mus,["f",1])'), 'time neighbours: one extra plain search (mode "f"), for clips of 10 s or more');
ok(/function finderVote\(lms,shards,tunit,fuzz\)/.test(src) && src.includes('const fuzz=mode==="f"||mode==="ef"||!!(dens&&dens[3]);if(mode==="f")mode="r";else if(mode==="ef")mode="e";'), 'time neighbours only in the "f" and "ef" searches and the light edit searches (dens[3])');
ok(src.includes('searches.push(m==="f"||m==="ef"?{...res2,blocks:conf?res2.blocks.map(b=>({...b,lms:[]})):[]}:'), 'the "f" and "ef" searches keep their place in searches, gives the engine candidates only when confirmed, never points twice');
ok(/needVerses=!\(quick\|\|confCover>=0\.8\*dur\)/.test(src), 'the speech model is skipped only when the sound confirmed >= 80 % of the clip');
ok(/1\.5,1\.56\]/.test(src), 'the melody guide reads tempi up to 1.56 (chipmunk clips)');
ok(/fEchoNote:"Found after/.test(src) && /fEchoNote:"وُجد/.test(src), 'the echo note exists in English and Arabic');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
