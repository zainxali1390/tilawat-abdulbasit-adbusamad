"""timing check without the model: the first aligned letter of each stretch against the moment the voice starts there
(loudness rising above the recording's voiced level - 20 dB)"""
import sys, os, json, glob, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import emit
D = sys.argv[1]; SRC = json.load(open(os.path.join(D, 'src.json')))
allg = []
for f in sorted(glob.glob(os.path.join(D, 'r??.json'))) + sorted(glob.glob(os.path.join(D, 'al-*.json'))):
    n = os.path.basename(f)[:-5]
    if n not in SRC: continue
    w = emit.decode(SRC[n]); hop = 640; m = len(w) // hop
    db = 20 * np.log10(np.sqrt(np.mean(w[:m * hop].reshape(m, hop) ** 2, axis=1) + 1e-12)); lvl = np.percentile(db, 90)
    gaps = []
    for r in json.load(open(f)):
        if not r['ok'] or not r['pieces']: continue
        a = int(r['a'] * 25); b = int(r['b'] * 25)
        on = next((t for t in range(a, b) if db[t] > lvl - 20), None)
        if on is None: continue
        gaps.append(r['pieces'][0]['t0'] - on / 25)
    g = np.array(gaps); allg += gaps
    print(n, len(g), 'median %.2f s, 80%% within %.2f s' % (np.median(g), np.percentile(np.abs(g), 80)))
g = np.array(allg)
print('ALL', len(g), 'median %.2f s | within 0.3 s: %d%% | within 0.5 s: %d%% | over 1 s: %d' % (np.median(g), 100 * np.mean(np.abs(g) <= .3), 100 * np.mean(np.abs(g) <= .5), np.sum(np.abs(g) > 1)))
