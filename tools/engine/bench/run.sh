#!/bin/bash
# The whole benchmark on this machine: bash run.sh SETDIR OUTPREFIX [parallel=3] [app folder=this repository]
# The app folder is served on :8765. Times can only be compared between runs with the same number in parallel.
#   env LAT (ms per index part, default 80), NPM, RECBASE: see tools/engine/eval/run_finder.js
SET=$1; OUT=$2; N=${3:-3}; APP=${4:-$(cd "$(dirname "$0")/../../.." && pwd)}; export LAT=${LAT:-80}
(cd "$APP" && exec python3 -m http.server 8765 >/dev/null 2>&1) & SRV=$!; trap 'kill $SRV 2>/dev/null; pkill -P $SRV 2>/dev/null' EXIT; sleep 1
P=(); for p in $(seq 0 $((N-1))); do PART=$p OF=$N node "$APP/tools/engine/eval/run_finder.js" "$SET" "$OUT.$p.jsonl" > "$OUT.$p.log" 2>&1 & P+=($!); done; wait "${P[@]}"
python3 "$(dirname "$0")/score.py" "$OUT".*.jsonl
