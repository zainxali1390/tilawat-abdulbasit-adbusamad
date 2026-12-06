# The recognition upgrade brief: what it asked, what the app does, what was added

Status: **done** (6 Dec 2026).

This answers the 12-section brief "Advanced AI recitation identification engine — complete upgrade".
- Most of what it asks was already built in Steps 1–15 and in the edited-clips work. Each part was inspected before anything was changed, and nothing that worked was replaced.
- Where the brief asks for something the evidence can't support (a year guessed from the sound, a mosque guessed from the echo), the app does not do it. It says what it knows and where that comes from.

**Added in this round:**
- The first and last words heard, on the card.
- An evidence summary on every card: reciter, timing, and the recording's origin with its source.
- A description of the clip's own sound, kept apart from the recording's identity.
- `js/engine/features.js` is now loaded. It had never been loaded by the page.

**Code:**
- `js/ayah.js`: `QMATCH.words`, `QMATCH.edges`, word tables.
- `js/finder.js`: `finderWordsHTML`, `finderEvidenceHTML`, `finderQualityTx`, and the English and Arabic text.
- `css/components.css`: `.fwords`, `.fevid`.
- `index.html` and `sw.js`: `features.js` added. Service worker v31, result cache key `p9`.

**Tests:**
- `tools/engine/eval/test_ayah_words.mjs`: 14 checks, on the real Quran text.
- `tools/engine/eval/test_card.js`: 50 checks, on the real app page in English and Arabic.

**Results:** `tools/engine/eval/results/upgrade-20261206/`.

## 1. Section by section

