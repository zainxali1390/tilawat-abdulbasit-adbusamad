"""Hard-edit test set: clips of a few recordings with the edits people make or suffer when they share a recitation:
very quiet audio, bad audio (heavy noise, hum, very low bit rate, clipping), added echo or hall reverb, a raised or
lowered voice (pitch shifted by up to 8 semitones, or sped up like a "chipmunk" video), and a mix of these.
    python3 make_hard.py LIST.json OUTDIR [--per 1] [--seed 7] [--only v1,v2]
LIST.json: [{file, code, len}] (local recordings and their index codes). Writes OUTDIR/cases.json in the format of
make_set.py ({name, file, code, copies, variant, segments:[{a, b, code, at, rate}]}), so run_finder.js and run_exact.js
take it as it is. Clips start where the original is at `at` seconds (a speed edit: the clip covers at..at+20*k)."""
import json, os, random, subprocess, sys

SR = 16000
args = sys.argv[1:]
LIST, OUT = args[0], args[1]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
PER, SEED, ONLY = int(opt('--per', 1)), int(opt('--seed', 7)), opt('--only', '')


def pitch(s):
    return 'rubberband=pitch=%.6f' % (2 ** (s / 12))


def speed(k):
    return 'aresample=%d,asetrate=%d,aresample=%d' % (SR, round(SR * k), SR)


ECHO = 'aecho=0.8:0.7:60|120:0.4|0.25'
ECHO_STRONG = 'aecho=0.8:0.9:180|360|540:0.7|0.5|0.35'            # a slap-back echo, repeated
HALL = 'aecho=0.8:0.9:' + '|'.join(str(40 + 70 * i) for i in range(14)) + ':' + '|'.join('%.2f' % (0.75 * 0.84 ** i) for i in range(14))
# a phone recording a speaker across a small room: the speaker's narrow band, a few close reflections, auto gain
PHONE = 'highpass=f=280,lowpass=f=3600,aecho=0.8:0.5:11|23|37:0.35|0.25|0.15,acompressor=threshold=-24dB:ratio=6:attack=5:release=120,volume=6dB'
# a background pad: a soft chord that swells (an RMS of -13.2 dBFS, measured with astats)
PAD = "aevalsrc='(0.30*sin(2*PI*220*t)+0.22*sin(2*PI*277.18*t)+0.18*sin(2*PI*329.63*t)+0.16*sin(2*PI*110*t))*(0.65+0.35*sin(2*PI*0.2*t))':s=%d:d=30" % SR
PAD_RMS = -13.2
HUM = "aevalsrc='0.05*sin(2*PI*50*t)+0.03*sin(2*PI*100*t)+0.02*sin(2*PI*150*t)':s=%d:d=30" % SR
# name: (filter chain, extra) ; extra: noise = SNR dB of pink noise, hum = True, codec = ffmpeg args, k = speed factor
V = {
    'clean': (None, {}),
    'quiet30': ('volume=-30dB', {}),
    'quiet45': ('volume=-45dB', {}),
    'quiet_noisy': ('volume=-30dB', {'noise': 10, 'noise_after': True}),
    'noise0': (None, {'noise': 0}),
    'hum_noise': (None, {'noise': 8, 'hum': True}),
    'lowbit8k': (None, {'codec': ['-ar', '8000', '-c:a', 'libmp3lame', '-b:a', '8k']}),
    'clipping': ('volume=20,asoftclip=type=hard,volume=0.25', {}),
    'echo': (ECHO, {}),
    'echo_strong': (ECHO_STRONG, {}),
    'hall': (HALL, {}),
    'pitch+3': (pitch(3), {}),
    'pitch+5': (pitch(5), {}),
    'pitch+6': (pitch(6), {}),
    'pitch+8': (pitch(8), {}),
    'pitch-5': (pitch(-5), {}),
    'pitch-6': (pitch(-6), {}),
    'chipmunk1.3': (speed(1.3), {'k': 1.3}),
    'chipmunk1.5': (speed(1.5), {'k': 1.5}),
    'mix_echo_pitch': (pitch(5) + ',' + ECHO_STRONG, {}),
    'mix_all': ('volume=-25dB,' + pitch(4) + ',' + ECHO, {'noise': 10, 'noise_after': True}),
    # what people share in practice (Dec 2026): sped up or slowed down keeping the voice's pitch (atempo), slowed
    # like a tape (pitch drops too), short clips, a recitation played on a speaker and recorded on a phone, and
    # recitation over a background pad/drone (the kind of music bed short videos add)
    'tempo1.25': ('atempo=1.25', {'k': 1.25}),
    'tempo0.8': ('atempo=0.8', {'k': 0.8}),
    'slow0.9': (speed(0.9), {'k': 0.9}),
    'short8': (None, {'dur': 8}),
    'short8_noise5': (None, {'dur': 8, 'noise': 5}),
    'phone': (PHONE, {'noise': 15, 'noise_after': True, 'codec': ['-c:a', 'libopus', '-b:a', '12k', '-ar', '16000']}),
    'music5': (None, {'music': 5}),
    'music0': (None, {'music': 0}),
    # short videos as shared on social media (Dec 2026, a user's clip of a 1953 record): sped up about 10 % with the
    # voice raised about 1 semitone (not a plain speed-up, which would raise it 1.65), the top cut off near 2.4 kHz,
    # squeezed by a compressor and saved as AAC; one slowed down and lowered with a music bed; one raised more
    'social_pt': ('rubberband=tempo=1.1:pitch=%.6f,lowpass=f=2400,acompressor=threshold=-20dB:ratio=4:attack=5:release=100,volume=4dB' % 2 ** (1.1 / 12),
                  {'k': 1.1, 'codec': ['-c:a', 'aac', '-b:a', '64k'], 'ext': '.m4a'}),
    'social_slow_music': ('rubberband=tempo=0.92:pitch=%.6f,lowpass=f=3000' % 2 ** (-1.5 / 12), {'k': 0.92, 'music': 8}),
    'social_pt2': ('rubberband=tempo=1.15:pitch=%.6f,lowpass=f=2600' % 2 ** (2.5 / 12), {'k': 1.15, 'codec': ['-c:a', 'aac', '-b:a', '48k'], 'ext': '.m4a'}),
}
if ONLY:
    V = {k: v for k, v in V.items() if k in ONLY.split(',')}


