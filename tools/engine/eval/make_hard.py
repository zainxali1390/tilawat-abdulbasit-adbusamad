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
# a nasheed-like bed: a voice-like line (harmonics, vibrato) stepping through a maqam-like scale, with a frame drum
NASHEED = ("aevalsrc='(0.35*sin(2*PI*F*t)+0.2*sin(4*PI*F*t)+0.12*sin(6*PI*F*t)+0.07*sin(8*PI*F*t))*(0.7+0.3*sin(2*PI*1.7*t))"
           "+0.5*exp(-30*mod(t,0.75))*sin(2*PI*90*t)'".replace('F', '(196*pow(2,(between(mod(floor(t*1.6),8),0,0)*0+between(mod(floor(t*1.6),8),1,1)*2+between(mod(floor(t*1.6),8),2,2)*3+between(mod(floor(t*1.6),8),3,3)*5+between(mod(floor(t*1.6),8),4,4)*7+between(mod(floor(t*1.6),8),5,5)*5+between(mod(floor(t*1.6),8),6,6)*3+between(mod(floor(t*1.6),8),7,7)*2)/12)*(1+0.006*sin(2*PI*5.5*t)))')
           + ':s=%d:d=30' % SR)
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
    # the harder set (Task 2, Dec 2026): echo with a raised or lowered voice, a real hall (a decaying-noise impulse
    # response, RT60 2 and 4 s), a phone re-recording in a room with crowd noise, a crowd (babble of reversed speech)
    # at 0-5 dB, 24 kbps AAC and Opus, a nasheed-like melodic bed, "TikTok" stacks, and 5-8 s clips
    'echo_pitch+3': (pitch(3) + ',' + ECHO_STRONG, {}),
    'echo_pitch-4': (pitch(-4) + ',' + ECHO_STRONG, {}),
    'echo_pitch+7': (pitch(7) + ',' + ECHO, {}),
    'hall_rt2': (None, {'ir': 2.0}),
    'hall_rt4': (None, {'ir': 4.0}),
    'room_phone_crowd': (PHONE, {'ir': 0.6, 'crowd': 10, 'codec': ['-c:a', 'libopus', '-b:a', '16k', '-ar', '16000']}),
    'crowd5': (None, {'crowd': 5}),
    'crowd0': (None, {'crowd': 0}),
    'aac24': (None, {'codec': ['-c:a', 'aac', '-b:a', '24k', '-ar', '16000'], 'ext': '.m4a'}),
    'opus24': (None, {'codec': ['-c:a', 'libopus', '-b:a', '24k']}),
    'nasheed3': (None, {'nasheed': 3}),
    'nasheed-6': (None, {'nasheed': -6}),                 # the bed louder than the voice (for the learning tests)
    'tiktok_fast': ('rubberband=tempo=1.2:pitch=%.6f,lowpass=f=3000,acompressor=threshold=-20dB:ratio=4' % 2 ** (3 / 12),
                    {'k': 1.2, 'dur': 8, 'nasheed': 6, 'codec': ['-c:a', 'aac', '-b:a', '48k'], 'ext': '.m4a'}),
    'tiktok_slow': ('rubberband=tempo=0.85:pitch=%.6f,' % 2 ** (-2 / 12) + ECHO, {'k': 0.85, 'dur': 6, 'music': 6, 'codec': ['-c:a', 'aac', '-b:a', '32k'], 'ext': '.m4a'}),
    'short5': (None, {'dur': 5}),
    # TikTok as shared (Dec 2026, from users' clips of 45-55 s): 15-30 s, sped up 10-25 % (pitch and speed together, or
    # tempo with the pitch raised), a nasheed or pad under the voice, AAC
    'tt_res1.15': (speed(1.15), {'k': 1.15, 'dur': 30, 'nasheed': 10, 'codec': ['-c:a', 'aac', '-b:a', '64k'], 'ext': '.m4a'}),
    'tt_res1.25': (speed(1.25), {'k': 1.25, 'dur': 30, 'music': 10, 'codec': ['-c:a', 'aac', '-b:a', '64k'], 'ext': '.m4a'}),
    'tt_pt1.2': ('rubberband=tempo=1.2:pitch=%.6f' % 2 ** (3 / 12), {'k': 1.2, 'dur': 30, 'nasheed': 10, 'codec': ['-c:a', 'aac', '-b:a', '64k'], 'ext': '.m4a'}),
    'tt_tempo1.15': ('atempo=1.15', {'k': 1.15, 'dur': 25, 'nasheed': 8, 'codec': ['-c:a', 'aac', '-b:a', '64k'], 'ext': '.m4a'}),
    'tt_pt1.1': ('rubberband=tempo=1.1:pitch=%.6f,lowpass=f=3500' % 2 ** (2 / 12), {'k': 1.1, 'dur': 15, 'music': 8, 'codec': ['-c:a', 'aac', '-b:a', '48k'], 'ext': '.m4a'}),
    'short6_pitch+4': (pitch(4), {'dur': 6}),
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


