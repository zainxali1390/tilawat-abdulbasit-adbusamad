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
ok(/tries\.unshift\(\["e",/.test(src), 'the finder tries an echo-removed search early');
ok(/finderGuide\(blob\)/.test(src), 'the finder tries the melody-guided pitch/speed search first');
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
ok(/needVerses=!\(quick\|\|confCover>=0\.8\*dur\)/.test(src), 'the speech model is skipped only when the sound confirmed >= 80 % of the clip');
ok(/1\.5,1\.56\]/.test(src), 'the melody guide reads tempi up to 1.56 (chipmunk clips)');
ok(/fEchoNote:"Found after/.test(src) && /fEchoNote:"وُجد/.test(src), 'the echo note exists in English and Arabic');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
