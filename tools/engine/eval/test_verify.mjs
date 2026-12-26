// Step 12 functional tests: js/engine/verify.js (pure function, Node).   node test_verify.mjs
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
globalThis.window = undefined; await import(path.join(ROOT, 'js/engine/verify.js')); const V = globalThis.VERIFY;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const C = (code, inl, mel, agree, verse = 'none', ts = {start: 100, end: 120, clipA: 0, clipB: 20, src: 'landmarks'}) => ({code, lm: {inl, span: 15, k: 1, b: 100}, mel: {score: mel, k: 1, at: 100}, agree, verse, ts});
let d = V.decide([C('A', 9, 0.9, true), C('B', 2, 0.5, false)], []);
ok(d.level === 'confirmed' && d.top.code === 'A' && d.reasons[0].k === 'agree', 'confirmed: both alignments agree with >= 6 points');
d = V.decide([C('A', 5, 0.9, true)], []);
ok(d.level === 'high', 'high: agreement with 4-5 points');
d = V.decide([C('A', 3, 0.9, true, 'agree')], []);
ok(d.level === 'high', 'high: agreement with 3 points and the verses agree');
{const st = (shift, clipB) => ({...C('A', 4, 0.85, true, 'none', {start: 72, end: 82, clipA: 0, clipB}), mel: {score: 0.85, k: 1, at: 72, shift}});
d = V.decide([st(10.25, 9.85)], []);
ok(d.level === 'possible', 'no high for a 10 s match that needs a 10-semitone pitch change (the common opening, phone test): possible');
d = V.decide([st(-3, 9.85)], []);
ok(d.level === 'high', 'a 10 s match with a 3-semitone change stays high');
d = V.decide([st(-7, 20)], []);
ok(d.level === 'high', 'a 20 s match with a 7-semitone change (a real pitch edit) stays high');}
d = V.decide([C('A', 5, 0.75, true)], [{code: 'A', level: 'possible', start: 50}]);
ok(d.level === 'possible', 'high needs melody >= 0.8: agreement with 5 points but melody 0.75 stays possible (Step 15)');
d = V.decide([C('A', 3, 0.7, true)], []);
ok(d.level === 'none' && d.reasons[0].k === 'noEvidence', 'none: agreement on only 3 points (measured: 1 right, 26 wrong)');
d = V.decide([C('A', 9, 0.9, true, 'contradict')], []);
ok(d.level === 'possible' && d.reasons.some(r => r.k === 'verseContradict'), 'a contradiction by the verses lowers a strong match to possible');
d = V.decide([C('A', 10, 0.61, true, 'contradict')], []);
ok(d.level === 'none', 'a strong sound match the verses contradict, with a weak melody (0.61): not shown');
{const sh = (shift) => ({...C('A', 7, 0.83, false), mel: {score: 0.83, k: 1.007, at: 100, shift}});
d = V.decide([sh(-3)], []);
ok(d.level === 'possible', 'melody 0.83 + 7 points without agreement, pitch changed 3 semitones: possible');
d = V.decide([sh(7)], []);
ok(d.level === 'none', 'the same with the pitch changed 7 semitones (a slowed clip, original hidden): not shown');}
d = V.decide([C('A', 7, 0, false)], [{code: 'A', level: 'possible'}]);
ok(d.level === 'none', 'the sound search\'s possible with no melody at all and 7 points: not shown');
d = V.decide([C('A', 18, 0, false)], [{code: 'A', level: 'possible'}]);
ok(d.level === 'possible', 'the sound search\'s possible with no melody but 18 points (a crowd): possible');
d = V.decide([C('A', 5, 0.6, false)], [{code: 'A', level: 'possible'}]);
ok(d.level === 'possible', 'the sound search\'s possible with some melody (0.6): possible');
d = V.decide([C('A', 4, 0.85, false)], []);
ok(d.level === 'possible', 'possible: strong melody with landmark support');
{const S = (a, b) => Object.assign(C('A', 6, 0.93, false), {ts: {start: 50, end: 50 + b - a, clipA: a, clipB: b}});
d = V.decide([S(11.6, 17.2)], []);
ok(d.level === 'none', 'the melody route without agreement needs 10 s of the clip: a 5.6 s sub-line is not shown (Dec 2026 hard set)');
d = V.decide([S(9.25, 18.2)], []);
ok(d.level === 'none', 'the melody route without agreement: a 9 s match is not shown (khatma tracks added: 2 wrong cards of 8.2 and 9.0 s)');
d = V.decide([S(0, 10.5)], []);
ok(d.level === 'possible', 'the melody route without agreement: a 10.5 s match is possible');
d = V.decide([S(0, 12)], []);
ok(d.level === 'possible', 'the melody route without agreement: a 12 s match stays possible');
d = V.decide([Object.assign(C('A', 4, 0.85, true), {ts: {start: 50, end: 54, clipA: 0, clipB: 4}})], []);
ok(d.level !== 'none', 'a short match whose sound and melody agree is not held back by the span rule');}
d = V.decide([C('A', 1, 0.3, false)], [{code: 'A', level: 'possible', start: 50}]);
ok(d.level === 'possible' && d.top.ts.src === 'finder', "possible: the finder's own possible, with the finder's time");
d = V.decide([C('B', 5, 0.95, true), C('A', 2, 0.4, false)], [{code: 'A', level: 'confirmed', start: 77, end: 97, clipA: 0, clipB: 20}]);
ok(d.level === 'confirmed' && d.top.code === 'A' && d.top.ts.start === 77, "the finder's confirmed result wins over a weaker engine match, with its time");
d = V.decide([C('A', 12, 0.9, true), C('A2', 8, 0.88, true), C('B', 3, 0.6, false)], []);
ok(d.level === 'confirmed' && d.copies.length === 1 && d.copies[0].code === 'A2', 'a second recording on the same line is listed as a copy, not a rival');
d = V.decide([], [], {voice: {verdict: 'unlike'}});
ok(d.level === 'none' && d.reasons.some(r => r.k === 'voiceUnlike'), 'no match: the voice note is added when the voice is unlike');
d = V.decide([C('A', 1, 0.2, false)], [], {voice: {verdict: 'no-objection'}});
ok(d.level === 'none' && !d.reasons.some(r => r.k === 'voiceUnlike'), 'no match: no voice note otherwise');
ok(V.describe({k: 'agree', inl: 9, span: 15, mel: 90}).includes('9 matching points') && V.describe({k: 'voiceUnlike'}).includes('another reciter'), 'reasons have English text');
/* the verse route (Dec 2026): melody + the exact verses, no sound points */
{const R = V.RULES, ts = {start: 440, end: 470, clipA: 0, clipB: 27, src: 'melody'};
const VR = (code, mel, o = {}) => Object.assign(C(code, 0, mel, false, 'agree', ts), {vexact: true}, o);
d = V.decide([VR('A', R.verseMel + 0.04), C('B', 4, R.verseMel + 0.04 - R.verseMargin - 0.05, false)], []);
ok(d.level === 'possible' && d.top.code === 'A' && d.reasons.some(r => r.k === 'verseExact'), 'verse route: strong melody where the heard ayat are recited, no sound points, no rival near: possible');
d = V.decide([VR('A', R.verseMel + 0.04, {verse: 'none'})], []);
ok(d.level === 'possible', 'verse route: the measured ayah times decide; the verse map having no sure window there is no veto');
d = V.decide([VR('A', R.verseMel + 0.04, {vexact: false})], []);
ok(d.level === 'none', 'verse route: the verses only roughly agree (not at that exact place): not shown');
d = V.decide([VR('A', R.verseMel + 0.04), VR('B', R.verseMel + 0.04 - R.verseMargin + 0.03)], []);
ok(d.level === 'none', 'verse route: another recording of the same ayat comes within ' + R.verseMargin + ': not shown');
d = V.decide([VR('A', R.verseMel + 0.04), C('B', 4, R.verseMel + 0.04 - R.verseMargin + 0.03, false)], []);
ok(d.level === 'possible' && d.top.code === 'A', 'verse route: a chance line elsewhere (not those ayat) only needs to be ' + R.verseMarginAny + ' lower (a phone\'s decode of a user clip: 0.815 against 0.669)');
d = V.decide([VR('A', R.verseMel + 0.04), C('B', 4, R.verseMel + 0.04 - R.verseMarginAny + 0.02, false)], []);
ok(d.level === 'none', 'verse route: any other line within ' + R.verseMarginAny + ' (a melody that fits anywhere): not shown');
d = V.decide([VR('A', R.verseMelLow - 0.02)], []);
ok(d.level === 'none', 'verse route: melody below the threshold: not shown');
d = V.decide([VR('A', R.verseMel - 0.12), C('B', 4, R.verseMel - 0.12 - R.verseMarginLow - 0.01, false)], []);
ok(d.level === 'possible' && d.top.code === 'A', 'verse route, weaker melody (' + R.verseMelLow + '-' + R.verseMel + '): shown as possible when every other line is ' + R.verseMarginLow + ' lower');
d = V.decide([VR('A', R.verseMel - 0.12), C('B', 4, R.verseMel - 0.12 - R.verseMarginLow + 0.03, false)], []);
ok(d.level === 'none', 'verse route, weaker melody: another line within ' + R.verseMarginLow + ': not shown');
d = V.decide([VR('A', R.verseMel - 0.12), VR('B', R.verseMel - 0.12 - R.verseMargin - 0.01)], []);
ok(d.level === 'none', 'verse route, weaker melody: the usual ' + R.verseMargin + ' lead over another recording of the ayat is not enough');
d = V.decide([VR('A', R.verseMel + 0.1, {ts: {start: 440, end: 448, clipA: 0, clipB: R.verseSpan - 1}})], []);
ok(d.level === 'none', 'verse route: the match covers less than ' + R.verseSpan + ' s of the clip: not shown');
d = V.decide([VR('A', R.verseMel + 0.1, {verse: 'contradict'})], []);
ok(d.level === 'none', 'verse route: never when the verses contradict');
d = V.decide([VR('A', R.verseMel + 0.1), C('B', 9, 0.9, true)], []);
ok(d.level === 'confirmed' && d.top.code === 'B', 'verse route: never overrides a recording the sound confirms');}
/* a clear echo: short lines need 10 points (Dec 2026) */
{const R = V.RULES, sh = Object.assign(C('A', 7, 0.86, true), {ts: {start: 64.8, end: 71, clipA: 3.1, clipB: 9.3}});
d = V.decide([sh], [], {echo: 0.17});
ok(d.level === 'none', 'echo: 7 agreeing points over 6 s are not enough (a wrong confirmed card in the hard set)');
d = V.decide([sh], []);
ok(d.level === 'confirmed', 'no echo: the same short line still confirms (short clips, partial copies)');
d = V.decide([Object.assign(C('A', 11, 0.86, true), {ts: sh.ts})], [], {echo: 0.17});
ok(d.level === 'confirmed', 'echo: a short line with ' + R.echoInl + '+ points still confirms');
d = V.decide([C('A', 7, 0.86, true)], [], {echo: 0.17});
ok(d.level === 'confirmed', 'echo: a line over most of the clip is unaffected');
d = V.decide([sh], [{code: 'A', level: 'confirmed', start: 64.8}], {echo: 0.17});
ok(d.level === 'confirmed', 'echo: the sound search\'s own confirmation is kept');}
/* an edit people don't make: speed and pitch changed in ways that don't belong together (Dec 2026, new hard set) */
{const W = (code, inl, mel, agree, k, shift, span) => Object.assign(C(code, inl, mel, agree), {mel: {score: mel, k, shift}, ts: {start: 677, end: 677 + span, clipA: 0, clipB: span}});
d = V.decide([W('A', 6, 0.775, true, 0.788, -12.25, 7)], []);
ok(d.level === 'none', 'odd edit: 6 agreeing points at k 0.79 with pitch -12.25 (a hall clip\'s wrong confirmed card): not shown');
d = V.decide([W('A', 8, 0.808, false, 0.882, 8.25, 12)], []);
ok(d.level === 'none', 'odd edit: melody 0.81 at k 0.88 with pitch +8.25 (a nasheed clip\'s wrong possible card): not shown');
d = V.decide([W('A', 12, 0.9, true, 1.3, -12 * Math.log2(1.3), 20)], []);
ok(d.level === 'confirmed', 'sped up like a tape (k 1.3, pitch +4.5 together): still confirms');
d = V.decide([W('A', 12, 0.9, true, 1.15, -2.5, 20)], []);
ok(d.level === 'confirmed', 'social-media edit (k 1.15, pitch +2.5): still confirms');
d = V.decide([W('A', 12, 0.9, true, 1.0, 8, 20)], []);
ok(d.level === 'confirmed', 'pitch +8 alone: still confirms');
d = V.decide([W('A', 6, 0.775, true, 0.788, -12.25, 7), W('B', 7, 0.85, true, 1.0, 0, 20)], []);
ok(d.level === 'confirmed' && d.top.code === 'B', 'an agreeing line without an odd edit ranks first');
d = V.decide([W('A', 6, 0.775, true, 0.788, -12.25, 7)], [{code: 'A', level: 'confirmed', start: 677}]);
ok(d.level === 'confirmed', 'odd edit: the sound search\'s own confirmation is kept');}
/* a big change of both speed and pitch needs 14 points or melody 0.5 (Dec 2026, fresh edited set) */
{const W = (code, inl, mel, agree, k, shift, span) => Object.assign(C(code, inl, mel, agree), {mel: {score: mel, k, shift}, ts: {start: 752, end: 752 + span, clipA: 0, clipB: span}});
d = V.decide([W('A', 10, 0.308, true, 1.31, -5.75, 16)], []);
ok(d.level !== 'confirmed', 'big edit with weak evidence (x1.31, -5.75, 10 points, melody 0.31): not confirmed');
d = V.decide([W('A', 16, 0.643, true, 1.251, -3.86, 24)], []);
ok(d.level === 'confirmed', 'TikTok x1.25 with 16 points and melody 0.64: still confirms');
d = V.decide([W('A', 14, 0.3, true, 1.31, -5.75, 24)], []);
ok(d.level === 'confirmed', 'big edit with 14 points: still confirms');
d = V.decide([W('A', 10, 0.308, true, 1.31, -5.75, 16)], [{code: 'A', level: 'confirmed', start: 752}]);
ok(d.level === 'confirmed', 'big edit: the sound search\'s own confirmation is kept');}
/* a short match at a recording's opening is not High (Dec 2026) */
{const O = (start, span) => Object.assign(C('A', 4, 0.814, true), {mel: {score: 0.814, k: 0.85, shift: 0.18}, ts: {start, end: start + span, clipA: 0, clipB: span}});
d = V.decide([O(1.75, 5.18)], []);
ok(d.level !== 'high' && d.level !== 'confirmed', 'opening: 4 points over 5 s in the first 20 s of a recording is not High');
d = V.decide([O(2.0, 7.9)], []);
ok(d.level === 'high', 'opening: 8 s at a recording\'s start can still be High');
d = V.decide([O(300, 5.18)], []);
ok(d.level === 'high', 'the same short match away from the opening can still be High');}
/* a short, thin match needs melody 0.8 to confirm (Dec 2026, fresh edited set, hidden) */
{const T = (inl, mel, span) => Object.assign(C('A', inl, mel, true, 'agree'), {mel: {score: mel, k: 0.89, shift: 2}, ts: {start: 1418, end: 1418 + span, clipA: 0, clipB: span}});
d = V.decide([T(6, 0.747, 4.95)], []);
ok(d.level !== 'confirmed', 'thin: 6 points over 5 s with melody 0.75 is not confirmed');
d = V.decide([T(6, 0.863, 5)], []);
ok(d.level === 'confirmed', 'thin: 6 points over 5 s with melody 0.86 still confirms');
d = V.decide([T(8, 0.761, 5.8)], []);
ok(d.level === 'confirmed', 'thin: 8 points still confirms');
d = V.decide([T(6, 0.747, 9)], []);
ok(d.level === 'confirmed', 'thin: 9 s of the clip still confirms');
d = V.decide([T(6, 0.747, 4.95)], [{code: 'A', level: 'confirmed', start: 1418}]);
ok(d.level === 'confirmed', 'thin: the sound search\'s own confirmation is kept');}
{const o = (inl, k, shift) => [{...C('A', inl, 0.6, false), mel: {score: 0.6, k, at: 100, shift}}], f = [{code: 'A', level: 'possible', start: 50}];
ok(V.decide(o(6, 1.11, -12.3), f).level === 'none', 'the sound search\'s weak possible with an edit people don\'t make: not shown');
ok(V.decide(o(6, 1.11, -1.8), f).level === 'possible', 'the same with a plain speed-up stays possible');
ok(V.decide(o(14, 1.11, -12.3), f).level === 'possible', 'with 14 points it stays possible');}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
