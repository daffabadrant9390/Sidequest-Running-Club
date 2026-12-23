import { createSessionToken, readSessionToken } from './session-token.js';

const secret = 'a-secret-that-is-at-least-thirty-two-characters';
const nowEpochMs = Date.UTC(2026, 11, 17);
const userId = '0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11';

describe('session token', () => {
  it('can be read back before it expires', () => {
    const sessionToken = createSessionToken({
      userId,
      expiresAtEpochMs: nowEpochMs + 1000,
      secret,
    });

    expect(readSessionToken({ sessionToken, secret, nowEpochMs })).toEqual({ userId });
  });

  it('is rejected after it expires', () => {
    const sessionToken = createSessionToken({ userId, expiresAtEpochMs: nowEpochMs, secret });

    expect(readSessionToken({ sessionToken, secret, nowEpochMs })).toBeNull();
  });

  it('is rejected when signed with another secret', () => {
    const sessionToken = createSessionToken({
      userId,
      expiresAtEpochMs: nowEpochMs + 1000,
      secret: 'another-secret-that-is-also-thirty-two-characters',
    });

    expect(readSessionToken({ sessionToken, secret, nowEpochMs })).toBeNull();
  });

  it('is rejected when the user id is changed', () => {
    const sessionToken = createSessionToken({
      userId,
      expiresAtEpochMs: nowEpochMs + 1000,
      secret,
    });
    const tamperedToken = sessionToken.replace(userId, 'a-different-user-id');

    expect(readSessionToken({ sessionToken: tamperedToken, secret, nowEpochMs })).toBeNull();
  });

  it('is rejected when the signature has the wrong length', () => {
    expect(
      readSessionToken({
        sessionToken: `${userId}.${nowEpochMs + 1000}.short`,
        secret,
        nowEpochMs,
      }),
    ).toBeNull();
  });

  it('is rejected when it does not have three parts', () => {
    expect(readSessionToken({ sessionToken: 'not-a-token', secret, nowEpochMs })).toBeNull();
  });

  it('is rejected when the expiry is not a number', () => {
    const sessionToken = createSessionToken({
      userId,
      expiresAtEpochMs: Number.NaN,
      secret,
    });

    expect(readSessionToken({ sessionToken, secret, nowEpochMs })).toBeNull();
  });
});
