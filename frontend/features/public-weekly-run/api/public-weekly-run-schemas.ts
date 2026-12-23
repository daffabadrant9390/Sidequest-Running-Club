import { z } from "zod";

import { runSchema } from "@/features/weekly-runs/api/run-schemas";

/** The next published run, or null when no run has been announced yet. */
export const nextPublishedRunResponseSchema = z.object({ run: runSchema.nullable() });

export const registrationReceiptResponseSchema = z.object({
  registration: z.object({
    id: z.uuid(),
    fullName: z.string(),
    distance: z.string().nullable(),
    paceGroup: z.string().nullable(),
  }),
  /** True when this WhatsApp number was already registered for the run. */
  wasAlreadyRegistered: z.boolean(),
});

export type RegistrationReceipt = z.infer<typeof registrationReceiptResponseSchema>;

/** What the form sends. Optional answers are null, never an empty string. */
export interface RegistrationPayload {
  fullName: string;
  whatsappNumber: string;
  instagramHandle: string | null;
  distance: string | null;
  paceGroup: string | null;
  isFirstTime: boolean;
  note: string | null;
}
