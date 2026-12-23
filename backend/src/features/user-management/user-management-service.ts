import type { UserRow } from '../../database/schema.js';
import {
  ConflictError,
  PermissionDeniedError,
  ResourceNotFoundError,
} from '../../errors/application-error.js';
import type { AuthenticatedUser } from '../authentication/authentication-types.js';
import type { PasswordHasher } from '../authentication/password-hasher.js';
import type { UserChanges, UserRepository } from '../authentication/user-repository.js';
import type { CreateUserRequest, UpdateUserRequest } from './user-management-schemas.js';

/** One person as the User management screen shows them. Never includes the password hash. */
export interface UserResponse {
  id: string;
  displayName: string;
  email: string;
  phoneNumber: string | null;
  role: UserRow['role'];
  mustChangePassword: boolean;
  createdAt: string;
}

export interface UserManagementService {
  listUsers(filter: {
    search?: string | undefined;
    role?: UserRow['role'] | undefined;
    page: number;
    pageSize: number;
  }): Promise<{ users: UserResponse[]; page: number; pageSize: number; totalCount: number }>;
  createUser(input: CreateUserRequest): Promise<UserResponse>;
  updateUser(
    userId: string,
    input: UpdateUserRequest,
    actingUser: AuthenticatedUser,
  ): Promise<UserResponse>;
  resetPassword(userId: string, temporaryPassword: string): Promise<UserResponse>;
  deleteUser(userId: string, actingUser: AuthenticatedUser): Promise<void>;
}

function toUserResponse(userRow: UserRow): UserResponse {
  return {
    id: userRow.id,
    displayName: userRow.displayName,
    email: userRow.email,
    phoneNumber: userRow.phoneNumber,
    role: userRow.role,
    mustChangePassword: userRow.mustChangePassword,
    createdAt: userRow.createdAt.toISOString(),
  };
}

export function createUserManagementService(dependencies: {
  userRepository: UserRepository;
  passwordHasher: PasswordHasher;
}): UserManagementService {
  const { userRepository, passwordHasher } = dependencies;

  const findUserOrThrow = async (userId: string): Promise<UserRow> => {
    const foundUser = await userRepository.findUserById(userId);
    if (!foundUser) {
      throw new ResourceNotFoundError('USER_NOT_FOUND', 'This person does not exist.');
    }
    return foundUser;
  };

  const assertEmailIsFree = async (email: string, ownUserId: string | undefined): Promise<void> => {
    const userWithEmail = await userRepository.findUserByEmail(email);
    if (userWithEmail && userWithEmail.id !== ownUserId) {
      throw new ConflictError('EMAIL_ALREADY_USED', 'Someone already uses this email.');
    }
  };

  const assertAnotherAdminRemains = async (userRow: UserRow): Promise<void> => {
    if (userRow.role === 'admin' && (await userRepository.countAdmins()) <= 1) {
      throw new ConflictError(
        'LAST_ADMIN',
        'This is the last admin. Make someone else an admin first.',
      );
    }
  };

  return {
    async listUsers({ search, role, page, pageSize }) {
      const { users, totalCount } = await userRepository.listUsers({
        search,
        role,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      return { users: users.map(toUserResponse), page, pageSize, totalCount };
    },

    async createUser(input) {
      await assertEmailIsFree(input.email, undefined);

      const createdUser = await userRepository.createUser({
        email: input.email,
        displayName: input.displayName,
        phoneNumber: input.phoneNumber ?? null,
        role: input.role,
        passwordHash: await passwordHasher.hashPassword(input.temporaryPassword),
        mustChangePassword: true,
      });
      return toUserResponse(createdUser);
    },

    async updateUser(userId, input, actingUser) {
      const existingUser = await findUserOrThrow(userId);

      if (input.email !== undefined && input.email !== existingUser.email) {
        await assertEmailIsFree(input.email, userId);
      }

      if (input.role !== undefined && input.role !== existingUser.role) {
        if (existingUser.role === 'admin') {
          if (existingUser.id === actingUser.id) {
            throw new PermissionDeniedError('You cannot remove your own admin role.');
          }
          await assertAnotherAdminRemains(existingUser);
        }
      }

      const changes: UserChanges = Object.fromEntries(
        Object.entries(input).filter(([, changedValue]) => changedValue !== undefined),
      );
      return toUserResponse(await userRepository.updateUser(userId, changes));
    },

    async resetPassword(userId, temporaryPassword) {
      await findUserOrThrow(userId);
      const updatedUser = await userRepository.updateUser(userId, {
        passwordHash: await passwordHasher.hashPassword(temporaryPassword),
        mustChangePassword: true,
      });
      return toUserResponse(updatedUser);
    },

    async deleteUser(userId, actingUser) {
      const existingUser = await findUserOrThrow(userId);
      if (existingUser.id === actingUser.id) {
        throw new PermissionDeniedError('You cannot remove your own account.');
      }
      await assertAnotherAdminRemains(existingUser);
      await userRepository.deleteUser(userId);
    },
  };
}