| § | The brief asks | Where it is | Status and evidence |
|---|---|---|---|
| 1 | Understand the clip: audio from video, sections, surah, ayahs, first and last words, mid-ayah starts, joined clips | `js/engine/ingest.js` (13 formats, sections, recitation start); verses: speech model + `QMATCH` (Step 4); parts: `MATCH.parts` (Step 13); **words: `QMATCH.words` (new)** | Decoding 208/208 files; recitation start within 0.3 s for 633/640. Right surah confirmed 157 of 288 clips, 0 wrong. Joined clips 94/112 segments. **New:** the first and last words heard, marked "(inside the ayah)" when the clip starts or ends mid-ayah. 14/14 unit checks, and the right words on the app card (§3) |
| 2 | Abdul Basit voice recognition, robust to edits | `js/engine/voice.js` (Step 7) | Measured EER 19–22 %: **it can't confirm or rule out the reciter.** So it is used for one thing only: on "No reliable match", to say that the voice is unlike his. On a match, the evidence for the reciter is the match with one of his recordings, and the card now says so (§2) |
| 3 | Recording quality, kept separate from identity; poor quality ≠ old | `ENGINE.transforms` (Step 5); **`finderQualityTx` (new)** | **New:** "Your clip's sound: …" (noise level, highest frequency kept), followed by *"This describes the clip as you have it, not the age or place of the original recording."* Only what was measured reliable is put into words (§4). Clipping is not reported, because it was not measurable reliably in the browser |
| 4 | Location and year from the database, never invented, estimates labelled | `data/areas.js` and `RECITATIONS` metadata; **`finderEvidenceHTML` (new)**; audits in `docs/LOCATION-AUDIT.md`, `LIBRARY-LOCATIONS.md`, `TITLE-CHECK.md` | **New:** "Recording: Imam al-Shafiʿi Mosque · Cairo · 1968 *(from the library's information about this recording, not estimated from the sound)*". When something is missing it says so: "Only the country is recorded", "The year is not recorded". Decades such as "1950s" come from the library's own entries. **No year or place is estimated from the audio** (§5) |
| 5 | Progressive narrowing without eliminating on one uncertain trait | `js/engine/candidates.js` (Step 8), `ENGINE.run` | Candidates are pooled from the sound search, the verses and melody hashes, and fused by rank (up to 30). None is removed on a single trait. A verse contradiction lowers a match to Possible; it does not drop it. The right recording is in the shortlist for 631 of 640 clips |
| 6 | The exact performance, not just the same ayahs | `js/engine/match.js` (Step 10) | Sound landmarks and melody must agree on one timeline. Other performances of the same verses score 0.32 on melody, against 0.77 for the same one. Hidden-original runs: 0 wrong Confirmed in 640 (old set). On a fresh set it is 99.2 %, or 93.4 % if a copy must share the exact place (Step 15). Copies of one broadcast are shown as "Also in" |
| 7 | Accurate timestamps, h:m:s, speed changes, cuts, intros, several sections | `MATCH.timestamp` (Step 11), `fmtT` | Median start error 0.02 s; within 0.5 s for 619 of 626 clips; intro left out in 623. Speed-changed clips are timed on the recording's clock. Each part has its own time. **New:** the card says whether the time is *precise* (the sound and the melody agree, measured median error 0.02 s) or *approximate* (sound search alone) |
| 8 | Speed: precomputed fingerprints and embeddings, indexes, caching, incremental | `fp/`, `mf/`, `mh/`, `vi/` indexes (Step 9); `ARCHIVE` HTTP Range windows; result cache; `build_index.mjs` incremental | Engine stage median 1.37 s. A typical search downloads about 0.8 MB. Repeat searches of the same file are answered from the cache. New recordings are indexed incrementally by the build workflows. The melody search is skipped when the sound search has already confirmed ≥ 80 % of the clip, and that changed the answer in 3 of 1,408 runs |
| 9 | Database checks: duplicates, metadata problems; don't delete or merge | `docs/DUPLICATES-REVIEW.md`, `NAME-AUDIT-REPORT.md`, `LOCATION-AUDIT.md`, `TITLE-CHECK.md`; copy groups (`copy-groups.json`) | Same-audio pairs inside the library were found by sound and listed for review. **Nothing was deleted or merged**: copies are linked ("Also in"), not removed |
| 10 | The results display, with facts kept apart from estimates | `finderCardHTML` | Every item the brief lists is on the card (see §2). Confirmed facts (the matched recording, its library information) are kept apart from measurements (levels, timing precision, the clip's sound) |
| 11 | Testing across all the conditions, with measurements | `tools/engine/eval/` | 640-clip set (Steps 3–14), fresh 704-clip set (Step 15) and the 315-clip hard-edit set. Each runs with the original present and with it hidden. Unit suites and app screen tests (§3) |
| 12 | Inspect first, no fake data, no placeholders, nothing claimed untested | — | Everything added here was tested on the app page before commit. One thing that failed its test (clipping) was taken out rather than shipped |

## 2. The card, after this round

A real result in the app, from a clip of `al-qamar-49-55-ar-rahman-1-27-egyptian-radio-1950s.mp3`: `results/upgrade-20261206/card-q300.png`.

| The brief's item | On the card |
|---|---|
| Reciter | **Reciter:** Abdul Basit Abdul Samad: the clip matches one of his recordings. Or "probably …" on a weak match only |
| Surah, ayah range | Sūrah Ar-Raḥmān, ayahs 10–11 (from the verses heard) |
| Starting and ending words | First words heard: «وَٱلۡأَرۡضَ وَضَعَهَا لِلۡأَنَامِ» · Last words heard: «فِيهَا فَٰكِهَةٞ وَٱلنَّخۡلُ» (inside the ayah) |
| Recording | Al-Qamar (49–55) · Ar-Raḥmān (1–27), Egyptian Radio |
| Timestamp | Starts 4:59 · Ends 5:19 · 20 s matched (h:m:s for long recordings) |
| Year or period; country and place | **Recording:** Egyptian Radio · 1950s *(from the library's information about this recording, not estimated from the sound)* |
| Quality assessment | Your clip's sound: little background noise (signal-to-noise about 39 dB), frequencies up to 4.6 kHz. This describes the clip as you have it, … |
| Voice / recitation / timestamp confidence | Level (Confirmed / High confidence / Possible) with its reasons; **Timing:** precise or approximate |
| Alternatives | Other parts and possible matches as their own cards; copies as "Also in" |

## 3. Tests

| Test | Checks | Result |
|---|---|---|
| `test_ayah_words.mjs`: first and last words on the real Quran text | 14 | all pass |
| `test_card.js`: the real app page, English and Arabic | 50 | all pass |
| `test_edits.mjs` | 13 | all pass |
| `test_verify.mjs`, `test_match.mjs`, `test_candidates.mjs` | | all pass |
| `test_archive.mjs` (served indexes = in-memory) | | all pass |

**What `test_ayah_words.mjs` covers:**
- an ayah's middle to the next ayah (2:255–256);
- whole ayahs (67:1–2);
- a noisy transcript (55:1–4);
- words always inside the named ayah range (3 cases);
- a hallucinated repeat, and a transcript that does not fit the place: no words rather than wrong words.

**What `test_card.js` covers** (cases: `results/upgrade-20261206/card-cases.json`):
- two windows of the radio recording, where the verses are recognised;
- four hard-edit clips: 0 dB noise, two clipped clips, clean, pitch +6.

On every card it checks:
- the reciter, timing and recording lines, with the origin marked as the library's information;
- the expected place and year (Imam al-Shafiʿi Mosque · Cairo · 1968; Egyptian Radio · 1950s);
- "precise" timing where the alignments agree;
- the quality note, with "very noisy" for the 0 dB clip and "little background noise" for the clean radio clip;
- no clipping claim;
- the first words;
- no page errors.

**Local limit:** the speech model's library comes from a CDN that is blocked here, so the tests served it from the npm package of the same version (`TJS=`).

## 4. The clip-quality note: measured before it was worded

Measured on the browser's own decoding, which is what the app uses (`results/upgrade-20261206/quality-measure.txt`; 15 recordings):

| Edit | "very noisy" (< 8 dB) | "little background noise" (≥ 20 dB) |
|---|---|---|
| clean | 2/15 | 12/15 |
| noise at 0 dB | **13/15** | 0/15 |
| mains hum with noise | 5/15 | 0/15 |
| quiet with noise | 2/15 | 0/15 |

- The 2 clean clips called "very noisy" are recordings that are noisy in the original. The note describes the clip as it is, and says so.
- **Clipping is not reported.** In the browser the engine's clipping figure was:
  - above 1 % for only 6 of 15 clipped clips;
  - also above 1 % for 4 of 15 strongly echoed and 4 of 15 noisy clips (up to 0.60).

  The first in-app test caught it: a noisy clip was called "clipped". The sentence was removed.

## 5. Limits, stated plainly

- **No year or place from the sound.** Nothing in the archive ties an acoustic trait to a year or a venue. Old recordings sound old because of their medium, and edited new copies can sound the same. So the only origin shown is the matched recording's own library entry, labelled as such. When the clip matches nothing, no origin is given.
- **The voice model can't confirm the reciter** (EER 19–22 %). It only adds a note when there is no match, and it is downloaded only then (8.6 MB).
- **Verses (and so the words) are often not recognised in live mujawwad recitation,** with its long melismas and crowd noise (Step 4). The card then shows no words rather than guessing. The match itself does not depend on the verses.
- **Heavily degraded clips** (heaviest combined edits, phone in a room, re-encode chains) and some edits (hall reverb, ×1.5 speed, echo with a raised voice) are found in a third to two thirds of the clips. When they fail, the answer is "No reliable match", not a wrong recording (`docs/RECOGNITION-FINAL.md`, `docs/RECOGNITION-EDITS.md`).
- **Copies:** where the archive holds the same broadcast twice, the app may name the other copy.
