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

Service worker v67; result cache key `p11`. (Later: v68, below.)

## Still hard

- When the guide can't measure the change, ×1.5 clips still need all 43 searches (about 25–30 s here).
- All edits combined is found in 9 of 13 clips. When it fails, the answer is "No reliable match", not a wrong recording.
- For echo with a raised voice, see the update below.

## Update: echo with a raised voice (7 Dec 2026)

Your request: "Make it find the echo and raised voice clips too."

**Why they were missed:** the echo search only finds these clips at the exact pitch change. In an offline test against the index (`lab`), the echo search at exactly +5 semitones gave the right recording a clear lead in 12 of 13 clips; at 4.5 or 5.5 it found nothing. The app never ran the echo search at +5. The echo also hides the melody the guide would measure the change from.

**What changed:**

1. **Echo detector** (`FPRINT.echoScore`, `js/fp.js`): an echo leaves a bump in how similar each moment's sound is to the moment 0.13–0.85 s later; speech alone does not. On the hard-edit set every strong-echo clip scored 0.10–0.21, and every other clip 0.024 or less (clean, noise, low bit rate, pitch, chipmunk, hall reverb, light echo).
2. **Echo search at every whole semitone** from −8 to +8, but only when the detector finds an echo (score ≥ 0.06). Clips without an echo never run these searches.
3. **One dense echo search:** after those, the semitone step where one recording led most clearly (5+ votes, 1.6 times the next) runs again with four times the sound points. The same bar for "Confirmed" applies: at the right pitch the votes rise (for example 5 → 13), and at wrong pitches they stay at 0.
4. **Verses added in the background:** when a card has no verses from the library's analysis, the card now appears at once and the speech model adds the verses a few seconds later. (In the first version of this change it ran before the card was shown, which cost 5–7 s on about half of the clean clips.)

**Results** (117 clips, present and hidden, `results/echo-pitch-20261207/score.txt`):

| | Before | After |
|---|---|---|
| Echo + pitch +5, found | 7 | **10** |
| Echo + pitch +5, average time | 10.7 s | **5.6 s** |
| All 117, found | 100 | **103** |
| Wrong cards (present / hidden) | 0 / 0 | **0 / 0** |

No other kind of edit changed. Clean clips still show the card in 0.6 s on average.

**Of the 3 still not counted:**
- **h12:** the card names a different file at the right place, which the melody check proves holds the same audio (melody 0.90). The scorer counts only the original file's times, so it is not counted.
- **h00:** at +5, the dense search gives the right recording 9 points against 4 for the next. "Confirmed" needs 10 (2.5 times the next). The bar is not lowered: it is what keeps wrong recordings from being shown.
- **h10:** at +5, the right recording ties with others (4 against 4), so there is nothing to confirm.

Tests: `test_edits.mjs` adds checks for the echo detector (plain sound 0.025; repeated and single echo 0.17 and 0.22) and for the dense-search rule. All tests pass.

Service worker v68.

## Update: downloads overlap the searches (10 Dec 2026)

Your request: "improve the ai finder even more.. making it quicker and more accurate".

**Where the time went.** One search costs little to compute. The time goes into downloading about 500 small index parts (1.4 s the first time, 0.13 s once downloaded). On a phone, each part waits for a network round trip. A clip whose melody guide misses needs 16–20 searches, one after another.

**What changed (`js/finder.js`):**
1. **The next search's parts download while the current one is checked.** The first search's parts start downloading while the melody guide listens. Only the downloads move earlier. What is matched, and in what order, is unchanged.
2. **24 parts at a time instead of 8.** The site serves over HTTP/2, so the round trips overlap.

**Tried and dropped:** moving the common social-media speeds (1.25, 0.8, 0.9) earlier in the search order. It made tempo clips about 1 s faster, but it changed which searches the engine sees. On one hidden-recording clip, that produced a wrong "high" card. The old order was kept.

**Results.** Speed test: 30 clips (6 recordings × clean, tempo 1.25, slowed 0.9, phone, 8 s with noise), each run with the recording present and hidden, with an 80 ms network delay per part.

