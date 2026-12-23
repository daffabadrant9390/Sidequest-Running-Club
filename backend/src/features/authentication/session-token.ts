import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_LIFETIME_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

function signText(textToSign: string, secret: string): string {
  return createHmac('sha256', secret).update(textToSign).digest('base64url');
}

/** Token format: <userId>.<expiresAtEpochMs>.<signature>. The signature uses AUTH_SECRET. */
export function createSessionToken(input: {
  userId: string;
  expiresAtEpochMs: number;
  secret: string;
}): string {
  const tokenPayload = `${input.userId}.${input.expiresAtEpochMs}`;
  return `${tokenPayload}.${signText(tokenPayload, input.secret)}`;
}

/** Returns the user id when the token is genuine and not expired, otherwise null. */
export function readSessionToken(input: {
  sessionToken: string;
  secret: string;
  nowEpochMs: number;
}): { userId: string } | null {
  const tokenParts = input.sessionToken.split('.');
  if (tokenParts.length !== 3) {
    return null;
  }

  const [userId, expiresAtText, providedSignature] = tokenParts as [string, string, string];
  const expectedSignature = signText(`${userId}.${expiresAtText}`, input.secret);

  const providedBytes = Buffer.from(providedSignature);
  const expectedBytes = Buffer.from(expectedSignature);
  const isSignatureValid =
    providedBytes.length === expectedBytes.length && timingSafeEqual(providedBytes, expectedBytes);
  if (!isSignatureValid) {
    return null;
  }

  const expiresAtEpochMs = Number(expiresAtText);
  if (!Number.isFinite(expiresAtEpochMs) || expiresAtEpochMs <= input.nowEpochMs) {
    return null;
  }

  return { userId };
}
