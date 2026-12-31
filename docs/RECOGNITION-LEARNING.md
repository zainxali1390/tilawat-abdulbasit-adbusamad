# Find a recitation: learning from use, and the harder test set (December 2026)

What changed, how it was measured, and what you need to set up. Same plain style as the other RECOGNITION docs.

## 1. "Was this right?" under each result

Every result card now ends with **Was this right? ✓ Yes / ✗ No** (Arabic: هل كانت النتيجة صحيحة؟ نعم / لا).
Code: `js/learn.js`; strings in `js/i18n.js`; one line in `js/finder.js` (`finderCardHTML`, and the lookup at the start of
`finderRun`).

### 1.1 On the phone (no server needed, works today)

- **✓ Yes:** the clip's sound points are saved on the phone, in IndexedDB `abq-learn`, store `ok`, at most 200 clips.
  These are the landmarks from `js/fp.js`: numbers worked out from the sound, from which the audio can't be rebuilt.
  The card is saved with them: the recording, the place, the speed and pitch change, and the level that was shown.
  About 5 KB per 20 s clip.
- **The same audio again** is answered at once, from the phone, with the same card and level. Examples are the same video
  saved again, sent through WhatsApp, cut shorter, or re-encoded. The card says "You marked this match as right on this
  phone", with a **Forget it** button. Nothing is upgraded: a "possible" card stays "possible".
- **✗ No:** the card and the sound points go to a review list on the phone, store `bad`, at most 50 clips.
  Nothing else changes.

Two checks decide that a new clip is "the same audio" as one saved on the phone. Both must pass:

1. **Sound points.** At least 15 moments of the clip agree on one time shift with the saved clip, and they make at least
   half of the moments the two clips share. A clip cut from the saved one starts at an arbitrary point inside a 32 ms frame,
   so the clip is also read ¼, ½ and ¾ of a frame later, and the best reading counts.
2. **Melody against the original recording.** The clip's melody must match the original recording's melody (`mf/`) at
   the card's place (score ≥ 0.6, within 3 s). The sound points can agree on a background track two clips share. The
   original recording has no such track, so a different recitation over the same track fails here. When a short cut has too
   little voiced sound to align, only near-identical audio passes: 80 % of the moments must agree.

| Measured (Dec 2026) | Moments agreeing | Melody vs original |
|---|---|---|
| The same clip saved again (Opus) | 100 % | 0.77 |
| A 12 s cut of it (a quarter frame off) | 86 % (31 % before the sub-frame reading) | too short, so the 80 % rule applies |
| Another recitation under the same nasheed bed, bed 6 dB **louder** than the voice | 39 % | 0 |
| Another recitation under the same nasheed bed, bed 3 dB quieter | 27 % | – |
| Another recording at the claimed place | – | 0.45 |
| True edited re-shares (echo, hall, noise, 8 kbps, social speed+pitch) | – | 0.72–0.92 (2 of 9 under 0.6: searched as usual) |

When a check fails, the clip is simply searched as before. Nothing wrong is shown.

### 1.2 Across phones (opt-in; needs the server, see §4)

- **The switch:** "Help improve the finder" on the Find screen. It is **off by default** and only shown once the server
  address is set (`LEARN_SERVER` in `js/learn.js`).
- **What is sent, when it is on:** each ✓/✗ is sent to the server's `POST /learn`. It contains:
  - the sound points (`lm`), and the **corrected** sound points (`lmc`): the clip with its pitch, speed or echo undone, in
    whichever of the finder's own ways matches the card's recording best;
  - the recording's code, the place, the speed and pitch change, the level and the index version;
  - a random number per phone (`device`), used for rate limits.
  - **Never audio.** A test checks every field is a number or short text: about 5–10 KB.
- **Server:** checks the shape and the rate. A phone can send at most 30 a day, an IP address at most 100. Accepted
  submissions are saved as one file each in the repository's **`learned`** branch, under `learned/inbox/DATE/`. The token is
  a Space secret. Nothing is trusted at this stage.
