"""Ayah timings of one recording, from the Quran CTC model's character posteriors (emit.py).

1. Stretches of voice: the recording is cut at pauses (low energy AND the model hears no letter for >= 0.32 s). A reciter
   repeats or jumps only after a pause, so each stretch is one continuous piece of the Quran text.
2. Where each stretch is in the Quran: its greedy transcript votes with letter 5-grams for places in the whole text
   (data/quran-uthmani.txt); the best places, plus the text right after the previous stretch, are checked by alignment.
3. Alignment: CTC Viterbi of the stretch against that text, free start and end (any part of an ayah), a letter may be
   skipped at a cost (silent letters of the Uthmani spelling, letters the model drops). Score = how far the aligned path
   is below the model's own best reading, per frame (0 = the stretch is exactly that text).
4. Kept only when the alignment is close to the model's own reading and covers enough letters; otherwise the stretch
   has no subtitle. Each kept stretch gives pieces (surah, ayah, first word, last word, start, end) with the ayah
   boundaries inside it taken from the alignment path.
"""
import numpy as np, json, unicodedata, os, re
from collections import defaultdict

FPS = 25
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))

# letter classes (both the model's vocabulary and the Quran text are reduced to these): alef and hamza forms are one
# class (editions differ in how they write hamza and the alef of wasl), alef maqsura with yeh
CLS = {}
for ch in 'اأإآٱءؤئ': CLS[ch] = 'A'
for ch in 'يى': CLS[ch] = 'Y'
for ch in 'بةتثجحخدذرزسشصضطظعغفقكلمنهو': CLS[ch] = ch
LETTERS = sorted(set(CLS.values()))
LI = {c: i for i, c in enumerate(LETTERS)}
NC = len(LETTERS)
SILENT = '۟'   # small high rounded zero: the letter before it is not pronounced


def norm_letters(text):
    """[(class index, char position)] of the pronounced letters"""
    out = []
    chars = list(text)
    for i, ch in enumerate(chars):
        c = CLS.get(ch)
        if c is None: continue
        if i + 1 < len(chars) and chars[i + 1] == SILENT: continue
        if i + 2 < len(chars) and chars[i + 2] == SILENT and unicodedata.category(chars[i + 1]) == 'Mn': continue
        out.append(LI[c])
    return out


