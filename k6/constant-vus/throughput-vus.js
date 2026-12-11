import http from "k6/http";
import { randomBytes } from "k6/crypto";
import { summarize } from "../summary.js";

// ====== 環境變數配置 ======
const GATEWAY_HOST = __ENV.GATEWAY_HOST || "localhost";
const GATEWAY_PORT = __ENV.GATEWAY_PORT || "3000";
const TARGET_VUS = parseInt(__ENV.TARGET_VUS || "10", 10);
const TEST_DURATION = __ENV.TEST_DURATION || "30s";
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
  sendRequest();
}

export function sendRequest(tracestate) {
  const url = `http://${GATEWAY_HOST}:${GATEWAY_PORT}/`;

  if (!TRACING_ENABLED) {
    http.get(url);
    return;
  }

  const traceId = toHex(randomBytes(16));
  const spanId = toHex(randomBytes(8));
  const traceFlags = "01";

  const traceHeader = `00-${traceId}-${spanId}-${traceFlags}`;

  const headers = { traceparent: traceHeader };
  if (tracestate) headers.tracestate = tracestate;
  http.get(url, { headers });
}

export function handleSummary(data) {
  return summarize(data, true);
}
