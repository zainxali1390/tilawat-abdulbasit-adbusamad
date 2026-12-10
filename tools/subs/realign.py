"""re-run the alignment from saved emissions: realign.py MODELDIR DIR [names...]"""
import sys, os, json, glob, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import emit, align
MD, D = sys.argv[1], sys.argv[2]
voc = json.load(open(os.path.join(MD, 'vocab.json'))); Q = align.Quran()
SRC = json.load(open(os.path.join(D, 'src.json'))) if os.path.exists(os.path.join(D, 'src.json')) else {}
names = sys.argv[3:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(D, '*.npz')))
for n in names:
    base = n[:-4] if n.endswith('-rev') else n
    if base not in SRC: continue
    w = emit.decode(SRC[base])
    if n.endswith('-rev'): w = w[::-1].copy()
    lp = np.load(os.path.join(D, n + '.npz'))['lp'].astype(np.float32)
    r = align.align(Q, w, lp, voc); json.dump(r, open(os.path.join(D, n + '.json'), 'w'))
    ok = [x for x in r if x['ok']]
    print(n, 'stretches', len(r), 'ok', len(ok), 'covered', round(sum(p['end'] - p['t0'] for x in ok for p in x['pieces'])), 'of', round(len(w) / 16000), flush=True)
