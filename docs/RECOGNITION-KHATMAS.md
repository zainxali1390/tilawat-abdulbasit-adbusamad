# Every khatma track in the finder (7 Dec 2026)

Your request: "Make the ai listen to every single recitation in the app and memorise the tones of them so when it comes to using the ai recitation it can recognise them and quick." And: "Remember only from the app no where else."

## What was missing

The finder's memory (its indexes) held 1,064 recordings: the three surah sets and every recording in the library. The 924 tracks of the 9 khatmas that have their own audio were not in it at all, so a clip from one of them could not be found unless the same audio also existed elsewhere in the app.

Only recordings the app itself plays were added. Nothing comes from outside the app.

## What changed

1. **The khatma tracks are listed** in `data/khatma-tracks.json`, written from the app's own khatma lists (the same code the Khatam screen uses) by `tools/khatma/tracks.js`. Each track has a code `k:<khatma>:<place>`.
2. **All four indexes were rebuilt on GitHub** from one shared list (`tools/fingerprint/build_index.py`), which now includes these tracks after the existing ones:

   | Index | What it holds | Recordings | Hours |
   |---|---|---|---|
   | `fp/` | sound points | 1,064 → **1,988** | 432 → **908** |
   | `mf/` | the melody of each recording | 1,064 → **1,988** | |
   | `mh/` | melody hashes (fast melody search) | 1,064 → **1,988** | |
   | `vm/` | which verses are recited where | 1,064 → **1,988** | |

   0 recordings failed. The sound index grew from 269 MB to 333 MB. A change to the khatma list now starts all three builds by itself.
3. **A found khatma track opens inside its khatma.** It plays there, counts toward that khatma's progress, and "next" continues through the khatma.
4. **One rule made stricter.** With twice the hours to compare against, the hidden runs gave 2 wrong "Possible" cards. Both came from the melody route without agreement between sound and melody, and covered only 8.2 s and 9.0 s of the clip. That route now needs 10 s (`js/engine/verify.js`). No right card from this route in any saved run covered less than 10 s.

## Results

**Clips from khatma tracks:** 55 clips (11 tracks from the 4 khatmas whose audio is stored with the app × 5 edits: clean, heavy noise, pitch +8, strong echo, all edits combined). Each was run with the track present and with it hidden. A card is right when it names the track, or a proven copy, at the right place. (A 12th track, Al-Masad, is only 33 s long, and the clip maker gave its clip a start before the track begins, so it is left out.)

| | Before | After |
|---|---|---|
| Found, track present | 18 | **54** |
| of which Confirmed | 12 | **51** |
| Found, track hidden (a proven copy) | 18 | **28** |
| Wrong cards (present / hidden) | 0 / 0 | **0 / 0** |
| Average time, track present | 15.6 s | **3.4 s** |

The 18 found before were all clips whose audio also exists elsewhere in the app. The melody check proves that several khatmas share audio with recordings already indexed:
- Egyptian Radio 1965 is the murattal surah set.
- Warsh 1986 is the Warsh surah set.
- Some Khatmat al-Arbaʿ quarters are Egyptian Radio recordings in the library.
- One track of Khatmat al-Aḥzāb holds the same audio as a library recording (`e:RD:sy-004`).

The Kuwait Radio khatma had no copy anywhere: 0 of 15 clips were found before, 15 of 15 after.

The 5 khatmas stored on archive.org (608 tracks) could not be tested here, because this test machine cannot download from archive.org's servers. The GitHub build downloaded and indexed all of them.

**Hard-edit set (regression check):** 117 clips (13 recordings × 9 edits), present and hidden. A copy counts at its own place.

| | v68 (1,064 recordings) | Now (1,988) |
|---|---|---|
| Found, original present | 105 | **105** |
| Found, original hidden (a proven copy) | 9 | **18** |
| Wrong cards (Confirmed / High / Possible) | 0 / 0 / 0 | **0 / 0 / 0** |

Changes within the present runs:
- **Lost (2):** all edits combined on h04, and echo with pitch on h05. With twice the hours, chance matches give other recordings 3 points instead of 0, and these two were only just over the bar.
- **Gained (2):** noise on h03, and echo with pitch on h00. Hall on h10 also went from Possible to Confirmed.

`tools/engine/eval/results/khatmas-20261207/score.txt`

## Scoring change

`hard_score.py` now accepts a card that names a proven copy at the copy's own place. `hard_copies.mjs` checks the copy's melody at the card's start, and a copy holds the audio at a different time than the original file, so the original's times cannot apply to it.

## Tests

- `tools/khatma/test_tracks.js`: every one of the 924 codes gives the same track the Khatam screen plays (same key, address and title); the indexers' list gives the same audio address; unknown codes give nothing; a found track plays, counts toward its khatma, and "next" follows the khatma. All pass.
- `test_verify.mjs`: the 10 s rule (a 9 s match is not shown, a 10.5 s match is Possible). All pass.
- `test_app.js` on 7 clips (English, Arabic, indexes blocked, noise): all pass.

Service worker v72 (tracks), v73 (10 s rule).
