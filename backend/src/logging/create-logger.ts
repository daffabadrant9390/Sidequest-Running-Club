import { pino, type DestinationStream, type Logger } from 'pino';

/** Passwords, cookies and keys must never reach the logs. */
const REDACTED_LOG_FIELDS = [
  'req.headers.cookie',
  'req.headers.authorization',
  'password',
  '*.password',
  'passwordHash',
  '*.passwordHash',
];

/** `destination` is only for tests that want to read what was logged. */
export function createLogger(logLevel: string, destination?: DestinationStream): Logger {
  return pino(
    { level: logLevel, redact: { paths: REDACTED_LOG_FIELDS, censor: '[hidden]' } },
    destination,
  );
}
