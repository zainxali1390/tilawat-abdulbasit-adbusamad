"""Ayah subtitles for every recording in the app (js/subtitles.js, docs/SUBTITLES.md).

  python build.py list  --out todo.json [--all]          recordings without subtitles yet (or every recording)
  python build.py part  --todo todo.json --part 3 --of 24 --model MODELDIR --out parts/
  python build.py merge --parts parts/                     writes at/manifest.json and at/<ff>/<file>.json

Each recording is listened to by a Quran character model (emit.py) and every stretch of recitation is aligned to the
Quran text (align.py). Only stretches whose alignment matches what the model heard are kept; the rest of the recording
has no subtitle.
  at/manifest.json     {v, built, model, recs: {code: [file, pieces, seconds covered, length, address hash]}, failed: {code: reason}}
  at/<ff>/<file>.json  {p: [[start, end, surah, ayah, first word, last word], ...]}   times in 1/100 s
file = FNV-1a (32 bit) of the code in hex, ff its first two characters (the same function as js/subtitles.js).
"""
import argparse, json, os, sys, time, subprocess, tempfile, datetime
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
AT = os.path.join(ROOT, 'at')
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, 'tools', 'fingerprint'))
MODEL_ID = 'mrmuminov/quran-fastconformer-ctc-ar@8610befc93003013c54570f3c0b5319111dc0d35'


def fnv(code):
    h = 0x811c9dc5
    for b in code.encode('utf-8'): h ^= b; h = (h * 0x01000193) & 0xffffffff
    return '%08x' % h


def readj(f, d):
    try: return json.load(open(f, encoding='utf-8'))
    except Exception: return d


def manifest():
    return readj(os.path.join(AT, 'manifest.json'), {'v': 1, 'recs': {}, 'failed': {}})


def run_request():
    """tools/subs/RUN: a line "all" asks for a full rebuild; it is carried out once per new content of the file (the
    manifest keeps which content it last carried out)"""
    try: txt = open(os.path.join(ROOT, 'tools', 'subs', 'RUN'), encoding='utf-8').read().strip()
    except OSError: return None, False
    return fnv(txt), 'all' in txt.split()


def cmd_list(a):
    import build_index
    recs = build_index.list_recs()
    man = manifest()
    rid, want_all = run_request()
    if want_all and man.get('run') != rid: a.all = True; print('tools/subs/RUN asks for a full rebuild')
    # also a recording whose code now plays another file (a khatma track that moved up a place, replaced audio): the
    # manifest keeps the hash of the address each timing was made from
    moved = lambda r: len(man['recs'][r['code']]) > 4 and man['recs'][r['code']][4] != fnv(r['url'])
    todo = recs if a.all else [r for r in recs if (moved(r) if r['code'] in man['recs'] else r['code'] not in man.get('failed', {}))]
    if a.retry_failed: todo += [r for r in recs if r['code'] in man.get('failed', {})]
    json.dump(todo, open(a.out, 'w'))
    print('recordings', len(recs), '| with subtitles', len(man['recs']), '| to do', len(todo))


def compact(res):
    out = []
    for r in res:
        if not r['ok']: continue
        for p in r['pieces']:
            t0 = int(round(p['t0'] * 100))
            x = [t0, int(round(p['end'] * 100)), p['s'], p['ay'], p['w0'], p['w1']]
            # the start of each later word, in 1/100 s after the piece starts
            if p['w1'] > p['w0']: x.append([int(round(t * 100)) - t0 for t in p['wt'][1:]])
            out.append(x)
    out.sort(key=lambda x: x[0])
    return out


def unplaced(res):
    """stretches where something was recited (or said) that could not be placed: [start, end] in 1/100 s. The app shows
    no ayah there (the last ayah stays through silence, but not through recitation it can't name)"""
    return [[int(round(r['a'] * 100)), int(round(r['b'] * 100))] for r in res if not r['ok']]


