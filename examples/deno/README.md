# Deno

A `Deno.serve` handler that verifies Stripe webhooks. The code is in [`main.ts`](main.ts).

```bash
cd examples/deno
STRIPE_WEBHOOK_SECRET=whsec_local_test_only deno task start
```

In PowerShell, set the variable first: `$env:STRIPE_WEBHOOK_SECRET = 'whsec_local_test_only'`.

Then, from the root of the repository in a second terminal:

```bash
node examples/send-test-webhook.mjs http://localhost:8000
```

- The handler verifies the **raw** body from `request.text()` and parses the JSON only afterwards. Never verify JSON that was parsed and serialized again.
- The secret comes from the `STRIPE_WEBHOOK_SECRET` environment variable. Never hard-code it. `whsec_local_test_only` is a made-up value for local tests.
