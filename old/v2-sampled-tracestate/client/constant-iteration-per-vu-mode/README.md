# Per-VU Iterations Latency 測試

這個資料夾包含使用 K6 的 `per-vu-iterations` executor 進行延遲測試的腳本。

## 測試目標

測量隨著 VU (Virtual Users) 數量增加時，平均延遲的變化。每個 VU 執行固定數量的迭代，透過計算每個 VU 等級完成所有迭代所花費的時間以及其延遲並取平均。

## 檔案說明

### `bash-loop/latency-per-vu-iterations.js`
- K6 測試腳本，使用 `per-vu-iterations` executor
- 每個 VU 執行固定數量的迭代 (預設 100 次)
- 輸出包含平均延遲、P50/P95/P99 延遲、測試時長等指標

### `bash-loop/run_latency_per_vu_test.sh`
- Bash 腳本，自動執行多個 VU 等級的測試
- 將結果匯總到 CSV 檔案
- 提供詳細的測試進度和結果摘要

## 使用方法

### 基本使用

```bash
cd bash-loop
./run_latency_per_vu_test.sh
```

### 自訂參數

```bash
# 設定 VU 範圍和每個 VU 的迭代數
MIN_VUS=1 MAX_VUS=20 VUS_STEP=2 ITERATIONS_PER_VU=400 ./run_latency_per_vu_test.sh

# 設定目標主機
GATEWAY_HOST=192.168.1.100 GATEWAY_PORT=8080 ./run_latency_per_vu_test.sh

# 自訂輸出檔案
CSV=my_results.csv OUTDIR=my_output ./run_latency_per_vu_test.sh
```

## 環境變數

| 變數名稱 | 預設值 | 說明 |
|---------|--------|------|
| `MIN_VUS` | 1 | 最小 VU 數量 |
| `MAX_VUS` | 50 | 最大 VU 數量 |
| `VUS_STEP` | 1 | VU 遞增步長 |
| `ITERATIONS_PER_VU` | 100 | 每個 VU 執行的迭代數 |
| `SLEEP_BETWEEN` | 2 | 測試間隔時間 (秒) |
| `GATEWAY_HOST` | 192.168.50.142 | 目標主機 |
| `GATEWAY_PORT` | 3000 | 目標埠號 |
| `OUTDIR` | latency-per-vu-out | 輸出目錄 |
| `CSV` | latency_per_vu_results.csv | CSV 結果檔案 |

## 輸出格式

### CSV 欄位說明

| 欄位名稱 | 說明 |
|---------|------|
| `vus` | VU 數量 |
| `iterations_per_vu` | 每個 VU 的迭代數 |
| `total_iterations` | 總迭代數 |
| `avg_latency_ms` | 平均延遲 (毫秒) |
| `p50_latency_ms` | P50 延遲 (毫秒) |
| `p95_latency_ms` | P95 延遲 (毫秒) |
| `p99_latency_ms` | P99 延遲 (毫秒) |
| `test_duration_s` | 測試時長 (秒) |
| `iterations_rate` | 迭代率 (次/秒) |
| `failed_rate` | 失敗率 |
| `dropped_iterations` | 丟棄的迭代數 |

### 輸出檔案結構

```
latency-per-vu-out/
├── vus_1/
│   ├── metrics.json      # K6 詳細指標
│   ├── test_output.log   # 測試日誌
│   └── vus_1.json        # 結構化結果
├── vus_2/
│   └── ...
└── latency_per_vu_results.csv  # 匯總 CSV 結果
```

## 分析結果

### 快速查看延遲趨勢
```bash
echo 'VUs,AvgLatency(ms)'
awk -F',' 'NR>1 {print $1","$4}' latency_per_vu_results.csv
```

### 查看延遲分佈
```bash
echo 'VUs,P50,P95,P99'
awk -F',' 'NR>1 {print $1","$5","$6","$7}' latency_per_vu_results.csv
```

### 查看測試效率
```bash
echo 'VUs,TestDuration(s),IterationsRate'
awk -F',' 'NR>1 {print $1","$8","$9}' latency_per_vu_results.csv
```

## 測試原理

1. **per-vu-iterations executor**: 每個 VU 執行固定數量的迭代，確保測試的一致性
2. **延遲測量**: 測量 HTTP 請求的端到端延遲
3. **併發影響**: 觀察隨著 VU 數量增加，系統延遲的變化模式
4. **統計指標**: 提供平均值和百分位數延遲，全面了解性能分佈

## 注意事項

1. 確保目標系統在測試期間穩定運行
2. 根據系統能力調整 VU 範圍和迭代數
3. 測試間隔時間可根據系統恢復時間調整
4. 建議在測試前先進行小規模驗證

