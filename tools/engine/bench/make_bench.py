"""The finder's permanent test set. The passages (refs.json), their edits and the clips that must not match
(negatives.json) are fixed, so two runs can always be compared clip by clip.
    python3 make_bench.py OUTDIR [--cache DIR] [--neg FILE.parquet]
Writes OUTDIR/cases.json for tools/engine/eval/run_finder.js. Truth is by construction: each clip is cut from the app's own
file of that recording at a known second. Every reference gets 5 edits, dealt round so each edit falls on several recordings;
2 of the 5 are also run with the recording and its known copies hidden (then no card may name another performance)."""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
CACHE = opt('--cache', os.path.join(OUT, 'src'))
FAMILIES = {
    'plain': ['clean', 'short8', 'short5', 'quiet30'],
    'bad sound': ['noise0', 'crowd5', 'lowbit8k', 'clipping'],
    'phone in a room': ['phone', 'room_phone_crowd'],
    'echo and hall': ['echo_strong', 'hall', 'hall_rt2'],
    'pitch': ['pitch+3', 'pitch-5', 'pitch+6'],
    'speed': ['tempo1.25', 'tempo0.8', 'slow0.9', 'chipmunk1.3'],
    'speed and pitch, shared video': ['social_pt', 'social_slow_music', 'tiktok_fast', 'tt_res1.15', 'tt_pt1.2'],
    'music': ['music0', 'nasheed3'],
    'echo and pitch': ['mix_echo_pitch', 'echo_pitch-4'],
}
FAM = {v: f for f, vs in FAMILIES.items() for v in vs}
SR = '16000'


def ff(*a):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *map(str, a)], check=True)


def main():
    refs = json.load(open(os.path.join(HERE, 'refs.json'), encoding='utf-8'))
    os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    order = list(FAM); L = []
    # the edits dealt out: step 7 is coprime with the number of edits, so neighbours get different families
    for i, r in enumerate(refs):
        f = os.path.join(CACHE, r['code'].replace(':', '_').replace('.mp3', '') + '.mp3')
        if not os.path.exists(f):
            subprocess.run(['curl', '-sSL', '--fail', '--retry', '5', '-o', f + '.part', r['url']], check=True); os.rename(f + '.part', f)
        L.append(dict(r, file=f, only=[order[(i * 5 + j) * 7 % len(order)] for j in range(5)]))
    lst = os.path.join(OUT, 'list.json'); json.dump(L, open(lst, 'w'))
    subprocess.run([sys.executable, os.path.join(HERE, '..', 'eval', 'make_hard.py'), lst, OUT, '--only', ','.join(order)], check=True)
    cases = json.load(open(os.path.join(OUT, 'cases.json')))
    n = {}
    for c in cases:
        k = n[c['code']] = n.get(c['code'], 0) + 1
        c['family'] = FAM[c['variant']]; c['runs'] = ['present', 'hidden'] if k in (1, 4) else ['present']
    # joined clips (two recordings) and clips that open with silence or a crowd before the recitation
    for j in range(6):
        a, b = L[j * 4 % len(L)], L[(j * 4 + 13) % len(L)]
        o = 'joined-%d.mp3' % j
        ff('-ss', a['at'], '-t', 16, '-i', a['file'], '-ss', b['at'], '-t', 16, '-i', b['file'], '-filter_complex',
           '[0:a]aresample=16000,pan=mono|c0=c0[a];[1:a]aresample=16000,pan=mono|c0=c0[b];[a][b]concat=n=2:v=0:a=1[o]', '-map', '[o]', '-b:a', '96k', os.path.join(OUT, o))
        cases.append(dict(name=o[:-4], file=o, code=a['code'], copies=a.get('copies', []) + b.get('copies', []), variant='joined', family='joined and lead-in', runs=['present'],
                          segments=[dict(a=0, b=16, code=a['code'], copies=a.get('copies', []), at=a['at'], rate=1), dict(a=16, b=32, code=b['code'], copies=b.get('copies', []), at=b['at'], rate=1)]))
        r = L[(j * 4 + 2) % len(L)]; o = 'lead-%d.mp3' % j; other = L[(j * 4 + 9) % len(L)]
        lead = ('anullsrc=r=16000:cl=mono' if j % 2 else None)
        ff(*(('-f', 'lavfi', '-t', 9, '-i', lead) if lead else ('-ss', 60, '-t', 9, '-i', other['file'])), '-ss', r['at'], '-t', 18, '-i', r['file'], '-filter_complex',
           '[0:a]aresample=16000,pan=mono|c0=c0' + ('' if lead else ',areverse,volume=0.6') + '[a];[1:a]aresample=16000,pan=mono|c0=c0[b];[a][b]concat=n=2:v=0:a=1[o]', '-map', '[o]', '-b:a', '96k', os.path.join(OUT, o))
        cases.append(dict(name=o[:-4], file=o, code=r['code'], copies=r.get('copies', []), variant='lead_silence' if lead else 'lead_noise', family='joined and lead-in', runs=['present'],
                          segments=[dict(a=9, b=27, code=r['code'], at=r['at'], rate=1)]))
    # not in the library at all: other reciters, and sound with no recitation
    neg = dict(code='none', copies=[], segments=[], runs=['present'])
    N = json.load(open(os.path.join(HERE, 'negatives.json')))
    pf = opt('--neg', None)
    if pf is None:
        pf = os.path.join(CACHE, 'neg.parquet')
        if not os.path.exists(pf): subprocess.run(['curl', '-sSL', '--fail', '--retry', '5', '-o', pf, 'https://huggingface.co/datasets/%s/resolve/%s/%s' % (N['repo'], N['rev'], N['file'])], check=True)
    import pyarrow.parquet as pq
    T = pq.read_table(pf, columns=['audio']).column('audio')
    for q in N['rows']:
        w = os.path.join(OUT, 'n.wav'); open(w, 'wb').write(T[q['row']].as_py()['bytes'])
        o = 'other-%03d.mp3' % q['row']; ff('-i', w, '-t', 30, '-ac', 1, '-b:a', '96k', os.path.join(OUT, o)); os.unlink(w)
        cases.append(dict(neg, name=o[:-4], file=o, variant='other_reciter', family='not Abdul Basit'))
    for nm, src in (('noise', 'anoisesrc=c=pink:r=16000:a=0.2:d=20:seed=3'),
                    ('music', "aevalsrc='(0.3*sin(2*PI*220*t)+0.2*sin(2*PI*277*t))*(0.6+0.4*sin(2*PI*1.5*t))+0.4*exp(-25*mod(t,0.5))*sin(2*PI*80*t)':s=16000:d=20"),
                    ('silence', 'anullsrc=r=16000:cl=mono')):
        o = 'none-%s.mp3' % nm; ff('-f', 'lavfi', '-t', 20, '-i', src, '-b:a', '96k', os.path.join(OUT, o))
        cases.append(dict(neg, name=o[:-4], file=o, variant=nm, family='no recitation'))
    json.dump(cases, open(os.path.join(OUT, 'cases.json'), 'w'), ensure_ascii=False, indent=0)
    from collections import Counter
    print(len(cases), 'clips,', sum(len(c['runs']) for c in cases), 'runs;', dict(Counter(c['family'] for c in cases)))


main()
