import http from "k6/http";
import { randomBytes } from "k6/crypto";

// ====== 環境變數配置 ======
const GATEWAY_HOST = __ENV.GATEWAY_HOST || "localhost";
const GATEWAY_PORT = __ENV.GATEWAY_PORT || "3000";
const TARGET_VUS = parseInt(__ENV.TARGET_VUS || "10", 10);
const ITERATIONS_PER_VU = parseInt(__ENV.ITERATIONS_PER_VU || "400", 10);
const OUTDIR = __ENV.OUTDIR || "latency-per-vu-out";

// ====== 工具函式 ======
function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ====== 測試選項 ======
export const options = {
  gracefulStop: "0s",
  noConnectionReuse: true,
  scenarios: {
    latency_per_vu_test: {
      executor: "per-vu-iterations",
      vus: TARGET_VUS,
      iterations: ITERATIONS_PER_VU,
      gracefulStop: "0s",
      tags: {
        target_vus: String(TARGET_VUS),
        iterations_per_vu: String(ITERATIONS_PER_VU),
      },
    },
  }
};

// ====== 壓測主體 ======
export default function () {
  const traceId = toHex(randomBytes(16));
  const spanId = toHex(randomBytes(8));
  const traceFlags = "01";

  const traceHeader = `00-${traceId}-${spanId}-${traceFlags}`;
  const url = `http://${GATEWAY_HOST}:${GATEWAY_PORT}/`;

  http.get(url, {
    headers: {
      traceparent: traceHeader,
    },
  });
}

// ====== 匯總輸出（單行 CSV + 每段 JSON）======
export function handleSummary(data) {
  const val = (m, k) => (m && m.values && m.values[k]) || 0;
  const http = data.metrics.http_req_duration;

  const avgLatencyMs = val(http, "avg");
  const p50LatencyMs = val(http, "p(50)");
  const p95LatencyMs = val(http, "p(95)");
  const p99LatencyMs = val(http, "p(99)");

  const it = data.metrics.iterations;
  const iterations = val(it, "count");
  const iterationsRate = val(it, "rate");

  const failedRate = val(data.metrics.http_req_failed, "rate");
  const vusMax = val(data.metrics.vus_max, "max") || val(data.metrics.vus_max, "value");
  const vus = val(data.metrics.vus, "max") || val(data.metrics.vus, "value");

  // per-vu-iterations 幾乎不會有 dropped_iterations
  const dropped = val(data.metrics.dropped_iterations, "count");

  // 計算測試總時長
  const testDuration = data.state.testRunDurationMs / 1000; // 轉換為秒

  // 輸出單行 CSV
  // 格式：vus,iterations_per_vu,total_iterations,avg_latency_ms,p50_latency_ms,p95_latency_ms,p99_latency_ms,test_duration_s,iterations_rate,failed_rate,dropped_iterations
  const row = [
    vus,                               // vus
    ITERATIONS_PER_VU,                 // iterations_per_vu
    iterations,                        // total_iterations
    avgLatencyMs.toFixed(3),           // avg_latency_ms
    p50LatencyMs.toFixed(3),           // p50_latency_ms
    p95LatencyMs.toFixed(3),           // p95_latency_ms
    p99LatencyMs.toFixed(3),           // p99_latency_ms
    testDuration.toFixed(3),           // test_duration_s
    iterationsRate.toFixed(6),         // iterations_rate
    failedRate.toFixed(6),             // failed_rate
    dropped,                           // dropped_iterations
  ].join(",");

  const obj = {
    target_vus: TARGET_VUS,
    iterations_per_vu: ITERATIONS_PER_VU,
    total_iterations: iterations,
    avg_latency_ms: avgLatencyMs,
    p50_latency_ms: p50LatencyMs,
    p95_latency_ms: p95LatencyMs,
    p99_latency_ms: p99LatencyMs,
    test_duration_s: testDuration,
    iterations_rate: iterationsRate,
    vus,
    vus_max: vusMax,
    dropped_iterations: dropped,
    failed_rate: failedRate,
  };

  return {
    [`${OUTDIR}/vus_${TARGET_VUS}.json`]: JSON.stringify(obj, null, 2),
    stdout: row + "\n",
  };
}
