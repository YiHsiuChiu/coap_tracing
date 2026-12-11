import { sendRequest } from "./throughput-vus.js";
import { tracestate } from "../tracestate.js";

export { options, handleSummary } from "./throughput-vus.js";

export default function () {
  sendRequest(tracestate);
}
