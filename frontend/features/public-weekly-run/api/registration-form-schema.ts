import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

import type { RegistrationPayload } from "./public-weekly-run-schemas";

interface RegistrationFormOptions {
  /** A run with no distances or pace groups does not ask for them. */
  asksForDistance: boolean;
  asksForPaceGroup: boolean;
}

export function createRegistrationFormSchema({
  asksForDistance,
  asksForPaceGroup,
}: RegistrationFormOptions) {
  return z.object({
    fullName: z
      .string()
      .trim()
      .min(1, "Enter your name.")
      .min(2, "Your name needs at least 2 characters.")
      .max(100, "Your name can have at most 100 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Enter your email.")
      .max(254, "Your email can have at most 254 characters.")
      .pipe(z.email("Enter a valid email, for example name@example.com.")),
    /** The full number with its country code, such as +628123456789, or empty. */
    whatsappNumber: z
      .string()
      .min(1, "Enter your WhatsApp number.")
      .refine((phoneNumber) => isValidPhoneNumber(phoneNumber), {
        message: "Enter a valid WhatsApp number for the country you chose.",
      }),
    instagramHandle: z
      .string()
      .trim()
      .refine((handle) => handle === "" || /^@?[A-Za-z0-9._]{1,30}$/.test(handle), {
        message: "Use letters, numbers, dots and underscores only, for example sidequestrunners.",
      }),
    distance: asksForDistance ? z.string().min(1, "Choose a distance.") : z.string(),
    paceGroup: asksForPaceGroup ? z.string().min(1, "Choose a pace group.") : z.string(),
    firstTime: z.enum(["yes", "no"], { error: "Tell us if this is your first time." }),
    note: z.string().trim().max(500, "The note can have at most 500 characters."),
  });
}

export type RegistrationFormValues = z.infer<ReturnType<typeof createRegistrationFormSchema>>;

/** Turns what was typed into what the backend expects: empty answers become null, no @ sign. */
export function toRegistrationPayload(values: RegistrationFormValues): RegistrationPayload {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim().toLowerCase(),
    whatsappNumber: values.whatsappNumber,
    instagramHandle: values.instagramHandle.trim().replace(/^@/, "") || null,
    distance: values.distance || null,
    paceGroup: values.paceGroup || null,
    isFirstTime: values.firstTime === "yes",
    note: values.note.trim() || null,
  };
}
