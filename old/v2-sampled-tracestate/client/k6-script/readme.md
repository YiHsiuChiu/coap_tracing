```bash
k6 run \
  -e RPS=10 \
  -e GATEWAY_HOST=192.168.50.142 \
  -e GATEWAY_PORT=3000 \
  "k6-constant.js"  
```


```bash
k6 run \
  -e TARGET_VUS=6 \
  -e GATEWAY_HOST=192.168.50.142 \
  -e GATEWAY_PORT=3000 \
  -e TRACESTATE_SIZE=0
  "constant-vus.js"   
```

```bash
  k6 run \
    -e TARGET_VUS="1" \
    -e TEST_DURATION="10s" \
    -e GATEWAY_HOST="192.168.50.142" \
    -e GATEWAY_PORT="3000" \
    "throughput-vus.js" 
```


```bash
  k6 run \
    -e TARGET_VUS="$target_vus" \
    -e ITERATIONS_PER_VU="$ITERATIONS_PER_VU" \
    -e GATEWAY_HOST="$GATEWAY_HOST" \
    -e GATEWAY_PORT="$GATEWAY_PORT" \
    "latency-per-vu-iterations.js"
```

