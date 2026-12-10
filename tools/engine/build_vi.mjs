// Verse index (vi/), design §3.3: where each ayah is heard in every recording, turned around per surah, so a search that
// recognised a surah downloads one small file listing every recording and time where each of its ayat was heard.
//   node tools/engine/build_vi.mjs            reads at/ and vm/, writes vi/SSS.json (1..114) and vi/manifest.json
// vi/SSS.json: {v, build, recs:[code…], a:{ayah:[[rec index, t seconds, level], …]}}  (level 2 = sure, 1 = possible)
//
// Two sources, the more exact first (Dec 2026):
//   at/  the ayah subtitle timings (tools/subs/build.py): the measured start of each ayah part, to 0.1 s. Every
//        occurrence is listed (an ayah recited again later in the same recording is a second entry), level 2.
//   vm/  the verse map (tools/verses/analyse.mjs): one 30 s window every 30-60 s, [t, su, ay, su2, ay2, score, level].
//        Used for the ayat of a recording that at/ does not place (stretches the subtitle build left out).
// Only recordings still in the library are listed (both sources drop removed ones when they are rebuilt).
// Run by the verse-map and subtitles workflows after their merge, so the index never falls behind either.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const VM = path.join(ROOT, 'vm'), AT = path.join(ROOT, 'at'), VI = path.join(ROOT, 'vi');
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const vmMan = readJSON(path.join(VM, 'manifest.json'), {recs: {}}), atMan = readJSON(path.join(AT, 'manifest.json'), {recs: {}});
const bySu = new Map();
const add = (s, code, ay, t, lv) => {
  if (!bySu.has(s)) bySu.set(s, {recs: [], ri: new Map(), a: {}});
  const S = bySu.get(s);
  if (!S.ri.has(code)) { S.ri.set(code, S.recs.length); S.recs.push(code); }
  (S.a[ay] ||= []).push([S.ri.get(code), t, lv]);
};
let fromAt = 0, fromVm = 0;
/* 1. the subtitle timings: per recording, each ayah's start; a later start of the same ayah more than 20 s on counts as
      a repetition (Mujawwad recitations repeat ayat), parts of one ayah closer together are one entry */
const placed = new Map();   // code -> Set("su:ay") placed by at/
for (const [code, r] of Object.entries(atMan.recs || {})) {
  const fid = r[0], d = readJSON(path.join(AT, fid.slice(0, 2), fid + '.json'), null);
  if (!d || !d.p) continue;
  const seen = new Map(), set = new Set();
  for (const [a, , su, ay] of d.p) {
    if (!su || !ay) continue;
    const k = su + ':' + ay, t = Math.round(a / 10) / 10, last = seen.get(k);
    set.add(k);
    if (last != null && t - last < 20) { seen.set(k, t); continue; }
    seen.set(k, t); add(su, code, ay, t, 2); fromAt++;
  }
  placed.set(code, set);
}
/* 2. the verse map, for every recording, for the ayat at/ did not place */
for (const f of fs.readdirSync(VM).filter(f => /^[0-9a-f]{2}\.json$/.test(f))) {
  for (const [code, ws] of Object.entries(readJSON(path.join(VM, f), {}))) {
    if (vmMan.recs && !vmMan.recs[code]) continue;
    const have = placed.get(code) || new Set();
    for (const [t, su, ay, su2, ay2, , lv] of ws) {
      if (!su || !lv) continue;
      /* a window can run from one surah into the next: each part is listed under its own surah */
      const parts = su === su2 ? [[su, ay, ay2]] : [[su, ay, ay + 3], [su2, Math.max(1, ay2 - 3), ay2]];
      for (const [s, a, b] of parts) for (let x = a; x <= b; x++) {
        if (have.has(s + ':' + x)) continue;
        add(s, code, x, t, lv); fromVm++;
      }
    }
  }
}
fs.mkdirSync(VI, {recursive: true});
const build = [atMan.built || '', vmMan.built || ''].sort().pop();
let bytes = 0;
const out = {v: 2, build, surahs: {}};
for (const f of fs.readdirSync(VI).filter(f => /^\d{3}\.json$/.test(f))) fs.unlinkSync(path.join(VI, f));
for (const [s, S] of [...bySu].sort((a, b) => a[0] - b[0])) {
  const txt = JSON.stringify({v: 2, build, recs: S.recs, a: S.a});
  fs.writeFileSync(path.join(VI, String(s).padStart(3, '0') + '.json'), txt);
  bytes += txt.length; out.surahs[s] = [S.recs.length, txt.length];
}
fs.writeFileSync(path.join(VI, 'manifest.json'), JSON.stringify(out));
console.log('surahs', bySu.size, '| entries from subtitle timings', fromAt, '| from the verse map', fromVm, '| bytes', bytes);
