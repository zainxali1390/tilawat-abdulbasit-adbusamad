# Step 15: Comprehensive tests and optimisation (final report)

Status: **done** (29 Nov 2026).

**Results:**
- `tools/engine/eval/results/fresh-20261127-1843-f8a065a`: the fresh set, with `app-score.txt`, `parts-score.txt`, `timestamp-score.txt`, `extra.txt` and `app-test.txt`.
- `tools/engine/eval/results/exact-20261127-1821-c0e8fa0`: the old set, re-measured.
- `tools/engine/eval/results/melody-local-20261129-1532`: the passage check that settles copies.

**Scorer:** `tools/engine/eval/app_score.py` scores the app's answer, which is every card the user sees.

## 1. What was tested

| Set | Clips | Runs | Content |
|---|---|---|---|
| **Fresh** (new in Step 15) | 704 | 1,408 | 16 recordings never used before in any step (`sources_fresh.json`: 4 per decade, 11 collections). The 40 edits of the old set, plus 2-minute clips, a 3-recording "video" with music between the parts, a social-media chain and a phone playing in a room (`make_set.py`, `STEP15=1`). 800 true segments |
| **Old** (Steps 5–14) | 640 | 1,280 | Re-measured after the fixes below |

- Every clip ran twice: once with the original present and once with it **hidden**, along with its known copies.
- A run with the original hidden is the honest test of false matches: the right answer there is "No reliable match", or a copy.
- The clips ran through the real app page in Chrome (`run_exact.js`).

## 2. Changes in Step 15

### 2.1 Speed and downloads

- **The melody search is skipped when the sound search has already confirmed results covering ≥ 80 % of the clip** (`pipeline.js`).
  - Fresh set: skipped in 759 of 1,408 runs.
  - Engine time: median 1.37 s, against 1.42 s with the full engine every time. On the earlier local check: 2.6 → 1.3 s.
  - **The answer at High or better changed in 3 runs.** In 2 hidden runs the shortcut showed nothing where the full engine showed a copy. The third was the heaviest combined edit.
- **Melody windows by HTTP Range** (`ARCHIVE.melodyAround`): only the part of a recording's melody around the suggested place is fetched. On the local check, 37 windows came to 79 KB instead of whole melodies of 25–100 KB each.
- **The melody manifest shrank from 706 to 212 KB.** Source URLs moved to `mf/sources.json`, which only the index build reads.
- The median download measured per search on GitHub was:
  - fingerprints 0.25 MB;
  - melody hashes 0.33 MB;
  - verse index 0.04 MB;
  - verse map 0.19 MB.

  The measured mf figure (2.4 MB) is **not** the app's. The test's own comparison stage fetches whole melodies before it calls `ENGINE.run`, in the same measuring window.

### 2.2 The answer

- **No leftover weak "possible".** When the engine finds nothing, the sound search's weak "possible" results are no longer shown. Only its confirmed results stay.
- **"High confidence" now also needs melody ≥ 0.8** (`VERIFY.RULES.highMel`).
  - On the fresh set, agreement with 3–5 points and melody 0.70–0.79 named 4 right and 5 wrong recordings, with copies settled.
  - Across both sets, the engine's High parts went from **87 right / 7 wrong to 78 right / 2 wrong**.
  - The 9 that drop stay as Possible, still shown, never lost.
  - Test added (`test_verify.mjs`, 13/13). Service worker v29 and result cache key `p7`, so phones pick up the new rule.

### 2.3 A correction to the earlier tests (honest note)

**Before Step 15, the engine did not honour the hidden runs' exclusion.** Its melody and verse candidates could still see the hidden original. So **the Step 14 figures for parts and for the app's hidden runs may have been optimistic**, for example "0 false" for Confirmed.

`ENGINE.run` now takes `exclude`, and both sets were re-measured with it. All the figures below are after the fix.

## 3. Results

### 3.1 Copies

A "wrong" answer in a hidden run is often **another copy of the same performance**: the same broadcast uploaded to a second collection.
- The known copy groups (`copy-groups.json`) settle most of these.
- For the rest, the passage check (`melody_local.mjs`) aligns the melody of the two recordings around the place.
- Results are given two ways:
  - **any line:** the two recordings share a melody line anywhere, so they hold the same performance;
  - **exact place:** the shared line runs through the reported place.

