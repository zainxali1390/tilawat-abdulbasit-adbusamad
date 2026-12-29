# Weak votes checked by the melody (v210)

**The weakness.** The benchmark's first run missed 6 of 163 parts. In 3 of them the right recording had been
pointed at, at the right second, but with only 3 matching sound points, among 230-490 other weak votes. The shortlist (30) left it out,
or the decision rejected it.

**The idea.** A vote says four things: which recording, which second, what speed, what pitch change. The melody measures the last three on
its own. `ENGINE.votes` (js/engine/pipeline.js) takes up to 300 votes when nothing is Confirmed or High, checks each quickly at its own
place, and aligns the few that pass freely. Only when the melody lands on the same second (1 s), speed (2 %) and pitch change (half a
semitone), with a score of 0.7 or more, does the recording get a card, and only as **Possible**. Clips under 12 s are left out.

**Measured offline**
- 28,286 votes from 99 runs without the recording in the library: the best chance score was 0.59, so none passes 0.7.
- Time on this computer: 0.2 s per clip (0.6 s at most), after small downloads.

**Also changed.** Two Possible cards for one place in one recording at speeds more than 5 % apart contradict each other: both are dropped
(benchmark clip h05, recording hidden: x0.77 and x1.15).

**Still not found**
- `h26-hall` (strong hall echo): the sound points at the right place, but the melody is lost in the echo (found from v211 on).
- `h28-tiktok_fast`, `h05-tiktok_fast`: 8 s clips, too short for this check.

