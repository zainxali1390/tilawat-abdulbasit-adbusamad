# The verse route: melody and words when the sound is too changed (10 Dec 2026)

Your request: "The recitation i sent is in the app.. but its not giving me it ... its from saut al islam surah maryam.. fix this and improve the finder.. make it memorise the recitations and improve its capabilities"

## 1. Your clip

The clip is from **Maryam (1–36), Sawt al-Islam Records 1953–1954** (`e:RD:si-001.mp3`). It starts at 7:20.3 in the recording (Maryam 10–11).

The video changed the sound:
- **Sped up 1.10 times, with the voice raised about 1.1 semitones.** That is two separate edits. A plain speed-up of 1.10 would raise the voice 1.65 semitones.
- Cut above about 2.2 kHz, compressed, and given some reverb (the echo measure reads 0.082; plain sound reads about 0.025).

Measured by aligning the clip's melody with the recording: 81 % of the notes agree at that place, at 1.10× and +1.1 semitones.

## 2. Why the app showed "No reliable match"

1. **Very few sound points.** The finder's sound search matches short sound "fingerprints". This 1953 record gives few of them even unedited (6–11 per 7.5 s, where clean recordings give dozens). After the edits, only **3** matched.
2. **The card rested on exactly those 3 points.** "High" needs at least 3 sound points that agree with the melody, plus melody ≥ 0.80 (here 0.815). Phones decode a video's audio with their own decoder. A version decoded at 48 kHz, as Android does, gave **0** points, and the old code then showed the same screen you saw.
3. **The melody had no route of its own.** The finder did hear the verses (Maryam 11), and the melody matched 0.815 at the right place. But a melody match with no sound points never produced a card.
4. **The verse index was out of date.** It lists which recordings recite each ayah and where, and was last built on 6 December. It listed 32 recordings of Surah Maryam. Nothing rebuilt it when the verse map was redone for the whole library (with the 864 khatma tracks) or when the ayah subtitle timings were added.
5. **Only 15 places went to verse matches.** The shortlist of 30 recordings gives half its places to recordings found by the verses. Maryam 10–11 is recited in 30 recordings, and this one came 12th of them. The other half went to chance sound matches (3 votes each).

## 3. What changed

**The finder now knows exactly where every ayah is in every recording (`tools/engine/build_vi.mjs`).**
- The verse index is built first from the ayah subtitle timings: the measured start of each ayah, to 0.1 s, every time it is recited (an ayah recited again later is a second entry).
- Where the timings leave an ayah out, the verse map's 30-second windows fill in.
- Result: 1,964 recordings (the other 13 have no recognised verses), 119,044 exact ayah starts plus 3,320 from the verse map. Surah Maryam: 48 recordings (was 32).
- The verse-map and subtitle workflows now rebuild it after every merge, so it can no longer fall behind. Its files carry the build date, so a phone never mixes old and new.

**Every recording of the heard ayat is checked (`js/engine/pipeline.js`).** After the usual 30, every recording that recites the heard ayat joins the shortlist (up to 60). Its melody is compared at each place those ayat start (up to 4). The melody windows download 12 at a time first.

**A new route needs no sound points (`js/engine/verify.js`).** A recording is shown as **Possible** when:
- the recording recites the heard ayat at that point: one of them starts, by the measured timings, within 45 s of the matched place;
- the verse map does not contradict that;
- the melody matches ≥ 0.78 over ≥ 10 s of the clip;
- every other recording of those ayat is at least 0.15 lower, and any other line at least 0.08 lower.

**A wrong "Confirmed" card fixed (`js/engine/verify.js`).** In a hard-set clip with a strong echo, with its original hidden, 7 sound points over 6 s of a 20 s clip "confirmed" a recording of another surah (melody 0.86 over those 6 s). An echo repeats the sound, so chance points pile up. When the clip clearly has an echo (echo measure ≥ 0.06), a match covering less than 8 s now needs 10 points. Of the 53 cards from echo clips in saved runs, this was the only one under 8 s. The cause was the index rebuilt this morning; the code from before today gives the same wrong card.

The app no longer reuses results it remembered before this change (result key `p12`). Service worker v106.

## 4. How the thresholds were set

`tools/engine/eval/verse_cal.js` does the verse route's melody check exactly as the engine does. For every test clip, it takes the ayat the clip really holds (from the original's measured timings). It then compares every recording that recites them, at every place they start. This is the worst case for wrong matches: the verses are always heard right, and every other recording of the passage is compared.

| Threshold / margin | Right (present) | Wrong (present) | Wrong (hidden) |
|---|---|---|---|
| 0.72 / 0.10 | 142 | 0 | 1 |
| 0.75 / 0.15 | 136 | 0 | 0 |
| **0.78 / 0.15 (chosen)** | **127** | **0** | **0** |
| 0.80 / 0.15 | 120 | 0 | 0 |

252 clips (real-world, hard-edit and social-media sets, 10 s or longer). The highest score of any wrong recording was 0.77. Known copies of the same audio count as right.

## 5. Results (the app itself, with the speech model)

**Your clip, and versions as other phones decode it:**

| Version | Before | After |
|---|---|---|
| Your clip | High, on exactly 3 points | High |
| Decoded at 48 kHz (as Android does) | **No reliable match** | **Possible** (verse route) |
| Re-encoded AAC, shifted 0.37 s, Opus | found | found |
| Speech model hears only "Maryam 11" | found (3 points) | found |

**Social-media set:** 16 recordings × 3 edits plus your clip, each run with the original present and hidden. The edits: sped up 1.1× and raised 1.1 semitones, cut at 2.4 kHz and saved as AAC (`social_pt`); 1.15× and +2.5 semitones (`social_pt2`); slowed 0.92× and lowered 1.5 semitones under a music bed (`social_slow_music`).

| | Before | After |
|---|---|---|
| `social_pt` found | 16 / 16 | 16 / 16 |
| `social_pt2` found | 6 / 16 | **10 / 16** |
| `social_slow_music` found | 1 / 16 | **4 / 16** |
| Copies found with the original hidden | 2 | **5** |
| All found (98 runs) | 26 | **36** |
| Wrong cards | 0 | **0** |

**Real-world set, original hidden (144 clips):** wrong cards 0 → 0. Copies of the same audio found: 13 → 15.

**Hard-edit set (117 clips, present and hidden):** 115 found, the wrong confirmed card removed (see 3). The two echo edits run again with the final code (52 runs): every card the same, except the wrong one, which is no longer shown.

## 6. Tests

- `test_verify.mjs`: 15 new checks for the verse route (no sound points, exact verses, margin, span, contradiction, never over a confirmed answer) and the echo rule.
- `test_candidates.mjs`: every start of a heard ayah is kept.
- `test_archive.mjs` reads the new verse index.
- `test_edits`, `test_match`: pass.
- `run_finder.js`: `NPM=` serves the speech model's runtime locally (verses are now part of the tests). `PLACE=19:11` replaces what the model heard. `OLDTREE=` serves any earlier file for before/after runs.
- `make_hard.py`: three social-media edits (`social_pt`, `social_pt2`, `social_slow_music`).

## 7. Still hard

- **Slowed down with a music bed** (`social_slow_music`): the melody of most such clips scores 0.64–0.72, under the bar.
- **Two copies of the same audio:** when the original and its copy both match about equally (0.92 and 0.91), neither clears the 0.15 margin, so nothing is shown. That is safe, but it misses a right answer.
- **No verses heard:** the route needs the speech model to hear the ayat. Very noisy or heavily echoed clips often give no verses.
