// The verse matcher's first and last words (js/ayah.js QMATCH.words): which words of the Quran text a transcript starts
// and ends on, and whether the clip starts or ends inside an ayah. Real Quran text (data/quran-uthmani.txt).
//   node test_ayah_words.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const ctx = {console, Math, Set, Map, Int32Array, Uint16Array, Array, String, Object, JSON, isAr: () => false, numFmt: String, fetch: null};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/quran-data.js'), 'utf8') + '\n;this.SURAHS=SURAHS;', ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/ayah.js'), 'utf8') + '\n;this.QMATCH=QMATCH;this.ayahPlace=ayahPlace;', ctx);
const L = fs.readFileSync(path.join(ROOT, 'data/quran-uthmani.txt'), 'utf8').trim().split('\n');
ctx.QMATCH.build(L, ctx.SURAHS.map(x => x[2]));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const line = (su, ay) => { let i = 0; for (let s = 1; s < su; s++) i += ctx.SURAHS[s - 1][2]; return L[i + ay - 1]; };
const plain = s => s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '');   // a speech model writes no vowel marks
const W = (su, ay) => line(su, ay).split(/\s+/);
/* 1. from the middle of 2:255 into the middle of 2:256 */
{ const a = W(2, 255), b = W(2, 256), tx = plain([...a.slice(10), ...b.slice(0, 6)].join(' '));
  const p = ctx.ayahPlace(tx), w = p && ctx.QMATCH.words(p);
  ok(p && p.surah === 2 && p.ayah === 255 && p.ayah2 === 256, `2:255 (middle) – 2:256: placed at ${p && p.surah + ':' + p.ayah + '–' + p.ayah2}`);
  ok(w && plain(w.first).startsWith(plain(a.slice(10, 11).join(' '))), `first words "${w && w.first}" (expected to start "${a[10]}")`);
  ok(w && plain(w.last).endsWith(plain(b[5])), `last words "${w && w.last}" (expected to end "${b[5]}")`);
  ok(w && w.midStart === true && w.midEnd === true, 'starts and ends inside an ayah'); }
/* 2. a whole ayah from its first word (Al-Mulk 67:1-2) */
{ const tx = plain(line(67, 1) + ' ' + line(67, 2)), p = ctx.ayahPlace(tx), w = p && ctx.QMATCH.words(p);
  ok(p && p.surah === 67 && p.ayah === 1 && p.ayah2 === 2, `67:1–2 placed at ${p && p.surah + ':' + p.ayah + '–' + p.ayah2}`);
  ok(w && w.midStart === false && plain(w.first).startsWith(plain(W(67, 1)[0])), `starts at the ayah's first word ("${w && w.first}")`);
  ok(w && w.midEnd === false, `ends at the ayah's last word ("${w && w.last}")`); }
/* 3. a transcript with mistakes (letters dropped and changed), Ar-Rahman 55:1-4 */
{ let tx = plain([55, 55, 55, 55].map((s, i) => line(s, i + 1)).join(' '));
  tx = tx.replace(/ن/g, 'م').replace(/ع/g, '');                      // two kinds of mishearing
  const p = ctx.ayahPlace(tx), w = p && ctx.QMATCH.words(p);
  ok(p && p.surah === 55 && p.ayah <= 2 && p.ayah2 >= 3, `noisy 55:1–4 placed at ${p && p.surah + ':' + p.ayah + '–' + p.ayah2}`);
  ok(w && w.first.length > 0 && w.last.length > 0, `first / last words given ("${w && w.first}" … "${w && w.last}")`); }
/* 3b. one word of the ayah before, then whole ayahs: the first and last words always lie inside the ayahs the card names */
for (const [name, tx] of [['54:55 (last word) + 55:1-4', plain(W(54, 55).slice(-1).join(' ') + ' ' + [1, 2, 3, 4].map(a => line(55, a)).join(' '))],
                          ['2:255 (middle) - 2:256', plain([...W(2, 255).slice(10), ...W(2, 256).slice(0, 6)].join(' '))],
                          ['67:1-2', plain(line(67, 1) + ' ' + line(67, 2))]]) {
  const p = ctx.ayahPlace(tx), w = p && ctx.QMATCH.words(p);
  ok(p && w && p.idx <= w.ayahA && w.ayahA <= w.ayahZ && w.ayahZ <= p.idx2, `${name}: the words lie inside the ayahs named (${p && p.surah + ':' + p.ayah + '–' + p.surah2 + ':' + p.ayah2})`); }
/* 4. a hallucinated repeat (the same two words over and over) gives no words, not a guess */
{ const tx = 'من خفتهم '.repeat(8), p = ctx.ayahPlace(tx) || {pos: 100, end: 140, text: tx}, w = ctx.QMATCH.words(p);
  ok(w === null, 'a hallucinated repeat gives no first / last words'); }
/* 5. a transcript unrelated to the text at the place gives no words */
{ const p = ctx.ayahPlace(plain(line(67, 1) + ' ' + line(67, 2))), w = ctx.QMATCH.words({...p, text: plain(line(2, 255))});
  ok(w === null, 'a transcript that does not align at the place gives no words'); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
