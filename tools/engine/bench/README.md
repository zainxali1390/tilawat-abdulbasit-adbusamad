# The finder's benchmark

Fixed clips, run through the real app in a browser, compared clip by clip with the saved result of the last released version.

- **174 clips, 232 runs**: 29 passages of the library with 27 kinds of edit (plain, bad sound, phone, echo and hall, pitch, speed, both, music),
  6 joined or with speech before them, 14 clips of other reciters, and noise, music and silence. In 58 runs the right recording is hidden: then no
  card may appear for another performance.
- **Truth**: each clip is cut from the app's own file at a known second.

## Use
```
python3 tools/engine/bench/make_bench.py SET --cache SRC      # build the clips (once)
bash tools/engine/bench/run.sh SET OUT 3                      # run (3 at a time; about 70 minutes)
python3 tools/engine/bench/score.py OUT.*.jsonl               # table, comparison with baseline.json, GATE pass / FAIL
python3 tools/engine/bench/score.py --save OUT.*.jsonl        # a released version becomes the new baseline
```
On GitHub the workflow "Finder benchmark" does the same whenever the finder's code changes.

## The rules
- A change is kept only when the gate passes and something measurably improved. Otherwise it is fixed or taken back out.
- The gate fails on: a new wrong Confirmed or High card, clips lost, or missing runs.
- Never edit a clip or a rule to make a run pass. Tune on one set, then check on clips that were not used for tuning.

## Record of changes
See [docs/RECOGNITION-VOTES.md](../../../docs/RECOGNITION-VOTES.md) for details of v210.

| version | change | found (163 parts) | Confirmed | wrong Confirmed / High | wrong Possible |
|---|---|---|---|---|---|
| v209 | baseline | 157 | 156 | 0 | 2 |
| v210 | weak votes checked by the melody; contradicting cards dropped | 160 | 156 | 0 | 0 |
| v211 | close check of single seconds when nothing was found | 161 * | 156 | 0 | 0 |
| v212 | long cut clips piece by piece; faster melody comparison | 161 | 157 | 0 | 0 |
| v213 | long clips first by their tune | 161 | 157 | 0 | 0 |
| v214 | long clips under heavy echo; one kind of weak possible card dropped | 161 | 157 | 0 | 0 |
| v215 | close check repeated at slightly other speeds | 161 | 157 | 0 | 0 |
| v217 | 12 finer speed steps for clips up to 90 s | 161 | 157 | 0 | 0 |
| v218 | speed searches with plain and echo-removed points; finer speeds for clips over 90 s; close check from 7 s | 161, then 162 on a second run (h26-hall) | 157 | 0 | 0 |
| v219 | the close check survives a failed download | 162 | 157 | 0 | 0 |
| v220 | clips of 26-90 s searched as one piece at each edit; half-semitone steps | 162 | 157 | 0 | 0 |
| v223 | downloads paced under GitHub's limit; the index in bundles during hard searches | 162 | 157 | 0 | 0 |
| v225 | a weak card whose sound points and melody exclude each other is dropped | see GitHub | | | |
| v226 | whole pitch steps over the whole clip for 25-90 s | 162 | 157 | 0 | 0 |
| v227 | the finder of v219 again, at the owner's request | see v219 | | | |
| v230 | downloads paced under GitHub's limit; verses and melody before the speed guesses; edges from the recording's own files | 157 of 163 found, 0 wrong, gate FAIL (lost h12-pitch-5, h17-pitch+6, h23-social_slow_music, h24-social_pt; gained h26-hall; run 52587701862) | | | |
| v235 | every edit tried at once on a shared set of index parts (`finderPointed`); time limit for the echo searches run ahead | 159 of 163 found, 0 wrong, gate FAIL (gained h12-pitch-5, h17-pitch+6, h23-social_slow_music; lost h01-mix_echo_pitch; hidden 136.7 s median; run 52784582823) | | | |
| v236 | echo clips: the echo removed at every semitone on shared parts first; the fixed searches left out once every edit was tried at once; changes already ruled out not searched again; the melody's best guesses checked closely; a second, slower listen; chance bursts and thinly compared melodies no longer shown | 160 of 163 found, **1 wrong** (none-music confirmed: 20 s of synthetic tones), gate FAIL (found h26-hall; lost h24-social_pt; hidden 59.5 s median, not Abdul Basit 29 s; run 53031594123) | | | |
| v238 | clips that only repeat themselves (under 70 % different sound points) are left out of the shared-parts search | 160 of 163 found, 0 wrong, gate pass (not found h28-tiktok_fast, h24-social_pt, h05-tiktok_fast; hidden 59.7 s median; run 53036618257) | | | |
| v240 | when no ayah is heard clearly, a place with 4 words clearly ahead of the others is looked at by the strict melody checks (`ayahHint`) | see GitHub | | | |

\* Only the runs v210 ended without a card were run again (the change acts on no others); the full run on GitHub then gave the same 161.
