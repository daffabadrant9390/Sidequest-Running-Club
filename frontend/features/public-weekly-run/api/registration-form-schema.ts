import { z } from "zod";

import type { RegistrationPayload } from "./public-weekly-run-schemas";

/** The same rule the backend applies: 08…, +628… or 628…, with 9 to 12 digits after the 8. */
export function isIndonesianMobileNumber(rawNumber: string): boolean {
  const digitsAndPlus = rawNumber.replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(digitsAndPlus)) {
    return false;
  }
  const digitsOnly = digitsAndPlus.replace(/^\+/, "");
  let internationalDigits: string;
  if (digitsOnly.startsWith("0")) {
    internationalDigits = `62${digitsOnly.slice(1)}`;
  } else if (digitsOnly.startsWith("62")) {
    internationalDigits = digitsOnly;
  } else {
    return false;
  }
  return /^628\d{8,11}$/.test(internationalDigits);
}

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
    whatsappNumber: z
      .string()
      .trim()
      .min(1, "Enter your WhatsApp number.")
      .refine(isIndonesianMobileNumber, {
        message: "Use an Indonesian mobile number, for example 08123456789 or +628123456789.",
      }),
    instagramHandle: z
      .string()
      .trim()
      .refine((handle) => handle === "" || /^@?[A-Za-z0-9._]{1,30}$/.test(handle), {
        message: "Use letters, numbers, dots and underscores only, for example @sidequestrunners.",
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
    whatsappNumber: values.whatsappNumber.trim(),
    instagramHandle: values.instagramHandle.trim().replace(/^@/, "") || null,
    distance: values.distance || null,
    paceGroup: values.paceGroup || null,
    isFirstTime: values.firstTime === "yes",
    note: values.note.trim() || null,
  };
}
