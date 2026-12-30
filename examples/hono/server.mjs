import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { verifyStripeWebhook } from '@mohmad-dev/webhook-verify';

const secret = process.env.STRIPE_WEBHOOK_SECRET;
if (!secret) {
  console.error('Set STRIPE_WEBHOOK_SECRET first.');
  process.exit(1);
}

const app = new Hono();

app.post('/webhook', async (c) => {
  try {
    // Keep the raw body text. Parsing JSON and serializing it again would break the signature.
    const payload = await c.req.text();
    const valid = await verifyStripeWebhook({
      payload,
      signature: c.req.header('stripe-signature'),
      secret,
    });
    if (!valid) {
      return c.text('Invalid signature', 400);
    }

    const event = JSON.parse(payload);
    console.log(`Verified event: ${event.type}`);
    return c.json({ received: true }, 200);
  } catch (error) {
    console.error(error);
    return c.text('Internal error', 500);
  }
});

serve({ fetch: app.fetch, port: 3000 }, (info) => {
  console.log(`Listening on http://localhost:${info.port}`);
});
