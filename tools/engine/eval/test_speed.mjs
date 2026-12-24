// The faster fingerprint and vote (24 Dec 2026) give exactly what an earlier version gave, on real clips and the real index.
//   node test_speed.mjs OLDTREE CLIP...     OLDTREE: a folder with that version's js/ (git archive COMMIT js | tar x -C OLDTREE)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import {execFileSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const [OLD, ...CLIPS] = process.argv.slice(2);
/* the pure part of finder.js: from the parser to the search plan, without the page */
function load(tree) {
  const src = fs.readFileSync(path.join(tree, 'js/finder.js'), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  const c = vm.createContext({console, performance}); c.globalThis = c;
  vm.runInContext(fs.readFileSync(path.join(tree, 'js/fp.js'), 'utf8'), c);
  vm.runInContext(fs.readFileSync(path.join(tree, 'js/engine/match.js'), 'utf8'), c);
  vm.runInContext('const FINDER={exclude:null},SEC_PER_FRAME=FPRINT.FP.hop/FPRINT.FP.sr;' + cut('const finderParse=', 'function finderShard(') +
    cut('const FINDER_FUZZ=', '/* ---------- the verse-narrowed') + cut('const finderEditDens=', '/* speed: the index parts the next') +
    ';globalThis.F={finderParse,finderVote,finderPlan,finderEditList,finderEditDens,finderNb,FINDER_FUZZ,FINDER}', c);
  return c;
}
const A = load(OLD), B = load(ROOT), raw = new Map();
const bin = s => { if (!raw.has(s)) { const h = s.toString(16).padStart(4, '0'), f = path.join(ROOT, 'fp/s', h.slice(0, 2), h.slice(2) + '.bin'), b = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(32); raw.set(s, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } return raw.get(s); };
let bad = 0, n = 0, maxCand = 0; const T = {planA: 0, planB: 0, voteA: 0, voteB: 0, pairsA: 0, pairsB: 0};
const time = (k, f) => { const t = performance.now(), r = f(); T[k] += performance.now() - t; return r; };
for (const clip of CLIPS) {
  const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', clip, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-']), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), dur = x.length / 8000;
  const tries = [['r', 1], ['f', 1], ['e', [0, 1]], ['e', [5, 1]], ...A.F.finderEditList(dur)];
  for (const [m, f, dn] of tries) {
    const fuzz = m === 'f', bud = dn === 2 ? 1800 : dn ? 4000 : 600;
    const [pa, pb] = [['planA', A], ['planB', B]].map(([k, L]) => time(k, () => L.F.finderPlan(x, f, fuzz ? 'r' : m, bud, L.F.finderEditDens(dn))));
    n++; const same = (p, q, w) => { if (JSON.stringify(p) !== JSON.stringify(q)) { bad++; console.log('DIFFERENT', path.basename(clip), m, f, w); } };
    same(pa.blocks, pb.blocks, 'landmarks');
    const need = new Set(pa.blocks.flatMap(b => b.lms.flatMap(l => (fuzz ? A.F.FINDER_FUZZ : [0]).map(d => A.F.finderNb(l[0], d)).filter(h => h >= 0).map(h => h >> 4))));
    const sh = L => new Map([...need].map(s => [s, L.F.finderParse(bin(s))])), sa = sh(A), sb = sh(B);
    for (const ex of [null, new Set([5, 400, 401])]) { A.F.FINDER.exclude = B.F.FINDER.exclude = ex;
      const va = pa.blocks.map(b => time('voteA', () => A.F.finderVote(b.lms, sa, 2, fuzz))), vb = pb.blocks.map(b => time('voteB', () => B.F.finderVote(b.lms, sb, 2, fuzz)));
      same(va, vb, 'candidates');
      if (!ex && va[0] && va[0][0]) { const rec = va[0][0].rec, R = (p, s) => ({blocks: p.blocks, shards: s, man: {tunit: 2}});
        same(time('pairsA', () => A.MATCH.lmPairs(R(pa, sa), rec, 0.032)), time('pairsB', () => B.MATCH.lmPairs(R(pb, sb), rec, 0.032)), 'pairs'); } }
  }
}
for (const k in T) T[k] = Math.round(T[k]);
console.log(bad ? 'FAIL' : 'PASS', `${n} searches, ${bad} different`, JSON.stringify(T)); process.exit(bad ? 1 : 0);
