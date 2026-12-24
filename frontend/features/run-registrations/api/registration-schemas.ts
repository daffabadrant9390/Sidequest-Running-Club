import { z } from "zod";

export const registrationSchema = z.object({
  id: z.uuid(),
  runId: z.uuid(),
  fullName: z.string(),
  /** Empty for registrations made before the email question existed. */
  email: z.string().nullable(),
  whatsappNumber: z.string(),
  instagramHandle: z.string().nullable(),
  distance: z.string().nullable(),
  paceGroup: z.string().nullable(),
  isFirstTime: z.boolean(),
  note: z.string().nullable(),
  status: z.enum(["registered", "cancelled"]),
  createdAt: z.string(),
});

export const registrationResponseSchema = z.object({ registration: registrationSchema });

export const registrationListResponseSchema = z.object({
  registrations: z.array(registrationSchema),
  page: z.number(),
  pageSize: z.number(),
  totalCount: z.number(),
});

export type Registration = z.infer<typeof registrationSchema>;
export type RegistrationStatus = Registration["status"];
export type RegistrationList = z.infer<typeof registrationListResponseSchema>;
