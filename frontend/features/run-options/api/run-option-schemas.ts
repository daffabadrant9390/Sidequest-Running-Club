import { z } from "zod";

export const distanceUnitSchema = z.enum(["k", "meter"]);
export type DistanceUnit = z.infer<typeof distanceUnitSchema>;

export const distanceOptionSchema = z.object({
  id: z.uuid(),
  amount: z.number(),
  unit: distanceUnitSchema,
  /** What runners see and what a run stores, for example "15K" or "800m". */
  label: z.string(),
});

export const paceOptionSchema = z.object({ id: z.uuid(), name: z.string() });

export const distanceOptionListResponseSchema = z.object({
  options: z.array(distanceOptionSchema),
});
export const distanceOptionResponseSchema = z.object({ option: distanceOptionSchema });
export const paceOptionListResponseSchema = z.object({ options: z.array(paceOptionSchema) });
export const paceOptionResponseSchema = z.object({ option: paceOptionSchema });

export type DistanceOption = z.infer<typeof distanceOptionSchema>;
export type PaceOption = z.infer<typeof paceOptionSchema>;
