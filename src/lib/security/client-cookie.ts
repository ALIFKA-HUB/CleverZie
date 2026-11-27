import crypto from 'node:crypto';

export const CZ_CID_COOKIE_NAME = 'cz_cid';

function computeHmac(deviceId: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(deviceId).digest('hex');
}

/**
 * Signs a device identifier with HMAC-SHA256 for storage in the cz_cid cookie.
 */
export function signDeviceId(deviceId: string, secret: string): string {
  if (!deviceId || !secret) {
    throw new Error('Both deviceId and secret are required to sign cookie.');
  }
  const signature = computeHmac(deviceId, secret);
  return `${deviceId}.${signature}`;
}

/**
 * Validates a signed cz_cid cookie value in constant time and returns the
 * original device ID when valid, or null when missing/tampered.
 */
export function verifySignedDeviceId(
  cookieValue: string | undefined,
  secret: string
): string | null {
  if (!cookieValue || !secret) {
    return null;
  }

  const separatorIndex = cookieValue.lastIndexOf('.');
  if (separatorIndex <= 0 || separatorIndex === cookieValue.length - 1) {
    return null;
  }

  const deviceId = cookieValue.slice(0, separatorIndex);
  const providedSig = cookieValue.slice(separatorIndex + 1);
  const expectedSig = computeHmac(deviceId, secret);

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf) ? deviceId : null;
}
