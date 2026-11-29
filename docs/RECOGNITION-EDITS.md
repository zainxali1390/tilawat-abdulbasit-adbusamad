# Edited clips: quiet, bad audio, added echo, raised or lowered voice

Status: **done** (29 Nov 2026).

**Code:**
- `js/finder.js`: `finderGuide`, the search plan in `finderRun`, and the `"e"` search mode;
- `js/fp.js`: `dereverb`, `fingerprintDerev`;
- service worker v30, result cache key `p8`.

**Tests:**
- `tools/engine/eval/test_edits.mjs`: 13 checks;
- the hard-edit set, through the real app page.

**Results:** `tools/engine/eval/results/edits-20261129/`:
- `base-score.txt`, `after-score.txt`, `compare.txt`;
- `copy-check.txt`;
- the runs as `*.jsonl.gz`.

## 1. The test set

`make_hard.py` builds 20 s clips of 15 recordings with 21 edits, 315 clips in all:

| Group | Edits |
|---|---|
| Quiet | −30 dB, −45 dB, −30 dB with noise |
| Bad audio | pink noise at 0 dB SNR, mains hum with noise, MP3 at 8 kbit/s, hard clipping |
| Echo | light echo, strong slap-back echo, hall reverb |
| Voice raised or lowered | pitch +3, +5, +6, +8, −5, −6 semitones (tempo kept) |
| "Chipmunk" | sped up ×1.3 and ×1.5 (pitch and speed together) |
| Mixes | pitch +5 with strong echo; quiet + pitch +4 + echo + noise |

**How it was run:**
- Every clip ran through the real app (`run_finder.js`) twice: with the original present, and with it hidden.
- Hidden is the test for false matches.
- A card counts as right when it names the recording, or a copy of it, at the right place (within 1 s).
- Copies are settled by melody (`hard_copies.mjs`): the original's melody over the card's stretch must align in the other recording at the card's time.

**Local limit:** the verse check (speech model) could not run locally because its library's CDN is blocked here. These figures are sound and melody only, and on GitHub the verse check adds a further safeguard.

## 2. What was weak before

On the old code, 141 of 315 clips were found:
- **Quiet audio was already fine:** 29 of 30.
- **Pitch changes of 5 semitones or more were never found** (0 of 75). The app only tried shifts up to ±4.
- **"Chipmunk" videos were never found** (0 of 30).
- **Echo mixed with a pitch change:** 0 of 15.

## 3. What was added

1. **Larger pitch and speed steps.** When nothing is confirmed, the sound search also tries pitch shifts of ±5, ±6, ±7, ±8 semitones and speed-ups of ×1.33 and ×1.5. They come last, so ordinary clips are unaffected.
   - Pitch ±5…±8 went from **0 → 65 of 75** clips found.
2. **A melody-guided search, first.**
   - The clip's melody is compared with the archive. The melody comparison ignores key and tempo.
   - When a recording matches well (≥ 0.75), the comparison also says **how much** the pitch and speed were changed.
   - One sound search at exactly that change then confirms it.
   - This is what finds "chipmunk" clips (0 → 10 of 30), often in about 2 s instead of trying every step.
3. **An echo-removed search, early.**
   - In each frequency band, the level that a decaying echo of the last 0.13–0.8 s would leave is subtracted. The direct sound's peaks then stand out again.
   - On real recitation with echo added, matching points went **131 → 198** for strong echo and **63 → 73** for hall reverb (5 clips each).
   - On clean clips it loses points (351 → 282), so it is only an extra search, never a replacement.
   - When the melody gives a pitch change, the echo removal uses it too. That found 5 of 15 "echo + raised voice" clips, against 0 before.
   - When it is what found the clip, the card says so: *"Found after taking an echo or room reverb out of the clip"*, in English and Arabic.
4. **Notes on the card:**
   - a speed-up whose pitch change equals its speed change is shown as a plain speed-up ("about 30 % faster");
   - otherwise the pitch note is shown, with the tempo note when the tempo changed too.

## 4. Results (copies settled)

**With the original present:**

