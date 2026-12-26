import { verifyStripeWebhook } from '@mohmad-dev/webhook-verify';

interface Env {
  STRIPE_WEBHOOK_SECRET?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }
    if (!env.STRIPE_WEBHOOK_SECRET) {
      console.error('STRIPE_WEBHOOK_SECRET is not set.');
      return new Response('Server is not configured', { status: 500 });
    }

    // Verify the raw body. Parsing it and turning it back into JSON would break the signature.
    const payload = await request.text();
    const valid = await verifyStripeWebhook({
      payload,
      signature: request.headers.get('stripe-signature'),
      secret: env.STRIPE_WEBHOOK_SECRET,
    });

    if (!valid) {
      return new Response('Invalid signature', { status: 400 });
    }

    const event = JSON.parse(payload) as { type: string };
    console.log(`Verified event: ${event.type}`);
    return Response.json({ received: true });
  },
};
