import http from "k6/http";
import { randomBytes } from "k6/crypto";

// ====== 環境變數 ======
const TRACESTATE_SIZE = parseInt(__ENV.TRACESTATE_SIZE || "0", 10);
const GATEWAY_HOST = __ENV.GATEWAY_HOST;
const GATEWAY_PORT = __ENV.GATEWAY_PORT;
const TARGET_VUS = parseInt(__ENV.TARGET_VUS || "10", 10);
const SAMPLE_RATE = __ENV.SAMPLE_RATE ? parseFloat(__ENV.SAMPLE_RATE) : 1.0;
const TEST_DURATION = __ENV.TEST_DURATION || "5s";
const OUTDIR = __ENV.OUTDIR || "out";

// ====== 工具函式 ======
function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getStringByteLength(str) {
  return str.length; // 我們只放 ASCII，1 char = 1 byte
}

function generatePreciseTracestate(targetSize) {
  if (targetSize === 0) return "";
  let result = "";
  let currentSize = 0;
  let pairIndex = 1;

  while (currentSize < targetSize) {
    const pair = `k${pairIndex}=v${String(pairIndex).padStart(3, "0")}`;
    const pairSize = getStringByteLength(pair);
    if (currentSize + pairSize + (result.length > 0 ? 1 : 0) <= targetSize) {
      if (result.length > 0) result += ",";
      result += pair;
      currentSize = getStringByteLength(result);
    } else {
      const remaining = targetSize - currentSize;
      if (remaining > 0) {
        result += "x".repeat(remaining); // padding
      }
      break;
    }
    pairIndex++;
  }
  return result;
}

const TRACESTATE_CONTENT = generatePreciseTracestate(TRACESTATE_SIZE);

// ====== 測試選項 ======
export const options = {
  gracefulStop: "0s",
  noConnectionReuse: true,
  scenarios: {
    constant_load_test: {
      executor: "constant-vus",
      vus: TARGET_VUS,
      duration: TEST_DURATION,
      gracefulStop: "0s",
      tags: {
        tracestate_bytes: String(TRACESTATE_SIZE),
        sample_rate: String(SAMPLE_RATE),
      },
    },
  }
};

// ====== 壓測主體 ======
export default function () {
  const traceId = toHex(randomBytes(16));
  const spanId = toHex(randomBytes(8));
  const sampled = Math.random() < SAMPLE_RATE;
  const traceFlags = sampled ? "01" : "00";

  const traceHeader = `00-${traceId}-${spanId}-${traceFlags}`;
  const url = `http://${GATEWAY_HOST}:${GATEWAY_PORT}/`;

  http.get(url, {
    headers: {
      traceparent: traceHeader,
      tracestate: TRACESTATE_CONTENT,
    },
  });
}

// ====== 匯總輸出（單行 CSV + 每段 JSON）======
// export function handleSummary(data) {
//   const val = (m, k) => (m && m.values && m.values[k]) || 0;
//   const http = data.metrics.http_req_duration;

//   const avg = val(http, "avg");

//   const it = data.metrics.iterations;
//   const iterations = val(it, "count");
//   const throughput = val(it, "rate");

//   const failedRate = val(data.metrics.http_req_failed, "rate");
//   const vusMax = val(data.metrics.vus_max, "max") || val(data.metrics.vus_max, "value");
//   const vus = val(data.metrics.vus, "max") || val(data.metrics.vus, "value");

//   // constant-vus 幾乎不會有 dropped_iterations（多出現在 arrival-rate executors）
//   const dropped = val(data.metrics.dropped_iterations, "count");

//   // 輸出單行 CSV（順序要跟 Bash 的表頭一致）
//   const row = [
//     TRACESTATE_SIZE,
//     SAMPLE_RATE.toFixed(3),
//     TARGET_VUS,
//     avg.toFixed(3),
//     iterations,
//     throughput.toFixed(6),
//     vus,
//     vusMax,
//     dropped,
//     failedRate.toFixed(6),
//   ].join(",");

//   const obj = {
//     tracestate_size_bytes: TRACESTATE_SIZE,
//     sample_rate: SAMPLE_RATE,
//     target_vus: TARGET_VUS,
//     avg_latency_ms: avg,
//     iterations,
//     throughput_rps: throughput,
//     vus_observed: vus,
//     vus_max_observed: vusMax,
//     failed_rate: failedRate,
//     dropped_iterations: dropped,
//   };

//   return {
//     [`${OUTDIR}/step_${TRACESTATE_SIZE}B_sr${SAMPLE_RATE}.json`]: JSON.stringify(obj, null, 2),
//     stdout: row + "\n",
//   };
// }
