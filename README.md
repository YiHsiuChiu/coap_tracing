# 論文 revision 實驗程式

論文 §5.1 與 Fig. 4 的實驗在實體設備上執行。MacBook 跑 k6，Raspberry Pi 4B 跑 gateway，Raspberry Pi 3B+ 跑 IoT device。論文 §5.3 的固定 VU 比較使用全量 tracing，且省略 `tracestate`。Gateway 與裝置間的限速為 1 Mbps，裝置設定為單核心 600 MHz。

## 檔案來源

| 實驗組 | 程式來源 | Gateway 到 IoT 裝置的 trace context |
| --- | --- | --- |
| `http/` | `old_coap_tracing/v2-sampled-tracestate/http/` | HTTP `traceparent` header |
| `coap/` | `old_coap_tracing/v2-sampled-tracestate/coap/` | CoAP option 2076 傳完整 `traceparent` |
| `coap-opt/` | `old_coap_tracing/v2-sampled-tracestate/coap-opt/` | CoAP option 2140 傳 1-byte flags 和 4-byte 短 trace ID，8-byte CoAP Token 攜帶 gateway span ID |
| `coap-opt-pruning-only/` | 以本地 `coap-opt/` 為基礎新增的消融組 | CoAP option 2140 傳 1-byte flags、4-byte 短 trace ID 及 8-byte parent ID |

`硬體配置 - HackMD.pdf` 指向 `v2-sampled-tracestate`，其中 `config.js` 的位址與實驗紀錄相符。共用的 span 類別、CPU 監測程式和 npm lockfile 均取自相同備份。`coap-opt` 副本沿用備份中固定 4-byte 短 trace ID 的實作。Field Overloading only 是待補的實驗組。

兩支 k6 腳本取自 `k6-script/` 的備份。兩支都對 gateway 的 `/` 發送 GET，預設每次產生新的 `traceparent`，旗標固定為 `01`。各 scenario 的 graceful stop、連線選項和預設負載參數沿用，副本移除了 k6 不接受的頂層 `gracefulStop`，並新增 `TRACING=off` 供無追蹤組使用。

## 在實體設備上執行

將本資料夾放到三台機器。每台在資料夾內執行 `npm ci`，可複製 `.env.example` 為 `.env`。範例使用硬體紀錄上的裝置位址與備份程式的連接埠。Gateway 對 MacBook 的 IP 為 `192.168.50.142`，對 IoT 裝置的內網 IP 為 `10.10.10.1`。IoT 裝置與 MacBook 的 IP 分別為 `10.10.10.3`、`192.168.50.113`。

每次擇一版本啟動，切換版本時先結束這三個 Node.js 程序。

| 執行位置 | HTTP | CoAP | CoAP-opt |
| --- | --- | --- | --- |
| MacBook 的 span backend | `node http/spans_handler.js` | `node coap/spans_handler.js` | `node coap-opt/spans_handler.js` |
| Raspberry Pi 3B+ 的 IoT device | `node http/httpServer.js` | `node coap/coapServer.js` | `node coap-opt/coapServer.js` |
| Raspberry Pi 4B 的 gateway | `node http/gateway.js` | `node coap/gateway.js` | `node coap-opt/gateway.js` |

