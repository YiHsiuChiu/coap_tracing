import http from "k6/http";
import { randomBytes } from "k6/crypto";

// ====== 環境變數配置 ======
const GATEWAY_HOST = __ENV.GATEWAY_HOST || "localhost";
const GATEWAY_PORT = __ENV.GATEWAY_PORT || "3000";
const TARGET_VUS = parseInt(__ENV.TARGET_VUS || "10", 10);
const TEST_DURATION = __ENV.TEST_DURATION || "30s";
const OUTDIR = __ENV.OUTDIR || "vus-throughput-out";
const TRACING_ENABLED = __ENV.TRACING !== "off";

// ====== 工具函式 ======
function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}



// ====== 測試選項 ======
export const options = {
  noConnectionReuse: true,
  scenarios: {
    vus_throughput_test: {
      executor: "constant-vus",
      vus: TARGET_VUS,
      duration: TEST_DURATION,
      gracefulStop: "0s",
      tags: {
        target_vus: String(TARGET_VUS),
      },
    },
  }
};

// ====== 壓測主體 ======
export default function () {
  const url = `http://${GATEWAY_HOST}:${GATEWAY_PORT}/`;

  if (!TRACING_ENABLED) {
    http.get(url);
    return;
  }

  const traceId = toHex(randomBytes(16));
  const spanId = toHex(randomBytes(8));
  const traceFlags = "01";

  const traceHeader = `00-${traceId}-${spanId}-${traceFlags}`;

  http.get(url, {
    headers: {
      traceparent: traceHeader,
    },
  });
}

// // ====== 匯總輸出（單行 CSV + 每段 JSON）======
export function handleSummary(data) {
  const val = (m, k) => (m && m.values && m.values[k]) || 0;
  const http = data.metrics.http_req_duration;

  const avgLatencyMs = val(http, "avg");

  const it = data.metrics.iterations;
  const iterations = val(it, "count");
  const iterationsRate = val(it, "rate");

  const failedRate = val(data.metrics.http_req_failed, "rate");
  const vusMax = val(data.metrics.vus_max, "max") || val(data.metrics.vus_max, "value");
  const vus = val(data.metrics.vus, "max") || val(data.metrics.vus, "value");

  // constant-vus 幾乎不會有 dropped_iterations
  const dropped = val(data.metrics.dropped_iterations, "count");

  // 輸出單行 CSV
  // 格式：avg_latency_ms,iterations,iterations_rate,vus,vus_max,dropped_iterations,failed_rate
  const row = [
    avgLatencyMs.toFixed(3),           // avg_latency_ms
    iterations,                        // iterations
    iterationsRate.toFixed(6),         // iterations_rate
    vus,                               // vus
    vusMax,                            // vus_max
    dropped,                           // dropped_iterations
    failedRate.toFixed(6),             // failed_rate
  ].join(",");

  const obj = {
    target_vus: TARGET_VUS,
    avg_latency_ms: avgLatencyMs,
    iterations,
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