### 3.2 The app's answer (every card shown)

**Fresh set** (16 never-seen recordings, 704 clips):

| Level | Right | Wrong, original present | Wrong, original hidden | Precision: any line | Precision: exact place |
|---|---|---|---|---|---|
| **Confirmed** | 740 | 0 | 6 | **99.2 %** | 93.4 % |
| High confidence | 16 | 1 | 6 | 69.6 % | 59.3 % |
| Possible | 9 | 4 | 17 | 30.0 % | 28.1 % |

The High row was measured before the melody bar for High (§2.2). On the engine's parts, the bar removes 5 of the 7 wrong.

**Old set** (640 clips):

| Level | Right | Wrong, original present | Wrong, original hidden | Precision |
|---|---|---|---|---|
| **Confirmed** | 664 | 0 | 1 | **99.8 %** |
| High confidence | 5 | 0 | 0 | 100 % |
| Possible | 9 | 0 | 16 | 36 % |

- **Clips with no card while the original was present:** 22 of 704 in the fresh set and 20 of 640 in the old set.
- **"Exact place" on the fresh set:** this count gives 48 hidden-run wrongs at Confirmed. Most are pairs with the copy signature: the same pair repeated over many clips, with a steady tempo ratio of about 1.03. That is typical of a copy digitised at a slightly different speed, where the passage check found no line at the exact place.
- **The 6 that stay wrong under the loose count** look like copies too. For example, `X1:157 التوبة 18-29 الطارق البلد` has the same title as the fresh recording `I20 التوبة 18-29 الطارق البلد`, but the melody did not prove it.

**The honest range for Confirmed on recordings the system had never seen is 93–99 %.** It is 99.8 % on the old set.

### 3.3 Parts and times (fresh set, 800 segments)

- **Parts found:** engine 675 of 800, app 662 of 800.
- **Start within 0.5 s:** 669 of 685 parts placed. Median start error 0.01–0.04 s for most edits.
- **Weakest edits:**

  | Edit | Parts found | Note |
  |---|---|---|
  | Heaviest combined edit (combo3) | 4/16 | Before the engine: 1/16 |
  | Echo | 11/16 | 5 wrong in hidden runs, mostly copies |
  | Short middle part of 3-part joins | 37/48 | |
  | Noise at 3 dB | 12/16 | |
  | Phone in a room | 12/16 | |

- **2-minute clips:** 15 of 16 placed. The app's part covers the whole 120 s. The "end error 30 s" in `timestamp-score.txt` comes from the test's comparison stage, which reads only 90 s.

### 3.4 Speed (fresh set, GitHub runner)

- **Engine stage after the sound search:** median 1.37 s, 90th percentile 2.5 s.
- **Whole search:** median 1–4 s on the app screen test. Pitch-shifted clips take longer (8–18 s) because the sound search retries.

### 3.5 Functional test on the app screen (`test_app.js`, fresh recordings)

80 checks pass and 8 fail:

| Clip | Result |
|---|---|
| clean, pitch −4, music intro, both 2-part joins, 2-minute clip | Confirmed, start within 0.4 s |
| 3-recording video | All 3 parts in 2 of 3 runs. In the third run the last part was not found |
| noise | "No reliable match" |
| social-media chain | Found at the right place once. Once a Confirmed card that was not the expected recording and place (the test does not settle copies). Not found once |
| phone in a room | Not found in 1 of 3 runs |

## 4. Limitations (what remains)

- **Heavily degraded audio:**
  - The heaviest combined edit is found in a quarter of the clips.
  - A phone recording a speaker in a room is found in about 3 of 4.
  - A social-media re-encode chain is found in about 2 of 3.

  When these fail, the answer is "No reliable match", not a wrong recording.
- **Possible is a hint, not an answer:** 28–36 % precision. It is labelled as such in the app.
- **Copies:** where the archive holds the same performance in two collections, the app may name the other copy. The listening is right, but the file differs. The copy groups and the "Also in" line cover the known ones. The fresh set suggests more exist (see §3.2).
- **Short middle parts of joined clips** (under about 10 s between two other recordings) are sometimes missed.
- **The test clips are made from the archive itself,** with edits applied. Real phone and social-media clips may be harder. The phone_room and social variants are the closest measured approximation.

## 5. Checklist

All 15 steps are done. See `docs/RECOGNITION-CHECKLIST.md`.
