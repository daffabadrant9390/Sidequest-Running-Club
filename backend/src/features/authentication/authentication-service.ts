import { ApplicationError, AuthenticationRequiredError } from '../../errors/application-error.js';
import type { UserRow } from '../../database/schema.js';
import type { AuthenticatedUser } from './authentication-types.js';
import type { PasswordHasher } from './password-hasher.js';
import {
  SESSION_LIFETIME_IN_MILLISECONDS,
  createSessionToken,
  readSessionToken,
} from './session-token.js';
import type { UserRepository } from './user-repository.js';

export interface AuthenticationService {
  logIn(credentials: { email: string; password: string }): Promise<{
    sessionToken: string;
    user: AuthenticatedUser;
  }>;
  findUserForSessionToken(sessionToken: string): Promise<AuthenticatedUser | null>;
  changeOwnPassword(input: {
    userId: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<AuthenticatedUser>;
}

export function toAuthenticatedUser(userRow: UserRow): AuthenticatedUser {
  return {
    id: userRow.id,
    email: userRow.email,
    displayName: userRow.displayName,
    phoneNumber: userRow.phoneNumber,
    role: userRow.role,
    mustChangePassword: userRow.mustChangePassword,
  };
}

export function createAuthenticationService(dependencies: {
  userRepository: UserRepository;
  passwordHasher: PasswordHasher;
  authSecret: string;
  getCurrentEpochMs: () => number;
}): AuthenticationService {
  const { userRepository, passwordHasher, authSecret, getCurrentEpochMs } = dependencies;

  // Used when the email is unknown, so the response takes about as long as a wrong password.
  let hashForUnknownEmailCheck: Promise<string> | undefined;
  const getHashForUnknownEmailCheck = (): Promise<string> => {
    hashForUnknownEmailCheck ??= passwordHasher.hashPassword('password-that-nobody-uses');
    return hashForUnknownEmailCheck;
  };

  return {
    async logIn({ email, password }) {
      const foundUser = await userRepository.findUserByEmail(email);

      const passwordHashToCheck = foundUser?.passwordHash ?? (await getHashForUnknownEmailCheck());
      const isPasswordCorrect = await passwordHasher.verifyPassword(passwordHashToCheck, password);

      if (!foundUser || !isPasswordCorrect) {
        // One message for both cases, so nobody can learn which emails have an account.
        throw new ApplicationError(401, 'INVALID_CREDENTIALS', 'Email or password is wrong.');
      }

      const sessionToken = createSessionToken({
        userId: foundUser.id,
        expiresAtEpochMs: getCurrentEpochMs() + SESSION_LIFETIME_IN_MILLISECONDS,
        secret: authSecret,
      });
      return { sessionToken, user: toAuthenticatedUser(foundUser) };
    },

    async changeOwnPassword({ userId, currentPassword, newPassword }) {
      const foundUser = await userRepository.findUserById(userId);
      if (!foundUser) {
        throw new AuthenticationRequiredError();
      }

      const isCurrentPasswordCorrect = await passwordHasher.verifyPassword(
        foundUser.passwordHash,
        currentPassword,
      );
      if (!isCurrentPasswordCorrect) {
        throw new ApplicationError(
          422,
          'CURRENT_PASSWORD_WRONG',
          'The current password is not correct.',
        );
      }
      if (newPassword === currentPassword) {
        throw new ApplicationError(
          422,
          'NEW_PASSWORD_UNCHANGED',
          'Choose a password that is different from the current one.',
        );
      }

      const updatedUser = await userRepository.updateUser(userId, {
        passwordHash: await passwordHasher.hashPassword(newPassword),
        mustChangePassword: false,
      });
      return toAuthenticatedUser(updatedUser);
    },

    async findUserForSessionToken(sessionToken) {
      const readResult = readSessionToken({
        sessionToken,
        secret: authSecret,
        nowEpochMs: getCurrentEpochMs(),
      });
      if (!readResult) {
        return null;
      }

      // Looked up on every request, so a removed or demoted user loses access immediately.
      const foundUser = await userRepository.findUserById(readResult.userId);
      return foundUser ? toAuthenticatedUser(foundUser) : null;
    },
  };
}