def cmd_part(a):
    import emit, align
    todo = json.load(open(a.todo))
    mine = [r for i, r in enumerate(todo) if i % a.of == a.part]
    os.makedirs(a.out, exist_ok=True)
    model = emit.Model(a.model); voc = json.load(open(os.path.join(a.model, 'vocab.json'))); Q = align.Quran()
    res = {}; t0 = time.time(); tmp = tempfile.mkdtemp()
    outf = os.path.join(a.out, 'part-%03d.json' % a.part)
    for i, rec in enumerate(mine):
        raw = os.path.join(tmp, 'a'); tr = time.time()
        try:
            src = rec['url']
            if not src.startswith('http'):
                from urllib.parse import unquote
                src = os.path.join(ROOT, unquote(src))
            else:
                r = subprocess.run(['curl', '-sS', '-L', '--fail', '--retry', '6', '--retry-delay', '10', '--retry-all-errors',
                                    '--connect-timeout', '30', '-m', '2400', '-A', 'abdulbasit-app-indexer', '-o', raw, src])
                if r.returncode != 0: res[rec['code']] = {'err': 'download failed'}; continue
                src = raw
            w = emit.decode(src)
            if len(w) < 16000: res[rec['code']] = {'err': 'could not decode'}; continue
            lp = model.emissions(w)
            al = align.align(Q, w, lp, voc)
            p = compact(al)
            ok = [x for x in al if x['ok']]
            res[rec['code']] = {'len': round(len(w) / 16000, 1), 'p': p, 'u': unplaced(al), 'stretches': len(al), 'ok': len(ok),
                                'url': rec['url'], 'cov': round(sum(x[1] - x[0] for x in p) / 100), 'secs': round(time.time() - tr, 1)}
            print(f"{i + 1}/{len(mine)} {rec['code'][:50]} {len(p)} pieces, {len(ok)}/{len(al)} stretches, "
                  f"{res[rec['code']]['cov']} of {round(len(w) / 16000)} s, {round(time.time() - t0)} s", flush=True)
        except Exception as e:
            res[rec['code']] = {'err': str(e)[-160:]}
        finally:
            try: os.unlink(raw)
            except OSError: pass
        if i % 10 == 9: json.dump(res, open(outf, 'w'))
    json.dump(res, open(outf, 'w'))


def cmd_merge(a):
    import build_index
    man = manifest(); man.setdefault('failed', {})
    os.makedirs(AT, exist_ok=True)
    added = failed = 0
    # no parts folder: nothing new was timed, and the merge only drops recordings no longer in the app
    for f in sorted(os.listdir(a.parts) if os.path.isdir(a.parts) else []):
        if not f.endswith('.json'): continue
        for code, r in readj(os.path.join(a.parts, f), {}).items():
            if 'err' in r:
                if code not in man['recs']: man['failed'][code] = r['err']
                failed += 1; continue
            fid = fnv(code)
            d = os.path.join(AT, fid[:2]); os.makedirs(d, exist_ok=True)
            json.dump({'p': r['p'], 'u': r.get('u', [])}, open(os.path.join(d, fid + '.json'), 'w'), separators=(',', ':'))
            man['recs'][code] = [fid, len(r['p']), r['cov'], r['len']] + ([fnv(r['url'])] if r.get('url') else [])
            man['failed'].pop(code, None); added += 1
    # recordings no longer in the app are dropped
    cur = {r['code'] for r in build_index.list_recs()}
    for code in list(man['recs']):
        if code not in cur:
            fid = man['recs'].pop(code)[0]
            try: os.unlink(os.path.join(AT, fid[:2], fid + '.json'))
            except OSError: pass
    man['built'] = datetime.date.today().isoformat(); man['model'] = MODEL_ID
    man['run'] = run_request()[0]
    json.dump(man, open(os.path.join(AT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    cov = sum(v[2] for v in man['recs'].values()); tot = sum(v[3] for v in man['recs'].values())
    print('added', added, '| failed', failed, '| recordings with subtitles', len(man['recs']),
          '| covered', round(cov / 3600), 'h of', round(tot / 3600), 'h')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
    p = sp.add_parser('list'); p.add_argument('--out', default='todo.json'); p.add_argument('--all', action='store_true'); p.add_argument('--retry-failed', action='store_true')
    p = sp.add_parser('part'); p.add_argument('--todo', default='todo.json'); p.add_argument('--part', type=int, default=0); p.add_argument('--of', type=int, default=1)
    p.add_argument('--model', required=True); p.add_argument('--out', default='parts')
    p = sp.add_parser('merge'); p.add_argument('--parts', default='parts')
    a = ap.parse_args()
    {'list': cmd_list, 'part': cmd_part, 'merge': cmd_merge}[a.cmd](a)
