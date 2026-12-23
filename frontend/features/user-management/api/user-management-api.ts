import { requestJson, requestNoContent } from "@/lib/api/request-json";

import {
  managedUserListResponseSchema,
  managedUserResponseSchema,
  type ManagedUser,
  type ManagedUserList,
  type UserRole,
} from "./user-management-schemas";

export const USERS_PAGE_SIZE = 20;

export interface UserListFilter {
  search: string;
  role: UserRole | "all";
  page: number;
}

export async function listUsers(filter: UserListFilter): Promise<ManagedUserList> {
  const queryParameters = new URLSearchParams({
    page: String(filter.page),
    pageSize: String(USERS_PAGE_SIZE),
  });
  const trimmedSearch = filter.search.trim();
  if (trimmedSearch) {
    queryParameters.set("search", trimmedSearch);
  }
  if (filter.role !== "all") {
    queryParameters.set("role", filter.role);
  }
  return requestJson({
    path: `/api/users?${queryParameters.toString()}`,
    responseSchema: managedUserListResponseSchema,
  });
}

export async function createUser(newUser: {
  displayName: string;
  email: string;
  phoneNumber?: string | undefined;
  role: UserRole;
  temporaryPassword: string;
}): Promise<ManagedUser> {
  const { user } = await requestJson({
    path: "/api/users",
    method: "POST",
    body: { ...newUser, phoneNumber: newUser.phoneNumber ?? null },
    responseSchema: managedUserResponseSchema,
  });
  return user;
}

/** Leave `role` out to keep the current role. A `phoneNumber` of null clears the number. */
export async function updateUser(
  userId: string,
  changes: {
    displayName: string;
    email: string;
    phoneNumber: string | null;
    role?: UserRole;
  },
): Promise<ManagedUser> {
  const { user } = await requestJson({
    path: `/api/users/${userId}`,
    method: "PATCH",
    body: changes,
    responseSchema: managedUserResponseSchema,
  });
  return user;
}

export async function resetUserPassword(
  userId: string,
  temporaryPassword: string,
): Promise<ManagedUser> {
  const { user } = await requestJson({
    path: `/api/users/${userId}/reset-password`,
    method: "POST",
    body: { temporaryPassword },
    responseSchema: managedUserResponseSchema,
  });
  return user;
}

export async function deleteUser(userId: string): Promise<void> {
  await requestNoContent({ path: `/api/users/${userId}`, method: "DELETE" });
}
