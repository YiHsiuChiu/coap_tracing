1. cd 進 dockerize，直接`./start.bash`，這會啟動好基於 CoAP 以及基於 HTTP 兩者的實驗環境
2. 同時打開另個 CLI 看當前是要壓測 CoAP 還是 HTTP 選擇執行 `./http-record.bash` 或 `./coap-record.bash` （紀錄 CPU, memory 平均使用量）
3. 各別輸入下方指令運行起 k6，然後就會以 HTTP Client 的角色對 Gateway 的 `GET /iot-test` 進行壓測。
```sh
docker run -i --rm \
    --network http_http-client-network \
    -e GATEWAY_HOST=http-gateway \
    -e GATEWAY_PORT=4000 \
    grafana/k6 run - < ./load-test/k6.js
```
```sh
docker run -i --rm \
    --network coap_coap-client-network \
    -e GATEWAY_HOST=coap-gateway \
    -e GATEWAY_PORT=3000 \
    grafana/k6 run - < ./load-test/k6.js
```

nvm alias default 22.18.0

SAMPLE_RATE=0.1 GATEWAY_HOST= GATEWAY_PORT= k6 run k6.js

k6 run k6-contant.js 

k6 run get-max-vus.js -e TRACESTATE_SIZE=0 -e MAX_VUS=10000 -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000

k6 run k6-constant-vus.js -e GATEWAY_HOST=192.168.50.142 -e GATEWAY_PORT=3000 -e TRACESTATE_SIZE=0 -e TARGET_VUS=35

k6 run k6-constant-vus.js \
  -e TARGET_VUS=30 \
  -e TRACESTATE_SIZE=0 \
  -e SAMPLE_RATE=0.1 \
  -e GATEWAY_HOST=192.168.50.142 \
  -e GATEWAY_PORT=3000


k6 run \
  -e RPS=10 \
  -e GATEWAY_HOST=192.168.50.142 \
  -e GATEWAY_PORT=3000 \
  "k6-constant.js"  

  
  SLEEP_BETWEEN=2 MAX_RPS=120 ./run_steps.sh

k6 run k6-contant.js 


---
* bash for increasing RPS
MAX_RPS=2 STEP_DURATION=20s SLEEP_BETWEEN=3 ./run_multi_scenarios.sh

* run_tracestate_size_test.sh
```
OUTDIR="tracestate_size_test" \
CSV="tracestate_size_results.csv" \
MAX_RPS=120 \
STEP_DURATION="60s" \
SLEEP_BETWEEN=10 \
GATEWAY_HOST="10.0.0.50" \
GATEWAY_PORT="8080" \
./run_tracestate_size_test.sh


TARGET_VUS=6 ./run_tracestate_size_test.sh

k6 run \
  -e TARGET_VUS=6 \
  -e GATEWAY_HOST=192.168.50.142 \
  -e GATEWAY_PORT=3000 \
  -e TRACESTATE_SIZE=0
  "constant-vus.js"  

```

* run_sample_rate_test.sh

```
OUTDIR="sample_rate_test" \
CSV="sample_rate_results.csv" \
MAX_RPS=80 \
STEP_DURATION="45s" \
SLEEP_BETWEEN=5 \
GATEWAY_HOST="192.168.1.100" \
GATEWAY_PORT="3000" \
./run_sample_rate_test.sh

k6 run \
  -e TARGET_VUS=6 \
  -e GATEWAY_HOST=192.168.50.142 \
  -e GATEWAY_PORT=3000 \
  -e TRACESTATE_SIZE=0
  -e SAMPLE_RATE=0.9
  "constant-vus.js"  


TARGET_VUS=6 ./run_sample_rate_test.sh
```

* throughput-vus
```bash
# 自定義範圍執行（測試 1-20 VUs，步長為 2）
MIN_VUS=1 MAX_VUS=20 VUS_STEP=1 ./run_vus_throughput_test.s
```


```
  k6 run \
    -e TARGET_VUS="1" \
    -e TEST_DURATION="10s" \
    -e GATEWAY_HOST="192.168.50.142" \
    -e GATEWAY_PORT="3000" \
    "throughput-vus.js"
```

MAX_RPS=2 STEP_DURATION=20s SLEEP_BETWEEN=3 ./run_multi_scenarios_json.sh