**Tried on saved runs and left out**
- Accepting any long, strong melody with 3 points (without the vote's speed and pitch): 29 runs with wrong lines for 1 clip gained.
- Accepting 12 or more sound points without melody: 1 clip gained, but chance matches reached 10 points. Too close.

**Measured in the app**
- Full benchmark (232 runs): 157 -> 160 of 163 parts found, none lost, Confirmed unchanged (156), wrong cards 2 -> 0. Mean time until the
  card 15.5 -> 16.1 s (other work ran on the computer for part of the run).
- 60 new hard clips from 12 recordings not used for tuning (24 more runs with the recording hidden): 50 found, all at the right second,
  no wrong card. The check named a recording 3 times, right each time. v209 on those 3 clips found 1; the other 57 were not run on v209.
- Weakest there: strong hall echo 8 of 12, singing in the background (nasheed3) 8 of 12.

# The close check of single seconds (v211)

**The weakness.** Under strong hall echo or background singing the searches often rank the right second first, but with only 4-7 points, as
many as chance gives somewhere among 1,829 recordings. The melody is lost too, so the v210 check cannot help.

**The idea.** `finderSpots` (js/finder.js) runs only when nothing at all was found. It takes up to 60 of the seconds with 4+ points and
compares each with ALL the clip's sound points, as it sounds and with the echo removed, against that one recording. Accepted as **Possible**
from 9 different moments over 5 different seconds of the clip, and three times the best of the other places within 45 s.

**Measured**
- Design: 123 runs with nothing right to find, 2,431 such seconds: none accepted. 4 missed clips recovered.
- In the app, all 112 runs that v210 ended without a card: 4 more found at the right second (benchmark: h26-hall; first new set: 3), no wrong card.
- A second set, 36 clips (hall echo, singing) from 12 recordings not used before, 24 more runs with the recording hidden: 35 of 36 found, 4 of
  them only by this check and 1 only by the v210 check; every start right. The 3 cards in the hidden runs named true copies of the same performance
  with its pauses cut (eg60-125 = k-arb2:89, eg60-048 = k-arb2:54: 13-43 shared points in nearly every 30 s, an unrelated pair 1).
- Cost: 0.4 s on this computer (1.8 s at most), only when nothing was found.

**Tried and changed.** With the sound as it is only: 3 clips recovered at the same safety; with the echo removed as well: 4.

**Still not found:** 8 s TikTok clips, and clips where no search pointed at the right second.

# Long clips compared piece by piece (v212)

**The weakness.** A user's 124 s TikTok (ar-Raʿd 4, Souq Mosque Kuwait 1964, `LV:kw-022`): 7.5 % faster, echo, pauses cut out. The right
recording was ranked first at the right second with 4-6 points, but no single timeline fits a clip with cuts, and the speech model heard
another ayah (al-Aḥzāb 27).

**The idea.** `ENGINE.stretches` (js/engine/pipeline.js), clips of 50 s or more: the melody is cut into pieces (20 s, and 12 s overlapping).
Each is aligned on its own in the recordings of the ayat heard, and at the seconds the sound searches pointed at. Pieces of the true
recording agree on one speed (1.5 %) and pitch change (0.4 semitone) and follow in order. 20 s pieces: 3 agree = Possible, 4 = High. 12 s: 5 and 7.

**Measured**
- Chance, offline: 110 s passages against other recordings of the same ayat, 1,156 pairs with 20 s pieces and about 1,900 with 12 s pieces:
  every pair with 3 or more agreeing pieces was judged (one steady speed and key throughout, mostly khatma copies) to be one recording stored twice.
- In the app: the user's clip and 16 made clips (80-130 s, a cut every 12-25 s, speed or pitch changed, echo): 16 of 17 found, 14 of them by
  this check. No card in 17 runs with the recording hidden and 4 clips of other reciters. These made clips were also used to choose the 12 s pieces.
- 3 of the 17 show Possible, 11 High, 2 Confirmed. v211 was not run on the 16 made clips; it missed the user's.

**Also.** `MELODY.match` gives the same answers 2-4 times faster (tools/engine/eval/test_melody_fast.mjs).

**Not solved.** A long clip that is not in the library still takes 2-3 minutes on the test machine with three searches at once.

# Long clips first by their tune (v213)

**The change.** `ENGINE.tuneSeeds`: right after the first sound search, 25 s pieces of a clip of 50 s or more vote in the melody index of the
whole library (key- and tempo-free); each place is checked by one short alignment, and `ENGINE.stretches` decides with the same bars as in
v212. If it answers, the speed searches and the verses are skipped.

**Measured** (three searches at once, 17 long cut clips)
- Found: the same 16. 12 of them (11 made clips and the user's) now answer in 8-16 s (before: 28-153 s). The user's clip alone on the
  machine: 93 s → 11 s.
- The other clips: about the same: 10 slow runs re-timed took 1,248 s together (v212: 1,269 s), one of them 21 s longer.
- Wrong: the one card with the recording hidden (`k-arb2:54` for `eg60-048`) is another copy of it, checked earlier. 104 passages of the
  library with their own recording hidden: 44 named, all from sets known to share recordings (e.g. murattal and k-egr); none looked wrong.

**Tried and taken out.** Searching the first 35 s (the second chance) while the speech model listens: 10 % faster alone, but 20-40 % slower on
several clips with three searches at once, which is closer to a busy phone.

**Not solved.** A long clip that is not in the library is still slow (about 110-120 s alone here): about 46 s is the speech model hearing four parts.

**Tried, not adopted (26 Dec 2026): the speech model hears the 2 clearest parts of a long clip instead of 4.** 24 runs, three at once: 18 clips
(13 new with heavy echo, 5 earlier) that mostly miss the tune step, and 6 with nothing to find. The same 15 of 18 found with the same cards,
0 wrong either way. The 6 runs with nothing to find: 1,117 s → 994 s together (11 %; from 56 s shorter to 10 s longer). But in one of those 6
the verses (Ash-Shūrā 52) were no longer heard at all, and in others fewer of them, so the "not found" answer could no longer say what is recited.
Not found either way: K10-slow_echo, K15-fast_echo, L12-fast_echo.

# Long clips under heavy echo (v214)

**The changes**
- `E.TUNE.top` 20 → 60 places checked per piece (K15: the right recording was 24th). About 3 times as many melody windows read, 1-2 s more.
- `E.STRETCH.guide`: when two pieces that don't overlap agree but there are too few for High, the other pieces are aligned once more, only
  where that agreement puts them. The bars for Possible and High are unchanged.
- `verify.js`: the sound search's own weak "possible" (under 12 points) is dropped when its best line needs a speed and a pitch change that
  don't belong together (`oddEdit`). Found in this test, and v213 shows the same wrong card.

**Measured**
- Chance, offline: 1,166 pairs of a passage and another recording of the same ayat (half with rough melody): 1 pair passed only with the second
  look (`k-arb2:77` / `eg60-036`) and 1 rose to High (`k-m69:33` / `s:mujawwad:9`), both from sets known to share recordings, at the same speed.
  72 library passages with their own recording hidden: 25 named, all from such sets.
- In the app: 41 long cut clips, 40 found (18 hard ones: 15 → 17). 28 runs with nothing to find: one card for a true copy
  (`k-arb2:54`, K09) and the wrong K12 card, gone after the verify.js change (that clip re-run; the other 27 were not repeated).
- 5 clips rose from Possible to High; L11 went from Confirmed (3 cards) to High (1 card), same recording and place.

**Not solved.** K10-slow_echo: long silences, and several pieces fit other phrases better.

# A close check at slightly other speeds (v215)

**The weakness.** A user's 18 s TikTok (14 s of recitation, echo, 5.2 % faster): al-Ḥashr 21, `RD:kn-023`, Kuwait 1970s, from 250 s. The speed search
at 6 % pointed at the right second with 4 points; `finderSpots` then counted 6 points there (needs 9), because sound points only line up within
about 0.4 % of the true speed. The speech model heard no ayah at the clip's own speed.

**The change.** A second found by a speed search that has 5+ points and 1.5 times the other places, but doesn't pass, is checked again at speeds
0.4, 0.8 and 1.2 % either side (at most 8 such seconds; 16 since v218). Higher bar: 12 points, 4 times the other places, 5 seconds. Shown as Possible.

**Measured**
- The user's clip: 29 points over 11 s, 2 elsewhere; hidden: nothing.
- Chance, offline: 107 runs with nothing right to find: best 8 points.
- 24 new short clips (13-17 s, 3.5-15 % speed change, echo, 48 kb/s): 15 found by v214 and the same 15 by v215, so the retry decided none of
  them. With the recording hidden: one card, `k-arb2:54` for `eg60-048` (S13), the same audio with pauses cut (melody 0.94 at the same speed and key).

**Not solved.** 9 of those 24 short clips. Clips under 10 s don't get this check (too few runs to measure chance), so h28-tiktok_fast stays missed.
Tried and left out: the same retry for pitch changes (safe, found nothing more).

# Finer speed steps (v217)

**The weakness.** 9 of 24 short clips (13-17 s, echo, 3.5-15 % speed change) were missed. Searched at its true speed, each had the right
recording first (4-44 points against 0-5), but the points fade 0.5-1 % from it, and the fixed speed steps were 2-5 % apart.

**The change.** `FINDER_FINE`: 12 more speed searches (x0.865 to x1.17) for clips up to 90 s, after the 12 most useful edits. Their candidates go
to the engine only when the search itself confirms; what they point at is checked by `finderSpots`.

**Measured**
- The 9 missed clips: 8 found (5 Confirmed, 3 Possible). Not found: S01 (x0.859, heavy echo).
- 24 new clips, not used for choosing the steps: 22 found (18 Confirmed) against 18 (11 Confirmed) with v216; none lost.
- Nothing right to find: 90 runs. 3 cards, all true copies with pauses cut (by melody at the same speed and key): `eg60-048` = `k-arb2:54` (twice),
  `eg60-125` = `k-arb2:89`.

# Echo and a changed speed together; long clips at finer speeds (v218)

**Problem.** After v217 five test clips and one long clip (105 s, slowed to 0.925, echo) were still missed. At their exact speed most of
them point clearly at the right recording, but the searches pass 0.5-1 % beside it, and echo hides half of the ordinary sound points.

**Changes** (js/finder.js)
- The own speed searches use half ordinary and half echo-removed sound points (`finderMix`, density 4). On 48 short echo clips searched
  0.5 / 0.75 / 1 % off their speed, the right second was pointed at for 96 / 85 / 67 % (ordinary points only: 88 / 70 / 48 %).
- `FINDER_FINE`: the same 12 steps, spaced evenly (about 1.6 %).
- The close check runs from 7 s of clip (was 10), and tries near speeds at up to 16 seconds (was 8).
- `FINDER_LONG`: a clip over 90 s that nothing else found tries 16 finer speeds on 22 s from its middle; the whole clip is then searched
  only at a speed that confirms there, and that search decides by the usual bar.

**Measured** on this machine, v217 -> v218

| set | v217 found | v218 found |
|---|---|---|
| 40 clips of 7-9.5 s | 24 | 32 |
| 24 new short echo clips | 21 | 22 |
| 24 new long echo clips (84-147 s, random speeds) | 22 | 24 |

- Wrong cards with the recording hidden: V23 (another occasion of the same surah, "Possible") and nothing else; v217 shows the same card.
  The other flags (E31, V02, V18, M07, M20, T16) are the same recitation under another name (eg60-048 = k-arb2:54, eg60-125 = k-arb2:89).
- 42 clips with nothing to find: 0 wrong, median 62 -> 66 s. Long clips with nothing to find: median 170 -> 197 s.
- One new short clip (V04) went from Confirmed to Possible.
- Still missed: S01 (slowed to 0.86, heavy echo) and h05-tiktok_fast (8 s; too few sound points even at its exact speed).
- Tried and dropped: 6 more speed steps (found the same clips, but 30 % slower when nothing is found).
- Memory: a heap snapshot after 5 searches holds only a few MB more than after 1. The growth of the test browser's process in long test
  runs is the same with v217 and is not data the app keeps.

# The close check after a failed download (v219)

The first GitHub benchmark of v218 found h28-tiktok_fast but missed h26-hall, which v217 found. Here both versions find h26-hall, with the
old and the new index, by the close check (10 points). The close check first reads one small file (`finderRecOk`); it was asked for once, and a
failure turned the check off until the app was reopened. With that download made to fail once, v218 misses h26-hall and v219 finds it. Now it is
tried up to three times and a failure is not remembered. That this is what happened on GitHub is likely, not proven: its log doesn't say.

# Clips of 26-90 s with a changed speed or pitch, found sooner (v220)

**Problem.** Two shared clips (63 and 39 s long) took 45 and 54 s, and one ended with a wrong "Possible" card: one is 8 % faster with cuts and noise, the
other is raised 3.6 semitones. The right edit was in the list, but late.

**Changes** (js/finder.js)
- Density 5: a clip over 25 s and up to 90 s is searched as one piece at each edit (900 points; 1,200 for the echo-removed kind) instead
  of in 15 s blocks. At the exact edit of 40 test clips this confirms 39; blocks confirm 34.
- A result that leads clearly but isn't confirmed is searched once more with 3,000 points and a higher bar (12).
- `FINDER_HALF`: pitch steps of half a semitone; the most useful two come second and third.
- The edit searches go on through the whole list while the speech model listens.
- Votes of fewer than 6 points from these whole-clip searches are dropped. Before that, weak chance hits started long melody checks, and a
  clip that isn't in the app took 103 s instead of 73.

**Measured** on this machine, v219 -> v220 (the last two rows: v218 -> v220)

| set | found | time when it is in the app (median) | time when it isn't (median / 90 %) |
|---|---|---|---|
| the two shared clips | 1 -> 2 | 45 and 54 -> 19 and 22 s (back to back) | - |
| 40 new clips of 26-75 s | 36 -> 37 | 29.0 -> 28.9 s | 72.9 -> 75.4 / 155 -> 149 s |
| 42 clips with nothing to find | - | - | 64 -> 64 s |
| 61 short clips | 60 -> 60 | 18.2 -> 14.0 s | - |
| 40 clips of 7-9.5 s | 32 -> 32 | 15.9 -> 11.7 s | 22.6 -> 16.7 / 34 -> 28 s |

- Wrong cards: none. The flags (N17, N19, T16, E31) are the same recitation under another name (eg60-048 = k-arb2:54, eg60-125 = k-arb2:89).
- Of the 40 new clips, N29 is newly found, N21 and N36 went from Possible to Confirmed; none lost. So the gain on clips of this length is
  in some clips, not in the median.
- Still missed: N07, N13, N15 and T16. S01 was not run again with v220.

# Downloads: GitHub's limit, and the index in bundles (v223)

**Problem.** On a phone v220 crawled and ended with no recitation. The benchmarks serve the index from disk, so they never showed it: GitHub
Pages refuses everything (429) once one address has asked for about 3,000 files in a few seconds or 5,000 in a minute, and goes on refusing
while it is asked. A clip the plain search doesn't find needs up to 27,000 index parts (100 MB). The times given for v220 and before are
therefore times without that limit. With the live site's own files, v220 searched the +3.5 semitone clip for 165 s and found nothing.

**Changes**
- `FINDER_NET` (js/finder.js): 1,200 parts at once, then 45 a second; a refusal stops all of them for 5 s. What a search waits for goes
  before what is fetched ahead.
- `flStream` (js/finder-local.js): when the plain search finds nothing, the same index comes in as its 256 bundles (`fp/pack`, 138 MB), the
  most waited for first, after the single parts while the site still gives those. Each is saved on the phone; later searches read it there.
  The search stops them when it ends. Not with the data saver on.
- A search whose parts didn't come no longer ends the searches made while the speech model listens.
- Waiting for downloads doesn't count in the 25 s of `FINDER_EDIT_SECS` (at most 100 s in all).
- The recording list and the melody files are asked for again when the site is busy.

**Measured with the live site's files** (over HTTP/2 as a phone gets them; the speech model from disk)

| | v220 | v223 |
|---|---|---|
| +3.5 semitone clip, fast connection | nothing after 165 s | 22 s, Confirmed |
| 8 % faster clip, fast connection | not run | 22 s, Confirmed |
| the next search, index saved | - | 6-8 s |
| +3.5 semitone clip, 10 Mbit/s | not run | 110 s, then 38 s for the next clip |
| recording hidden, 25 Mbit/s | not run | 94 s, no card |

The index is saved again after it is rebuilt. The first test of this version failed (13 of 101 clips lost): the close check's pieces go through the same
download function and got no turn, so the check was off. They take none now; tools/engine/eval/test_downloads.mjs tests it.

# A weak card that contradicts itself (v225)

The +3.5 semitone al-Qasas clip was shown on a phone as Al Imran 189-200, "Possible". That card appears whenever the search doesn't reach the
right edit (too little time, parts missing) or the recording is hidden. It had 6 sound points from the plain search, which only fit a recording
at the clip's own pitch and speed, and a melody that fits only 3.7 semitones and 27 % away. `finderContradicts` drops such a card. Over all
saved runs it drops two different cards, both wrong (this one and K12 -> warsh:27), and keeps the 4 right ones of this kind. Run again: M18, L11, E03, E15 still found, K12
and al-Qasas with the recording hidden give no card.

`tools/engine/bench/phone.js` runs clips as a phone meets them: a new visitor, the site's limit, a connection of a given speed, a slower
processor, and the memory used. v223 with a processor 4 times slower at 50 Mbit/s: 63 s, then 20 s, Confirmed.

# Whole pitch steps over the whole clip (v226)

**Problem.** A shared clip of al-Balad 8-17 (86 s, raised 1.2 semitones, with cuts) is in the app (e:LV:eg-046) and ended with no match. At +1
over the whole clip its recording has 7 points against 4; the common +1/-1/+2/-2 searches looked in 15 s blocks, where it has none that lead.

**Change.** For clips over 25 s and up to 90 s those four search the clip as one piece (density 5). The vote is then checked by the melody:
10 of 13 pieces agree, High, 64 s on this machine.

**Measured** on this machine, v220 -> v226 (so with the downloads of v223 too)
- 40 clips of 26-75 s: 37 found both times, none lost, N08 from Possible to Confirmed. Median 29 -> 25 s; recording hidden 76 -> 69 s.
- 41 runs with nothing to find: no card. Median 63 -> 37 s (other sounds), 64 -> 34 s (recording hidden).
- Wrong cards: none; N17 and N19 are the known true copies.

A second shared clip, ar-Rahman 23-26, has no match: 32 recordings with those verses compared by melody, and the whole library by sound at 196
pitch and speed steps. It looks like a recording the app doesn't have.

# Finder taken back to v219 (v227)

At the owner's request js/finder.js, js/finder-local.js and js/engine/archive.js are those of v219 again (only the version tag differs). The
sections above on v220, v223, v225 and v226 describe code that is no longer in the app; it is in the git history (last: 91edc0577b7).
Recordings, pins, places and the index added since then stay.

The clips fixed by v210-v226 are remembered (owner: "keep the memory of the surah fixes"): 13 entries in data/found-clips.json, the sound
points of the clips sent by the owner with the cards v226 gave, read by js/learn.js before any search. Al-Balad 8-17, al-Qasas 9 and
al-Kahf come back in 0.6-1.3 s with 3 requests, High. v219 itself, with the site's limit modelled (tools/engine/bench/phone.js, 25 Mbit/s):
al-Balad not done after 240 s (6,237 refused), al-Kahf 145 s, al-Qasas 205 s and not found; v226 129 s, 98 s and 89 s, all found. So a
hard clip that is not remembered does worse than with v226. Ar-Rahman 23-26 is not in the library and so is not remembered.
Two faults of long standing were found: LEARN.shared was both a list and a function, so the first lookup of each visit threw and clips
marked right on the phone weren't recognised either (fixed); and an index rebuild wipes fp/, which holds learned/all.json (not used yet).

## Paced downloads, and three signs as an answer (v230)

A 30 s Al-Haqqah clip played 3 % slow (Imam al-Shafi'i Mosque) was not found on the owner's phone: the speed searches used up what GitHub
Pages allows (about 3,000 files at once), and the few files that name the recording were then refused.

- Index parts are asked for at most 2,000 at once and then 40 a second. After a refusal, one part every 6 s until it is answered.
- The verses heard, then the melody of the recordings that recite them, come before the other speed searches.
- `finderSure`: the ayat heard clearly, the melody (0.75 or more over 80 % of the clip, 0.15 above any other recording) and the sound points at
  that second and speed (`finderExact`) are together a High match. In 336 passages of 28 s no other performance passed 0.71 with a smaller lead.
- `finderOwnShards`: a match's exact edges are read from the found recording's own files (46 s became 0.5 s; the same edges on 15 clips).

On the real site, memory off: the clip above in 23-26 s; joined-0 50 s, then 4.5 s; 9,226 parts in one search without a refusal. v229 there: the
slowed clip with music refused 5,258 times and not found. v230 doesn't find it either. On 25 benchmark clips with a simulated limit v229 found 19
and an earlier build of v230 18 (that same clip); nothing wrong in either. A clip that is not in the app can still take about 3 minutes.
