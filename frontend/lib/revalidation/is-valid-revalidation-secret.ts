import { timingSafeEqual } from "node:crypto";

export const REVALIDATION_SECRET_HEADER = "x-revalidate-secret";

/**
 * Compares the secret sent by the backend with the one this site knows.
 * It takes the same time for every wrong guess, and says no when no secret is set at all.
 */
export function isValidRevalidationSecret(
  receivedSecret: string | null,
  expectedSecret: string | undefined,
): boolean {
  if (!expectedSecret || !receivedSecret) {
    return false;
  }
  const received = Buffer.from(receivedSecret);
  const expected = Buffer.from(expectedSecret);
  return received.length === expected.length && timingSafeEqual(received, expected);
}
