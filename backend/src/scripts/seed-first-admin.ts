// Creates the first admin account from ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD.
// Run it once from the backend folder: pnpm seed:first-admin
// It never overwrites an account that already exists.
import { z } from 'zod';

import { createDatabaseConnection } from '../database/create-database-connection.js';
import { argon2PasswordHasher } from '../features/authentication/password-hasher.js';
import { createUserRepository } from '../features/authentication/user-repository.js';

const seedEnvironmentSchema = z.object({
  DATABASE_URL: z.string().min(1),
  ADMIN_SEED_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  ADMIN_SEED_PASSWORD: z.string().min(12, 'must be at least 12 characters'),
});

const parsedSeedEnvironment = seedEnvironmentSchema.safeParse(process.env);
if (!parsedSeedEnvironment.success) {
  const problemDescriptions = parsedSeedEnvironment.error.issues.map(
    (issue) => `${issue.path.join('.')}: ${issue.message}`,
  );
  process.stderr.write(`Cannot seed the admin. ${problemDescriptions.join('; ')}\n`);
  process.exit(1);
}

const { DATABASE_URL, ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD } = parsedSeedEnvironment.data;
const userRepository = createUserRepository(createDatabaseConnection(DATABASE_URL));

const existingUser = await userRepository.findUserByEmail(ADMIN_SEED_EMAIL);
if (existingUser) {
  process.stdout.write(`An account for ${ADMIN_SEED_EMAIL} already exists. Nothing changed.\n`);
} else {
  await userRepository.createUser({
    email: ADMIN_SEED_EMAIL,
    displayName: 'Admin',
    passwordHash: await argon2PasswordHasher.hashPassword(ADMIN_SEED_PASSWORD),
    role: 'admin',
    mustChangePassword: true,
  });
  process.stdout.write(`Created the admin account for ${ADMIN_SEED_EMAIL}.\n`);
}

process.exit(0);
