const encoder = new TextEncoder();

export type HashAlgorithm = 'SHA-256' | 'SHA-512';
export type SignatureEncoding = 'hex' | 'base64';

export function toBytes(input: string | Uint8Array): Uint8Array {
  return typeof input === 'string' ? encoder.encode(input) : input;
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

export function hexToBytes(hex: string): Uint8Array | null {
  const clean = hex.trim().toLowerCase();
  if (clean.length === 0 || clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) {
    return null;
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function base64ToBytes(b64: string): Uint8Array | null {
  try {
    const binary = atob(b64.trim());
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

async function getSubtle(): Promise<SubtleCrypto> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle !== undefined) {
    return globalThis.crypto.subtle;
  }

  const nodeCrypto = await import('node:crypto');
  return nodeCrypto.webcrypto.subtle as unknown as SubtleCrypto;
}

export async function computeHmacBytes(
  secret: string | Uint8Array,
  payload: string | Uint8Array,
  algorithm: HashAlgorithm = 'SHA-256',
): Promise<Uint8Array> {
  const subtle = await getSubtle();
  const keyBytes = toBytes(secret);
  const dataBytes = toBytes(payload);
  const key = await subtle.importKey(
    'raw',
    keyBytes.buffer.slice(keyBytes.byteOffset, keyBytes.byteOffset + keyBytes.byteLength) as ArrayBuffer,
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  );
  const mac = await subtle.sign(
    'HMAC',
    key,
    dataBytes.buffer.slice(dataBytes.byteOffset, dataBytes.byteOffset + dataBytes.byteLength) as ArrayBuffer,
  );
  return new Uint8Array(mac);
}

export interface VerifyHmacOptions {
  payload: string | Uint8Array;
  signature: string | null | undefined;
  secret: string | Uint8Array;
  algorithm?: HashAlgorithm;
  encoding?: SignatureEncoding;
  prefix?: string;
}

export async function verifyHmacSignature(options: VerifyHmacOptions): Promise<boolean> {
  const {
    payload,
    signature,
    secret,
    algorithm = 'SHA-256',
    encoding = 'hex',
    prefix = '',
  } = options;

  if (!signature || typeof signature !== 'string') {
    return false;
  }

  let provided = signature.trim();
  if (prefix !== '') {
    if (!provided.startsWith(prefix)) {
      return false;
    }
    provided = provided.slice(prefix.length);
  }

  const providedBytes = encoding === 'hex' ? hexToBytes(provided) : base64ToBytes(provided);
  if (providedBytes === null) {
    return false;
  }

  const expectedBytes = await computeHmacBytes(secret, payload, algorithm);
  return timingSafeEqualBytes(expectedBytes, providedBytes);
}
