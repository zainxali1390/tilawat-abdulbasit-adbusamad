#!/usr/bin/env python3
"""Index watchdog check (docs/RECOGNITION-LEARNING.md §16).

Compares the recordings in the app (data/areas.js + data/khatma-tracks.json, via
tools/fingerprint/build_index.py) with every index the finder and player use, and
prints which recordings each index is missing. Output: JSON {index: [codes]} on stdout,
also written to --out. Exit code 0 always (the workflow decides what to do).
"""
import argparse, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'fingerprint'))

# index name -> (workflow file, manifest, how to read the set of recordings it holds)
def fp_have(m): return {c for c, d in m.get('recs', []) if d}
def keys(m):
    r = m.get('recs', {})
    return set(r) if isinstance(r, dict) else set(r)
INDEXES = {
    'sound':     ('fingerprint-index.yml', 'fp/manifest.json', fp_have),
    'melody':    ('engine-index.yml',      'mf/manifest.json', keys),
    'melody-h':  ('engine-index.yml',      'mh/manifest.json', keys),
    'verses':    ('verse-map.yml',         'vm/manifest.json', keys),
    'subtitles': ('subtitles.yml',         'at/manifest.json', keys),
}

def library():
    os.chdir(ROOT)
    import build_index
    return {r['code'] for r in build_index.list_recs()}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=None)
    a = ap.parse_args()
    lib = library()
    res = {'library': len(lib), 'missing': {}, 'workflows': {}}
    for name, (wf, path, have) in INDEXES.items():
        try: m = json.load(open(os.path.join(ROOT, path)))
        except Exception: m = {}
        miss = sorted(lib - have(m))
        res['missing'][name] = miss
        if miss: res['workflows'].setdefault(wf, []).append(name)
        print(f'{name:10s} {len(lib) - len(miss)}/{len(lib)}' + (f'  missing {len(miss)}: ' + ', '.join(miss[:8]) + (' …' if len(miss) > 8 else '') if miss else ''), file=sys.stderr)
    s = json.dumps(res, ensure_ascii=False)
    if a.out: open(a.out, 'w').write(s)
    print(s)

if __name__ == '__main__': main()
