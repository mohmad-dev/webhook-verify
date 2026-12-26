import { verifyStripeWebhook } from '@mohmad-dev/webhook-verify';

const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
if (!secret) {
  console.error('Set STRIPE_WEBHOOK_SECRET first.');
  Deno.exit(1);
}

Deno.serve({ port: 8000 }, async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  // Verify the raw body. Parsing it and turning it back into JSON would break the signature.
  const payload = await request.text();
  const valid = await verifyStripeWebhook({
    payload,
    signature: request.headers.get('stripe-signature'),
    secret,
  });

  if (!valid) {
    return new Response('Invalid signature', { status: 400 });
  }

  const event = JSON.parse(payload) as { type: string };
  console.log(`Verified event: ${event.type}`);
  return Response.json({ received: true });
});
