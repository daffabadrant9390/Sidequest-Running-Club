import { argon2PasswordHasher } from './password-hasher.js';

describe('argon2PasswordHasher', () => {
  it('accepts the right password and rejects a wrong one', async () => {
    const passwordHash = await argon2PasswordHasher.hashPassword('a-long-password-123');

    expect(passwordHash).not.toContain('a-long-password-123');
    expect(await argon2PasswordHasher.verifyPassword(passwordHash, 'a-long-password-123')).toBe(
      true,
    );
    expect(await argon2PasswordHasher.verifyPassword(passwordHash, 'another-password')).toBe(false);
  });

  it('treats a broken hash as a wrong password', async () => {
    expect(await argon2PasswordHasher.verifyPassword('not-a-real-hash', 'whatever')).toBe(false);
  });
});
