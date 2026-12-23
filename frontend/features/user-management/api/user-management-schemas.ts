import { z } from "zod";

export const userRoleSchema = z.enum(["admin", "member"]);

export const managedUserSchema = z.object({
  id: z.uuid(),
  displayName: z.string(),
  email: z.string(),
  phoneNumber: z.string().nullable(),
  role: userRoleSchema,
  mustChangePassword: z.boolean(),
  createdAt: z.string(),
});

export const managedUserResponseSchema = z.object({ user: managedUserSchema });

export const managedUserListResponseSchema = z.object({
  users: z.array(managedUserSchema),
  page: z.number(),
  pageSize: z.number(),
  totalCount: z.number(),
});

export type UserRole = z.infer<typeof userRoleSchema>;
export type ManagedUser = z.infer<typeof managedUserSchema>;
export type ManagedUserList = z.infer<typeof managedUserListResponseSchema>;
