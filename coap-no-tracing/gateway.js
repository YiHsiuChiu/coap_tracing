const http = require('http');
const coap = require('coap');
const config = require('../config.js');

const server = http.createServer((req, res) => {
  req.on('error', (error) => {
    console.error('Error receiving request:', error);
    res.destroy();
  });

  const upstreamFailed = (error, status, message) => {
    if (res.writableEnded || res.destroyed) return;
    console.error('IoT device request failed:', error);
    res.writeHead(status, { 'Content-Type': 'text/plain' });
    res.end(message);
  };

  req.on('end', () => {
    const upstream = coap.request({
      hostname: config.server.ip,
      port: config.server.port,
      pathname: req.url,
      method: req.method,
      confirmable: true,
    });

    upstream.once('response', (upstreamResponse) => {
      if (res.writableEnded || res.destroyed) return;
      const status = upstreamResponse.code === '4.05' ? 405 : 200;
      res.writeHead(status, { 'Content-Type': 'text/plain' });
      res.end(upstreamResponse.payload.toString());
    });
    upstream.on('error', (error) => upstreamFailed(error, 502, 'Bad Gateway'));
    upstream.on('timeout', (error) => upstreamFailed(error, 504, 'Gateway Timeout'));
    upstream.end();
  });
  req.resume();
});

server.listen(config.gateway.ports.http, () => {
  console.log(`CoAP gateway HTTP endpoint listening on port ${config.gateway.ports.http}`);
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
