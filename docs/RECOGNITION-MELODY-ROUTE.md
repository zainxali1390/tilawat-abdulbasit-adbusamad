# Melody route: edited clips matched by his way of reading (7 Dec 2026)

Your request: "If the audio has been edited, listen to his way of reading, and then compare to which recitation it comes from to get a better match."

The app already compares the melody of his reading (pitch contour, independent of key and speed) with every recording. Two things held it back. This round fixed both.

## 1. The melody index was out of date

692 of the 1,064 recordings in the current library were missing from the melody index (`mf/`, `mh/`). The build workflow rebuilt it: 1,064 of 1,064 covered, none failed. The verse index (`vi/`) was rebuilt from the verse map too (1,005 of 1,064; the rest have no recognised verses).

## 2. Short melody-only matches gave wrong "Possible" cards

With the full index, four clips gave a wrong "Possible" card when the original was hidden. All four came from the same route: melody ≥ 0.8 with 3+ sound points, but sound and melody not on one timeline. Each covered only 2–6 s of the clip, at an odd pitch shift (7–19 semitones). Every right card from that route covered 10 s or more.

**Rule added** (`js/engine/verify.js`, `possibleSpan: 8`): without agreement, the melody route needs at least 8 s of the clip. When sound and melody agree, nothing changes.

Replayed on the earlier 640-clip set (`verify_eval.mjs`): Possible stays 6 right; wrong in the hidden runs goes from 2 to 1.

## 3. Results, in the app

Hard-edit set: 117 clips (13 recordings × clean, noise 0 dB, 8 kHz low bit rate, strong echo, hall reverb, pitch +8, ×1.5 "chipmunk", echo + pitch, all edits combined). Each was run with the original present and with it hidden. A card is right when it names the recording, or a proven copy (`hard_copies.mjs`), at the clip's place within 1 s.

| | Old melody index | Full index | Full index + 8 s rule |
|---|---|---|---|
| Found (present) | 89 | 96 | **96** |
| Hall reverb | 7 | 11 | 11 |
| ×1.5 speed | 13 | 12 | 12 |
| All edits combined | 7 | 9 | 9 |
| Wrong cards (present) | 0 | 0 | **0** |
| Wrong cards (hidden) | 0 | 4 Possible | **0** |

`results/melody-route-20261207/score.txt`

**Scoring note:** on speed-changed clips the card's start can be right while its clip offset comes from a less exact alignment. `hard_score.py --start` also accepts a start within 1 s of the clip's own start. The table uses it. The strict count is 84 → 89.

## 4. Tests

- `test_verify.mjs`: 3 new checks (a 5.6 s melody-only match is not shown; a 12 s one is Possible; a short match whose sound and melody agree is unaffected). All pass.
- `test_match.mjs`, `test_candidates.mjs`, `test_edits.mjs`, `test_archive.mjs`: pass.
- `test_card.js`: 41/41, English and Arabic.

Service worker v50; result cache key `p10`.

## 5. Still hard

Echo with a raised voice is found in 4 of 13 clips, and all edits combined in 9 of 13. When they fail, the answer is "No reliable match", not a wrong recording.
