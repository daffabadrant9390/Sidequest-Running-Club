import { and, asc, count, eq, ilike, or } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { users, type UserRow } from '../../database/schema.js';
import type { UserRole } from './authentication-types.js';

export interface NewUser {
  email: string;
  displayName: string;
  passwordHash: string;
  role: UserRole;
  phoneNumber?: string | null | undefined;
  mustChangePassword?: boolean | undefined;
}

export interface UserChanges {
  email?: string;
  displayName?: string;
  phoneNumber?: string | null;
  role?: UserRole;
  passwordHash?: string;
  mustChangePassword?: boolean;
}

export interface UserRepository {
  findUserByEmail(email: string): Promise<UserRow | null>;
  findUserById(userId: string): Promise<UserRow | null>;
  createUser(newUser: NewUser): Promise<UserRow>;
  updateUser(userId: string, changes: UserChanges): Promise<UserRow>;
  deleteUser(userId: string): Promise<void>;
  countAdmins(): Promise<number>;
  listUsers(filter: {
    search: string | undefined;
    role: UserRole | undefined;
    limit: number;
    offset: number;
  }): Promise<{ users: UserRow[]; totalCount: number }>;
}

function escapeLikePattern(searchText: string): string {
  return searchText.replace(/[\\%_]/g, (specialCharacter) => `\\${specialCharacter}`);
}

export function createUserRepository(database: DatabaseConnection): UserRepository {
  return {
    async findUserByEmail(email) {
      const [foundUser] = await database.select().from(users).where(eq(users.email, email));
      return foundUser ?? null;
    },

    async findUserById(userId) {
      const [foundUser] = await database.select().from(users).where(eq(users.id, userId));
      return foundUser ?? null;
    },

    async createUser(newUser) {
      const [createdUser] = await database
        .insert(users)
        .values({
          email: newUser.email,
          displayName: newUser.displayName,
          passwordHash: newUser.passwordHash,
          role: newUser.role,
          phoneNumber: newUser.phoneNumber ?? null,
          mustChangePassword: newUser.mustChangePassword ?? false,
        })
        .returning();
      if (!createdUser) {
        throw new Error('Inserting a user returned no row.');
      }
      return createdUser;
    },

    async updateUser(userId, changes) {
      const [updatedUser] = await database
        .update(users)
        .set(changes)
        .where(eq(users.id, userId))
        .returning();
      if (!updatedUser) {
        throw new Error(`User ${userId} does not exist.`);
      }
      return updatedUser;
    },

    async deleteUser(userId) {
      await database.delete(users).where(eq(users.id, userId));
    },

    async countAdmins() {
      const [countRow] = await database
        .select({ adminCount: count() })
        .from(users)
        .where(eq(users.role, 'admin'));
      return countRow?.adminCount ?? 0;
    },

    async listUsers({ search, role, limit, offset }) {
      const searchPattern = search ? `%${escapeLikePattern(search)}%` : undefined;
      const filterCondition = and(
        role ? eq(users.role, role) : undefined,
        searchPattern
          ? or(ilike(users.displayName, searchPattern), ilike(users.email, searchPattern))
          : undefined,
      );

      const [pageRows, [countRow]] = await Promise.all([
        database
          .select()
          .from(users)
          .where(filterCondition)
          .orderBy(asc(users.displayName), asc(users.id))
          .limit(limit)
          .offset(offset),
        database.select({ totalCount: count() }).from(users).where(filterCondition),
      ]);
      return { users: pageRows, totalCount: countRow?.totalCount ?? 0 };
    },
  };
}
