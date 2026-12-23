import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

export const REVALIDATION_SECRET_HEADER = 'x-revalidate-secret';
const REVALIDATION_PATH = '/revalidate-public-content';
const METHODS_THAT_DO_NOT_CHANGE_DATA = new Set(['GET', 'HEAD', 'OPTIONS']);

export type PublicContentRevalidator = () => Promise<void>;

interface RevalidatorOptions {
  /** Address of the frontend, the same value as APP_URL. */
  frontendUrl: string;
  /** Shared secret that the frontend checks. When missing, nothing is sent. */
  secret: string | undefined;
  logger: Logger;
  fetchImplementation?: typeof fetch;
  timeoutInMilliseconds?: number;
}

/**
 * Tells the frontend that the public content changed, so it drops its cached pages and the next
 * visitor sees the new content at once. A failure is logged and never reaches the admin: the
 * frontend still refreshes by itself after a couple of minutes.
 */
export function createPublicContentRevalidator({
  frontendUrl,
  secret,
  logger,
  fetchImplementation = fetch,
  timeoutInMilliseconds = 4000,
}: RevalidatorOptions): PublicContentRevalidator {
  const revalidationUrl = new URL(REVALIDATION_PATH, frontendUrl).toString();

  return async () => {
    if (secret === undefined) {
      return;
    }
    try {
      const response = await fetchImplementation(revalidationUrl, {
        method: 'POST',
        headers: { [REVALIDATION_SECRET_HEADER]: secret },
        signal: AbortSignal.timeout(timeoutInMilliseconds),
      });
      if (!response.ok) {
        logger.warn({ statusCode: response.status }, 'The frontend refused to refresh its pages');
      }
    } catch (error) {
      logger.warn({ error }, 'The frontend could not be reached to refresh its pages');
    }
  };
}

/**
 * After a request that changed data succeeds, asks the frontend to refresh before the answer is
 * sent. Waiting matters on Vercel, where the function may be paused once the answer is out.
 */
export function createRevalidateAfterChange(revalidate: PublicContentRevalidator): RequestHandler {
  return (request, response, next) => {
    if (METHODS_THAT_DO_NOT_CHANGE_DATA.has(request.method)) {
      next();
      return;
    }
    const sendAnswer = response.end.bind(response) as (...endArguments: unknown[]) => unknown;
    response.end = ((...endArguments: unknown[]) => {
      if (response.statusCode >= 400) {
        return sendAnswer(...endArguments);
      }
      void revalidate().then(() => sendAnswer(...endArguments));
      return response;
    }) as typeof response.end;
    next();
  };
}
