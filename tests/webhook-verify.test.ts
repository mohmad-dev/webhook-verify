import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  verifyGitHubWebhook,
  verifyHmacSignature,
  verifyLemonSqueezyWebhook,
  verifyShopifyWebhook,
  verifySlackWebhook,
  verifyStripeWebhook,
} from '../src/index.js';

describe('@mohmad-dev/webhook-verify', () => {
  const payload = JSON.stringify({ event: 'payment.succeeded', id: 'evt_123' });
  const secret = 'whsec_super_secret_key';

  it('verifies generic hex and base64 HMAC signatures in constant time', async () => {
    const hexSig = createHmac('sha256', secret).update(payload).digest('hex');
    const b64Sig = createHmac('sha256', secret).update(payload).digest('base64');

    expect(
      await verifyHmacSignature({
        payload,
        signature: `sha256=${hexSig}`,
        secret,
        prefix: 'sha256=',
        encoding: 'hex',
      }),
    ).toBe(true);

    expect(
      await verifyHmacSignature({
        payload,
        signature: b64Sig,
        secret,
        encoding: 'base64',
      }),
    ).toBe(true);

    expect(
      await verifyHmacSignature({
        payload: '{"tampered":true}',
        signature: `sha256=${hexSig}`,
        secret,
        prefix: 'sha256=',
      }),
    ).toBe(false);
  });

  it('verifies GitHub X-Hub-Signature-256 webhooks', async () => {
    const sig = `sha256=${createHmac('sha256', secret).update(payload).digest('hex')}`;

    expect(await verifyGitHubWebhook({ payload, signature: sig, secret })).toBe(true);
    expect(await verifyGitHubWebhook({ payload, signature: 'sha256=deadbeef', secret })).toBe(false);
  });

  it('verifies Stripe signatures and rejects expired timestamps', async () => {
    const now = 1_766_580_000;
    const v1 = createHmac('sha256', secret).update(`${now}.${payload}`).digest('hex');
    const header = `t=${now},v1=${v1}`;

    expect(
      await verifyStripeWebhook({ payload, signature: header, secret, nowSeconds: now + 30 }),
    ).toBe(true);

    // Replay past tolerance window (300s)
    expect(
      await verifyStripeWebhook({ payload, signature: header, secret, nowSeconds: now + 600 }),
    ).toBe(false);

    // Tampered payload
    expect(
      await verifyStripeWebhook({ payload: '{}', signature: header, secret, nowSeconds: now }),
    ).toBe(false);
  });

  it('verifies Shopify base64 HMAC webhooks', async () => {
    const sig = createHmac('sha256', secret).update(payload).digest('base64');

    expect(await verifyShopifyWebhook({ payload, signature: sig, secret })).toBe(true);
    expect(await verifyShopifyWebhook({ payload, signature: 'invalid==', secret })).toBe(false);
  });

  it('verifies Slack v0 signatures and enforces timestamp tolerance', async () => {
    const now = 1_766_580_000;
    const sig = `v0=${createHmac('sha256', secret).update(`v0:${now}:${payload}`).digest('hex')}`;

    expect(
      await verifySlackWebhook({
        payload,
        signature: sig,
        timestamp: String(now),
        secret,
        nowSeconds: now + 10,
      }),
    ).toBe(true);

    expect(
      await verifySlackWebhook({
        payload,
        signature: sig,
        timestamp: String(now),
        secret,
        nowSeconds: now + 500,
      }),
    ).toBe(false);
  });

  it('verifies Lemon Squeezy X-Signature webhooks', async () => {
    const sig = createHmac('sha256', secret).update(payload).digest('hex');

    expect(await verifyLemonSqueezyWebhook({ payload, signature: sig, secret })).toBe(true);
    expect(await verifyLemonSqueezyWebhook({ payload, signature: '00'.repeat(32), secret })).toBe(false);
  });
});
