# Examples

Six small servers that verify webhooks:

- [`cloudflare-workers/`](cloudflare-workers/): a Worker verifying Stripe webhooks, run with `wrangler dev`
- [`deno/`](deno/): `Deno.serve` verifying Stripe webhooks, run with `deno task start`
- [`express/`](express/): Express with `express.raw()` verifying Stripe webhooks, run with `npm start`
- [`fastify/`](fastify/): Fastify with a raw-body parser verifying GitHub webhooks (`X-Hub-Signature-256`), run with `npm start`
- [`hono/`](hono/): Hono on Node.js (`@hono/node-server`) verifying Stripe webhooks, run with `npm start`
- [`node-http/`](node-http/): Node.js with only `node:http` verifying Stripe webhooks, run with `npm start`

All answer `200` to a correctly signed request and `400` to anything else.

## Two things people get wrong

1. **Verify the raw request body.** Read it once (`request.text()`, or the chunks of the request in `node:http`) and pass exactly that to the verifier. `JSON.stringify(await request.json())` can change spacing or key order, and then a genuine signature no longer matches. Parse the JSON only after the check.
2. **Never put the signing secret in the code.** The Worker reads it from `env`, the Deno and Node.js servers from an environment variable.

## Try it without a Stripe account

With one of the servers running, send it a correctly signed request and three bad ones (needs Node.js 18 or newer):

```bash
node examples/send-test-webhook.mjs http://localhost:8787   # Cloudflare Workers
node examples/send-test-webhook.mjs http://localhost:8000   # Deno
node examples/send-test-webhook.mjs http://localhost:3000   # Node.js
```

The script signs with the throwaway secret `whsec_local_test_only`, the same one the examples use locally. Never pass it a real secret.
