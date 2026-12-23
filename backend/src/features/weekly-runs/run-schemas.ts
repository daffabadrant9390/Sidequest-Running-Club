import { z } from 'zod';

import { runKindEnum, runStatusEnum } from '../../database/schema.js';

// Only web addresses: blocks values such as javascript: that would be unsafe in a link.
const webAddressSchema = z.url({ protocol: /^https?$/ }).max(500);
const optionTextListSchema = z.array(z.string().trim().min(1).max(30)).max(10);

const runFieldsSchema = z.object({
  title: z.string().trim().min(1).max(120),
  kind: z.enum(runKindEnum.enumValues),
  runDate: z.iso.date(),
  kumpulTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'must look like 06:00'),
  distanceOptions: optionTextListSchema,
  paceGroups: optionTextListSchema,
  capacity: z.number().int().min(1).max(5000).nullable(),
  registrationOpen: z.boolean(),
  meetingPointName: z.string().trim().min(1).max(120),
  meetingPointUrl: webAddressSchema.nullable(),
  routeUrl: webAddressSchema.nullable(),
  bannerMediaId: z.uuid().nullable(),
  meetingMapMediaId: z.uuid().nullable(),
  routeMapMediaId: z.uuid().nullable(),
  description: z.string().trim().max(2000).nullable(),
});

export const createRunRequestSchema = runFieldsSchema.partial().required({
  title: true,
  runDate: true,
  kumpulTime: true,
  meetingPointName: true,
});

export const updateRunRequestSchema = runFieldsSchema.partial();

export const runIdParametersSchema = z.object({ runId: z.uuid() });

export const listRunsQuerySchema = z.object({
  status: z.enum(runStatusEnum.enumValues).optional(),
  timeframe: z.enum(['upcoming', 'past']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const listPublishedRunsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateRunRequest = z.infer<typeof createRunRequestSchema>;
export type UpdateRunRequest = z.infer<typeof updateRunRequestSchema>;
