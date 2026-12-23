import { Writable } from 'node:stream';

import { createLogger } from './create-logger.js';

function createCapturingStream(loggedLines: string[]): Writable {
  return new Writable({
    write(chunk: Buffer, _encoding, done) {
      loggedLines.push(chunk.toString());
      done();
    },
  });
}

describe('createLogger', () => {
  it('uses the given log level', () => {
    expect(createLogger('warn').level).toBe('warn');
  });

  it('keeps passwords and cookies out of the log output', () => {
    const loggedLines: string[] = [];
    const logger = createLogger('info', createCapturingStream(loggedLines));

    logger.info(
      {
        password: 'hunter2',
        user: { passwordHash: 'argon2-hash-value' },
        req: { headers: { cookie: 'session=abc', authorization: 'Bearer token-value' } },
      },
      'a request',
    );

    const loggedText = loggedLines.join('');
    expect(loggedText).toContain('a request');
    expect(loggedText).toContain('[hidden]');
    for (const secretText of ['hunter2', 'argon2-hash-value', 'session=abc', 'token-value']) {
      expect(loggedText).not.toContain(secretText);
    }
  });
});
