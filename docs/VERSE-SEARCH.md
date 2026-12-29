# Search by surah, ayah and place

The box under the finder's buttons (`js/versesearch.js`). "surah yaseen", "36:5", "yasin ayah 5 khatmat al arba", "maryam cairo 1950s", سورة يس الآية ٥.

- **Reading the search** (`vsParse`): surah by number or by the closest spelling (names as they sound, other names, small slips), ayah number, year or decade; every other word is a place, khatma or reading.
- **Recordings and times**: `vi/SSS.json` (one small file per surah, made from the ayah subtitle timings). The start is taken from the recording's own timings when it is tapped.
- **Said, not guessed**: "around" when only the half minute is known; "plays from the start" when a label names the surah but its ayat were not timed; a place with no result shows every place and says so.
- A surah that a recording's label does not name is listed only when a passage of it was heard in a row (surahs share some ayat).
- New recordings appear by themselves once their subtitles are built.
- When a recording holds more than what was asked for, a result offers both: "Yā Sīn only" (stops where the surah ends; "yasin 5-10" stops after ayah 10) or "From ayah 5" (plays on), and "Full recording". Moving past the end by hand, or pressing play again, carries on.
- "Play all" asks first: only that surah or ayah from each recording, one after another, or the full recordings. A search for a place alone plays the full recordings.

Test: `node tools/engine/eval/test_versesearch.mjs`.
