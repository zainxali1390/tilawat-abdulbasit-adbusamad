"""Character posteriors of a whole recording from the Quran CTC model (FastConformer, 25 frames/s).
Front-end: NeMo log-mel, ported from the model's own browser code (mel.js): preemphasis 0.97, symmetric Hann(400) in a
512-point FFT, hop 160, power spectrum, Slaney mel (fb.bin), log(x + 2^-24), per-feature normalisation per chunk."""
import numpy as np, subprocess, onnxruntime as ort, os

SR, HOP, NFFT, WIN = 16000, 160, 512, 400
_win = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(WIN) / (WIN - 1))


def decode(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def features(wave, fb):
    em = np.empty_like(wave, dtype=np.float64); em[0] = wave[0]; em[1:] = wave[1:] - 0.97 * wave[:-1]
    length = len(wave) // HOP; frames = length + 1; off = (NFFT - WIN) // 2
    pad = np.concatenate([np.zeros(NFFT // 2), em, np.zeros(NFFT)])
    idx = (np.arange(frames) * HOP)[:, None] + off + np.arange(WIN)[None, :]   # index into pad (shifted by NFFT/2)
    fr = np.zeros((frames, NFFT)); fr[:, off:off + WIN] = pad[idx] * _win
    spec = np.fft.rfft(fr, axis=1); power = spec.real ** 2 + spec.imag ** 2
    lm = np.log(power @ fb.T + 2 ** -24).T          # [80, frames]
    v = lm[:, :length]; mean = v.mean(1, keepdims=True); std = v.std(1, ddof=1, keepdims=True) + 1e-5
    out = np.zeros_like(lm, dtype=np.float32); out[:, :length] = (v - mean) / std
    return out, length


class Model:
    def __init__(self, d):
        so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('THREADS', '4'))
        self.s = ort.InferenceSession(os.path.join(d, 'onnx/model_int8.onnx'), so, providers=['CPUExecutionProvider'])
        self.fb = np.fromfile(os.path.join(d, 'onnx/fb.bin'), dtype=np.float32).reshape(80, 257)

    def chunk(self, wave):
        f, n = features(wave, self.fb)
        lp, ol = self.s.run(None, {'features': f[None], 'lengths': np.array([n], dtype=np.int64)})
        return lp[0][:int(ol[0])]

    def emissions(self, wave, chunk=40.0, step=32.0):
        """log-probs [frames, 63] at 25 frames/s over the whole recording: 40 s chunks every 32 s, the middle of each kept"""
        FPS = 25; tot = int(len(wave) / SR * FPS) + 1; out = np.zeros((tot, 63), dtype=np.float32); t = 0.0
        while True:
            a = int(t * SR); b = min(len(wave), int((t + chunk) * SR))
            lp = self.chunk(wave[a:b]); f0 = int(round(t * FPS))
            keep_a = 0 if t == 0 else int((chunk - step) / 2 * FPS)
            last = b >= len(wave)
            keep_b = len(lp) if last else int((chunk - (chunk - step) / 2) * FPS)
            seg = lp[keep_a:keep_b]; out[f0 + keep_a:f0 + keep_a + len(seg)] = seg[:max(0, tot - f0 - keep_a)]
            if last: break
            t += step
        return out