不需量測 CPU 時，請使用[無 CPU 監測版本](#無-cpu-監測版本)的 gateway 和 IoT device 指令。

在 MacBook 的另一個終端機執行 k6。以下是各 executor 的參數範例。

```bash
k6 run -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000 \
  -e TARGET_VUS=6 -e TEST_DURATION=30s \
  k6/constant-vus/throughput-vus.js

k6 run -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000 \
  -e RPS=10 k6/constant-rps/k6-constant.js
```

兩支腳本的測試結果只輸出到終端機，包含 HTTP 請求數與速率、平均延遲、失敗率和迭代數。固定 VU 也會照原格式將單行 CSV 輸出到 stdout。

固定 RPS 腳本預設跑 20 秒，預先配置 3 個 VU，上限 18 個 VU。核對實際送出的速率時，可查看摘要中的 `Dropped iterations`。

如要在瀏覽器查看即時結果，在任一 `k6 run` 指令前加上 `K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PERIOD=2s`，啟動後開啟 <http://localhost:5665>。測試完成時可從儀表板的 **Report** 選單匯出 HTML 報告。

## Context Pruning only

`coap-opt-pruning-only` 的 CoAP option 2140 值共 **13 bytes**，依序為 **1-byte flags、4-byte 短 trace ID、8-byte parent ID**。CoAP 函式庫自行產生 Token。裝置從 option 讀出 parent ID，用於回傳 span。Gateway 以短 trace ID 加上 parent ID 查回完整 trace ID 和收到的 `tracestate`，重建後送往 span backend。Gateway 會刪除已配對的項目，並定期清理到期的項目。

| 執行位置 | 指令 |
| --- | --- |
| MacBook 的 span backend | `node coap-opt-pruning-only/spans_handler.js` |
| Raspberry Pi 3B+ 的 CoAP IoT device | `node coap-opt-pruning-only/coapServer.js` |
| Raspberry Pi 4B 的 gateway | `node coap-opt-pruning-only/gateway.js` |

使用上面的固定 VU 或固定 RPS 指令發送帶 `traceparent` 的請求。

### 可設定 `tracestate` 的 k6 版本

使用同一組 Context Pruning only 的 gateway、IoT device 和 span backend 指令。兩支 k6 腳本可擇一設定 `TRACESTATE`（直接指定 header 內容）或 `TRACESTATE_SIZE`（產生指定長度的 ASCII header 值）。`TRACESTATE_SIZE` 接受 `0` 或 `3` 到 `1024` bytes。`0`、未設定或 `TRACING=off` 時省略 `tracestate`。

```bash
k6 run -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000 \
  -e TARGET_VUS=6 -e TEST_DURATION=30s -e TRACESTATE_SIZE=256 \
  k6/constant-vus/throughput-vus-tracestate.js

k6 run -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000 \
  -e RPS=10 -e 'TRACESTATE=vendor=exp1,lab=coap' \
  k6/constant-rps/k6-constant-tracestate.js
```

`tracestate` 隨 HTTP 請求送到 gateway，並寫入匯出的 gateway 與裝置 span。Gateway 到 IoT device 的請求沿用 13-byte option 2140 和函式庫產生的 Token。

## 無追蹤 baseline

兩組都沿用相同的 gateway port、裝置 IP 與 port、GET 路徑、回應 `a` 和 CPU 監測。CoAP 組依然使用 Confirmable (CON) 請求。這兩組只啟動 gateway 與裝置程序，span backend 不需要啟動。

| 執行位置 | HTTP 無追蹤 | CoAP 無追蹤 |
| --- | --- | --- |
| Raspberry Pi 3B+ 的 IoT device | `node http-no-tracing/httpServer.js` | `node coap-no-tracing/coapServer.js` |
| Raspberry Pi 4B 的 gateway | `node http-no-tracing/gateway.js` | `node coap-no-tracing/gateway.js` |

在 MacBook 執行 k6 時加上 `-e TRACING=off`，便會送出沒有 `traceparent` 的請求。以下為 CoAP 無追蹤組的範例。

```bash
k6 run -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000 \
  -e TRACING=off -e TARGET_VUS=6 -e TEST_DURATION=30s \
  k6/constant-vus/throughput-vus.js

k6 run -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000 \
  -e TRACING=off -e RPS=10 k6/constant-rps/k6-constant.js
```

## 無 CPU 監測版本

以下指令替換各組的 gateway 和 IoT device 啟動指令。有追蹤的組別繼續使用各自的 span backend，k6 參數沿用同組設定。

| 實驗組 | Raspberry Pi 4B 的 gateway | Raspberry Pi 3B+ 的 IoT device |
| --- | --- | --- |
| HTTP | `node http/gateway-no-cpu.js` | `node http/httpServer-no-cpu.js` |
| CoAP | `node coap/gateway-no-cpu.js` | `node coap/coapServer-no-cpu.js` |
| CoAP-opt | `node coap-opt/gateway-no-cpu.js` | `node coap-opt/coapServer-no-cpu.js` |
| Context Pruning only | `node coap-opt-pruning-only/gateway-no-cpu.js` | `node coap-opt-pruning-only/coapServer-no-cpu.js` |
| HTTP 無追蹤 | `node http-no-tracing/gateway-no-cpu.js` | `node http-no-tracing/httpServer-no-cpu.js` |
| CoAP 無追蹤 | `node coap-no-tracing/gateway-no-cpu.js` | `node coap-no-tracing/coapServer-no-cpu.js` |

## 副本調整

- 移除 gateway 與裝置端依旗標判斷是否送 span 的分支，以及 CoAP option 2104 的 `tracestate` 處理。保留本地實驗原有的 wire format，包括 option 2140 的旗標位元組。HTTP 副本沿用一般 header 轉送行為，預設 k6 請求只帶 `traceparent` 作為 tracing header。
- 新增 `GATEWAY_LAN_IP` 覆寫設定，修正 `.env.example` 以對應現有預設位址和 port。Span handler 讀取同一個 backend port 設定，啟動時會建立自己的 `data/` 目錄。
