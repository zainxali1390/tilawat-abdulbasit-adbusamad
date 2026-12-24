# Ayah subtitles (10 Dec 2026)

Your request: an automatic Qur'an subtitle system in the audio player, as in your reference picture. The ayah being recited is shown in gold Arabic in a small floating bar above the bottom menu, on every screen. It must follow the recitation exactly, work for recordings with several surahs, use real timings (never equal slices of the audio) and, above all, never show an ayah that is not the one being recited.

## How it works

The app has no ready-made ayah timings for these recordings. Most are live and radio recordings, with repeats, pauses, crowds and old tape. So the timings are **measured**, once for every recording, and stored with the app.

1. **Listening.** Every recording is listened to by a Quran speech model that writes what it hears letter by letter, 25 times a second: the [Quranic character model](https://huggingface.co/mrmuminov/quran-fastconformer-ctc-ar) by mrmuminov (CC BY 4.0), built on NVIDIA's Arabic FastConformer. It runs about 55 times faster than real time on an ordinary processor (`tools/subs/emit.py`).
2. **Stretches.** The recording is cut at pauses: quiet, with no letter heard, for at least 0.32 s. A reciter repeats or jumps only after a pause, so each stretch is one continuous piece of the Quran text.
3. **Placing each stretch** (`tools/subs/align.py`):
   - What the model heard is looked up in the whole Quran by groups of 5 letters. The text right after the previous stretch is also tried, so a refrain such as "فبأي آلاء ربكما تكذبان" is placed where the recitation actually is.
   - The basmala before each surah and the isti'adha are part of the text, so "basmala + the start of a surah" is one stretch.
   - The stretch is then aligned to that text letter by letter. That gives the exact moment each ayah, and each word, starts inside it.
4. **Only certain matches are kept.** A stretch gets a subtitle only when all of these hold:
   - the aligned text is close to what the model heard: at most 12 % of the letters differ (+ 2);
   - it is long enough: 12 letters for a place found by search, 6 for a stretch that continues where the last one ended;
   - the alignment score is close to the model's own best reading.

   Anything else, such as crowd noise, an announcer, a du'a or an unclear passage, gets no subtitle, and the bar hides.

   Words that appear in more than one place in the Quran, such as "الحمد لله رب العالمين", are placed only where the stretch just before or after shows the recitation is. A basmala is skipped when looking for that neighbour, because it reads the same before every surah. The same applies to a short stretch of 6 to 11 letters, such as "مالك يوم الدين". If the neighbours don't settle it, the stretch gets no subtitle.
5. **In the app** (`js/subtitles.js`):
   - Every ayah is shown on **one line**. An ayah that doesn't fit is shown in parts of about equal length, with the fewest parts that fit. Each part appears at the measured moment its first word is recited. An ayah only slightly too long is shown a little smaller instead (never below 19 px). There is no "…".
   - A part appears 0.25 s before its first word. It then **stays through silence** until the next ayah, so the bar doesn't keep disappearing. Where something is recited that could not be named, the bar stays but the text is cleared until the next named ayah. An older ayah is never shown again.
   - It checks the position 8 times a second. Two layers cross-fade, so the text never blinks.
   - The ayah number is shown with the ayah's last words. The basmala before a surah has no number.
   - **Tapping the bar** opens the Mushaf at the page of that ayah. For the basmala, it opens at the surah that follows.
   - The bar appears on every screen. It floats above the menu bar where there is one, and at the bottom elsewhere. It follows the dark and light themes.
   - It can be switched off in Settings → Audio Settings → Ayah Subtitles.

## Data

- `at/manifest.json`: `{v, built, model, recs: {code: [file, pieces, seconds covered, length]}, failed}`
- `at/<ff>/<file>.json`: `{p: [[start, end, surah, ayah, first word, last word, [start of each later word]], ...], u: [[start, end], ...]}`. Times are in 1/100 s; word starts are counted from the piece start. `u` lists the stretches where something was said that could not be placed. Surah 0 is the isti'adha (ayah 0) or the basmala before a surah (ayah 1).

Built on GitHub by `.github/workflows/subtitles.yml` (24 parallel jobs) with `tools/subs/build.py`. New recordings get subtitles automatically when the library lists change. A full rebuild runs once each time `tools/subs/RUN` is changed to a new text with a line `all`; the manifest records which request it last carried out. It can also be started by hand (Actions → Ayah subtitles → Run workflow, "Rebuild every recording").

## The whole library (built 10 Dec 2026)

Every recording in the app was processed: 1,977 recordings, about 857 hours, with 0 failures. That makes 170,708 timed ayah pieces.

| Recordings | Share of the audio time with a subtitle |
| --- | --- |
| Murattal (114 surahs) | 86 % |
| Warsh (114) | 84 % |
| Mujawwad (114) | 75 % |
| Khatma tracks (864) | 68 % |
| Radio (409) | 60 % |
| Live (334) | 55 % |
| All | 66 % |

The time without a subtitle is mostly pauses between ayahs, the crowd, announcers, du'a and long held notes. 16 recordings (under 1 %) have no subtitles at all. They are worn or off-speed tapes where the model hears only fragments, so the checks reject everything rather than guess.

## Checks

All checks were run on 17 real recordings from the library (about 7.4 hours, live
and studio, with crowd noise) and on reversed copies of the same audio.

| Check | Result |
| --- | --- |
| Stretches placed | 1,043 of 1,188 kept; 59 % of the audio time has a subtitle (the rest is pauses, crowd, du'a, intros) |
| Reversed audio (nothing real to find) | 0 stretches accepted in all 17 recordings |
| Agreement with the separate verse map (a different speech model) | 344 agree, 1 differs; the one difference was checked by ear-and-transcript and the verse map was wrong (the reciter repeats 82:1–4) |
| Timing | first letter is a median 0.24 s after the voice starts; 85 % within 0.5 s. The player shows each ayah 0.25 s early to cover this |
| Repeated lines (Ar-Rahman refrain) | every repeat gets its own correct number (55:13, 16, 18, 21, 23, 25 …) |
| Jumps between ayahs | only real ones remain: surah changes and one genuine return to an earlier ayah |
| App test (tools/test_subtitles.js) | 27 checks pass: timing, hold, hide, basmala, long ayahs, numbers, cross-fade, position on every screen, toggle, light mode |

When a stretch can't be placed with confidence, nothing is shown for it.

## Unclear audio: using where the reciter is (13 Dec 2026)

Your request: when the audio is unclear, the subtitles should use the surah and verse being recited to work out what is being read.

1. **Between two placed stretches** (`tools/subs/align.py`, `BRIDGE_*`).
   - A stretch the model heard unclearly gets a second chance when the stretches just before and after it (within 20 s each) are both placed. Unclear here means an old tape, the crowd, or a long held note.
   - The recitation must then be between those two places, so the stretch is aligned only to that text, or to the lines just before it, for a repeat.
   - There, up to 30 % of the letters may differ, instead of 12 %. The model's confidence check stays as strict as before: within 0.1 of its own best reading.
   - One placed neighbour alone is not enough.
2. **Inside one ayah** (`js/subtitles.js`). When something unclear is recited between two pieces of the same ayah, that ayah stays on the bar instead of being cleared. The reciter is still inside it.

**Checks** (the 17 test recordings, the same as above):

| Check | Result |
| --- | --- |
| Subtitled time | 15,891 s → 16,201 s (+310 s; 17 more stretches) |
| Added stretches, against the separate verse map | 4 agree, 0 differ (the others fall where the verse map has no reading) |
| Added stretches, order | every one lies between its two neighbours, in Quran order |
| A stretch of a **different passage** put in its place (2,491 tries) | 0 accepted |
| The same stretch **reversed** (841 tries) | 0 accepted |
| The real stretch put back (841 tries) | 743 placed again (88 %) |
| Reversed whole recordings | still 0 stretches placed |
| App test (`tools/test_subtitles.js`) | 42 checks pass, including the new "same ayah stays" check |

A looser model check (0.35 or 0.5) placed more, but it also accepted 2–24 of the foreign stretches, so it was not used.

## Timings on the wrong track, fixed (24 Dec 2026)

- **What was wrong:** when quarter 38 left Khatmat al-Arbaʿ, the later tracks moved up one place but kept the timings stored under their old place. Quarters 40 to 240 (196 tracks) showed the ayat of the track before. Four radio recordings (el-012, 014, 016, 032) had timings from older audio. The verse map (`vm/`) had both faults, and also held older audio for 62 tracks of the two shared khatmas.
- **Fix:** each timing moved back to its track (every length then matches the audio to 0.2 s); the four were timed again; outdated verse map entries were removed for the workflow to redo. Quarter 240 has no subtitles until the workflow has timed it. The old files are in `data/backups/timings-before-2026-12-24.tar.gz`.
- **Check:** 224 of 226 titles with verse numbers match, the other two match when read by eye. In 90 s of real audio from quarters 40 and 41, 9 of 9 ayah pieces heard were right (0 of 9 before).
- **So it can't happen again:** both manifests now keep a hash of the audio address each entry was made from. A code that plays another file is done again.
