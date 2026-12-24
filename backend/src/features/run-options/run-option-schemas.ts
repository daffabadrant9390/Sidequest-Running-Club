import { z } from 'zod';

import { runDistanceUnitEnum } from '../../database/schema.js';

export const runOptionParametersSchema = z.object({ optionId: z.uuid() });

/** At most two decimals, for example 2.5 or 21.1. */
const distanceAmountSchema = z
  .number()
  .gt(0)
  .max(1000)
  .refine(
    (amount) =>
      Number.isInteger(Math.round(amount * 100)) &&
      Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6,
    {
      message: 'can have at most two decimals',
    },
  );

export const saveDistanceOptionRequestSchema = z.object({
  amount: distanceAmountSchema,
  unit: z.enum(runDistanceUnitEnum.enumValues),
});

export const savePaceOptionRequestSchema = z.object({
  name: z.string().trim().min(1).max(30),
});

export type SaveDistanceOptionRequest = z.infer<typeof saveDistanceOptionRequestSchema>;
export type SavePaceOptionRequest = z.infer<typeof savePaceOptionRequestSchema>;
