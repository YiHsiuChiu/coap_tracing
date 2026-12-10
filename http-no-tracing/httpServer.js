const http = require('http');
const config = require('../config.js');

const server = http.createServer((req, res) => {
  if (req.method === 'GET') {
    res.end('a');
  } else {
    res.writeHead(405, { Allow: 'GET' });
    res.end('Method Not Allowed');
  }
});

server.listen(config.server.port, () => {
  console.log(`HTTP IoT device listening on port ${config.server.port}`);
});

if (require.main === module) {
  const CPUMonitor = require('../cpuMonitor.js');
  const cpuMonitor = new CPUMonitor('IoT-Server');
  cpuMonitor.start();

  process.once('SIGINT', () => {
    cpuMonitor.stop();
    process.exit(0);
  });
}
