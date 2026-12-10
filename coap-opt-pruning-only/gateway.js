const http = require('http');
const coap = require('coap');
const Span = require('../span/span.js');
const config = require('../config.js');

const serverIp = config.server.ip;
const serverPort = config.server.port;
const tracingBackendIp = config.tracingBackend.ip;
const tracingBackendPort = config.tracingBackend.port;

const HTTP_PORT = config.gateway.ports.http;
const COAP_SPAN_PORT = config.gateway.ports.coapSpan;

function toBinary(text) {
  return Buffer.from(text);
}

function toString(data) {
  return data.toString()
}

const TRACE_OPTION = "2140";
coap.registerOption(TRACE_OPTION, toBinary, toString);

function sendSpan(span, host = tracingBackendIp, port = tracingBackendPort) {
  return new Promise((resolve, reject) => {
      const data = JSON.stringify(span);

      const options = {
          hostname: host,
          port: port,
          path: '/span',
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(data),
          },
      };

      const req = http.request(options, (res) => {
          let responseBody = '';

          res.on('data', (chunk) => {
              responseBody += chunk;
          });

          res.on('end', () => {
              try {
                  resolve(JSON.parse(responseBody));
              } catch (err) {
                  reject(new Error('Failed to parse response: ' + err.message));
              }
          });
      });

      req.on('error', (err) => {
          reject(new Error('Request failed: ' + err.message));
      });

      // Send the data
      req.write(data);
      req.end();
  });
}

const CONTEXT_TTL_MS = 60_000;
const TRACEPARENT = /^00-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}$/;
const HTTP_STATUS_BY_COAP_CODE = { '2.05': 200, '4.00': 400, '4.05': 405 };
const contextMap = new Map();

function contextKey(shortTraceId, parentId) {
  return shortTraceId + parentId;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, context] of contextMap) {
    if (context.expiresAt <= now) {
      contextMap.delete(key);
    }
  }
}, CONTEXT_TTL_MS).unref();

const server = http.createServer((httpReq, httpRes) => {
  httpReq.on('error', (error) => {
    console.error('Error receiving request:', error);
    httpRes.destroy();
  });

  httpReq.on('end', () => {
    const { traceparent, tracestate } = httpReq.headers;
    const incomingTraceparent = typeof traceparent === 'string' && TRACEPARENT.test(traceparent)
      ? traceparent
      : null;
    const span = new Span('Gateway-HTTP', incomingTraceparent);
    if (incomingTraceparent && tracestate !== undefined) {
      span.tracestate = tracestate;
    }

    const shortTraceId = span.getTraceId().slice(-8);
    const parentId = span.getSpanId();
    const key = contextKey(shortTraceId, parentId);
    contextMap.set(key, {
      traceId: span.getTraceId(),
      tracestate: span.tracestate,
      expiresAt: Date.now() + CONTEXT_TTL_MS,
    });

    const upstream = coap.request({
      hostname: serverIp,
      port: serverPort,
      method: httpReq.method,
      pathname: httpReq.url,
      confirmable: true,
      options: {
        // Option 2140 contains flags (1 byte), short trace ID (4), and parent ID (8).
        [TRACE_OPTION]: Buffer.from(span.getFlag() + shortTraceId + parentId, 'hex'),
      },
    });

    upstream.once('response', (response) => {
      if (httpRes.writableEnded || httpRes.destroyed) return;
      const status = HTTP_STATUS_BY_COAP_CODE[response.code] ?? 502;
      httpRes.writeHead(status, { 'Content-Type': 'text/plain' });
      httpRes.end(response.payload.toString());
      span.addEndTime();
      sendSpan(span).catch((error) => console.error('Could not export gateway span:', error));
    });

    const upstreamFailed = (status, message, error) => {
      contextMap.delete(key);
      if (httpRes.writableEnded || httpRes.destroyed) return;
      console.error('IoT device request failed:', error);
      httpRes.writeHead(status, { 'Content-Type': 'text/plain' });
      httpRes.end(message);
    };
    upstream.on('error', (error) => upstreamFailed(502, 'Bad Gateway', error));
    upstream.on('timeout', (error) => upstreamFailed(504, 'Gateway Timeout', error));
    upstream.end();
  });
  httpReq.resume();
});

server.listen(HTTP_PORT, () => {
  console.log(`Pruning-only gateway listening on port ${HTTP_PORT}`);
});

const spanCollector = coap.createServer((req) => {
  if (req.method !== 'POST' || req.url !== '/span') return;

  let span;
  try {
    span = JSON.parse(req.payload.toString());
  } catch (error) {
    console.error('Could not read CoAP device span:', error);
    return;
  }
  if (!span || typeof span.traceId !== 'string' || span.traceId.length !== 8
      || typeof span.parentSpanId !== 'string' || span.parentSpanId.length !== 16) return;

  const key = contextKey(span.traceId, span.parentSpanId);
  const context = contextMap.get(key);
  if (!context) return;

  contextMap.delete(key);
  if (context.expiresAt <= Date.now()) return;

  span.traceId = context.traceId;
  if (context.tracestate !== undefined) {
    span.tracestate = context.tracestate;
  }
  sendSpan(span).catch((error) => console.error('Could not export device span:', error));
});

spanCollector.listen(COAP_SPAN_PORT);

if (require.main === module) {
  const CPUMonitor = require('../cpuMonitor.js');
  const cpuMonitor = new CPUMonitor('Gateway');
  cpuMonitor.start();

  process.once('SIGINT', () => {
    cpuMonitor.stop();
    process.exit(0);
  });
}
