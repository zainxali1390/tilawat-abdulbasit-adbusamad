"""Scores a benchmark run and compares it, clip by clip, with the saved baseline.
    python3 score.py RUN.0.jsonl RUN.1.jsonl ...        the table, then the gate (exit 1 when the gate fails)
    python3 score.py --save RUN.*.jsonl                 also makes this run the baseline (baseline.json)
    --times                                             compare times too (only for the same machine and number in parallel)
Found: a card (Confirmed, High or Possible) names the right recording or a known copy (refs.json), or an engine "same
audio" copy of it. Placed: for the recording itself, the card's start is within 1.5 s of the truth. Wrong: a card naming
anything else. A clip that could not be run is an ERROR and fails the gate: it never counts as a miss or a pass."""
import json, os, sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__)); BASE = os.path.join(HERE, 'baseline.json')
LV = ('confirmed', 'high', 'possible')
flags = [a for a in sys.argv[1:] if a.startswith('--')]; files = [a for a in sys.argv[1:] if not a.startswith('--')]
KNOWN = {r['code']: set(r.get('copies', [])) for r in json.load(open(os.path.join(HERE, 'refs.json'), encoding='utf-8'))}


def one(r):
    """[verdict per segment], placed, wrong cards, seconds until the first card (or the end)"""
    cards = [c for c in r.get('list') or [] if c.get('level') in LV]
    right = set(); seg = []; placed = None
    for s in r['segments'] if not r['hide'] else []:
        ok = {s['code']} | KNOWN.get(s['code'], set()); best = None
        for i, c in enumerate(cards):
            if c['code'] not in ok and not ok & set(c.get('copies') or []): continue
            # in a joined clip the card must be about this part of the clip
            a, b = c.get('clipA') or 0, c.get('clipB'); b = s['b'] if b is None else b
            if min(b, s['b']) - max(a, s['a']) <= 0: continue
            right.add(i)
            if best is None or LV.index(c['level']) < LV.index(best): best = c['level']
            if c['code'] == s['code']:
                e = abs(c['start'] - (s['at'] + (a - s['a']) * s.get('rate', 1))); placed = (placed is not False) and e <= 1.5
        seg.append(best or 'miss')
    known = set().union(*[{s['code']} | KNOWN.get(s['code'], set()) for s in r['segments']]) if r['segments'] else set()
    wrong = [[c['level'], c['code'], round(c.get('start') or 0, 1)] for i, c in enumerate(cards) if i not in right and not (c['code'] in known and not r['hide'])]
    t = (r.get('times') or {}).get('first') or r['ms']
    return dict(v=seg, placed=placed, wrong=wrong, t=round(t / 1000, 1), end=round(r['ms'] / 1000, 1), fam=r.get('family') or r['variant'], var=r['variant'], err=r.get('error'))


R = {}
for f in files:
    for l in open(f, encoding='utf-8'):
        if l.strip():
            r = json.loads(l); R[r['name'] + ('|hidden' if r['hide'] else '')] = one(r)
med = lambda x: sorted(x)[len(x) // 2] if x else 0
p90 = lambda x: sorted(x)[int(len(x) * .9)] if x else 0
F = defaultdict(list)
for k, x in R.items(): F['recording hidden' if k.endswith('|hidden') else x['fam']].append(x)
print('%-32s %5s %6s %6s %6s %6s %6s %6s  %s' % ('family', 'parts', 'found', 'conf.', 'high', 'poss.', 'placed', 'wrong', 'card s (median, 90 %)'))
tot = [0] * 7
for f, xs in sorted(F.items(), key=lambda z: (z[0] in ('recording hidden', 'not Abdul Basit', 'no recitation'), z[0])):
    v = [s for x in xs for s in x['v']]; pl = [x['placed'] for x in xs if x['placed'] is not None]
    row = [len(v), sum(s != 'miss' for s in v)] + [v.count(l) for l in LV] + [sum(pl)]; w = sum(len(x['wrong']) for x in xs)
    for i, n in enumerate(row + [w]): tot[i] += n
    print('%-32s %5s %6s %6s %6s %6s %6s %6d  %5.1f %5.1f   (%d runs)' % (f, *([x or '-' for x in row] if v else ['-'] * 6), w, med([x['t'] for x in xs]), p90([x['t'] for x in xs]), len(xs)))
print('%-32s %5d %6d %6d %6d %6d %6d %6d' % ('all', *tot))
errs = [k for k, x in R.items() if x['err']]
W = [(k, *w) for k, x in R.items() for w in x['wrong']]
for w in W: print('  wrong card:', *w)
for k, x in R.items():
    if 'miss' in x['v']: print('  not found:', k, x['v'] if len(x['v']) > 1 else '', '%s s' % x['end'])
for k in errs: print('  ERROR:', k, R[k]['err'])

fail = ['%d clips could not be run' % len(errs)] if errs else []
if os.path.exists(BASE) and '--save' not in flags:
    B = json.load(open(BASE, encoding='utf-8'))['runs']; both = [k for k in B if k in R]
    if len(both) < len(B): fail.append('%d of the baseline\'s runs are missing' % (len(B) - len(both)))
    val = lambda s: 3 - LV.index(s) if s in LV else 0
    lost = [k for k in both for a, b in zip(B[k]['v'], R[k]['v']) if a != 'miss' and b == 'miss']; won = [k for k in both for a, b in zip(B[k]['v'], R[k]['v']) if a == 'miss' and b != 'miss']
    down = [k for k in both for a, b in zip(B[k]['v'], R[k]['v']) if 0 < val(b) < val(a)]; up = [k for k in both for a, b in zip(B[k]['v'], R[k]['v']) if 0 < val(a) < val(b)]
    neww = [k for k in both if any(w[0] != 'possible' for w in R[k]['wrong']) and not any(w[0] != 'possible' for w in B[k]['wrong'])]
    wp = [sum(len(X[k]['wrong']) for k in both) for X in (B, R)]
    un = [k for k in both if B[k]['placed'] and R[k]['placed'] is False]
    print('\nagainst the baseline (%d runs):' % len(both))
    print('  found that were not:', won or 'none', '\n  lost:', lost or 'none', '\n  surer:', len(up), '| less sure:', len(down), down[:12], '\n  wrong cards: %d -> %d' % tuple(wp))
    if neww: fail.append('new wrong Confirmed or High cards: %s' % neww)
    if len(lost) > len(won): fail.append('more clips lost (%d) than gained (%d)' % (len(lost), len(won)))
    if wp[1] > wp[0]: fail.append('more wrong cards')
    if len(un) > 1: fail.append('start time now wrong: %s' % un)
    if '--times' in flags:
        T = [sum(X[k]['t'] for k in both) / len(both) for X in (B, R)]; print('  seconds until the card, mean: %.1f -> %.1f' % tuple(T))
        if T[1] > T[0] * 1.1: fail.append('more than 10 % slower')
if '--save' in flags:
    if errs: sys.exit('not saved: some clips could not be run')
    json.dump({'runs': dict(sorted(R.items()))}, open(BASE, 'w', encoding='utf-8'), ensure_ascii=False, indent=0); print('saved as the baseline:', len(R), 'runs')
print('\nGATE:', 'FAIL: ' + '; '.join(fail) if fail else 'pass')
sys.exit(1 if fail else 0)
