#!/usr/bin/env bash
set -euo pipefail

# 腳本說明：TRACESTATE_SIZE 變化測試
# 從 0 bytes 開始以 64 bytes 為間隔遞增到 1024 bytes
# SAMPLE_RATE 固定為 1 (100%)

# 配置參數
OUTDIR="${OUTDIR:-tracestate-size-out}"
CSV="${CSV:-tracestate_size_results.csv}"
TARGET_VUS="${TARGET_VUS:-10}"
TEST_DURATION="${TEST_DURATION:-10s}"
SLEEP_BETWEEN="${SLEEP_BETWEEN:-2}"
GATEWAY_HOST="${GATEWAY_HOST:-192.168.50.142}"
GATEWAY_PORT="${GATEWAY_PORT:-3000}"

# TRACESTATE_SIZE 測試範圍：0, 64, 128, 192, 256, 320, 384, 448, 512, 576, 640, 704, 768, 832, 896, 960, 1024
TRACESTATE_SIZES=(0 32 64 96 128 160 192 224 256)
SAMPLE_RATE=1.0  # 固定為 100%

mkdir -p "$OUTDIR"

# 寫 CSV 表頭
echo "tracestate_size,sample_rate,target_vus,avg_latency_ms,iterations,throughput_rps,vus_observed,vus_max_observed,dropped_iterations,failed_rate" > "$CSV"



# 為每個 TRACESTATE_SIZE 執行完整的 RPS 測試
for tracestate_size in "${TRACESTATE_SIZES[@]}"; do

  # 為當前 tracestate_size 創建獨立的輸出目錄
  current_outdir="${OUTDIR}/tracestate_${tracestate_size}"
  mkdir -p "$current_outdir"
  
  # 執行 k6 測試並直接將 CSV 輸出附加到結果文件
  k6 run \
    --quiet \
    --out json="${current_outdir}/metrics.json" \
    -e TARGET_VUS="$TARGET_VUS" \
    -e TEST_DURATION="$TEST_DURATION" \
    -e GATEWAY_HOST="$GATEWAY_HOST" \
    -e GATEWAY_PORT="$GATEWAY_PORT" \
    -e TRACESTATE_SIZE="$tracestate_size" \
    -e SAMPLE_RATE="$SAMPLE_RATE" \
    -e OUTDIR="$current_outdir" \
    "constant-vus.js" 2>"${current_outdir}/test_output.log" \
    | tee -a "$CSV" > /dev/null
  
  
  # 測試間休息
  last_size=${TRACESTATE_SIZES[${#TRACESTATE_SIZES[@]}-1]}
  if [[ "${#TRACESTATE_SIZES[@]}" -gt 1 ]] && [[ "$tracestate_size" != "$last_size" ]]; then
    echo "==> 等待 ${SLEEP_BETWEEN}s 後進行下一個測試..."
    sleep "$SLEEP_BETWEEN"
  fi
done

echo ""
echo "📋 測試摘要："
echo "- 測試的 TRACESTATE_SIZE: ${TRACESTATE_SIZES[*]} bytes"
echo "- TARGET_VUS 固定: ${TARGET_VUS}"
echo "- SAMPLE_RATE 固定: ${SAMPLE_RATE} (100%)"
echo "- 總測試數量: ${#TRACESTATE_SIZES[@]} 個大小"
