import { z } from "zod";

export const signedInUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  displayName: z.string(),
  phoneNumber: z.string().nullable(),
  role: z.enum(["admin", "member"]),
  mustChangePassword: z.boolean(),
});

export const userResponseSchema = z.object({ user: signedInUserSchema });

export type SignedInUser = z.infer<typeof signedInUserSchema>;
