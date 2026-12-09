#!/usr/bin/env bash
set -euo pipefail

# === 可調參數（有預設） ===
HOST="${GATEWAY_HOST:-192.168.50.142}"
PORT="${GATEWAY_PORT:-3000}"
VUS="${TARGET_VUS:-10}"             # 你已知的「最高負載」或欲觀測的固定 VUs
DURATION="${TEST_DURATION:-30s}"    # 每個 size 的測試時間
START_SIZE="${START_SIZE:-0}"       # 起始 tracestate bytes
END_SIZE="${END_SIZE:-2048}"        # 結束 tracestate bytes
STEP_SIZE="${STEP_SIZE:-64}"        # 每次遞增 bytes
SAMPLE_RATES="${SAMPLE_RATES:-1.0}" # 可放多個，以空白分隔：例如 "1.0 0.1"
SLEEP_BETWEEN="${SLEEP_BETWEEN:-5}" # 每段間隔秒數

RUN_AT="$(date +%Y%m%d_%H%M%S)"
OUTDIR="${OUTDIR:-out_tracestate_${RUN_AT}}"
CSV="${CSV:-results_tracestate_${RUN_AT}.csv}"

mkdir -p "$OUTDIR"
echo "tracestate_size_bytes,sample_rate,avg_latency_ms,p90_ms,p95_ms,p99_ms,iterations,throughput_rps,success_count,success_rps,vus,vus_max,failed_rate,dropped_iterations" > "$CSV"

for sr in $SAMPLE_RATES; do
  for (( size=$START_SIZE; size<=$END_SIZE; size+=$STEP_SIZE )); do
    echo "==> VUs=$VUS, duration=$DURATION, tracestate=${size}B, sample_rate=${sr}"
    k6 run --quiet \
      -e GATEWAY_HOST="$HOST" \
      -e GATEWAY_PORT="$PORT" \
      -e TARGET_VUS="$VUS" \
      -e TEST_DURATION="$DURATION" \
      -e TRACESTATE_SIZE="$size" \
      -e SAMPLE_RATE="$sr" \
      -e OUTDIR="$OUTDIR" \
      constant-vus-tracestate.js | tee -a "$CSV" > /dev/null

    if [[ "$SLEEP_BETWEEN" != "0" ]]; then
      sleep "$SLEEP_BETWEEN"
    fi
  done
done

echo ""
echo "All done."
echo "CSV summary   : $CSV"
echo "Per-step JSON : $OUTDIR/step_*.json"
