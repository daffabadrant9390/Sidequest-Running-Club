import { createInMemoryTestDatabase } from '../../database/create-in-memory-test-database.js';
import { createUserRepository, type UserRepository } from './user-repository.js';

describe('user repository', () => {
  let userRepository: UserRepository;

  beforeAll(async () => {
    userRepository = createUserRepository(await createInMemoryTestDatabase());
  });

  it('creates a user and finds them by email and by id', async () => {
    const createdUser = await userRepository.createUser({
      email: 'runner@example.test',
      displayName: 'Runner',
      passwordHash: 'hash',
      role: 'member',
    });

    expect(createdUser.id).toEqual(expect.any(String));
    expect(createdUser.role).toBe('member');
    await expect(userRepository.findUserByEmail('runner@example.test')).resolves.toMatchObject({
      id: createdUser.id,
    });
    await expect(userRepository.findUserById(createdUser.id)).resolves.toMatchObject({
      email: 'runner@example.test',
    });
  });

  it('returns null when nobody matches', async () => {
    await expect(userRepository.findUserByEmail('nobody@example.test')).resolves.toBeNull();
    await expect(
      userRepository.findUserById('00000000-0000-4000-8000-000000000000'),
    ).resolves.toBeNull();
  });

  it('does not allow two users with the same email', async () => {
    const newUser = {
      email: 'twice@example.test',
      displayName: 'Twice',
      passwordHash: 'hash',
      role: 'member' as const,
    };
    await userRepository.createUser(newUser);

    await expect(userRepository.createUser(newUser)).rejects.toThrow();
  });
});
