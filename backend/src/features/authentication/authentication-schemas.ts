import { z } from 'zod';

export const logInRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
});

export const changePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12, 'must be at least 12 characters').max(200),
});

export type LogInRequest = z.infer<typeof logInRequestSchema>;