class Quran:
    def __init__(self):
        lines = open(os.path.join(ROOT, 'data/quran-uthmani.txt'), encoding='utf8').read().strip().split('\n')
        sizes = json.load(open(os.path.join(HERE, 'surah_sizes.json')))
        self.ayahs = []   # (surah, ayah, text)
        i = 0
        for s, n in enumerate(sizes, 1):
            for a in range(1, n + 1):
                self.ayahs.append((s, a, lines[i])); i += 1
        assert i == len(lines) == 6236
        # the isti'adha and the basmala said before a surah: their own entries (surah 0), so a basmala before a surah is
        # never shown as Al-Fatihah 1:1 (the same words); Al-Fatihah's own first ayah is decided by what follows
        self.ayahs.append((0, 0, 'أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيۡطَٰنِ ٱلرَّجِيمِ'))
        self.ayahs.append((0, 1, lines[0]))
        # one long letter string: per letter its ayah index and word index within the ayah
        L, A, W = [], [], []
        # the basmala recited before every surah except Al-Fatihah (its own ayah 1) and At-Tawbah (none) is part of the
        # text, as entry (0, 1), so "basmala + the surah's first words" is one continuous stretch of text
        BAS = len(self.ayahs) - 1
        self.BAS = BAS
        order = []
        for ai, (s, a, t) in enumerate(self.ayahs):
            if s > 1 and a == 1 and s != 9: order.append(BAS)
            if s or ai < BAS: order.append(ai)
        order.append(BAS)
        self.spans = []           # (ayah index, first letter, end letter) in text order
        for ai in order:
            s, a, t = self.ayahs[ai]; st = len(L)
            for wi, w in enumerate(t.split()):
                for c in norm_letters(w):
                    L.append(c); A.append(ai); W.append(wi)
            self.spans.append((ai, st, len(L)))
        self.span_of = np.zeros(len(L), dtype=np.int32)
        for k, (ai, a0, a1) in enumerate(self.spans): self.span_of[a0:a1] = k
        self.L = np.array(L, dtype=np.int16); self.A = np.array(A, dtype=np.int32); self.W = np.array(W, dtype=np.int16)
        self.nwords = [len(t.split()) for (_, _, t) in self.ayahs]
        # 5-gram index
        self.K = 5
        key = np.zeros(len(L) - self.K + 1, dtype=np.int64)
        for k in range(self.K): key = key * NC + self.L[k:len(L) - self.K + 1 + k]
        self.idx = defaultdict(list)
        for p, kk in enumerate(key.tolist()): self.idx[kk].append(p)

    def candidates(self, letters, top=6):
        """places in the text the greedy letters vote for: [(start letter position)]"""
        self.near = 0
        if len(letters) < self.K: return []
        votes = defaultdict(int)
        for i in range(len(letters) - self.K + 1):
            kk = 0
            for k in range(self.K): kk = kk * NC + letters[i + k]
            ps = self.idx.get(kk)
            if not ps or len(ps) > 400: continue
            for p in ps: votes[(p - i) // 8] += 1
        best = sorted(votes.items(), key=lambda x: -x[1])
        self.near = sum(1 for b, v in best if best and v >= 0.8 * best[0][1])   # places almost as good (repeated text)
        out = []
        for b, v in best:
            if v < 2: break
            if any(abs(b - o) <= 3 for o in out): continue
            out.append(b)
            if len(out) >= top: break
        return [b * 8 for b in out]


def class_logprobs(lp, vocab):
    """[frames, NC + 1] log-probs: the letter classes and (last) everything that is no letter (blank, space, marks)"""
    groups = defaultdict(list)
    for i, ch in enumerate(vocab):
        c = CLS.get(ch)
        groups[LI[c] if c is not None else NC].append(i)
    groups[NC].append(len(vocab))   # the CTC blank (last id)
    out = np.empty((lp.shape[0], NC + 1), dtype=np.float32)
    for c in range(NC + 1):
        ids = groups.get(c)
        out[:, c] = np.logaddexp.reduce(lp[:, ids], axis=1) if ids else -30.0
    return out


SKIP = 4.0


def viterbi(cl, ref):
    """CTC Viterbi of frames cl [T, NC+1] against letters ref, free start and end, one-letter skips at cost SKIP.
    Returns (score, first letter, last letter, per-letter first frame)"""
    T, L = cl.shape[0], len(ref)
    S = 2 * L + 1
    lab = np.full(S, NC, dtype=np.int64); lab[1::2] = ref
    em = cl[:, lab]                                   # [T, S]
    isl = np.zeros(S, bool); isl[1::2] = True
    same2 = np.zeros(S, bool); same2[3::2] = ref[1:] == ref[:-1]
    NEG = -1e9
    d = em[0].copy()                                  # free start anywhere
    bp = np.zeros((T, S), dtype=np.int8)
    for t in range(1, T):
        c0 = d
        c1 = np.concatenate([[NEG], d[:-1]])
        c2 = np.concatenate([[NEG, NEG], d[:-2]]); c2[~isl | same2] = NEG
        c3 = np.concatenate([[NEG] * 3, d[:-3]]) - SKIP; c3[~isl] = NEG
        c4 = np.concatenate([[NEG] * 4, d[:-4]]) - SKIP; c4[~isl] = NEG
        st = np.stack([c0, c1, c2, c3, c4])
        a = st.argmax(0); bp[t] = a
        d = st[a, np.arange(S)] + em[t]
    end = int(d.argmax()); score = float(d[end])
    # back-trace: the frame each letter state is first entered
    s = end; first = {}
    for t in range(T - 1, -1, -1):
        if s % 2 == 1: first[s // 2] = t
        if t == 0: break
        s -= int(bp[t, s])
    letters = sorted(first)
    return score, (letters[0] if letters else None), (letters[-1] if letters else None), first


def stretches(wave, cl, sr=16000):
    """[(frame a, frame b)] voiced stretches between pauses"""
    T = cl.shape[0]
    hop = sr // FPS
    n = min(T, len(wave) // hop)
    rms = np.sqrt(np.mean(wave[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    voiced_level = np.percentile(db, 90)
    quiet = db < voiced_level - 25
    noletter = cl[:n, NC] > np.log(0.97)
    pause = quiet & noletter
    # a pause is >= 8 frames (0.32 s) of quiet with no letter heard
    out = []; a = None; run = 0
    for t in range(n):
        if pause[t]:
            run += 1
            if run == 8 and a is not None:
                out.append((a, t - 7)); a = None
        else:
            if a is None: a = t
            run = 0
    if a is not None: out.append((a, n))
    # long stretches (no pause for > 30 s, e.g. a crowd or a continuous recording) are cut at their quietest letter-free point
    res = []
    for a, b in out:
        while b - a > 30 * FPS:
            w = cl[a + 10 * FPS:a + 30 * FPS, NC] + 0.0 - 0.0 * db[a + 10 * FPS:a + 30 * FPS]
            cut = a + 10 * FPS + int(np.argmax(w - db[a + 10 * FPS:a + 30 * FPS] / 20.0))
            res.append((a, cut)); a = cut
        if b - a >= 10: res.append((a, b))
    return res


def greedy_letters(cl):
    g = cl.argmax(1); out = []; p = -1
    for x in g:
        if x != p and x != NC: out.append(int(x))
        p = x
    return out


def edit(a, b):
    """Levenshtein distance"""
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i] + [0] * len(b)
        for j, y in enumerate(b, 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x != y))
        prev = cur
    return prev[-1]


def place(Q, c, best_ref, ra, rb, ctx):
    ref = Q.L[ra:rb].astype(np.int64)
    if len(ref) < 2: return None
    sc, fl, ll, first = viterbi(c, ref)
    if fl is None: return None
    return ((best_ref - sc) / len(c), ra + fl, ra + ll, {ra + k: v for k, v in first.items()}, ctx)


BRIDGE_ED, BRIDGE_DEF, BRIDGE_GAP = 0.30, 0.10, 400


def align(Q, wave, lp, vocab, maxdef=0.35, minletters=6):
    cl = class_logprobs(lp, vocab)
    segs = stretches(wave, cl)
    res = []
    prev_end = None; last_ok = -9
    for a, b in segs:
        c = cl[a:b]
        gl = greedy_letters(c)
        if len(gl) < minletters: continue
        best_ref = float(c.max(1).sum())
        cands = Q.candidates(gl); near = Q.near
        regions = []
        if prev_end is not None:
            # where the last stretch ended: a repeat of up to ~60 letters back, or the text that follows
            # (2 = going on from there, 1 = also going back up to ~60 letters: a repeat). With the same words in both (a
            # refrain), going on wins: a reciter repeats what he just recited, not an earlier refrain
            regions.append((max(0, prev_end - 8), min(len(Q.L), prev_end + len(gl) * 2 + 80), 2))
            regions.append((max(0, prev_end - 60), min(len(Q.L), prev_end + len(gl) * 2 + 80), 1))
        for p in cands:
            regions.append((max(0, p - 40), min(len(Q.L), p + len(gl) + 60), False))
        found = [x for x in (place(Q, c, best_ref, ra, rb, ctx) for ra, rb, ctx in regions) if x]
        if not found: continue
        found.sort(key=lambda x: x[0])
        top = found[0][0]
        ties = [x for x in found if x[0] <= top + 0.02]
        # "continues where the last stretch ended" only counts when that stretch is the one just before (a refrain after
        # a dropped stretch would otherwise get the number of an earlier refrain: Ar-Rahman 55:16 for 55:21)
        fresh = last_ok == len(res) - 1 and res and a / FPS - res[-1]['b'] <= 20
        if not fresh:   # then the place right after the old stretch is just one more candidate
            found = [x[:4] + (False,) for x in found]; ties = [x[:4] + (False,) for x in ties]
        ctxs = sorted([x for x in ties if x[4]], key=lambda x: -x[4])
        # the same words elsewhere in the Quran (a refrain, a repeated phrase): the place that continues the recitation
        # wins; with no such place the stretch is AMBIGUOUS and is decided later by the stretch after it, or dropped
        best = ctxs[0] if ctxs else ties[0]
        distinct = [x for x in ties if abs(x[1] - best[1]) > 20]
        amb = not ctxs and (len(distinct) > 0 or near > len(cands))
        # a stretch that is only the basmala reads the same before every surah and is shown without a number: not
        # ambiguous, but it says nothing about where the recitation is (the next stretch is placed by search)
        bas_only = bool(np.all(np.isin(Q.A[best[1]:best[2] + 1], (0, Q.BAS))))
        if bas_only: amb = False
        rec = {'a': a / FPS, 'b': b / FPS, 'gl': gl, 'c0': a, 'best_ref': best_ref, 'amb': amb}
        judge(Q, rec, best, minletters, maxdef)
        if rec['ok'] and not amb and not bas_only: prev_end = best[2]; last_ok = len(res)
        res.append(rec)
    # ambiguous stretches: placed only where the next placed stretch continues from them (from the end backwards, so a
    # run of repeated phrases is placed from the first certain stretch after it); otherwise dropped
    # also a stretch too short to be placed by search alone (6-11 letters) that matched well: placed only where it
    # continues from a placed neighbour (Al-Fatihah 1:4 after a basmala that says nothing about the surah)
    for r in res:
        if (r['ok'] and r['amb']) or r.get('short'): r['ok'] = False; r['pieces'] = []; r['pending'] = True
    def isbas(x): return bool(np.all(np.isin(Q.A[x['f0']:x['f1'] + 1], (0, Q.BAS))))
    changed = True
    while changed:
        changed = False
        # from the stretch after it (backwards), then from the stretch before it (forwards)
        for order in (range(len(res) - 1, -1, -1), range(len(res))):
            for i in order:
                r = res[i]
                if not r.get('pending'): continue
                c = cl[r['c0']:int(round(r['b'] * FPS))]
                back = order.step < 0
                # the nearest placed stretch, looking past a basmala (it reads the same before every surah)
                nb = next((x for x in (res[i + 1:] if back else res[i - 1::-1] if i else []) if x['ok'] and not isbas(x)), None)
                if nb is None or (nb['a'] - r['b'] if back else r['a'] - nb['b']) > 20: continue
                if back:
                    f = nb['f0']; x = place(Q, c, r['best_ref'], max(0, f - len(r['gl']) * 2 - 80), min(len(Q.L), f + 10), True)
                    fits = x is not None and 0 <= f - x[2] <= 80
                else:
                    f = nb['f1']; x = place(Q, c, r['best_ref'], max(0, f - 60), min(len(Q.L), f + len(r['gl']) * 2 + 80), True)
                    fits = x is not None and -60 <= x[1] - f <= 80
                if not fits or x[0] > r['def'] + 0.02: continue
                judge(Q, r, x, minletters, maxdef)
                r.pop('pending'); r['resolved'] = True; changed = True
    for r in res: r.pop('pending', None)
    # a stretch placed as the basmala (or part of it) that its neighbours show is an ayah with the same words: in
    # Al-Fatihah "ar-rahmani r-rahim" after 1:2 is 1:3, not the end of the basmala
    for i, r in enumerate(res):
        if not r['ok'] or not isbas(r): continue
        c = cl[r['c0']:int(round(r['b'] * FPS))]
        pv = next((x for x in res[i - 1::-1] if x['ok'] and not isbas(x)), None) if i else None
        nx = next((x for x in res[i + 1:] if x['ok'] and not isbas(x)), None)
        for nb, back in ((pv, False), (nx, True)):
            if nb is None or (nb['a'] - r['b'] if back else r['a'] - nb['b']) > 20: continue
            if back:
                f = nb['f0']; x = place(Q, c, r['best_ref'], max(0, f - len(r['gl']) * 2 - 40), min(len(Q.L), f + 4), True)
                fits = x is not None and 0 <= f - x[2] <= 80
            else:
                f = nb['f1']; x = place(Q, c, r['best_ref'], max(0, f - 2), min(len(Q.L), f + len(r['gl']) * 2 + 40), True)
                fits = x is not None and 0 <= x[1] - f <= 80
            if not fits or x[0] > r['def'] + 0.02: continue
            if np.all(np.isin(Q.A[x[1]:x[2] + 1], (0, Q.BAS))): break   # it is the basmala
            old = dict(r); judge(Q, r, x, minletters, maxdef)
            if r['ok']: r['replaced'] = True; break
            r.clear(); r.update(old)
    # BETWEEN TWO PLACED STRETCHES (Dec 2026): a stretch the model heard unclearly (an old tape, the crowd, a long held
    # note) is placed when the stretches just before and after it are placed. The recitation is then known to be
    # between them, so the stretch can only be the text in between (or a repeat of the lines just before). There, more
    # differences are allowed (BRIDGE_ED of the letters instead of 12 %), since the place no longer comes from a search
    # in the whole Quran. One placed neighbour alone is not enough
    for i, r in enumerate(res):
        if r['ok'] or 'c0' not in r: continue
        pv = next((x for x in res[i - 1::-1] if x['ok'] and not isbas(x)), None) if i else None
        nx = next((x for x in res[i + 1:] if x['ok'] and not isbas(x)), None)
        if pv is None or nx is None or r['a'] - pv['b'] > 20 or nx['a'] - r['b'] > 20: continue
        lo, hi = pv['f1'], nx['f0']
        if not (-60 <= hi - lo <= BRIDGE_GAP): continue
        c = cl[r['c0']:int(round(r['b'] * FPS))]
        x = place(Q, c, r['best_ref'], max(0, lo - 60), min(len(Q.L), hi + 10), True)
        if x is None or x[1] < lo - 60 or x[2] > hi + 10 or x[0] > BRIDGE_DEF: continue
        old = dict(r); judge(Q, r, x, minletters, BRIDGE_DEF, BRIDGE_ED)
        if r['ok']: r['bridged'] = True
        else: r.clear(); r.update(old)
    for r in res:
        for k in ('gl', 'best_ref', 'c0', 'short'): r.pop(k, None)
    finish(res)
    return res


def judge(Q, rec, best, minletters, maxdef, edfrac=0.12):
    """keep the placement only when it clearly is what the model heard; then the pieces per ayah"""
    defi, f0, f1, first, ctx = best
    gl = rec['gl']; a = rec['c0']
    nlet = f1 - f0 + 1
    # the letters the model heard against the letters of that text: at most 12 % different (+ 2)
    ed = edit(gl, Q.L[f0:f1 + 1].tolist())
    # a short stretch can match somewhere in 325,000 letters by chance (time-reversed audio did, with 6-7 letters):
    # a place found by search needs 12 letters, a stretch that continues where the last one ended needs 6
    ok = defi <= maxdef and nlet >= (minletters if ctx else 12) and ed <= 2 + edfrac * max(len(gl), nlet)
    short = not ok and not ctx and defi <= maxdef and minletters <= nlet < 12 and ed <= 2 + 0.12 * max(len(gl), nlet)
    rec.update({'def': round(defi, 3), 'n': nlet, 'g': len(gl), 'ed': ed, 'ok': bool(ok), 'f0': f0, 'f1': f1, 'pieces': [],
                'short': bool(short)})
    if not ok: return
    # pieces per ayah inside the stretch (text order)
    for k in sorted(set(int(Q.span_of[p]) for p in range(f0, f1 + 1))):
        ai, a0, a1 = Q.spans[k]
        ps = list(range(max(f0, a0), min(f1, a1 - 1) + 1))
        fr = [first[p] for p in ps if p in first]
        if not fr: continue
        s, ay, _ = Q.ayahs[ai]
        # when each word of the piece starts (the first heard letter of the word; a word with no letter heard gets the
        # time between its neighbours), so a long ayah can be shown one line at a time as it is recited
        w0, w1 = int(Q.W[ps[0]]), int(Q.W[ps[-1]])
        wt = [None] * (w1 - w0 + 1)
        for q in ps:
            if q in first:
                k = int(Q.W[q]) - w0
                if wt[k] is None or first[q] < wt[k]: wt[k] = first[q]
        wt[0] = min(fr)
        for k in range(1, len(wt)):
            if wt[k] is not None and wt[k] < wt[k - 1]: wt[k] = wt[k - 1]
        known = [k for k in range(len(wt)) if wt[k] is not None]
        for k in range(len(wt)):
            if wt[k] is None:
                lo = max(j for j in known if j < k); hi = next((j for j in known if j > k), None)
                wt[k] = wt[lo] if hi is None else wt[lo] + (wt[hi] - wt[lo]) * (k - lo) / (hi - lo)
        rec['pieces'].append({'s': s, 'ay': ay, 'w0': w0, 'w1': w1, 'wt': [(a + f) / FPS for f in wt],
                              'nw': Q.nwords[ai], 't0': (a + min(fr)) / FPS, 't1': (a + max(fr)) / FPS})


def finish(res):
    """the basmala: Al-Fatihah 1:1 only when 1:2 follows, otherwise the basmala before a surah (0:1); each piece lasts
    until the next piece of its stretch starts, the last one until the stretch ends (the pause)"""
    P = [p for r in res if r['ok'] for p in r['pieces']]
    for i, p in enumerate(P):
        if (p['s'], p['ay']) in ((1, 1), (0, 1)):
            nxt = P[i + 1] if i + 1 < len(P) else None
            fat = nxt is not None and nxt['s'] == 1 and nxt['ay'] == 2
            p['s'], p['ay'] = (1, 1) if fat else (0, 1)
    for r in res:
        ps = r['pieces']
        for i, p in enumerate(ps):
            p['end'] = ps[i + 1]['t0'] if i + 1 < len(ps) else r['b']
