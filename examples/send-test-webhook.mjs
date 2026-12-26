// Sends one correctly signed Stripe-style webhook and three bad ones to a local example server.
// Usage: node examples/send-test-webhook.mjs http://localhost:8787
import { createHmac } from 'node:crypto';

const url = process.argv[2];
if (!url) {
  console.error('Usage: node examples/send-test-webhook.mjs <url>');
  process.exit(2);
}

// A throwaway secret for local tests. Never put a real signing secret in a file.
const secret = 'whsec_local_test_only';
const payload = '{"id": "evt_test_1",  "type": "invoice.paid"}'; // the double space is deliberate: only the raw body matches

const sign = (body, key = secret, time = Math.floor(Date.now() / 1000)) =>
  `t=${time},v1=${createHmac('sha256', key).update(`${time}.${body}`).digest('hex')}`;

const cases = [
  ['correct signature', payload, sign(payload), 200],
  ['wrong secret', payload, sign(payload, 'whsec_someone_else'), 400],
  ['changed body', payload.replace('paid', 'void'), sign(payload), 400],
  ['no signature', payload, undefined, 400],
];

let failed = false;
for (const [name, body, signature, expected] of cases) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(signature ? { 'stripe-signature': signature } : {}) },
    body,
  });
  const ok = response.status === expected;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${response.status} ${await response.text()}`);
}
process.exitCode = failed ? 1 : 0;
