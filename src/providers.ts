import { computeHmacBytes, hexToBytes, timingSafeEqualBytes, verifyHmacSignature } from './crypto.js';

export interface BasicWebhookOptions {
  payload: string | Uint8Array;
  signature: string | null | undefined;
  secret: string;
}

export interface StripeWebhookOptions extends BasicWebhookOptions {
  toleranceSeconds?: number;
  nowSeconds?: number;
}

export interface SlackWebhookOptions extends BasicWebhookOptions {
  timestamp: string | null | undefined;
  toleranceSeconds?: number;
  nowSeconds?: number;
}

export async function verifyGitHubWebhook(options: BasicWebhookOptions): Promise<boolean> {
  return verifyHmacSignature({
    payload: options.payload,
    signature: options.signature,
    secret: options.secret,
    algorithm: 'SHA-256',
    encoding: 'hex',
    prefix: 'sha256=',
  });
}

export async function verifyShopifyWebhook(options: BasicWebhookOptions): Promise<boolean> {
  return verifyHmacSignature({
    payload: options.payload,
    signature: options.signature,
    secret: options.secret,
    algorithm: 'SHA-256',
    encoding: 'base64',
  });
}

export async function verifyLemonSqueezyWebhook(options: BasicWebhookOptions): Promise<boolean> {
  return verifyHmacSignature({
    payload: options.payload,
    signature: options.signature,
    secret: options.secret,
    algorithm: 'SHA-256',
    encoding: 'hex',
  });
}

export async function verifyStripeWebhook(options: StripeWebhookOptions): Promise<boolean> {
  const {
    payload,
    signature,
    secret,
    toleranceSeconds = 300,
    nowSeconds = Math.floor(Date.now() / 1000),
  } = options;

  if (!signature || typeof signature !== 'string') {
    return false;
  }

  let timestamp: number | null = null;
  const v1Signatures: string[] = [];

  for (const part of signature.split(',')) {
    const [rawKey, rawVal] = part.split('=');
    const key = rawKey?.trim();
    const val = rawVal?.trim();
    if (!key || !val) {
      continue;
    }
    if (key === 't') {
      const parsed = Number.parseInt(val, 10);
      if (!Number.isNaN(parsed)) {
        timestamp = parsed;
      }
    } else if (key === 'v1') {
      v1Signatures.push(val);
    }
  }

  if (timestamp === null || v1Signatures.length === 0) {
    return false;
  }

  if (toleranceSeconds > 0 && Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false;
  }

  const rawText = typeof payload === 'string' ? payload : new TextDecoder().decode(payload);
  const signedPayload = `${timestamp}.${rawText}`;
  const expectedBytes = await computeHmacBytes(secret, signedPayload, 'SHA-256');

  for (const v1 of v1Signatures) {
    const providedBytes = hexToBytes(v1);
    if (providedBytes !== null && timingSafeEqualBytes(expectedBytes, providedBytes)) {
      return true;
    }
  }

  return false;
}

export async function verifySlackWebhook(options: SlackWebhookOptions): Promise<boolean> {
  const {
    payload,
    signature,
    timestamp,
    secret,
    toleranceSeconds = 300,
    nowSeconds = Math.floor(Date.now() / 1000),
  } = options;

  if (!timestamp || !signature) {
    return false;
  }

  const tsNum = Number.parseInt(timestamp, 10);
  if (Number.isNaN(tsNum)) {
    return false;
  }

  if (toleranceSeconds > 0 && Math.abs(nowSeconds - tsNum) > toleranceSeconds) {
    return false;
  }

  const rawText = typeof payload === 'string' ? payload : new TextDecoder().decode(payload);
  const baseString = `v0:${tsNum}:${rawText}`;

  return verifyHmacSignature({
    payload: baseString,
    signature,
    secret,
    algorithm: 'SHA-256',
    encoding: 'hex',
    prefix: 'v0=',
  });
}
