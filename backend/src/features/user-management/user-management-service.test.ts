import type { UserRow } from '../../database/schema.js';
import type { AuthenticatedUser } from '../authentication/authentication-types.js';
import type { PasswordHasher } from '../authentication/password-hasher.js';
import type { UserRepository } from '../authentication/user-repository.js';
import { createUserManagementService } from './user-management-service.js';

const lastAdminRow: UserRow = {
  id: '0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11',
  email: 'admin@example.test',
  displayName: 'Admin',
  passwordHash: 'hash',
  phoneNumber: null,
  role: 'admin',
  mustChangePassword: false,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
};
const otherUser: AuthenticatedUser = {
  id: '5d1d0e7f-9c11-4f6e-9a0b-0b1f2e5c6a38',
  email: 'other@example.test',
  displayName: 'Other',
  phoneNumber: null,
  role: 'admin',
  mustChangePassword: false,
};

function createServiceWithOneAdmin() {
  const userRepository: UserRepository = {
    findUserByEmail: jest.fn(),
    findUserById: jest.fn().mockResolvedValue(lastAdminRow),
    createUser: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
    countAdmins: jest.fn().mockResolvedValue(1),
    listUsers: jest.fn(),
  };
  const passwordHasher: PasswordHasher = { hashPassword: jest.fn(), verifyPassword: jest.fn() };
  return {
    userRepository,
    service: createUserManagementService({ userRepository, passwordHasher }),
  };
}

describe('last admin protection', () => {
  it('refuses to remove the last admin', async () => {
    const { service, userRepository } = createServiceWithOneAdmin();

    await expect(service.deleteUser(lastAdminRow.id, otherUser)).rejects.toMatchObject({
      errorCode: 'LAST_ADMIN',
    });
    expect(userRepository.deleteUser).not.toHaveBeenCalled();
  });

  it('refuses to demote the last admin', async () => {
    const { service, userRepository } = createServiceWithOneAdmin();

    await expect(
      service.updateUser(lastAdminRow.id, { role: 'member' }, otherUser),
    ).rejects.toMatchObject({ errorCode: 'LAST_ADMIN' });
    expect(userRepository.updateUser).not.toHaveBeenCalled();
  });
});
