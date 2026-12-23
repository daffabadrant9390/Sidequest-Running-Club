import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

import { userRoleSchema } from "./user-management-schemas";

const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter the person's name.")
  .min(2, "The name needs at least 2 characters.")
  .max(100, "The name can have at most 100 characters.")
  .regex(
    /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u,
    "Use letters only. Spaces, apostrophes, dots and hyphens are allowed.",
  );

const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter the email address.")
  .max(200, "The email can have at most 200 characters.")
  .pipe(z.email("Enter a valid email address, for example name@example.com."));

/** Optional. When it is filled in it must be a real number for the chosen country. */
const phoneNumberSchema = z
  .string()
  .optional()
  .refine((phoneNumber) => !phoneNumber || isValidPhoneNumber(phoneNumber), {
    message: "Enter a valid phone number for the selected country.",
  });

const roleSchema = userRoleSchema;

export const temporaryPasswordSchema = z
  .string()
  .min(1, "Enter a temporary password.")
  .min(12, "Use at least 12 characters.")
  .max(200, "Use at most 200 characters.")
  .regex(/^\S+$/, "Do not use spaces.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

export const createUserFormSchema = z.object({
  displayName: displayNameSchema,
  email: emailSchema,
  phoneNumber: phoneNumberSchema,
  role: roleSchema,
  temporaryPassword: temporaryPasswordSchema,
});

/** The same shape as the create form so one form component can serve both. Not checked here. */
export const editUserFormSchema = z.object({
  displayName: displayNameSchema,
  email: emailSchema,
  phoneNumber: phoneNumberSchema,
  role: roleSchema,
  temporaryPassword: z.string(),
});

export const resetPasswordFormSchema = z.object({ temporaryPassword: temporaryPasswordSchema });

export type UserFormValues = z.infer<typeof createUserFormSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
