#!/usr/bin/env bash
set -euo pipefail

# 腳本說明：Per-VU Iterations Latency 測試
# 使用 per-vu-iterations executor，每個 VU 執行固定數量的迭代
# 測量隨著 VU 數量增加時平均延遲的變化

# 配置參數
OUTDIR="${OUTDIR:-latency-per-vu-out}"
CSV="${CSV:-latency_per_vu_results.csv}"
MIN_VUS="${MIN_VUS:-1}"
MAX_VUS="${MAX_VUS:-50}"
VUS_STEP="${VUS_STEP:-1}"
ITERATIONS_PER_VU="${ITERATIONS_PER_VU:-400}"
SLEEP_BETWEEN="${SLEEP_BETWEEN:-2}"
GATEWAY_HOST="${GATEWAY_HOST:-192.168.50.142}"
GATEWAY_PORT="${GATEWAY_PORT:-3000}"

# 生成 VUs 測試範圍
VUS_RANGE=()
for ((vus=MIN_VUS; vus<=MAX_VUS; vus+=VUS_STEP)); do
  VUS_RANGE+=($vus)
done

mkdir -p "$OUTDIR"

# 寫 CSV 表頭
echo "vus,iterations_per_vu,total_iterations,avg_latency_ms,p50_latency_ms,p95_latency_ms,p99_latency_ms,test_duration_s,iterations_rate,failed_rate,dropped_iterations" > "$CSV"

# 為每個 VU 數量執行測試
for target_vus in "${VUS_RANGE[@]}"; do
  echo ""
  echo "==> 執行 VUs=${target_vus} 的延遲測試 (每個 VU ${ITERATIONS_PER_VU} 次迭代)..."
  
  # 為當前 VU 數量創建獨立的輸出目錄
  current_outdir="${OUTDIR}/vus_${target_vus}"
  mkdir -p "$current_outdir"
  
  # 計算預期總迭代數
  expected_total_iterations=$((target_vus * ITERATIONS_PER_VU))
  echo "    預期總迭代數: ${expected_total_iterations}"
  
  # 執行 k6 測試並直接將 CSV 輸出附加到結果文件
  k6 run \
    --quiet \
    --out json="${current_outdir}/metrics.json" \
    -e TARGET_VUS="$target_vus" \
    -e ITERATIONS_PER_VU="$ITERATIONS_PER_VU" \
    -e GATEWAY_HOST="$GATEWAY_HOST" \
    -e GATEWAY_PORT="$GATEWAY_PORT" \
    -e OUTDIR="$OUTDIR" \
    "latency-per-vu-iterations.js" 2>"${current_outdir}/test_output.log" \
    | tee -a "$CSV" > /dev/null
  
  # 測試間休息
  last_vus=${VUS_RANGE[${#VUS_RANGE[@]}-1]}
  if [[ "${#VUS_RANGE[@]}" -gt 1 ]] && [[ "$target_vus" != "$last_vus" ]]; then
    echo "    等待 ${SLEEP_BETWEEN}s 後進行下一個測試..."
    sleep "$SLEEP_BETWEEN"
  fi
done

echo ""
echo "======================================"
echo "🎉 所有 Per-VU Iterations Latency 測試完成！"
echo ""
echo "📋 測試摘要："
echo "- 測試的 VUs 範圍: ${MIN_VUS}-${MAX_VUS} (步長: ${VUS_STEP})"
echo "- 每個 VU 的迭代數: ${ITERATIONS_PER_VU}"
echo "- 總測試數量: ${#VUS_RANGE[@]} 個 VU 等級"