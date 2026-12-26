# Examples

Two small servers that verify a Stripe webhook with `verifyStripeWebhook`:

- [`cloudflare-workers/`](cloudflare-workers/): a Worker, run with `wrangler dev`
- [`deno/`](deno/): `Deno.serve`, run with `deno task start`

Both answer `200` to a correctly signed request and `400` to anything else.

## Two things people get wrong

1. **Verify the raw request body.** Read it once with `request.text()` and pass that exact string to the verifier. `JSON.stringify(await request.json())` can change spacing or key order, and then a genuine signature no longer matches. Parse the JSON only after the check.
2. **Never put the signing secret in the code.** The Worker reads it from `env`, the Deno server from an environment variable.

## Try it without a Stripe account

With one of the servers running, send it a correctly signed request and three bad ones (needs Node.js 18 or newer):

```bash
node examples/send-test-webhook.mjs http://localhost:8787   # Cloudflare Workers
node examples/send-test-webhook.mjs http://localhost:8000   # Deno
```

The script signs with the throwaway secret `whsec_local_test_only`, the same one the examples use locally. Never pass it a real secret.