def ff(a):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y'] + a, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-400:])


os.makedirs(OUT, exist_ok=True)
rng = random.Random(SEED)
recs = json.load(open(LIST))
cases = []
for ri, r in enumerate(recs):
    for j in range(PER):
        at = round(rng.uniform(60, r['len'] - 90), 2)
        base = os.path.join(OUT, 'tmp-%d-%d.wav' % (ri, j))
        ff(['-ss', str(at), '-t', '40', '-i', r['file'], '-vn', '-ac', '1', '-ar', str(SR), base])
        for name, (chain, ex) in V.items():
            k = ex.get('k', 1)
            D = ex.get('dur', 20)
            ext = ex.get('ext') or ('.ogg' if 'libopus' in ex.get('codec', []) else '.mp3')
            out = 'h%02d%s-%s%s' % (ri, chr(97 + j) if PER > 1 else '', name, ext)
            a = ['-i', base]
            fc = '[0:a]atrim=0:%.3f,asetpts=N/SR/TB' % (D * k) + (',' + chain if chain else '') + '[v]'
            mix = []
            if ex.get('noise') is not None:
                # pink noise at the given SNR relative to the (edited) voice: measured RMS of both, scaled
                a += ['-f', 'lavfi', '-i', 'anoisesrc=c=pink:r=%d:a=0.1:d=30:seed=%d' % (SR, ri * 31 + j)]
                mix.append(1)
            if ex.get('hum'):
                a += ['-f', 'lavfi', '-i', HUM]
                mix.append(len(mix) + 1)
            if ex.get('music') is not None:
                a += ['-f', 'lavfi', '-i', PAD]
                mix.append(len(mix) + 1)
            if mix:
                # the edited voice's RMS: the noise is set relative to it
                v = subprocess.run(['ffmpeg', '-hide_banner', '-i', base, '-t', str(D * k), '-af', (chain + ',' if chain else '') + 'astats=metadata=0', '-f', 'null', '-'],
                                   capture_output=True, text=True).stderr
                rms = [float(l.split(':')[-1]) for l in v.splitlines() if 'RMS level dB' in l][-1]
                # pink noise from anoisesrc amplitude 0.1 has an RMS of about -34.3 dBFS (measured)
                g = rms - ex['noise'] + 34.3 if ex.get('noise') is not None else 0
                parts = ['[v]']
                if ex.get('noise') is not None:
                    fc += ';[1:a]volume=%.2fdB[n]' % g
                    parts.append('[n]')
                if ex.get('hum'):
                    fc += ';[%d:a]volume=%.2fdB[h]' % (mix[1 if ex.get('noise') is not None else 0], rms + 20)
                    parts.append('[h]')
                if ex.get('music') is not None:
                    fc += ';[%d:a]volume=%.2fdB[m]' % (mix[-1], rms - ex['music'] - PAD_RMS)
                    parts.append('[m]')
                fc += ';' + ''.join(parts) + 'amix=inputs=%d:duration=first:normalize=0[v]' % len(parts)
            a += ['-filter_complex', fc, '-map', '[v]', '-ac', '1']
            a += ex.get('codec', ['-c:a', 'libmp3lame', '-b:a', '96k'])
            ff(a + [os.path.join(OUT, out)])
            dur = float(D)
            cases.append(dict(name=out.rsplit('.', 1)[0], file=out, code=r['code'], copies=r.get('copies', []), variant=name,
                              segments=[dict(a=0, b=dur, code=r['code'], at=at, rate=k)]))
        os.remove(base)
json.dump(cases, open(os.path.join(OUT, 'cases.json'), 'w'), ensure_ascii=False, indent=0)
print(len(cases), 'clips in', OUT)