| Edit | Found before → after | Confirmed before → after |
|---|---|---|
| clean, echo, quiet −30 dB | 45 → 45 | unchanged |
| quiet −45 dB | 14 → 14 | 14 → 14 |
| quiet with noise | 10 → 12 | 10 → 12 |
| noise 0 dB | 5 → 7 | 4 → 5 |
| mains hum with noise | 11 → 11 | 11 → 11 |
| MP3 8 kbit/s | 7 → 10 | 6 → 7 |
| clipping | 13 → 13 | 13 → 12 |
| strong echo | 10 → 11 | 9 → 10 |
| hall reverb | 7 → 7 | 6 → 6 |
| pitch +3 | 13 → 14 | 13 → 14 |
| **pitch +5, +6, +8** | **0 → 39** (of 45) | 0 → 35 |
| **pitch −5, −6** | **0 → 26** (of 30) | 0 → 26 |
| **sped up ×1.3, ×1.5** | **0 → 10** (of 30) | 0 → 10 |
| **pitch +5 with strong echo** | **0 → 5** | 0 → 4 |
| quiet + pitch + echo + noise | 6 → 7 | 6 → 6 |
| **All** | **141 → 231** (of 315) | **137 → 217** |

- **No wrong cards with the original present.** Every other recording named was shown to be a copy.

**With the original hidden** (false matches; the old code was run on the same clips for comparison):

| | Old code | New code |
|---|---|---|
| Wrong Confirmed | 7 | 6 |
| Wrong High | 0 | 0 |
| Wrong Possible | 2 | 4 |
| Time to say "No reliable match" (median / 90th) | 10.4 / 13.4 s | 12.9 / 15.6 s |

- **5 of the 6 wrong Confirmed answers are the same pair in both versions.** Clip h10 is matched to X2:288 at the same spot in every variant, even the clean one. It plays about 3 % slower and +0.65 semitone, which is the copy signature seen in Step 15. The melody check did not prove it a copy (0.58), so it is counted as wrong.
- **The one new wrong Confirmed answer** is a ×1.5 clip of X6:711 ("الانفطار, from Pakistan") matched to X6:709 ("الانفطار"). The melody aligns at exactly the card's time (0.68). This is very likely another copy, but it is below the 0.7 bar, so it is counted as wrong.
- **The cost:** a clip that is not in the library takes about 2.5 s longer before "No reliable match", because of the extra steps.

## 5. Tried and rejected by measurement

- **Background-noise subtraction** (spectral subtraction of each band's noise floor, 4 settings). Matching points:
  - +30 % at 0 dB noise;
  - none, or worse, for hum, quiet-with-noise and clipping;
  - −15 % on clean clips.

  Not worth an extra search.
- **A search inside the clip's frequency band only,** for low bit rates and phone lines.
  - On the encoder test it gained points (60 → 66 at 8 kbit/s; nothing with a clean low-pass).
  - In the app it found **no extra clip** (35 → 35 on the 45 clips where it triggered) and added 0.5 s.
  - Removed.
- **Smoothing the clip's melody before the melody hash lookup,** to make the candidate search survive pitch shifts. The pitch-shifted voice's small wobbles break the hashes. Smoothing did not restore them, so large pitch shifts are handled by the sound search steps instead.

## 6. Still hard

| Edit | Found |
|---|---|
| Hall reverb | 7/15 |
| Noise at 0 dB SNR | 7/15 |
| Sped up ×1.5 | 4/15 |
| Echo with a raised voice | 5/15 |
| Everything at once | 7/15 |

When these fail, the answer is "No reliable match", not a wrong recording.

## 7. Tests

`node tools/engine/eval/test_edits.mjs` (13 checks, all pass):
- **Synthetic sung line, read back after the shift:** pitch +5, +6, +8 and −6, and a ×1.33 speed-up.
- **Echo removal on real recitation** (`audio/`): strong echo, hall reverb, and clean clips still matching.
- **The finder's plan:**
  - the melody-guided search;
  - the echo search;
  - the ±5…±8 and ×1.33/×1.5 steps;
  - the echo note in English and Arabic.

The existing suites still pass: `test_verify`, `test_match`, `test_candidates`, `test_archive`. An in-app smoke run of 7 clips matched the full measurement clip for clip.
