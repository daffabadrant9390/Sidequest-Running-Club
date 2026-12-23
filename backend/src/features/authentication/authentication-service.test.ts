import type { UserRow } from '../../database/schema.js';
import { createAuthenticationService } from './authentication-service.js';
import type { PasswordHasher } from './password-hasher.js';
import { createSessionToken } from './session-token.js';
import type { UserRepository } from './user-repository.js';

const authSecret = 'a-secret-that-is-at-least-thirty-two-characters';
const nowEpochMs = Date.UTC(2026, 11, 17);

const adminRow: UserRow = {
  id: '0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11',
  email: 'admin@example.test',
  displayName: 'Admin',
  passwordHash: 'stored-hash',
  phoneNumber: null,
  role: 'admin',
  mustChangePassword: false,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
};

function createServiceWithFakes(foundUser: UserRow | null) {
  const userRepository: UserRepository = {
    findUserByEmail: jest.fn().mockResolvedValue(foundUser),
    findUserById: jest.fn().mockResolvedValue(foundUser),
    createUser: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
    countAdmins: jest.fn(),
    listUsers: jest.fn(),
  };
  const passwordHasher: PasswordHasher = {
    hashPassword: jest.fn().mockResolvedValue('dummy-hash'),
    verifyPassword: jest
      .fn()
      .mockImplementation((_hash: string, plainPassword: string) =>
        Promise.resolve(plainPassword === 'right-password'),
      ),
  };
  const authenticationService = createAuthenticationService({
    userRepository,
    passwordHasher,
    authSecret,
    getCurrentEpochMs: () => nowEpochMs,
  });
  return { authenticationService, userRepository, passwordHasher };
}

describe('authentication service', () => {
  describe('logIn', () => {
    it('returns a session token and the user for the right password', async () => {
      const { authenticationService } = createServiceWithFakes(adminRow);

      const result = await authenticationService.logIn({
        email: 'admin@example.test',
        password: 'right-password',
      });

      expect(result.user).toEqual({
        id: adminRow.id,
        email: 'admin@example.test',
        displayName: 'Admin',
        phoneNumber: null,
        role: 'admin',
        mustChangePassword: false,
      });
      expect(result.user).not.toHaveProperty('passwordHash');
      await expect(
        authenticationService.findUserForSessionToken(result.sessionToken),
      ).resolves.toEqual(result.user);
    });

    it('rejects a wrong password', async () => {
      const { authenticationService } = createServiceWithFakes(adminRow);

      await expect(
        authenticationService.logIn({ email: 'admin@example.test', password: 'wrong-password' }),
      ).rejects.toMatchObject({ statusCode: 401, errorCode: 'INVALID_CREDENTIALS' });
    });

    it('rejects an unknown email with the same error and still checks a password hash', async () => {
      const { authenticationService, passwordHasher } = createServiceWithFakes(null);

      await expect(
        authenticationService.logIn({ email: 'nobody@example.test', password: 'right-password' }),
      ).rejects.toMatchObject({ statusCode: 401, errorCode: 'INVALID_CREDENTIALS' });
      expect(passwordHasher.verifyPassword).toHaveBeenCalledWith('dummy-hash', 'right-password');
    });

    it('creates the hash for unknown emails only once', async () => {
      const { authenticationService, passwordHasher } = createServiceWithFakes(null);

      await authenticationService
        .logIn({ email: 'a@example.test', password: 'x' })
        .catch(() => undefined);
      await authenticationService
        .logIn({ email: 'b@example.test', password: 'x' })
        .catch(() => undefined);

      expect(passwordHasher.hashPassword).toHaveBeenCalledTimes(1);
    });
  });

  describe('findUserForSessionToken', () => {
    it('returns null for a token that is not genuine', async () => {
      const { authenticationService } = createServiceWithFakes(adminRow);

      await expect(authenticationService.findUserForSessionToken('garbage')).resolves.toBeNull();
    });

    it('returns null when the user no longer exists', async () => {
      const { authenticationService } = createServiceWithFakes(null);
      const sessionToken = createSessionToken({
        userId: adminRow.id,
        expiresAtEpochMs: nowEpochMs + 1000,
        secret: authSecret,
      });

      await expect(authenticationService.findUserForSessionToken(sessionToken)).resolves.toBeNull();
    });

    it('returns null for an expired token', async () => {
      const { authenticationService } = createServiceWithFakes(adminRow);
      const sessionToken = createSessionToken({
        userId: adminRow.id,
        expiresAtEpochMs: nowEpochMs - 1,
        secret: authSecret,
      });

      await expect(authenticationService.findUserForSessionToken(sessionToken)).resolves.toBeNull();
    });
  });

  describe('changeOwnPassword', () => {
    it('refuses when the person no longer exists', async () => {
      const { authenticationService } = createServiceWithFakes(null);

      await expect(
        authenticationService.changeOwnPassword({
          userId: adminRow.id,
          currentPassword: 'right-password',
          newPassword: 'a-brand-new-password',
        }),
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('stores the new hash and clears the temporary-password flag', async () => {
      const { authenticationService, userRepository } = createServiceWithFakes(adminRow);
      (userRepository.updateUser as jest.Mock).mockResolvedValue({
        ...adminRow,
        mustChangePassword: false,
      });

      const updatedUser = await authenticationService.changeOwnPassword({
        userId: adminRow.id,
        currentPassword: 'right-password',
        newPassword: 'a-brand-new-password',
      });

      expect(userRepository.updateUser).toHaveBeenCalledWith(adminRow.id, {
        passwordHash: 'dummy-hash',
        mustChangePassword: false,
      });
      expect(updatedUser.mustChangePassword).toBe(false);
    });
  });
});
