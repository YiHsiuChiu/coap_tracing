#!/usr/bin/env bash
set -euo pipefail

# 腳本說明：VUs Throughput 變化測試
# 從 1 VU 開始以指定間隔遞增，觀察不同 VU 數量下的 throughput 變化

# 配置參數
OUTDIR="${OUTDIR:-vus-throughput-out}"
CSV="${CSV:-vus_throughput_results.csv}"
MIN_VUS="${MIN_VUS:-1}"
MAX_VUS="${MAX_VUS:-50}"
VUS_STEP="${VUS_STEP:-1}"
TEST_DURATION="${TEST_DURATION:-10s}"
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
echo "avg_latency_ms,iterations,iterations_rate,vus,vus_max,dropped_iterations,failed_rate" > "$CSV"

# 為每個 VU 數量執行測試
for target_vus in "${VUS_RANGE[@]}"; do
  echo ""
  echo "==> 執行 VUs=${target_vus} 的 throughput 測試..."
  
  # 為當前 VU 數量創建獨立的輸出目錄
  current_outdir="${OUTDIR}/vus_${target_vus}"
  mkdir -p "$current_outdir"
  
  # 執行 k6 測試並直接將 CSV 輸出附加到結果文件
  k6 run \
    --quiet \
    --out json="${current_outdir}/metrics.json" \
    -e TARGET_VUS="$target_vus" \
    -e TEST_DURATION="$TEST_DURATION" \
    -e GATEWAY_HOST="$GATEWAY_HOST" \
    -e GATEWAY_PORT="$GATEWAY_PORT" \
    -e OUTDIR="$OUTDIR" \
    "throughput-vus.js" 2>"${current_outdir}/test_output.log" \
    | tee -a "$CSV" > /dev/null
  
  # 測試間休息
  last_vus=${VUS_RANGE[${#VUS_RANGE[@]}-1]}
  if [[ "${#VUS_RANGE[@]}" -gt 1 ]] && [[ "$target_vus" != "$last_vus" ]]; then
    echo "==> 等待 ${SLEEP_BETWEEN}s 後進行下一個測試..."
    sleep "$SLEEP_BETWEEN"
  fi
done

echo ""
echo "======================================"
echo "🎉 所有 VUs Throughput 測試完成！"
echo "📊 結果匯總: $CSV"
echo "📁 詳細結果: $OUTDIR/"
echo "======================================"

echo ""
echo "📋 測試摘要："
echo "- 測試的 VUs 範圍: ${MIN_VUS}-${MAX_VUS} (步長: ${VUS_STEP})"
echo "- 每個 VU 等級的測試時間: ${TEST_DURATION}"
echo "- 總測試數量: ${#VUS_RANGE[@]} 個 VU 等級"

echo ""
echo "🔧 後續分析："
echo "- 查看 $CSV 了解 VUs 對 throughput 的影響趨勢"
echo "- 使用繪圖工具分析 VUs vs Throughput 的關係"
echo "- 找出最佳的 VUs 配置以達到最高 throughput"

echo ""
echo "📈 快速分析："
echo "可以使用以下命令查看 throughput 趨勢："
echo "echo 'VUs,Throughput(RPS)'; awk 'NR>1 {print NR-1\",\"\$3}' $CSV"
