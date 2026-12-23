import { parseEnvironment } from './environment.js';

const validEnvironment = {
  APP_URL: 'https://app.example.test',
  DATABASE_URL: 'postgres://user:secret@host/database',
  AUTH_SECRET: 'a-secret-that-is-at-least-thirty-two-characters',
  R2_ACCOUNT_ID: 'account-id',
  R2_ACCESS_KEY_ID: 'access-key-id',
  R2_SECRET_ACCESS_KEY: 'secret-access-key',
  R2_BUCKET_PUBLIC: 'public-bucket',
  R2_BUCKET_ORIGINALS: 'originals-bucket',
  R2_PUBLIC_URL: 'https://media.example.test',
};

describe('parseEnvironment', () => {
  it('reads a complete environment and applies defaults', () => {
    const environment = parseEnvironment(validEnvironment);

    expect(environment.NODE_ENV).toBe('development');
    expect(environment.PORT).toBe(4000);
    expect(environment.APP_URL).toBe('https://app.example.test');
    expect(environment.SESSION_COOKIE_DOMAIN).toBeUndefined();
  });

  it('reads PORT as a number and trims the cookie domain', () => {
    const environment = parseEnvironment({
      ...validEnvironment,
      PORT: '8080',
      SESSION_COOKIE_DOMAIN: '  .example.test ',
    });

    expect(environment.PORT).toBe(8080);
    expect(environment.SESSION_COOKIE_DOMAIN).toBe('.example.test');
  });

  it('treats an empty cookie domain as not set', () => {
    const environment = parseEnvironment({ ...validEnvironment, SESSION_COOKIE_DOMAIN: '   ' });

    expect(environment.SESSION_COOKIE_DOMAIN).toBeUndefined();
  });

  it('reads the revalidation secret as optional and treats an empty one as not set', () => {
    const secret = 'another-secret-that-is-at-least-thirty-two-chars';

    expect(
      parseEnvironment({ ...validEnvironment, REVALIDATE_SECRET: secret }).REVALIDATE_SECRET,
    ).toBe(secret);
    expect(
      parseEnvironment({ ...validEnvironment, REVALIDATE_SECRET: '' }).REVALIDATE_SECRET,
    ).toBeUndefined();
    expect(() => parseEnvironment({ ...validEnvironment, REVALIDATE_SECRET: 'short' })).toThrow(
      /REVALIDATE_SECRET/,
    );
  });

  it('lists the wrong variables by name and never prints their values', () => {
    const brokenEnvironment = {
      ...validEnvironment,
      AUTH_SECRET: 'too-short-secret',
      DATABASE_URL: undefined,
    };

    expect(() => parseEnvironment(brokenEnvironment)).toThrow(/AUTH_SECRET/);
    expect(() => parseEnvironment(brokenEnvironment)).toThrow(/DATABASE_URL/);
    expect(() => parseEnvironment(brokenEnvironment)).not.toThrow(/too-short-secret/);
  });
});
