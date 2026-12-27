# @mohmad-dev/webhook-verify

[![CI](https://img.shields.io/github/actions/workflow/status/mohmad-dev/webhook-verify/ci.yml?branch=main&label=tests&style=flat-square)](https://github.com/mohmad-dev/webhook-verify/actions)
[![License](https://img.shields.io/github/license/mohmad-dev/webhook-verify?style=flat-square)](LICENSE)

Zero-dependency **Web Crypto API** webhook signature verifier for **Stripe**, **GitHub**, **Shopify**, **Slack**, **Lemon Squeezy**, and custom HMAC webhooks — runs identically on **Node.js 18+**, **Next.js Edge**, **Cloudflare Workers**, and **Deno**.

## Installation

```bash
npm install @mohmad-dev/webhook-verify
```

## Usage (Next.js App Router / Edge)

```ts
import { verifyStripeWebhook, verifyGitHubWebhook } from '@mohmad-dev/webhook-verify';

export async function POST(req: Request) {
  const payload = await req.text();
  const signature = req.headers.get('stripe-signature');

  const valid = await verifyStripeWebhook({
    payload,
    signature,
    secret: process.env.STRIPE_WEBHOOK_SECRET!,
  });

  if (!valid) {
    return new Response('Invalid signature', { status: 401 });
  }

  return Response.json({ received: true });
}
```

Runnable examples for **Cloudflare Workers**, **Deno**, plain **Node.js** (`node:http`), and [Hono](examples/hono/) are in [`examples/`](examples/). Whatever the runtime: verify the **raw** request body, never JSON that was parsed and serialized again, and never hard-code the signing secret.

## Supported Verifiers

- `verifyStripeWebhook` (`Stripe-Signature` + replay tolerance)
- `verifyGitHubWebhook` (`X-Hub-Signature-256`)
- `verifyShopifyWebhook` (`X-Shopify-Hmac-Sha256`)
- `verifySlackWebhook` (`X-Slack-Signature` + replay tolerance)
- `verifyLemonSqueezyWebhook` (`X-Signature`)
- `verifyHmacSignature` (custom SHA-256 / SHA-512 hex or base64)

## Scripts

```bash
npm run typecheck
npm test
npm run build
```

## License

MIT © [mohmad-dev](https://github.com/mohmad-dev)
