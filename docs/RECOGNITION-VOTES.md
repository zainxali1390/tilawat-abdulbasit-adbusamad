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
- `h26-hall` (strong hall echo): the sound points at the right place, but the melody is lost in the echo.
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