def rms_of(f):
    v = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'astats=metadata=0', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return [float(l.split(':')[-1]) for l in v.splitlines() if 'RMS level dB' in l][-1]


_bab = {}


def babble(ri):
    # a crowd: three other recordings played backwards (speech-like, but no words or melody to match) plus pink
    # noise, mixed to one file; made once per recording
    if ri not in _bab:
        f = os.path.join(OUT, 'babble-%d.wav' % ri)
        src = [recs[(ri + d) % len(recs)] for d in (1, 2, 3)]
        a = []
        for n, s_ in enumerate(src):
            a += ['-ss', str(100 + 37 * n), '-t', '32', '-i', s_['file']]
        a += ['-f', 'lavfi', '-i', 'anoisesrc=c=pink:r=%d:a=0.05:d=32:seed=%d' % (SR, ri)]
        fc = ''.join('[%d:a]aresample=%d,pan=mono|c0=c0,areverse,volume=%.1f[b%d];' % (n, SR, [1, 0.8, 0.6][n], n) for n in range(3))
        fc += '[b0][b1][b2][3:a]amix=inputs=4:normalize=0:duration=shortest[o]'
        ff(a + ['-filter_complex', fc, '-map', '[o]', '-ac', '1', '-ar', str(SR), f])
        _bab[ri] = f
    return _bab[ri]


BABBLE_RMS = 0
NASHEED_RMS = 0
if any(e.get('nasheed') is not None for _, e in V.values()):
    ff(['-f', 'lavfi', '-i', NASHEED, '-t', '30', os.path.join(OUT, 'nasheed.wav')])
    NASHEED_RMS = rms_of(os.path.join(OUT, 'nasheed.wav'))
