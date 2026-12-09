#!/usr/bin/env bash
set -euo pipefail

# 腳本說明：SAMPLE_RATE 變化測試
# 從 0% 開始以 10% 為間隔遞增到 100% 的 SAMPLE_RATE
# TRACESTATE_SIZE 固定為 0 bytes

# 配置參數
OUTDIR="${OUTDIR:-sample-rate-out}"
CSV="${CSV:-sample_rate_results.csv}"
TARGET_VUS="${TARGET_VUS:-10}"
TEST_DURATION="${TEST_DURATION:-20s}"
SLEEP_BETWEEN="${SLEEP_BETWEEN:-2}"
GATEWAY_HOST="${GATEWAY_HOST:-192.168.50.142}"
GATEWAY_PORT="${GATEWAY_PORT:-3000}"

# SAMPLE_RATE 測試範圍：100%, 90%, 80%, 70%, 60%, 50%, 40%, 30%, 20%, 10%, 0%
SAMPLE_RATES=(1.0 0.9 0.8 0.7 0.6 0.5 0.4 0.3 0.2 0.1 0.0)
TRACESTATE_SIZE=0  # 固定為 0 bytes

mkdir -p "$OUTDIR"

# 寫 CSV 表頭
echo "tracestate_size,sample_rate,target_vus,avg_latency_ms,iterations,throughput_rps,vus_observed,vus_max_observed,dropped_iterations,failed_rate" > "$CSV"


# 為每個 SAMPLE_RATE 執行完整的 RPS 測試
for sample_rate in "${SAMPLE_RATES[@]}"; do
  echo ""
  echo "==> 執行 SAMPLE_RATE=${sample_rate}的測試..."
  
  # 為當前 sample_rate 創建獨立的輸出目錄
  current_outdir="${OUTDIR}/sample_rate_${sample_rate}pct"
  mkdir -p "$current_outdir"
  
  # 執行 k6 測試並直接將 CSV 輸出附加到結果文件
  k6 run \
    --quiet \
    --out json="${current_outdir}/metrics.json" \
    -e TARGET_VUS="$TARGET_VUS" \
    -e TEST_DURATION="$TEST_DURATION" \
    -e GATEWAY_HOST="$GATEWAY_HOST" \
    -e GATEWAY_PORT="$GATEWAY_PORT" \
    -e TRACESTATE_SIZE="$TRACESTATE_SIZE" \
    -e SAMPLE_RATE="$sample_rate" \
    -e OUTDIR="$current_outdir" \
    "constant-vus.js" 2>"${current_outdir}/test_output.log" \
    | tee -a "$CSV" > /dev/null
  
  
  # 測試間休息
  last_rate=${SAMPLE_RATES[${#SAMPLE_RATES[@]}-1]}
  if [[ "${#SAMPLE_RATES[@]}" -gt 1 ]] && [[ "$sample_rate" != "$last_rate" ]]; then
    echo "==> 等待 ${SLEEP_BETWEEN}s 後進行下一個測試..."
    sleep "$SLEEP_BETWEEN"
  fi
done

echo ""
echo "📋 測試摘要："
echo "- 測試的 SAMPLE_RATE: ${SAMPLE_RATES[*]} (0%-100%)"
echo "- TARGET_VUS 固定: ${TARGET_VUS}"
echo "- TRACESTATE_SIZE 固定: ${TRACESTATE_SIZE} bytes"
echo "- 總測試數量: ${#SAMPLE_RATES[@]} 個採樣率"

