import { z } from "zod";

export const logInFormSchema = z.object({
  email: z.string().trim().min(1, "Enter your email.").pipe(z.email("Enter a valid email.")),
  password: z.string().min(1, "Enter your password."),
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(12, "Use at least 12 characters."),
    confirmNewPassword: z.string().min(1, "Repeat the new password."),
  })
  .refine((fields) => fields.newPassword === fields.confirmNewPassword, {
    path: ["confirmNewPassword"],
    message: "The two passwords are not the same.",
  })
  .refine((fields) => fields.newPassword !== fields.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password that is different from the current one.",
  });

export type LogInFormValues = z.infer<typeof logInFormSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
