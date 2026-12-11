function configureTracestate() {
  const { TRACESTATE, TRACESTATE_SIZE } = __ENV;
  if (TRACESTATE !== undefined && TRACESTATE_SIZE !== undefined) {
    throw new Error("Set only one of TRACESTATE and TRACESTATE_SIZE");
  }
  if (TRACESTATE !== undefined) return TRACESTATE;
  if (TRACESTATE_SIZE === undefined) return "";

  const size = Number(TRACESTATE_SIZE);
  if (!/^\d+$/.test(TRACESTATE_SIZE) || size === 1 || size === 2 || size > 1024) {
    throw new Error("TRACESTATE_SIZE must be 0 or an integer from 3 to 1024 bytes");
  }

  if (size === 0) return "";
  if (size === 3) return "k=x";

  // Each kN= prefix takes 3 bytes and each value may contain up to 256 bytes.
  const memberCount = Math.ceil((size + 1) / 260);
  let remainingValueBytes = size - 3 * memberCount - (memberCount - 1);
  const members = [];
  for (let i = 0; i < memberCount; i++) {
    const valueBytes = Math.ceil(remainingValueBytes / (memberCount - i));
    members.push(`k${i}=${"x".repeat(valueBytes)}`);
    remainingValueBytes -= valueBytes;
  }
  return members.join(",");
}

export const tracestate = configureTracestate();