cases = []
for ri, r in enumerate(recs):
    for j in range(PER):
        at = round(rng.uniform(60, r['len'] - 90), 2)
        at = r.get('at', at)               # LIST may name the place, and only some of the edits (tools/engine/bench)
        base = os.path.join(OUT, 'tmp-%d-%d.wav' % (ri, j))
        ff(['-ss', str(at), '-t', '40', '-i', r['file'], '-vn', '-ac', '1', '-ar', str(SR), base])
        for name, (chain, ex) in V.items():
            if r.get('only') and name not in r['only']:
                continue
            k = ex.get('k', 1)
            D = ex.get('dur', 20)
            ext = ex.get('ext') or ('.ogg' if 'libopus' in ex.get('codec', []) else '.mp3')
            out = 'h%02d%s-%s%s' % (ri, chr(97 + j) if PER > 1 else '', name, ext)
            a = ['-i', base]
            fc = '[0:a]atrim=0:%.3f,asetpts=N/SR/TB' % (D * k) + (',' + chain if chain else '') + '[v]'
            if ex.get('ir'):
                # a room: an impulse response of noise decaying 60 dB in RT60 seconds, mixed with the dry voice
                rt = ex['ir']
                a += ['-f', 'lavfi', '-i', "aevalsrc='(random(0)*2-1)*exp(-6.91*t/%.2f)':s=%d:d=%.2f" % (rt, SR, rt)]
                fc += ';[v]asplit[d][w0];[w0][%d:a]afir=gtype=rms[w];[d][w]amix=inputs=2:weights=1 0.9:normalize=0:duration=first,alimiter=limit=0.9:level=0[v]' % 1
            nin = len([x for x in a if x == '-i'])
            mix = []
            if ex.get('noise') is not None:
                # pink noise at the given SNR relative to the (edited) voice: measured RMS of both, scaled
                a += ['-f', 'lavfi', '-i', 'anoisesrc=c=pink:r=%d:a=0.1:d=30:seed=%d' % (SR, ri * 31 + j)]
                mix.append(nin); nin += 1
            if ex.get('hum'):
                a += ['-f', 'lavfi', '-i', HUM]
                mix.append(nin); nin += 1
            if ex.get('music') is not None:
                a += ['-f', 'lavfi', '-i', PAD]
                mix.append(nin); nin += 1
            if ex.get('crowd') is not None:
                bf = babble(ri)
                BABBLE_RMS = rms_of(bf)
                a += ['-i', bf]
                ci = nin; nin += 1
            if ex.get('nasheed') is not None:
                a += ['-f', 'lavfi', '-i', NASHEED]
                ni = nin; nin += 1
            if mix or ex.get('crowd') is not None or ex.get('nasheed') is not None:
                # the edited voice's RMS: the noise is set relative to it
                v = subprocess.run(['ffmpeg', '-hide_banner', '-i', base, '-t', str(D * k), '-af', (chain + ',' if chain else '') + 'astats=metadata=0', '-f', 'null', '-'],
                                   capture_output=True, text=True).stderr
                rms = [float(l.split(':')[-1]) for l in v.splitlines() if 'RMS level dB' in l][-1]
                # pink noise from anoisesrc amplitude 0.1 has an RMS of about -34.3 dBFS (measured)
                g = rms - ex['noise'] + 34.3 if ex.get('noise') is not None else 0
                parts = ['[v]']
                if ex.get('noise') is not None:
                    fc += ';[%d:a]volume=%.2fdB[n]' % (mix[0], g)
                    parts.append('[n]')
                if ex.get('hum'):
                    fc += ';[%d:a]volume=%.2fdB[h]' % (mix[1 if ex.get('noise') is not None else 0], rms + 20)
                    parts.append('[h]')
                if ex.get('crowd') is not None:
                    fc += ';[%d:a]volume=%.2fdB[c]' % (ci, rms - ex['crowd'] - BABBLE_RMS)
                    parts.append('[c]')
                if ex.get('nasheed') is not None:
                    fc += ';[%d:a]volume=%.2fdB[s]' % (ni, rms - ex['nasheed'] - NASHEED_RMS)
                    parts.append('[s]')
                if ex.get('music') is not None:
                    fc += ';[%d:a]volume=%.2fdB[m]' % (mix[2 if ex.get('hum') else (1 if ex.get('noise') is not None else 0)], rms - ex['music'] - PAD_RMS)
                    parts.append('[m]')
                lim = ',alimiter=limit=0.9:level=0' if ex.get('crowd') is not None or ex.get('nasheed') is not None else ''
                fc += ';' + ''.join(parts) + 'amix=inputs=%d:duration=first:normalize=0%s[v]' % (len(parts), lim)
            a += ['-filter_complex', fc, '-map', '[v]', '-ac', '1']
            a += ex.get('codec', ['-c:a', 'libmp3lame', '-b:a', '96k'])
            ff(a + [os.path.join(OUT, out)])
            dur = float(D)
            cases.append(dict(name=out.rsplit('.', 1)[0], file=out, code=r['code'], copies=r.get('copies', []), variant=name,
                              segments=[dict(a=0, b=dur, code=r['code'], at=at, rate=k)]))
        os.remove(base)
for f in list(_bab.values()) + [os.path.join(OUT, 'nasheed.wav')]:
    if os.path.exists(f):
        os.remove(f)
json.dump(cases, open(os.path.join(OUT, 'cases.json'), 'w'), ensure_ascii=False, indent=0)
print(len(cases), 'clips in', OUT)
