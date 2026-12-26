# Cloudflare Workers

A Worker that verifies Stripe webhooks. The code is in [`src/index.ts`](src/index.ts).

```bash
cd examples/cloudflare-workers
npm install
cp .dev.vars.example .dev.vars
npx wrangler dev
```

Then, from the root of the repository in a second terminal:

```bash
node examples/send-test-webhook.mjs http://localhost:8787
```

- The Worker verifies the **raw** body from `request.text()` and parses the JSON only afterwards. Never verify JSON that was parsed and serialized again.
- The secret comes from `env.STRIPE_WEBHOOK_SECRET`. Never hard-code it or put it in `wrangler.toml`. Locally it is read from `.dev.vars`, which git ignores; the example value is made up. For a deployed Worker, run `npx wrangler secret put STRIPE_WEBHOOK_SECRET`.
