const http = require('http');
const config = require('../config.js');

const server = http.createServer((req, res) => {
  req.on('error', (error) => {
    console.error('Error receiving request:', error);
    res.destroy();
  });

  const upstreamFailed = (error) => {
    if (res.writableEnded || res.destroyed) return;
    console.error('IoT device request failed:', error);
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Bad Gateway');
  };

  req.on('end', () => {
    const { traceparent, tracestate, ...headers } = req.headers;
    const upstream = http.request({
      hostname: config.server.ip,
      port: config.server.port,
      path: req.url,
      method: req.method,
      headers,
    }, (upstreamResponse) => {
      let body = '';
      upstreamResponse.on('data', (chunk) => {
        body += chunk;
      });
      upstreamResponse.on('error', upstreamFailed);
      upstreamResponse.on('end', () => {
        res.writeHead(upstreamResponse.statusCode, { 'Content-Type': 'text/plain' });
        res.end(body);
      });
    });

    upstream.on('error', upstreamFailed);
    upstream.end();
  });
  req.resume();
});

server.listen(config.gateway.ports.http, () => {
  console.log(`HTTP gateway listening on port ${config.gateway.ports.http}`);
});

if (require.main === module) {
  const CPUMonitor = require('../cpuMonitor.js');
  const cpuMonitor = new CPUMonitor('Gateway');
  cpuMonitor.start();

  process.once('SIGINT', () => {
    cpuMonitor.stop();
    process.exit(0);
  });
}
