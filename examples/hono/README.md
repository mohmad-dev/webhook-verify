# Hono (Node.js)

A Hono server that verifies Stripe webhooks. It needs Node.js 18.14.1 or newer.

```bash
cd examples/hono
npm install
STRIPE_WEBHOOK_SECRET=whsec_local_test_only npm start
```

In PowerShell, set `$env:STRIPE_WEBHOOK_SECRET = 'whsec_local_test_only'` before running `npm start`.

From the repository root in another terminal, try a valid webhook and three invalid ones:

```bash
node examples/send-test-webhook.mjs http://127.0.0.1:3000
```

The example verifies the raw request bytes before any JSON parsing. It returns
`200` for a valid signature and `400` when verification fails.
`whsec_local_test_only` is a made-up value for local tests.