- **Nightly check** (`.github/workflows/learn.yml` → `tools/learn/verify.mjs`, 01:23 UTC). A ✓ submission is added to the
  finder's shared memory only if **all** of these hold:
  1. It is well formed, and it names a recording that is in the index.
  2. **Re-check against the main index:** its corrected sound points vote, on their own, for the named recording or a copy
     of it, at the named place (within 1.5 s). They need at least 6 moments (the finder's own bar for "confirmed"), and no
     other recording may get more.
  3. The app's own result was **Confirmed**, or 2 or more different phones sent the same audio with the same answer.
  4. That phone has not had more than 20 submissions added in this run.
- **✗ submissions** go only to `learned/review.json` on the `learned` branch, for you to read. Nothing changes because of
  them.
- **The shared memory:** `fp/learned/all.json` on the main branch. It is a separate file: the main index `fp/s/…` is
  never changed. Phones read it once per session and use it like their own memory (the same two checks). A match from it is
  shown as **"High confidence" at most, never "Confirmed"**, with the note "Recognised from the same clip other people
  confirmed."
- **The next person** with the same TikTok edit, echo copy or bad copy gets the card at once.

### 1.3 Everyone's memory: the owner's phone (v237, no server)

- `js/ownlearn.js`. The list is `m1.json`, `m2.json`, … in the public repository `tilawat-finder-memory`; every phone reads it when a
  clip is searched (kept 5 minutes; 4 s limit; without it the search goes on as before).
- **Only a phone with the key adds to it.** The key is a GitHub fine-grained token for that one repository (Contents: read and write),
  typed in under About (five taps on the version). It stays on the phone and is sent only to api.github.com.
- **Added by itself:** each *confirmed* card of a search. **Added on ✓:** any level. Not added twice. Without a connection it waits on the phone.
- **✗** on a card from this list, on that phone, offers to take the entry out for everyone.
- **What others see:** "High confidence" at most, after the same same-audio check as `data/found-clips.json` (60 moments and half of them).
- Entries are read as data only: every field is checked and the card is built from numbers and known codes.
- Test: `tools/engine/eval/test_own.mjs`.

## 2. A harder test set (Goal B, first step)

`tools/engine/eval/make_hard.py` has 16 new edit types, reproducible from the seed:

| Edit | What it is |
|---|---|
| `echo_pitch+3`, `echo_pitch-4`, `echo_pitch+7` | strong echo with the voice raised or lowered |
| `hall_rt2`, `hall_rt4` | a real hall: reverb with RT60 2 s and 4 s |
| `room_phone_crowd` | played in a small room, recorded on a phone (narrow band, compressor), crowd at 10 dB, Opus 16 kbps |
| `crowd5`, `crowd0` | a crowd at 5 and 0 dB SNR (babble from 3 other recordings played backwards, plus pink noise) |
| `aac24`, `opus24` | 24 kbps AAC and Opus |
| `nasheed3` | a nasheed-like melodic bed with a frame drum, at 3 dB under the voice |
| `tiktok_fast` | 1.2× speed, +3 semitones, cut at 3 kHz, compressor, nasheed bed, AAC 48 kbps, 8 s long |
| `tiktok_slow` | 0.85× speed, −2 semitones, echo, music bed, AAC 32 kbps, 6 s long |
| `short5`, `short6_pitch+4` | clips 5 and 6 s long (the second raised 4 semitones) |
| `nasheed-6` | the bed 6 dB louder than the voice (used only for the learning tests) |

The set used: 13 recordings × 15 edits = 195 clips. Each clip ran twice: with its recording in the library, and with it
and its copies hidden.

| Edit (13 clips each) | Found (confirmed / high / possible) | Wrong, original present | Wrong, original hidden | s per search |
|---|---|---|---|---|
| aac24 | 13 (13/0/0) | 0 | 0 | 0.6 |
| opus24 | 13 (13/0/0) | 0 | 0 | 0.7 |
| short5 | 12 (12/0/0) | 0 | 0 | 1.7 |
| crowd5 | 12 (11/0/1) | 0 | 0 | 4.5 |
| echo_pitch+3 | 12 (12/0/0) | 0 | 0 | 10.5 |
| echo_pitch+7 | 11 (10/1/0) | 0 | 0 | 14.5 |
| nasheed3 | 11 (10/0/1) | 0 | 0 | 7.4 |
| crowd0 | 10 (8/0/2) | 0 | 0 | 7.1 |
| short6_pitch+4 | 10 (8/2/0) | 0 | 0 | 4.1 |
| echo_pitch-4 | 9 (9/0/0) | 0 | 0 | 17.9 |
| room_phone_crowd | 9 (8/0/1) | 0 | 0 | 8.4 |
| hall_rt2 | 5 (3/1/1) | 0 | 0 | 15.3 |
| tiktok_fast | 2 (0/2/0) | 0 | 0 | 10.1 |
| tiktok_slow | 1 (0/0/1) | 0 | 0 | 7.1 |
| hall_rt4 | 1 (1/0/0) | 0 (was 1) | 0 (was 1) | 15.8 |
| **All 195** | **131** | **0** (was 1) | **0** (was 2) | 11.2 |

(Seconds on this test machine, not throttled, with the parts served locally.)

### 2.1 The wrong cards it found, and the fix

Before the fix, the new set gave 3 wrong cards:

- **1 wrong "confirmed"** (the same clip, both with its recording present and hidden): a 4 s hall clip matched a Warsh
  recording on 6 agreeing points over 7 s. The melody alignment placed it at speed 0.79 with pitch −12.25.
- **1 wrong "possible"** (nasheed bed, recording hidden): melody 0.81 at speed 0.88 with pitch +8.25.

Both are **edits people don't make**: speed and pitch changed by amounts that don't belong together.
- A clip sped up like a tape changes its pitch by 12·log₂(speed) semitones.
- Apps change one of the two, or both a little.

New rule in `js/engine/verify.js` (`oddEdit`). A line counts as an odd edit when all three hold:
- its pitch change is over 3 semitones;
- its speed change is over 4 %;
- its pitch is more than 1.5 semitones from the tape-speed pitch.

Such a line can't confirm, can't give "high", can't give a melody "possible" or a verse-route "possible", and it ranks
after agreeing lines without one. The sound search's own confirmation is unaffected.

**Replay check:** all 870 saved runs (real 144 clips, hard-edit 117, social 49, phone 4, new hard 195; present and
hidden) were decided again with the rule.
- Exactly the 3 wrong cards changed (to no card).
- No right card changed.

`test_verify.mjs` has 7 new checks.

## 3. Tests

| Test | What it checks | Result |
|---|---|---|
| `test_learn.js CLIP OTHER BED_A CODE START BED_B` | ✓/✗ row; ✓ saves on the phone; the same audio saved again and cut is answered at once (place right to 0.01 s); another recording isn't; Forget; ✗ goes to review only; the payload has no audio; sharing on sends one payload with corrected points, sharing off sends nothing; the shared memory answers at "high", never "confirmed"; the loud-background case isn't answered; Arabic | 18/18 |
| `test_learn_verify.mjs CLIP EDITED` | the nightly check on real submissions from the app: true and edited ones accepted; second phone counted; another recording, wrong place, no corrected points, not well formed: turned down; ✗ goes to review; "high" waits for a second phone; the outputs hold no audio | 14/14 |
| `test_learn_server.mjs` | `POST /learn` against a stand-in GitHub API: saved to the `learned` branch (branch made when missing), only the needed fields kept; refused when it isn't JSON, isn't well formed, is too large, or is the 31st from one phone in a day; nothing saved without the token | 10/10 |
| `test_verify`, `test_edits`, `test_candidates`, `test_match` | unchanged engine parts, plus the odd-edit rule | all passed |
| `test_app.js`, `test_card.js` | the real app screen and the short result card (English, Arabic) | all passed |

## 4. What you need to set up (cross-phone learning only)

The on-phone learning works without any of this.

1. **Hugging Face Space** (free). Skip this step if you already made one for `FINDER_SERVER`.
   - huggingface.co → sign up → **New → Space**.
   - Name: `abdulbasit-finder`. SDK: **Docker**. Hardware: **CPU basic (free)**. Visibility: **Public**.
   - **Files → Add file → Upload files**: `server/Dockerfile`, `server/package.json`, `server/server.js` and
     `server/README.md` from this repository. Commit.
2. **A GitHub token** that can only write to this repository.
   - github.com → your picture → **Settings → Developer settings → Personal access tokens → Fine-grained tokens →
     Generate new token**.
   - Name: `abdulbasit-learn`. Expiration: 1 year.
   - **Repository access → Only select repositories →** `tilawat-abdulbasit-adbusamad`.
   - **Permissions → Repository permissions → Contents → Read and write.** Leave everything else at "No access".
   - **Generate token**, then copy it. It is shown once.
3. **Give the token to the Space.**
   - In the Space: **Settings → Variables and secrets → New secret**.
   - Name: `GITHUB_TOKEN`. Value: the token. **Save**.
   - Optional: **New variable** `FIND` = `0` makes the Space do only the learning. It then starts faster and needs no
     browser. Leave it out if the Space should also run searches (`FINDER_SERVER`).
   - Then **Settings → Factory rebuild**.
4. **Check the Space.** Open `https://<your-hf-name>-abdulbasit-finder.hf.space/health`. It should show `"learn":true`.
5. **Send me that address** (without `/health`). I'll put it in `js/learn.js` → `LEARN_SERVER`, and in `js/finder.js` →
   `FINDER_SERVER` if you want searches on the server too. The "Help improve the finder" switch then appears in the app.
6. **GitHub Actions permission** (already on for the other workflows).
   - Repository **Settings → Actions → General → Workflow permissions → Read and write permissions**.
   - The nightly workflow "Learn from confirmed clips" can also be started by hand from the **Actions** tab.

Reading what people marked ✗: open the `learned` branch, file `learned/review.json`. Each night's report is in
`learned/reports/DATE.txt`.

## 5. Bad audio (Goal B) and speed (Goal C)

### 5.1 Bad audio: what was tried

- **Spectral dereverberation** (4 settings) on the 26 hall clips (`hall_rt2`, `hall_rt4`, present and hidden):
  1–2 of 26 clearly better, which is chance level. **Not added.**
- **More weight on the melody:** in the missed hall and TikTok clips, the true recording is mostly not on the
  shortlist at all, and speech recognition also fails. More melody weight cannot help these. **Not added.**
- **What did help:** the odd-edit rule (§2.1). It removed the 2 wrong "confirmed" cards and the 1 wrong "possible"
  card, and no right card was lost.
- Hard rooms (`hall_rt4`) and TikTok tempo edits remain the weakest cases. Real failed clips from users are the best
  next input. The ✗ review list (§1.2) collects them.

### 5.2 Speed

Measured in Chromium with **4× CPU slow-down** (a mid-range phone) and 80 ms network latency. The clips come from a
fixed 10-clip set, each run on its own (`run_finder.js` with `THROTTLE=4 LAT=80`). **Every card was identical before
and after.**

| Clip | Final card before | Final card after | First card after |
|---|---|---|---|
| clean (5 clips, average) | 5.2 s | 4.5 s | 2.7 s |
| pitch +8 | 15.6 s | 13.1 s | 12.0 s |
| strong echo | 14.3 s | 11.5 s | 8.2 s |
| social video (pitch and tempo) | 37.8 s | 31.9 s | 31.9 s |
| social video 2 | 12.4 s | 9.9 s | 8.6 s |
| chipmunk ×1.5 | 76.0 s | 64.3 s | 53.3 s |

- Warm runs (browser cache filled) were within about 10 % of cold runs. Network is not the limit at 4× slow-down.
- A clip marked ✓ before is answered from the phone's memory before any search.

**The changes:**

1. **Index parts download 64 at a time** (was 24). The first search's download fell from 2.36 s to about 1.3 s.
   Going beyond 64 gained little.
2. **The first card shows as soon as the search confirms most of the clip** (80 % of its length). It shows with a
   "still checking" note while the full check finishes. The final card can still change, and it did not change on
   any clip measured.
3. **The clip is decoded once for both the melody guide and the full check.** The decode starts during the first
   search's download. The guide's melody step runs only when the first search does not confirm. Running the whole
   guide alongside the first search was tried too. Edited clips got 2–10 s faster, but clean clips got about 1 s
   slower, so that version was **not kept**.

**Not done:**

- **Clean under 1 s:** the decode, the fingerprint and the download of about 600 index parts take about 2.5 s at 4×
  slow-down. Getting under 1 s would need a smaller first index, which would change what is found.
- **A faster "no match":** every shortcut tried skipped searches that find real matches in the hard set, so none
  was added. No real match may be lost.

### 5.3 Hard set with the final code

The whole hard set (195 clips, run once with the original present and once with it hidden, 390 runs) was re-run with
everything above in place:

| | Found | Wrong confirmed / high / possible | Average time per search |
|---|---|---|---|
| Before the odd-edit rule | 131 | 2 / 0 / 1 | 11.2 s |
| Final | 131 | **0 / 0 / 0** | 10.6 s |

Only the 3 wrong cards changed (they now show no match). The 13 clean clips of the set, the unit tests and the app
tests all pass (§3).

## 6. A clip sped up slightly, under music (13 December 2026)

Your clip: Surah Yusuf from the Sayyida Zaynab Mosque (1987, `e:RD:el-007.mp3`), from TikTok, 46 s. It is sped up
1.7 %, with music under it. The finder said "no match".

- **Why:** the music left only 3 matching sound points, and the speech model could not hear the ayat through it.
  The full check's melody matched el-007 strongly (0.85; the next recording 0.58) and measured the change: speed
  ×1.017 with the pitch raised 0.3 semitone, which is a plain speed-up. But no sound search ran at that speed. The
  fixed searches step by 3 %, and the melody guide misses the recording because the music garbles its melody hashes.
- **Fix** (`js/finder.js`, after the engine):
  - When nothing is confirmed and the engine's melody matches one recording at 0.8 or more, over 8 s or more, with
    speed and pitch changed together by 1–4 %, the sound is searched once more at exactly that speed.
  - That search uses all the clip's sound points, like the first search. Only its own confirmation counts, the same
    rule as every speed search, and the engine then checks the result again.
- **This clip now:** confirmed, el-007 at 13:46–14:30, Yusuf 8–9, with 39 sound points. The card says "about 2 %
  faster or slower than the original".
- **Melody alone was not used:** with the original hidden, other performances of the same ayat also reached 0.84
  melody with a lead of 0.25 (43–100 wrong cards in the saved runs), so a strong melody can't name a recording on
  its own.
- **Safety:** the 4 test sets were run with the original hidden (505 runs: hard set, real-world, social media and
  debug). The new search ran in none of them, and there were 0 wrong "confirmed" cards. Two wrong "possible" cards
  appeared on the real-world set. The 10 December code shows the same 2 cards on today's library, so they come from
  library changes since then, not from this fix. They are listed for review.

## 7. Reverb, crowds, a phone in a room: time neighbours (14 December 2026)

- **The problem:** echo, a hall, a crowd, a phone recording a speaker across a room, or music under the voice smear the
  second peak of a sound point by one frame (32 ms). Its exact code is then lost and the point no longer matches.
- **The change** (`js/finder.js`, `finderVote`, `FINDER_FUZZ`): when the first search confirms nothing, one extra
  search of the plain clip (mode `"f"`) also looks up each sound point with the time between its two peaks one frame
  shorter and one frame longer. A clip moment still counts once per recording and offset.
  - Only for 10 s of audio or more. On a 5 s clip, with its recording hidden, the neighbours confirmed another
    recording (few sound points, three times the chances).
  - One search only. In every search it made the finder a third slower (12.3 → 17.8 s a clip on the new set).
  - The engine gets this search's candidates only when it confirmed. Unconfirmed, its extra candidates crowded the
    engine's shortlist: 2 sped-up clips lost their "possible" card, and with the recording hidden a noisy-room clip got
    a wrong "high" card.
- **New test set:** 156 clips cut from 12 recordings no earlier test used (live, radio and khatma recordings), with
  the edits people make: TikTok speed-up, social-media pitch and tempo, phone mic, room + crowd, nasheed, music, hall,
  short 8 s, compressed audio. Each clip was run with its recording present and with it hidden.

| Set (original present) | before (v127) | after |
| --- | --- | --- |
| New recordings, 156 clips | 108 found (101 confirmed) | 109 (102 confirmed) |
| Hard-edit set, 195 clips * | 117 | 120 |
| Real-world set, 144 clips | 135 | 138 |
| Social-media set, 49 clips | 30 | 30 |

\* Without the 14 clips of `e:A:509.mp3`, which was removed from the app on 13 December.

- **Wrong cards:** 0 wrong "confirmed" in every run with the recording hidden (about 540 runs). The only wrong
  "possible" card (real set, `eg60-008`) is also given by the v127 code. Cards naming `k:k-arb2:42` and
  `k:k-arb2:214` are the same audio as the original (khatma copies, checked by melody: 0.75 at the same time).
- **Speed:** clips found by the first search are not slower. On the hard set, 12 clips are now confirmed by the
  neighbour search, early in the edit searches, instead of late or not at all.
- **Clips still missed, and why:** a 20 s stretch that is mostly a pause between ayat (17 % voiced) leaves the melody
  check nothing to compare. A rule naming a recording by 14+ sound points alone would have added 1 clip in 1,185
  saved runs, so it was not added. TikTok edits (sped up 20 % and pitch raised 3 semitones together, with music) are
  still missed on the new recordings (0 of 12).

## 8. A TikTok clip with its pitch changed (14 December 2026)

Your clip: Ash-Shuʿarāʾ 63 from Al-Aqsa Mosque (1965, `e:LV:aq-015.mp3`), from TikTok, 53 s. The finder said "the
verses were recognised, but no recording matched the sound".

- **Why:** the clip's pitch is changed by 3 semitones and it plays 2 % faster. The fixed searches try whole pitch steps
  at the original tempo, or pitch with a 10 % tempo change, never this pair. At the original pitch it found 5 sound points.
  Read back at exactly 3 semitones and ×1.02, the same stretch gives 18.
- **What already worked:** the full check ranked aq-015 first, at 29:02, with melody 0.62, and measured the change
  (3 semitones, ×1.022). The speech model heard Ash-Shuʿarāʾ 63, and aq-015 recites it at that place.
- **Fix** (`js/finder.js`, after the engine, next to the small-speed-up search of §6): when nothing is confirmed and an
  engine line has the heard ayat at its place (vexact), melody 0.55 or more over 8 s or more, and a pitch change of half a
  semitone or more that is not a plain speed-up, the sound is searched once more at exactly that pitch and tempo, with
  all the clip's sound points. At most the 2 best such lines. Only that search's own confirmation counts.
- **This clip now:** confirmed, aq-015 from 28:08, Ash-Shuʿarāʾ 63. The card notes the pitch and speed change.
- **Safety:** all 5 test sets, 1,206 runs (544 with the original present, 662 hidden). The new search ran in none of
  them, so every result is unchanged. The confirmed cards that name another recording are all the two known
  khatma copies (`k:k-arb2:41`, `k:k-arb2:213`, renumbered from 42 and 214).

## 9. TikTok sped-up clips (14 December 2026)

A TikTok set of 60 clips (12 recordings × 5 edits: sped up 15-25 %, the pitch rising with it, kept, or raised 2-3
semitones; 15-30 s; music or nasheed under it; AAC) found 43 of 60.

- **Why:** the fixed searches stepped from 10 % to 25 %, so ×1.15 and ×1.2 fell between the steps.
- **Fix** (`js/finder.js`): 6 more fixed searches for clips up to 90 s: speed ×1.15 and ×1.2 with the pitch rising
  with it ("r") or kept ("t"), and ×1.2 +3 semitones and ×1.15 +2 semitones ("pt"). Their candidates go to the engine
  only when that search confirmed by itself. Without this rule, the 6 searches' unconfirmed candidates together gave the
  engine 2 wrong "confirmed" cards on clips whose recording was hidden (no one search alone did).
  The pitch search of §8 now also runs for any speed change the engine measured (4-30 %): "r", "t" or "pt", whichever
  the measured pitch and tempo fit.

| Set | Before | After |
|---|---|---|
| TikTok (60) | 43 | 47 |
| Hard (195) | 118 | 122 |
| New recordings (156) | 109 | 114 |
| Social (49) | 32 | 37 |

- **Safety:** all 686 hidden runs (5 sets) and the changed clips run again: no new wrong card. The confirmed cards that
  name another recording are the two known khatma copies (`k:k-arb2:41`, `k:k-arb2:213`); the 2 "possible" cards
  (`eg60-008`, `k-arb2:199`) were there before.
- **Still missed:** a nasheed loud enough to hide the ayat (×1.15 tempo, 5 of 12) and some ×1.2 +3 semitone clips under
  music (5 of 12).

**Denser sound points (same day, v148).** At exactly ×1.2 +3 semitones the missed clips gave 10-52 sound points
against the original, but the search found about 3: with music under it, the clip's normal landmarks are too few. The 6
TikTok searches now use the dense landmarks and larger index budget of the echo follow-up search.

| Set | v144 | v148 |
|---|---|---|
| TikTok (60) | 47 | 55 |
| Hard (195) | 122 | 122 |
| New recordings (156) | 114 | 115 |
| Social (49) | 37 | 37 |
| Real (144) | 137 | 137 |

- **Safety:** 1,325 runs (all sets, recording present and hidden): no new wrong card; the same known khatma copies and
  old "possible" cards as before. About 2 s more on clips that reach these searches.
- **Still missed:** 5 of 60 (a loud nasheed hiding the ayat; one clip with very few sound points).

## 10. A Baghdad clip that went slow again (15 December 2026)

A user clip of Al-Wāqiʿah 88–89 from Al-Ahmadiyya Mosque, Baghdad 1956 (iq-020) was raised 2 semitones and sped up ×1.066. No fixed edit search gets any sound points for it, and the melody guide ranks it 296th. Only the verse route found it. After the denser TikTok steps were added in v148, it came only after the full 50-search ladder: 113 s in tests, and longer on a phone.

**Change:** an early verse check now runs right after the 12 common edit searches. It reads the verses, runs the engine on those places, and if a line matches the verse exactly with a clear pitch/speed shift, it runs that exact search straight away and stops the ladder. Its verses are reused later, so no work is repeated.

| | Before (v148) | After |
|---|---|---|
| Baghdad clip | confirmed after 113 s | confirmed after 37 s |
| Clips fixed early (all sets) | – | 34 |
| Found: TikTok / nr / hard2 / real / social | 55 / 115 / 122 / 137 / 37 | same |
| New wrong cards (1,327 runs, hidden + present) | – | 0 |
| Median time change per set | – | about 0 s |

Clips that reach the check but are not fixed by it take a few seconds longer, for the extra engine run.

**Remembered answers (v151).** The app remembers each clip's answer, keyed by the index build only. A clip answered "no match" by an older, slower finder kept showing "no match" after the fix. Now an answer below Confirmed is reused only if the same finder version gave it (`FINDER_ALGO` in js/finder.js: change it with every change to the search). Confirmed answers are still reused. `tools/engine/eval/test_cache.js CLIP CODE` checks all four cases in the real app. On the Baghdad clip it passes, confirmed in 55 s, and in 94 s with the processor slowed 4 times like a mid-range phone.

## 11. Verses under a loud nasheed: a weaker melody with a wider lead (15 December 2026)

Under a loud nasheed bed, a TikTok clip of Az-Zukhruf 68–71 (k-sh2:24, sped up and raised ×1.2) keeps its words but loses its melody. The speech model heard the ayat, and the engine lined up the right recording at the right place (verses exact). But the melody scored only 0.62, under the verse route's 0.78. Every other line was below 0.42.

**Change (js/engine/verify.js):** the verse route also accepts a melody of 0.6–0.78 (`verseMelLow`), but then the line must lead every other line, of any recording, by at least 0.2 (`verseMarginLow`). The card stays at Possible.

**Checked before the change**, on the saved line logs of 12,381 runs: of 2,107 hidden runs with such a line, none in that melody range led by 0.2. The new range would have shown only right recordings.

**Safety run after the change** (1,327 runs, hidden and present):

| | Before | After |
|---|---|---|
| TikTok set found | 55 / 60 | 56 / 60 |
| nr / hard2 / real / social | 115 / 122 / 137 / 37 | same |
| New wrong cards | – | 0 |

The 3 Āl ʿImrān TikTok clips still missed are ones where the speech model hears no ayat under the music, so this route cannot reach them.

## 12. Fewer wrong "possible" cards, and tape speeds 0.92 / 1.08 (15 December 2026)

Three changes, tested over every saved run (12,381) and then a full safety run on all six test sets.

**Verify rules (`js/engine/verify.js`)**
- A "possible" card that the verses contradict now needs a melody of at least the possible level. The 7 contradicted cards in the saved runs were all wrong (melody 0.61).
- A melody-route possible must sit within 5 steps of pitch shift (`possibleShift`). Right cards had |shift| ≤ 4; the wrong ones had 7 and 8.
- A finder "possible" with no melody at all (every line below 0.3) also needs at least 12 matching points (`bareMel`, `bareInl`). Right cards had 18–32 points; the wrong one had 7.
- Over all saved runs these remove the 3 known wrong possibles (real h01-slow0.9, real h13-phone, tt h07-tempo1.15) and lose no right card.

**Tape speeds between the steps (`js/finder.js`)**
- A clip slowed like a tape to x0.92 under a music bed, with its top cut at 3 kHz, fell between the x0.94 and x0.90 steps. Two dense, own-only steps were added at x0.92 and x1.08.
- On 28 such clips: 7 → 26 found, all confirmed.

| Set | Before | After |
|---|---|---|
| social | 37 | 49 |
| nr | 115 | 122 |
| tt / hard2 / real | 56 / 122 / 137 | same |
| New wrong cards | – | 0 (only the known copy k-arb2:41 = eg60-100) |
| Total time | 100 % | 89 % |

`FINDER_ALGO` is v153, so remembered answers below "confirmed" are searched again.

## 13. Long edited clips: a second search of the first 35 seconds (16 December 2026)

A user's 100 s TikTok of the Johannesburg 1966 recording (Al-Qaṣaṣ from 12:25) was not found. Lined up by pitch, it was about 6 % faster with the pitch up about 1 semitone, and the reciter's pauses were cut, so 100 s of clip spanned about 2½ minutes of the recording. Its first 35 s alone was confirmed in 20 s.

Why the whole clip failed:
- Over a long clip each 15 s block keeps only about 90 sound points (the budget is shared across the clip).
- The quick check needs 80 % of the clip to match, and with the pauses cut no single alignment spans it.

The fix (`finderRun(blob, part)` in `js/finder.js`):
- A clip over 60 s is searched as before.
- If nothing is confirmed, its first 35 s is searched again as a clip of its own. That answer is used only when it is **confirmed**, with the note "Your clip is long and edited, so its first 35 seconds were searched."
- A first try that searched only the 35 s, instead of the whole clip, lost 5 long clips the whole clip finds and gave one wrong "high" card, so it was dropped.

Long-clip test set (64 clips of 75–100 s from 16 recordings: plain, tape x1.06 with pauses cut, tempo x1.1 +2 semitones under music, phone in a noisy room; each also with its recording hidden):

| | Before | After |
|---|---|---|
| Found (runs both versions finished) | 16 / 25 | 18 / 25 |
| Lost | – | 0 |
| Wrong cards (128 runs) | 0 | 0 |
| The user's clip | not found | confirmed |

Most of the set's source recordings have since been removed from the library or re-imported under new codes. Each new code was checked against surah, place and decade before scoring. Clips under 60 s take exactly the same path as before.

## 14. Verse-first search (16 December 2026)

Order of the search when the first plain search does not confirm a clip:

1. The speech model hears the verses (surah and ayah).
2. The engine checks every recording that recites those verses, by his melody (key- and tempo-free, so it survives pitch, speed and echo edits), and measures the edit at that place.
3. One sound search at exactly that edit must confirm the recording. A pitch change is also tried 0.04 and 0.08 semitone either side: the sound points confirm only within about 0.02 semitone of the true change (a 100 s Johannesburg 1966 clip measured +1.07; +1.08 to +1.12 confirmed, +1.05 and +1.14 found nothing).
4. Only when that fails do the 40–60 fixed edit searches run (thousands of index downloads, minutes on a phone).

A long clip (over 60 s, often cut and joined by its editor) has its edit measured, and is searched, over its first 35 s: over the whole cut clip the melody blurred the edit (×1.032 against ×1.037).

The exact search may also follow a line where sound points and melody agree (4+ points), and a line whose ayat are recited exactly there with melody 0.50 or more.

Measured with the old code (v163) on the same index (1,788 recordings), each clip with its recording present and hidden:

| Set | Found (old → new) | Wrong confirmed | Edit searches | Median time |
|---|---|---|---|---|
| User's South Africa 1966 clips (4) | 4 → 4 | 0 → 0 | 56 → 0 | 100 s → 57 s |
| Social media (49) | 48 → 48 | 4 → 4 (known copies in the Arbaʿ khatma) | 947 → 799 | 20 s → 11 s |
| TikTok (60) | 55 → 55 | 0 → 0 | 2,136 → 1,954 | 20 s → 20 s |
| Hard edits (195) | 116 → 116 | 0 → 0 | 5,665 → 5,661 | 7 s → 10 s |

## 15. Index downloads and the index build (16 December 2026)

- One search asks the site for up to about 6,000 small index parts. GitHub Pages answers some with 503 (busy), and on a phone so many failed that the search stopped with "Part of the index couldn't be downloaded". A busy answer now waits longer before its next try, and a search stops only when most parts fail (no connection), not 10 %.
- The index build of 16 December lost 2 of its 24 parts at setup and committed an index without their 149 recordings. That index also gave wrong confirmed cards in tests (an Al-Isrāʾ clip confirmed as Adh-Dhāriyāt). The full index was restored, and the build now commits only when every part succeeded. A fresh full build has since been committed (1,788 recordings, none missing).

## 16. Index watchdog: every new recording is learnt automatically

Adding a recording (data/areas.js, data/khatma-tracks.json, audio/) starts four builds: sound (fp/), melody (mf/, mh/),
verse map (vm/) and subtitles (at/). A build can fail (a busy download host, a broken runner), and the finder then does
not know the new recording. `.github/workflows/index-watch.yml` closes that gap:

- **When:** after each of the four builds finishes, every 3 hours, and by hand (Actions → Index watchdog).
- **Check:** `tools/watch/index_check.py` lists the app's recordings and prints what each index is missing
  (sound counts a recording only with a length above 0).
- **Fix:** a build missing a recording is started again, with failed recordings retried (verse map and subtitles get
  `retry_failed`), unless it is already queued or running.
- **Limit:** at most 3 watchdog restarts per build in 24 hours; after that the run summary says it needs a look by hand.
- The app reads every manifest with `cache: "no-cache"`, so once an index is committed and Pages has deployed, phones
  find the new recording on the next search.

## 17. Phone test set, memory and short "High" matches (17 December 2026)

Test set: 10 recordings of the app, 3 clips each (10, 20, 45 s; start, middle, end), each also played through a phone
speaker in a room, recorded quietly with room noise, and played about 3 % fast or slow; 6 clips crossing two recordings
(126 searches); the 30 plain clips again with their recording hidden ("not in the app yet").

| | Before | After |
|---|---|---|
| Found (all 126) | 93 % | 93 % |
| Wrong "High"/"Confirmed" | 1 | 0 |
| Not in the app: wrong answer | 0 of 30 | 0 of 30 |
| Median time (found / not in app) | 3.1 s / 28 s | 2.6 s / 30 s |
| Memory kept after a search | 95–105 MB | 38–43 MB |

- **Memory:** index parts read by a search stayed in memory for the whole visit. Now, once a search and its background
  work are done, all but the last 3,000 parts (about 15 MB) are let go (finder.js `finderRelease`, archive.js
  `ARCHIVE.release`). The parts saved on the phone are kept, so nothing is downloaded again.
- **Short "High" matches:** a match under 12 s that only fits with a pitch change of more than 4 semitones is no longer
  "High" (verify.js `highShortSpan`, `highShortShift`); it can still be "possible". The case: a 10 s speaker clip of the
  opening "aʿūdhu billāh" was given High for another recording's opening, 10 semitones apart. In every saved run, the
  High cards this rule touches were 4, all wrong.

### Search while recording (17 December 2026)

- From 8 s of recording, every 4 s up to 45 s, the recording so far is searched by sound (finder.js `finderLive`, one
  search at a time). A confirmed match stops the recording; the full search of the whole clip then confirms it at once
  from the index parts already read, and the card says it was found while recording. The status line shows
  "Checking as you record".
- Simulated microphone (Chrome fake audio capture), 10 recordings, clean and through a speaker with room noise: 20 of 20
  stopped by themselves with the right confirmed card, results at 9–26 s. With the recording hidden (2 cases) it did not
  stop early and gave no answer.
- Uploads unchanged: the 126-clip set again 93 % found, 0 wrong; not in the app 0 of 30 wrong.
- Test: `tools/engine/eval/test_record.js WAV CODE`.

### Deeper edit searches removed (17 December 2026)

- First a **Stop searching** button was added for the time after the common edit searches. At the user's request
  ("it wastes time") that whole later phase was then removed: once the common edit searches (`probeAt`) found nothing,
  the ladder ends (`TM.cut`) and the verses, melody, engine and voice checks give the answer as before. The button,
  its strings and `test_stop.js` are gone.
- Known cost: in the saved runs of the earlier test sets, 87 edited clips (TikTok and social-media speeds, pitch up to
  7 semitones, music) were found only by those later searches; nothing (sound votes, repetition, melody) told them apart
  from clips not in the app.
- Measured: 126-clip phone set unchanged (93 % found, 0 wrong); not-in-app answer median 33 s → 24 s; slow-phone cold
  "not found" 97 s → 29 s and 60 → 22 MB downloaded. Of the 87 late-found edited clips, 12 are still found (4 more as
  "possible"), 0 wrong; the other 71 are now "no match".

### Time limit for the deeper edit searches (18 December 2026)

- The user then asked for the lost edited clips back ("the MAIN issue"). The fixed cut was replaced by a time limit:
  after the 12 common edit searches and the verse check, the remaining searches run, most useful first, for at most
  `FINDER_EDIT_SECS` (25) seconds. A laptop gets through nearly all of them, a slow phone through the first ones.
- New order (`PRIO` in js/finder.js): sped up 15 % or 25 %, slowed to 92 %, +3 semitones and 20 % faster, +2 and 10 %
  faster, +4 semitones, 25 % faster with the pitch kept, slowed to 90 %, -3, +7 semitones, 15 % faster with the pitch
  kept, +5. Chosen from which search found each clip in the saved runs (87 late-found edited clips) and a fresh set of
  60 edited clips made for this (`$S/fresh`: 10 recordings x x1.18, +3 and x1.12, +5, -3, tempo x1.25, x0.9 with music).
- These searches pass their candidates to the engine only when they confirm (`own`): without that, 2 of 30 hidden-
  recording clips got a wrong confirmed card.
- verify.js `bigWeak`: a line with both a big speed change (over 15 %) and a big pitch change (over 3 semitones) needs 14
  points or melody 0.5 to confirm by itself. A +5-semitone fresh clip with its recording hidden got a confirmed card
  for another recording at x1.31 and -5.75 semitones (10 points, melody 0.31); the right cards in that range had 16+
  points and melody 0.61+.
- Measured (slow phone = Chrome CPU x4 slower, 70 ms per index request):

  | | full search (v182) | fixed cut (v183) | time limit |
  |---|---|---|---|
  | 87 late-found edited clips, found | 87 | 12 | 81 (slow phone) |
  | fresh 60 edited clips, found | 58 | 52 | 57 (slow phone) |
  | 126-clip phone set | 93 %, 0 wrong | 93 %, 0 wrong | 93 %, 0 wrong |
  | hidden recordings (30 + 60), wrong cards | 0 | 1 (fresh) | 0 |
  | slow phone, clip not in the app | 97 s | 29 s | 59 s |


## 18. Verses first: the verse-narrowed search (19 December 2026)

The user's design: recognise the surah and ayat first, then search only the recordings that recite them.

- **Why the old verse route did not cut the work.** Verse-first already ran (after the plain sound search found
  nothing), but it only settled a clip when the engine's melody alignment measured the edit closely enough for one
  exact search to confirm. The fixed edit searches still searched all 1,791 recordings, because the sound index is
  organised by sound code, not by recording: knowing the surah saved no downloads.
- **Recordings per ayah.** In the verse map an ayah is recited in a median of 8 recordings (13 at the 90th percentile).
- **recfp/: the index turned around.** `tools/fingerprint/invert_index.py` writes each recording's sound points in
  2-minute pieces (uint32 `(hash << 11) | time in the piece`), straight from `fp/s` (no audio): 33.0 M points, 23,501
  files, 132 MB. Its manifest carries the index's build id (FINDER.build); the finder uses the files only when it
  matches.
  The site is near GitHub Pages' 1 GB limit, so the files live on their own branch, `finder-recs`, and the app reads them
  from raw.githubusercontent.com (CORS open, like the audio branches); a local test server serves `recfp/`. The
  "Build recording index" workflow rebuilds the branch (one commit, no history) each time it rebuilds fp/. Until the
  two builds match again the finder simply skips the narrowing.
- **finderNarrow (js/finder.js).** With the heard ayat, CAND.verses gives the recordings and the times they recite them
  (up to 40). Their pieces around those times are downloaded (typically 25-55 small files), put in the index parts'
  format, and every fixed edit search (finderEditList) runs on the phone against only them. An edit that confirms there
  is searched once in the full index, whose own confirmation decides (every recording a rival), so the narrowing only
  picks which edit to try; at most 3 such searches.
- **Tried and dropped: pitch put back before listening.** Hearing the verses again with the pitch the melody guide
  measured put back was tried on 8 clips with no verses heard (87 heavily edited + 60 fresh); it settled none and
  only added a speech-model run, so it is not used.
- **Clearest parts.** A clip over 30 s is heard in its clearest 28 s stretches (each second's loudness against the
  clip's quiet floor), up to 4, instead of evenly spaced ones; the very start counts slightly less in a long clip.
- verify.js `openStart/openSpan`: a match of under 6 s in a recording's first 20 s is not High (the opening sounds
  alike in many recordings; a hidden-recording 10 s clip got High for another recording's opening over 5 s).
- **Measured** (laptop unless noted; v184 time limit → verses first):

  | | v184 | verses first |
  |---|---|---|
  | 87 heavily edited clips: found / median time | 79 / 20.7 s | 81 / 11.9 s (20 settled by the verses) |
  | fresh 60 edited clips | 52 / 14.8 s | 57 / 9.4 s (50 settled by the verses) |
  | 126-clip phone set | 93 %, 0 wrong, 3.1 s | 93 %, 0 wrong, 1.9 s (sped-up clips 13.0 → 8.8 s) |
  | hidden recordings (30 + 60): wrong / median | 0 / 38 s | 0 / 25 s |
  | slow phone, TikTok x1.25 clips | 52 s, 49 s | 20 s, 19 s |
  | slow phone, clip not in the app | 49 s | 53 s |

### Short, thin matches need melody 0.8 (19 December 2026)

- **The wrong card.** A fresh edited clip (x1.18, An-Nūr 58–59) whose recording was hidden got a confirmed card for
  s:murattal:24, another recording of the same ayat: 6 points over 5 s, melody 0.75. It happened on v185 and v186 on
  every run (v182 showed none); in the parallel test runs the time limit had hidden it.
- **The rule (js/engine/verify.js `thinWeak`).** A line with under 8 points over under 8 s of the clip and melody under
  0.8 no longer confirms on its own (the sound search's own confirmation still does). In the 970 engine-confirmed cards
  of the saved runs it removes 12 wrong ones and no right one; every right one in that range had melody 0.83 or more.
- **Measured (same runs, before → after).** 126 phone clips 93 % → 93 %, 0 wrong; 30 hidden 0 → 0 wrong; 60 fresh
  57 → 57, 60 fresh hidden 0 → 0 wrong; 87 late clips 81 → 81. The clip itself now says the recording may not be in
  the app.

### Clips 1-2 % fast or slow under reverb (22 December 2026)

- **The clip.** A 54 s TikTok of Al-Haqqah 21-24 (e:LV:eg-045, 38:13), 1.5 % fast with hall reverb, got only a "possible"
  card after 99 s. The fixed steps go from 0 % to 3 %, and at the right speed each 15 s block held only 3-6 points.
- **The change.** (1) Two early searches at +-1.5 % take the whole clip as one piece (14 points against 3 for the next
  recording). (2) When the melody has measured a 1-4 % speed change and that search does not confirm, the whole clip is
  searched as one piece at that speed, accepted only for the same recording within 3 s of the place the melody found.
  A clip over 25 s searched as one piece needs 8 points over 6 s, not 6 over 3.
- **Measured** (laptop, speech model not reachable): that clip possible 99 s -> confirmed 23 s; 12 new clips (8 with
  reverb and a 1-2 % speed change, 2 speed only, 2 plain) 3 -> 9 found; their recordings hidden: 0 wrong (one card was a
  listed copy).
