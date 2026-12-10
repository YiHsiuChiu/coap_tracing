const coap = require('coap');
const ISpan = require('../span/iotSpan.js');
const config = require('../config.js');

const coapSpanServerIp = config.gateway.lanIp;
const coapSpanServerPort = config.gateway.ports.coapSpan;

const COAP_PORT = config.server.port;
const TRACE_OPTION = "2140";
const PRUNED_CONTEXT_BYTES = 5;
const PARENT_ID_BYTES = 8;

function sendSpan(span, host = coapSpanServerIp, port = coapSpanServerPort) {
  const req = coap.request({
    hostname: host,
    port: port,
    method: 'POST',
    pathname: '/span',
    confirmable: false,
  });

  const payloadBuffer = Buffer.from(JSON.stringify(span));
  req.on('error', (error) => console.error('Could not send device span:', error));
  req.write(payloadBuffer);
  req.end();
}

const serverA = coap.createServer((req, res) => {
  if (req.method !== 'GET') {
    res.code = '4.05';
    res.end('Method Not Allowed');
    return;
  }

  const traceOption = req.options.find((option) => option.name === TRACE_OPTION);
  if (!traceOption || traceOption.value.length !== PRUNED_CONTEXT_BYTES + PARENT_ID_BYTES) {
    res.code = '4.00';
    res.end('Invalid tracing option');
    return;
  }

  const value = traceOption.value;
  const prunedContext = value.subarray(0, PRUNED_CONTEXT_BYTES).toString('hex');
  const parentId = value.subarray(PRUNED_CONTEXT_BYTES).toString('hex');
  const span = new ISpan('IoT-Server-A', prunedContext, parentId);

  res.end('a');
  span.addEndTime();
  sendSpan(span);
});

serverA.listen(COAP_PORT, () => {
  console.log(`Pruning-only CoAP device listening on port ${COAP_PORT}`);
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
