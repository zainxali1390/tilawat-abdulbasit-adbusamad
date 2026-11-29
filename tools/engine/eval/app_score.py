"""The app's answer (what the user sees: every card at Confirmed / High / Possible), scored with copies settled.
python3 app_score.py EXACT.jsonl.gz COPY_GROUPS.json [PASSAGE_CHECK local.json ...]
A card is right when it names a recording of the clip or a copy of one; copies are the copy groups plus the pairs the
passage check showed to share a melody line ("any line": through the place or elsewhere; "exact place": through it only).
Original present: per level, right / wrong cards. Hidden runs: cards naming a recording that is neither."""
import json, sys, gzip
from collections import defaultdict
R = [json.loads(l) for l in gzip.open(sys.argv[1], 'rt') if l.strip()]
G = [set(g) for g in json.load(open(sys.argv[2]))['groups']]
loose, strict = set(), set()
for f in sys.argv[3:]:
    for r in json.load(open(f)):
        if r.get('kind') != 'hidden' or r.get('err'): continue
        if r['onLine'] >= 3: loose |= {(r['a'], r['b']), (r['b'], r['a'])}
        if r['onLine'] >= 3 and r.get('agrees'): strict |= {(r['a'], r['b']), (r['b'], r['a'])}
for name, P in (('copies = any shared melody line', loose), ('copies = line through the exact place only', strict)):
    same = lambda a, b: a == b or any(a in g and b in g for g in G) or (a, b) in P
    T = defaultdict(lambda: [0, 0, 0]); nothing = 0; runs_h = 0; bad = []
    for r in R:
        if r.get('error'): continue
        truth = {g['code'] for g in r['segments']} | set(r.get('copies') or [])
        cards = [f for f in (r.get('finder') or []) if f.get('level') in ('confirmed', 'high', 'possible')]
        if not r['hide']:
            if not cards: nothing += 1
            for f in cards: T[f['level']][0 if any(same(f['code'], t) for t in truth) else 1] += 1
        else:
            runs_h += 1
            for f in cards:
                if not any(same(f['code'], t) for t in truth):
                    T[f['level']][2] += 1
                    if f['level'] != 'possible': bad.append((r['name'], f['level'], f['code'][:45]))
    print('\n' + name)
    print('  level        right cards  wrong (present)  wrong (hidden, %d runs)  precision' % runs_h)
    for l in ('confirmed', 'high', 'possible'):
        a, b, c = T[l]; print('  %-11s %8d %12d %16d %16.1f %%' % (l, a, b, c, 100 * a / max(1, a + b + c)))
    print('  clips with no card (original present): %d' % nothing)
    if bad: print('  wrong cards at confirmed/high in hidden runs:', bad[:10])
