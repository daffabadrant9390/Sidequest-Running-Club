import { buildClearedSessionCookieOptions, buildSessionCookieOptions } from './session-cookie.js';
import { SESSION_LIFETIME_IN_MILLISECONDS } from './session-token.js';

describe('session cookie options', () => {
  it('is httpOnly and only secure in production', () => {
    expect(
      buildSessionCookieOptions({ isProduction: true, cookieDomain: undefined }),
    ).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: SESSION_LIFETIME_IN_MILLISECONDS,
    });
    expect(buildSessionCookieOptions({ isProduction: false, cookieDomain: undefined }).secure).toBe(
      false,
    );
  });

  it('includes the domain only when one is configured', () => {
    expect(
      buildSessionCookieOptions({ isProduction: true, cookieDomain: '.example.test' }).domain,
    ).toBe('.example.test');
    expect(
      buildSessionCookieOptions({ isProduction: true, cookieDomain: undefined }),
    ).not.toHaveProperty('domain');
  });

  it('uses the same options to clear the cookie, without a max age', () => {
    const clearedOptions = buildClearedSessionCookieOptions({
      isProduction: true,
      cookieDomain: '.example.test',
    });

    expect(clearedOptions).toMatchObject({ httpOnly: true, secure: true, domain: '.example.test' });
    expect(clearedOptions).not.toHaveProperty('maxAge');
  });
});
