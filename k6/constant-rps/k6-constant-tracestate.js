import { sendRequest } from "./k6-constant.js";
import { tracestate } from "../tracestate.js";

export { options, handleSummary } from "./k6-constant.js";

export default function () {
  sendRequest(tracestate);
}
