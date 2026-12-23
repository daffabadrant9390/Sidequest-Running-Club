import { hash, verify } from '@node-rs/argon2';

export interface PasswordHasher {
  hashPassword(plainPassword: string): Promise<string>;
  verifyPassword(passwordHash: string, plainPassword: string): Promise<boolean>;
}

/** Argon2id with the library defaults. */
export const argon2PasswordHasher: PasswordHasher = {
  hashPassword: (plainPassword) => hash(plainPassword),
  async verifyPassword(passwordHash, plainPassword) {
    try {
      return await verify(passwordHash, plainPassword);
    } catch {
      // A broken or foreign hash string means the password cannot match.
      return false;
    }
  },
};
