# Real-world clips (9 Dec 2026)

Your request: "Continue making improvements to the ai recitation finder.. making it more better at recognising recitations... and memorising all the recitations in the app library".

## 1. Does the finder remember every recitation in the app?

Yes. Every recording the app plays was checked against all four of the finder's indexes:

| Index | What it holds | App recordings in it |
|---|---|---|
| `fp/` | sound points | 1,988 of 1,988 |
| `mf/` | the melody of each recording | 1,988 of 1,988 |
| `mh/` | melody hashes (fast melody search) | 1,988 of 1,988 |
| `vm/` | which verses are recited where | 1,988 of 1,988 |

That covers the three surah sets, all 722 library items and the 924 khatma tracks: 0 missing, and 0 recordings from outside the app.

## 2. A new test: clips as people really record them

The earlier tests used studio-style edits (pitch, echo, noise). This set uses 16 recordings from today's library, Live and Radio, each cut into 9 everyday versions:

| Edit | What it imitates |
|---|---|
| clean | a 20 s cut |
| tempo1.25 / tempo0.8 | sped up or slowed down, same pitch (social-media edits) |
| slow0.9 | slowed with the pitch dropping (an old tape running slow) |
| short8 | only 8 seconds |
| short8_noise5 | 8 seconds in loud noise (5 dB) |
| phone | played on a loudspeaker and recorded by a phone: thin sound, room echo, compression, Opus voice codec at 12 kbit/s |
| music5 / music0 | a music bed under the recitation, quiet or as loud as the voice |

Each clip runs through the real app twice:
- **Present:** the recording is in the finder's memory. The card must name it, or a proven copy, at the right time (within 1 s).
- **Hidden:** the recording is taken out of memory. Any card is then wrong unless it is a proven copy: the same audio inside another recording, checked by melody (`hard_copies.mjs`).

The clip maker is `tools/engine/eval/make_hard.py`.

## 3. Before

135 of 144 found. Every miss was a short, noisy or phone clip: 6 of the 8 s noisy clips, 1 of the 8 s clean clips and 2 phone clips.

The cause, from the finder's own log: on a short clip the sound points are few. The tune check could put the clip at the right place but guess its speed wrong (0.88 instead of 1.00, for example), so the sound and the tune never "agreed" and the card was not shown.

## 4. The change

When the sound points (at least 4) and the tune check put the clip at the **same place** but at different speeds, the tune is checked again at the speed the sound points give. If they then agree, that agreement counts (`js/engine/pipeline.js`).

**A first version was rejected.** It also fitted an extra sound line at normal speed, and checked the tune at the sound line's place even when the tune check had placed it elsewhere. That found 4 more clips but gave **7 wrong "Confirmed" cards** in the hidden runs. Chance lines of 5–9 sound points in other recordings were being "confirmed" by a tune checked only where they pointed. In the final version the place must come from the tune check itself, so the re-check can only correct the speed.

## 5. After

Full table: `tools/engine/eval/results/realworld-20261209/score.txt`.

| Edit | Found, present (before → after) | Wrong cards, hidden |
|---|---|---|
| clean | 16 → 16 | 0 |
| tempo 1.25 / 0.8 | 16 → 16 / 16 → 16 | 0 new (see below) |
| slow 0.9 | 16 → 16 | 0 |
| 8 s | 15 → **16** | 0 |
| 8 s, loud noise | 10 → **11** | 0 |
| phone | 14 → 14 | 0 |
| music, quiet / loud | 16 → 16 / 16 → 16 | 0 |
| **All** | **135 → 137 of 144** | **0 new** |

The one card the scorer still flags (a hidden tempo 1.25 clip naming khatma track `k:k-arb2:42`) was there before the change too. That track holds a copy of the same Syrian Radio recording, proven by melody on two other clips. Only this clip's speed-up pushes the melody check just under the line (0.64).

**Regression check:** the khatma clip set, 110 clips, present and hidden. Same results as before, 0 wrong cards. One hidden pitch+8 clip found a copy before and not this time. That difference comes from the verse listening, which heard surah 72 in the earlier run and not in this one, so that copy never reached the shortlist. It is not caused by this change, which only acts on recordings already on the shortlist.

## 6. What is still hard

- **Phone recordings** (2 of 16 missed): the loudspeaker, room echo and voice codec wash out the tune (melody 0.3–0.5), and the sound points that remain are few.
- **8 s in loud noise** (5 of 16 missed): too few sound points survive in 8 seconds. A longer recording (15 s or more) is found much more often.

The app's tip to hold the phone close and record at least 15 s still applies.
