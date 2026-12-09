export function summarize(data, csv = false) {
  const { metrics } = data;
  const obj = {
    avg_latency_ms: metrics.http_req_duration?.values.avg ?? 0,
    iterations: metrics.iterations?.values.count ?? 0,
    iterations_rate: metrics.iterations?.values.rate ?? 0,
    vus: metrics.vus?.values.max ?? metrics.vus?.values.value ?? 0,
    vus_max: metrics.vus_max?.values.max ?? metrics.vus_max?.values.value ?? 0,
    dropped_iterations: metrics.dropped_iterations?.values.count ?? 0,
    failed_rate: metrics.http_req_failed?.values.rate ?? 0,
  };

  const requests = metrics.http_reqs?.values;
  const terminalSummary = [
    "",
    "k6 test results",
    `  HTTP requests        ${requests?.count ?? 0} (${(requests?.rate ?? 0).toFixed(2)} req/s)`,
    `  Average latency     ${obj.avg_latency_ms.toFixed(3)} ms`,
    `  HTTP failure rate    ${(obj.failed_rate * 100).toFixed(2)}%`,
    `  Iterations           ${obj.iterations} (${obj.iterations_rate.toFixed(2)}/s)`,
    `  Dropped iterations   ${obj.dropped_iterations}`,
    `  VUs (peak / limit)   ${obj.vus} / ${obj.vus_max}`,
    "",
  ].join("\n");

  if (csv) {
    // Preserve the original stdout CSV for fixed-VU runs.
    const row = [
      obj.avg_latency_ms.toFixed(3),
      obj.iterations,
      obj.iterations_rate.toFixed(6),
      obj.vus,
      obj.vus_max,
      obj.dropped_iterations,
      obj.failed_rate.toFixed(6),
    ];
    return { stdout: `${row.join(",")}\n`, stderr: terminalSummary };
  }
  return { stdout: terminalSummary };
}
