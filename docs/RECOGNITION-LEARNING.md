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
