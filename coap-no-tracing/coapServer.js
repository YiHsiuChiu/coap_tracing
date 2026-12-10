const coap = require('coap');
const config = require('../config.js');

const server = coap.createServer((req, res) => {
  if (req.method === 'GET') {
    res.end('a');
  } else {
    res.code = '4.05';
    res.end('Method Not Allowed');
  }
});

server.listen(config.server.port, () => {
  console.log(`CoAP IoT device listening on port ${config.server.port}`);
});

if (require.main === module) {
  const CPUMonitor = require('../cpuMonitor.js');
  const cpuMonitor = new CPUMonitor('CoAP-Server');
  cpuMonitor.start();

  process.once('SIGINT', () => {
    cpuMonitor.stop();
    process.exit(0);
  });
}
