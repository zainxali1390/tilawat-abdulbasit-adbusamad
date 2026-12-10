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
        if len(letters) < self.K: return []
        votes = defaultdict(int)
        for i in range(len(letters) - self.K + 1):
            kk = 0
            for k in range(self.K): kk = kk * NC + letters[i + k]
            ps = self.idx.get(kk)
            if not ps or len(ps) > 400: continue
            for p in ps: votes[(p - i) // 8] += 1
        best = sorted(votes.items(), key=lambda x: -x[1])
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


def align(Q, wave, lp, vocab, maxdef=0.35, minletters=6):
    cl = class_logprobs(lp, vocab)
    segs = stretches(wave, cl)
    res = []
    prev_end = None
    for a, b in segs:
        c = cl[a:b]
        gl = greedy_letters(c)
        if len(gl) < minletters: continue
        best_ref = float(c.max(1).sum())
        cands = Q.candidates(gl)
        regions = []
        if prev_end is not None:
            # where the last stretch ended: a repeat of up to ~60 letters back, or the text that follows
            regions.append((max(0, prev_end - 60), min(len(Q.L), prev_end + len(gl) * 2 + 80), True))
        for p in cands:
            regions.append((max(0, p - 40), min(len(Q.L), p + len(gl) + 60), False))
        best = None
        for ra, rb, ctx in regions:
            ref = Q.L[ra:rb].astype(np.int64)
            if len(ref) < 2: continue
            sc, fl, ll, first = viterbi(c, ref)
            if fl is None: continue
            defi = (best_ref - sc) / len(c)
            item = (defi, ra + fl, ra + ll, {ra + k: v for k, v in first.items()}, ctx)
            # identical text elsewhere (refrains): the place that continues the recitation wins a tie
            if best is None or defi < best[0] - 0.02 or (abs(defi - best[0]) <= 0.02 and ctx and not best[4]):
                best = item
        if best is None: continue
        defi, f0, f1, first, ctx = best
        nlet = f1 - f0 + 1
        # the letters the model heard against the letters of that text: at most 12 % different (+ 2)
        ed = edit(gl, Q.L[f0:f1 + 1].tolist())
        # a short stretch can match somewhere in 325,000 letters by chance (time-reversed audio did, with 6-7 letters):
        # a place found by search needs 12 letters, a stretch that continues where the last one ended needs 6
        ok = defi <= maxdef and nlet >= (minletters if ctx else 12) and ed <= 2 + 0.12 * max(len(gl), nlet)
        rec = {'a': a / FPS, 'b': b / FPS, 'def': round(defi, 3), 'n': nlet, 'g': len(gl), 'ed': ed, 'ok': bool(ok), 'pieces': []}
        if ok:
            prev_end = f1
            # pieces per ayah inside the stretch (text order)
            for k in sorted(set(int(Q.span_of[p]) for p in range(f0, f1 + 1))):
                ai, a0, a1 = Q.spans[k]
                ps = list(range(max(f0, a0), min(f1, a1 - 1) + 1))
                fr = [first[p] for p in ps if p in first]
                if not fr: continue
                s, ay, _ = Q.ayahs[ai]
                rec['pieces'].append({'s': s, 'ay': ay, 'w0': int(Q.W[ps[0]]), 'w1': int(Q.W[ps[-1]]),
                                      'nw': Q.nwords[ai], 't0': (a + min(fr)) / FPS, 't1': (a + max(fr)) / FPS})
        res.append(rec)
    finish(res)
    return res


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
