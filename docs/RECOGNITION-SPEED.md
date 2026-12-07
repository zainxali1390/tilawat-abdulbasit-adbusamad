# Faster search, and more edited clips found (7 Dec 2026)

Your request: "Train the ai recitation finder.. to able to find recitations that have been edited and to find recitation very quick."

The finder is not one trained network that can be retrained. It is a set of search stages: sound points, melody, verses and checks. "Training" here meant measuring each stage on edited clips, finding where time and matches were lost, and changing those stages. Every change was then measured again with the original recording present and with it hidden.

## Where the time went (before)

Timers were added to each stage (`FINDER.times`, read by `run_finder.js`).

- **The speech model (verses):** 4–10 s on every clip, even when the sound had already confirmed the recording. The first time, it is also a 77 MB download.
- **The edit searches:** up to 43 extra searches for echo, hall and sped-up clips, often after the evidence was already enough.

## What changed

1. **The speech model runs only when it is needed.** When the sound has already confirmed at least 80 % of the clip, the verses on the card come from the library's own analysis of that recording at that point (`vm/`). If a recording has no analysis there, the speech model listens to that card's stretch only, just to show the verses. The match is already decided by then.
2. **The edit searches stop early.** After the echo-removed search, and again after the 12 common edits, a quick check by the engine (sound and melody on one timeline, first 5 candidates) is run. If it already confirms most of the clip, the remaining searches are skipped. The full engine check still runs afterwards.
3. **Echo plus a raised voice.** The echo hides the melody, so the guide cannot measure the pitch change. Now, after the last search, if one pitch or tempo search clearly pointed at one recording (4+ votes, at least twice the next), the echo search runs once more at that change.
4. **"Chipmunk" clips (sped up about 1.5 times).** The melody guide only looked at speeds 0.78–1.28, so these were found only by the very last search. The guide now looks up to 1.56 and names the change straight away for some of them.
5. **Timing fix.** When the answer rests on the sound search's own confirmation, the card now takes that search's place in the recording, not a weaker line elsewhere in the same recording. This follows the rule already written in `js/engine/verify.js`.
6. The clip's 16 kHz decode and melody are reused between the quick check and the full check.

## Results

**Hard-edit set:** 117 clips (13 recordings × 9 edits). Each clip was run in the app with the original present and with it hidden. A card counts as right when it names the recording, or a proven copy, at the right place. Wrong cards were checked with `hard_copies.mjs`.

| | Before | After |
|---|---|---|
| Found (present) | 96 | **100** |
| ×1.5 "chipmunk" | 12 | **13** |
| Echo + pitch +5 | 4 | **7** |
| Confirmed | 92 | **97** |
| Wrong cards (present) | 0 | **0** |
| Wrong cards (hidden) | 0 | **0** |

`tools/engine/eval/results/speed-20261207/score.txt`

**Speed:** 27 clips (3 recordings × 9 edits), old and new code, run one after the other on the same machine (`run_finder.js`, old code with `OLD=`). These are seconds on a cloud test machine; a phone is slower, and slower still where index parts must be downloaded.

| Edit | Before | After |
|---|---|---|
| Clean | 7.7 s | **0.9 s** |
| Strong echo | 14.2 s | **1.6 s** |
| Low bit rate | 8.9 s | 5.6 s |
| Noise | 10.7 s | 6.7 s |
| Hall reverb | 17.6 s | 10.3 s |
| Pitch +8 | 18.4 s | 11.4 s |
| ×1.5 chipmunk | 15.6 s | 5.9 s |
| All edits combined | 10.8 s | 8.4 s |
| Echo + pitch +5 | 13.1 s | 16.1 s (one more search, which finds 3 more clips) |
| **Average** | **13.0 s** | **7.4 s** (median 11.5 → 5.4 s) |

When the recording is not in the library, every search still runs, so the answer "No reliable match" takes about as long as before (11–16 s). Cutting those searches short would lose real matches.

## Tests

- `test_edits.mjs`: new checks for the follow-up rule (a clear lead gives the echo search at that change; near ties like 14 vs 13 give none; a plain speed search is not used). Also checks the speech-model rule and the wider guide tempi. All pass.
- `test_verify.mjs`, `test_match.mjs`, `test_candidates.mjs`, `test_archive.mjs`: pass.
- `test_app.js` on 7 current clips (clean, pitch +8, echo, ×1.5, all edits, hall, echo + pitch): all found at Confirmed, start within 0.2 s. Arabic, fallback with the indexes blocked, and noise ("No reliable match") pass. No page errors.
- `test_card.js`: the 2 clips whose recordings are still in the library pass in English and Arabic. The other 5 come from 3 recordings that are no longer in the library index; the old code gives the same empty result.

Service worker v65; result cache key `p11`.

## Still hard

- When the guide can't measure the change, ×1.5 clips still need all 43 searches (about 25–30 s here).
- Echo with a raised voice is found in 7 of 13 clips, and all edits combined in 9 of 13. When they fail, the answer is "No reliable match", not a wrong recording.
