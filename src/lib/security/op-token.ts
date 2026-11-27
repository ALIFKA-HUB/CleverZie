import crypto from 'node:crypto';

function resolveSalt(salt?: string): string {
  const effective = salt ?? process.env.OP_TOKEN_SALT;
  if (!effective) {
    throw new Error('OP_TOKEN_SALT is not configured.');
  }
  return effective;
}

function hashOpToken(rawToken: string, salt: string): string {
  return crypto
    .createHash('sha256')
    .update(`${rawToken}${salt}`)
    .digest('hex');
}

/**
 * Generates a 32-byte random OP token and its salted SHA-256 hash.
 */
export function generateOpToken(salt?: string): {
  rawToken: string;
  tokenHash: string;
} {
  const resolvedSalt = resolveSalt(salt);
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashOpToken(rawToken, resolvedSalt);
  return { rawToken, tokenHash };
}

/**
 * Verifies a client-supplied OP token against the stored salted SHA-256 hash
 * using constant-time comparison.
 */
export function verifyOpToken(
  rawToken: string,
  storedHash: string,
  salt?: string
): boolean {
  if (!rawToken || !storedHash) {
    return false;
  }

  const resolvedSalt = resolveSalt(salt);
  const expectedHash = hashOpToken(rawToken, resolvedSalt);
  const expectedBuf = Buffer.from(expectedHash, 'utf8');
  const storedBuf = Buffer.from(storedHash, 'utf8');

  if (expectedBuf.length !== storedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, storedBuf);
}
