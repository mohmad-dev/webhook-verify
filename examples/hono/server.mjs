import { serve } from '@hono/node-server';
import { verifyStripeWebhook } from '@mohmad-dev/webhook-verify';
import { Hono } from 'hono';

const secret = process.env.STRIPE_WEBHOOK_SECRET;
if (!secret) {
  console.error('Set STRIPE_WEBHOOK_SECRET first.');
  process.exit(1);
}

const app = new Hono();

app.post('/', async (c) => {
  const payload = new Uint8Array(await c.req.arrayBuffer());
  const valid = await verifyStripeWebhook({
    payload,
    signature: c.req.header('stripe-signature'),
    secret,
  });

  if (!valid) {
    return c.text('Invalid signature', 400);
  }

  return c.json({ received: true });
});

serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 3000 }, ({ port }) => {
  console.log(`Listening on http://127.0.0.1:${port}`);
});
