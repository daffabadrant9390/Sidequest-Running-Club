import { z } from "zod";

import { distanceUnitSchema, type DistanceOption } from "./run-option-schemas";

/** The number as typed. A comma is accepted as the decimal sign, so 2,5 means 2.5. */
export function parseDistanceAmount(rawAmount: string): number {
  return Number(rawAmount.trim().replace(",", "."));
}

export const distanceOptionFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Enter the distance, for example 15.")
    .refine((rawAmount) => /^\d+([.,]\d{1,2})?$/.test(rawAmount), {
      message: "Use a number with at most two decimals, for example 15 or 2.5.",
    })
    .refine((rawAmount) => parseDistanceAmount(rawAmount) > 0, {
      message: "The distance must be more than 0.",
    })
    .refine((rawAmount) => parseDistanceAmount(rawAmount) <= 1000, {
      message: "The distance can be at most 1000.",
    }),
  unit: distanceUnitSchema,
});

export type DistanceOptionFormValues = z.infer<typeof distanceOptionFormSchema>;

export const EMPTY_DISTANCE_FORM_VALUES: DistanceOptionFormValues = { amount: "", unit: "k" };

export function toDistanceFormValues(option: DistanceOption): DistanceOptionFormValues {
  return { amount: String(option.amount), unit: option.unit };
}

export const paceOptionFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name, for example Easy.")
    .max(30, "The name can have at most 30 characters."),
});

export type PaceOptionFormValues = z.infer<typeof paceOptionFormSchema>;