| | Before | After |
|---|---|---|
| Average time (all 60 runs) | 15.0 s | **9.3 s** (38 % faster) |
| Recording present | 5.5 s | **4.1 s** |
| Recording hidden ("no match" takes the longest) | 24.6 s | **14.5 s** |
| Cards that changed | – | **0 of 60** |

Real-world set: 144 clips, present and hidden, without network delay. Found 149 → 149, confirmed 148 → 148, wrong cards 0 → 0 (the one card counted against is a proven copy of the same audio, unchanged). Without network delay the time is about the same, as expected: the gain is in waiting on the network.

**Accuracy limits.** The clips still missed (phone-mic recordings and 8-second clips with heavy noise) were re-tested with denser sound points. The right recording scored about 5, and chance matches scored 3–4. That is too close to show a card without risking wrong ones, so the "confirmed" bar is not lowered.

Tests: `test_edits`, `test_verify`, `test_candidates`, `test_match`, `test_subtitles`, `test_rows`, `test_playlists` and `test_autonext` all pass. Service worker v105.

## Update: about a third faster on edited clips (24 Dec 2026)

The request: "Increase the speed of how fast the recitation finder works".

**What changed**
1. **Matching** (`finderVote`, `js/fp.js`): votes are counted in flat number tables, and a clip's spectrum is computed once for all pitch, tempo and echo searches. About 8-10 times faster, with the same landmarks and candidates in 560 searches (`test_speed.mjs`).
2. **No idle wait for the verses:** the melody guide, time-neighbour, echo and two 1.5 % searches run while the speech model listens. The first confirmed answer ends the wait; the confirmation bar is unchanged.
3. **Speech model:** made ready during the first search (only if already on the phone), and stopped when it repeats itself (a hall clip: 31 s -> 8 s).
4. **Downloads:** melody parts 48 at a time, melody windows together, the next two searches' index parts ahead; parts are saved on the phone after the search.

**Results** (old and new run the same way, two at a time, 80 ms per index part)

| | Clips | Before | After |
|---|---|---|---|
| Recording in the library | 30 | 27.3 s | 19.0 s |
| Recording hidden | 5 | 66.3 s | 45.5 s |

- Phone recordings gained most (23.9 -> 5.1 s, 34.9 -> 4.2 s, 19.7 -> 3.2 s). A few clips were 1-2 s slower.
- Nothing found before was lost. Two cards changed: one starts 2 s earlier in the same recording, one names a copy of the same audio first (k-arb2:224) and lists the original with it.
- Hidden runs of the new version (23 clips): 0 wrong confirmed cards; the 4 confirmed all name k-arb2:224, a copy of the same audio. (7 more runs, of arb-003, were not really hidden: it is in the index as k-arb2:2, not under the name the test hid.)
- Still slow: hall reverb, and sped-up clips with music (25-55 s). Music reads as an echo there, so 17 echo searches run first.

## Update: music and hall echo (24 Dec 2026, v206)

1. **Search "ef":** echo removal and time neighbours together. One search, 28 hall clips: 13 confirmed, against 6 (neighbours) and 4 (echo removal).
2. **Music is not an echo** (`FPRINT.echoLook`): an echo fades with each repeat, a beat does not. Right on 152 test clips (made with one synthetic music bed). Music clips skip the 16 semitone echo searches and try the 4 usual music-video changes first.
3. **Light edit searches** (type 3: 900 points with neighbours): 40 of 44 clips against 36 with all points, for about half the parts. Hidden: 0 wrong in 3,300 searches. The heavy ones run last, only with music.
4. Echo clips run the semitone echo searches while the verses are heard. A confirmed card is shown at once from 50 % of the clip (was 80 %).

**In the app, v205 against v206** (24 clips from 4 recordings; seconds until the card)

| | Clips | v205 | v206 |
|---|---|---|---|
| Music, sped up | 8 | 18.7 | 6.6 |
| Hall echo | 8 | 23.2 | 21.2 |
| Echo + raised voice | 4 | 21.7 | 17.8 |
| Slap-back echo | 4 | 2.3 | 1.9 |
| Recording hidden | 24 | 40.7 | 43.4 (slower) |

Found: 20 of 24 with both. Hidden: 0 cards of any kind with both. Hall clips it cannot find still take 30-46 s.
