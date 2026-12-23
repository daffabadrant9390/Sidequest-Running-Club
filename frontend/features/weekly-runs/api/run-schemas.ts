import { z } from "zod";

const runMediaSchema = z.object({
  mediaAssetId: z.string(),
  publicUrl: z.string(),
  widthInPixels: z.number().nullable(),
  heightInPixels: z.number().nullable(),
});

export const runKindSchema = z.enum(["weekly", "special"]);
export const runStatusSchema = z.enum(["draft", "published", "archived"]);
export const registrationStateSchema = z.enum(["open", "started", "full", "closed-by-admin"]);

export const runSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  kind: runKindSchema,
  status: runStatusSchema,
  runDate: z.string(),
  kumpulTime: z.string(),
  startsAt: z.string(),
  distanceOptions: z.array(z.string()),
  paceGroups: z.array(z.string()),
  capacity: z.number().nullable(),
  registeredCount: z.number(),
  spotsLeft: z.number().nullable(),
  registrationOpen: z.boolean(),
  registrationState: registrationStateSchema,
  meetingPointName: z.string(),
  meetingPointUrl: z.string().nullable(),
  routeUrl: z.string().nullable(),
  description: z.string().nullable(),
  banner: runMediaSchema.nullable(),
  meetingMap: runMediaSchema.nullable(),
  routeMap: runMediaSchema.nullable(),
  publishedAt: z.string().nullable(),
});

export const runResponseSchema = z.object({ run: runSchema });

export const runListResponseSchema = z.object({
  runs: z.array(runSchema),
  page: z.number(),
  pageSize: z.number(),
  totalCount: z.number(),
});

export type Run = z.infer<typeof runSchema>;
export type RunKind = z.infer<typeof runKindSchema>;
export type RunStatus = z.infer<typeof runStatusSchema>;
export type RegistrationState = z.infer<typeof registrationStateSchema>;
export type RunList = z.infer<typeof runListResponseSchema>;
