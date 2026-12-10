"""emissions + alignment for local files; saves emissions (npz) and the alignment (json) next to OUT"""
import sys, json, os, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import emit, align
MD, OUT = sys.argv[1], sys.argv[2]
files = sys.argv[3:]
os.makedirs(OUT, exist_ok=True)
m = emit.Model(MD); voc = json.load(open(os.path.join(MD, 'vocab.json'))); Q = align.Quran()
for f in files:
    name = os.path.splitext(os.path.basename(f))[0]
    for rev in (False, True):
        tag = name + ('-rev' if rev else '')
        npz = os.path.join(OUT, tag + '.npz')
        w = emit.decode(f)
        if rev: w = w[::-1].copy()
        if os.path.exists(npz): lp = np.load(npz)['lp']
        else:
            t = time.time(); lp = m.emissions(w); np.savez_compressed(npz, lp=lp.astype(np.float16)); print(tag, 'emit', round(time.time() - t, 1), 's', round(len(w) / 16000), 's audio', flush=True)
        r = align.align(Q, w, lp.astype(np.float32), voc)
        json.dump(r, open(os.path.join(OUT, tag + '.json'), 'w'))
        ok = [x for x in r if x['ok']]
        print(tag, 'stretches', len(r), 'ok', len(ok), 'covered s', round(sum(p['end'] - p['t0'] for x in ok for p in x['pieces'])), 'of', round(len(w) / 16000), flush=True)
