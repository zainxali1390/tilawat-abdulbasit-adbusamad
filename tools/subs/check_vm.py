"""agreement of aligned pieces with the verse map (vm/, a different model: Whisper base, 30 s windows)"""
import sys, json, glob, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from align import ROOT
SZ = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surah_sizes.json')))
G = [0]
for n in SZ: G.append(G[-1] + n)
gi = lambda s, a: G[s - 1] + a - 1
def shard(code):
    h = 0x811c9dc5
    for b in code.encode(): h ^= b; h = (h * 0x01000193) & 0xffffffff
    return h % 64
def vmof(code):
    return json.load(open(os.path.join(ROOT, 'vm', '%02x.json' % shard(code)))).get(code)
def check(code, res):
    w = vmof(code)
    if not w: return None
    agree = dis = 0; bad = []
    for r in res:
        for p in r['pieces']:
            if p['s'] == 0: continue
            t = (p['t0'] + p['end']) / 2
            win = [x for x in w if x[0] <= t < x[0] + 30 and x[6] == 2 and x[1]]
            if not win: continue
            g = gi(p['s'], p['ay'])
            ok = any(gi(x[1], x[2]) - 3 <= g <= gi(x[3], x[4]) + 3 for x in win)
            if ok: agree += 1
            else: dis += 1; bad.append((round(t, 1), p['s'], p['ay'], [x[1:5] for x in win]))
    return agree, dis, bad
if __name__ == '__main__':
    lst = {os.path.basename(x['file']).split('.')[0]: x['code'] for x in json.load(open(sys.argv[1]))}
    for f in sorted(glob.glob(os.path.join(sys.argv[2], 'r??.json'))):
        name = os.path.basename(f)[:-5]
        print(name, lst.get(name), check(lst[name], json.load(open(f))) if name in lst else '')
