import http from "k6/http";
import { randomBytes } from "k6/crypto";
import { summarize } from "../summary.js";

const RPS = __ENV.RPS ? parseInt(__ENV.RPS) : 5;
const TRACING_ENABLED = __ENV.TRACING !== "off";

function toHex(arrayBuffer) {
  return Array.from(new Uint8Array(arrayBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const options = {
  noConnectionReuse: true,
  scenarios: {
    constant_rate_test: {
      executor: "constant-arrival-rate",
      rate: RPS,
      timeUnit: "1s",
      duration: "20s",
      preAllocatedVUs: 3,
      maxVUs: 18,
      gracefulStop: '0s',
    },
  },
};
export default function () {
  sendRequest();
}

export function sendRequest(tracestate) {
  const gatewayHost = __ENV.GATEWAY_HOST;
  const gatewayPort = __ENV.GATEWAY_PORT;
  const url = `http://${gatewayHost}:${gatewayPort}/`;

  if (!TRACING_ENABLED) {
    http.get(url);
    return;
  }

  const rawTraceId = randomBytes(16);
  const traceId = toHex(rawTraceId); // 手動轉成 Hex 字串
  const rawSpanId = randomBytes(8);
  const spanId = toHex(rawSpanId);
  const traceHeader = `00-${traceId}-${spanId}-01`;

  const headers = { traceparent: traceHeader };
  if (tracestate) headers.tracestate = tracestate;
  http.get(url, { headers });
}

export function handleSummary(data) {
  return summarize(data);
}
