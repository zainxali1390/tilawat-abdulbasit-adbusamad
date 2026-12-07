"""Score the hard-edit set (make_hard.py) from run_finder.js output: per edit, how many clips the app found (the right
recording or a known copy, at Confirmed / High / Possible, with the clip's start placed within 1 s: the card's start minus its clipA, so a clip that opens on a pause counts), and the wrong cards.
    python3 hard_score.py OUT.jsonl [OUT2.jsonl ...]        (several files: shards of one run)
    python3 hard_score.py --compare BEFORE.jsonl AFTER.jsonl  (per edit, before → after)
    --copies FILE (repeatable): copies found by hard_copies.mjs count as right (keyed by clip name, both runs), at their
             own place (hard_copies.mjs checks the copy at the card's start); pass the copies of the same run
    --start: a card also counts when its start is within 1 s of the clip's own start (Dec 2026: on speed-changed clips the
             card's start can be right while its clip offset comes from a less exact alignment)"""
import json, sys
from collections import defaultdict, OrderedDict

LV = ('confirmed', 'high', 'possible')


START = False
COPIES = {}   # --copies FILE (hard_copies.mjs): {clip name: [codes shown to hold the same audio]}


def load(files):
    """one line per clip and run (a shard restarted after a page error can repeat a clip: the last line counts)"""
    R = {}
    for f in files:
        for l in open(f):
            if l.strip():
                r = json.loads(l)
                R[(r['name'], r['hide'])] = r
    return list(R.values())


def score(R):
    T = OrderedDict()
    for r in sorted(R, key=lambda r: r['name']):
        v = r['variant'] + (' (hidden)' if r['hide'] else '')
        t = T.setdefault(v, defaultdict(int))
        t['n'] += 1
        ok = {r['code'], *(r.get('copies') or []), *COPIES.get(r['name'], [])}
        at, k = r['segments'][0]['at'], r['segments'][0].get('rate', 1)
        cards = [c for c in r.get('list') or [] if c.get('level') in LV]
        # a copy holds the audio at its own place, so the original's times do not apply: hard_copies.mjs has already
        # checked that copy's melody at the card's own start (within 3 s), so a card naming it is right at its place
        cp = set(COPIES.get(r['name'], [])) - {r['code']}
        right = [c for c in cards if c['code'] in ok and c.get('start') is not None and (c['code'] in cp or abs(c['start'] - (c.get('clipA') or 0) * k - at) <= 1.0 or (START and abs(c['start'] - at) <= 1.0))]
        if right:
            best = min(LV.index(c['level']) for c in right)
            t[LV[best]] += 1
        for c in cards:
            if c['code'] not in ok:
                t['wrong_' + c['level']] += 1
        t['ms'] += r.get('ms', 0)
    return T


def row(t):
    return '%3d  %4d %4d %4d   %4d   %3d/%3d/%3d  %5.1f' % (t['n'], t['confirmed'], t['high'], t['possible'], t['confirmed'] + t['high'] + t['possible'],
                                                          t['wrong_confirmed'], t['wrong_high'], t['wrong_possible'], t['ms'] / max(1, t['n']) / 1000)


if '--start' in sys.argv:
    START = True
    sys.argv.remove('--start')
while '--copies' in sys.argv:
    i = sys.argv.index('--copies')
    for k, v in json.load(open(sys.argv[i + 1])).items():
        COPIES.setdefault(k, []).extend(v)
    del sys.argv[i:i + 2]
H = 'edit                    n  conf high poss  found   wrong c/h/p  secs'
if sys.argv[1] == '--compare':
    A, B = score(load([sys.argv[2]])), score(load([sys.argv[3]]))
    print('edit                  n   found before -> after   (confirmed before -> after)   wrong c/h before -> after')
    tot = defaultdict(int)
    for v in B:
        a, b = A.get(v, defaultdict(int)), B[v]
        fa, fb = sum(a[l] for l in LV), sum(b[l] for l in LV)
        tot['fa'] += fa; tot['fb'] += fb; tot['ca'] += a['confirmed']; tot['cb'] += b['confirmed']; tot['n'] += b['n']
        print('%-20s %3d   %3d -> %3d            (%3d -> %3d)              %d/%d -> %d/%d' % (v, b['n'], fa, fb, a['confirmed'], b['confirmed'],
              a['wrong_confirmed'], a['wrong_high'], b['wrong_confirmed'], b['wrong_high']))
    print('%-20s %3d   %3d -> %3d            (%3d -> %3d)' % ('ALL', tot['n'], tot['fa'], tot['fb'], tot['ca'], tot['cb']))
else:
    T = score(load(sys.argv[1:]))
    print(H)
    tot = defaultdict(int)
    for v, t in T.items():
        print('%-20s %s' % (v, row(t)))
        for k, x in t.items():
            tot[k] += x
    print('%-20s %s' % ('ALL', row(tot)))
