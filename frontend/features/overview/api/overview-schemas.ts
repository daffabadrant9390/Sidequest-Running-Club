import { z } from "zod";

import { runSchema } from "@/features/weekly-runs/api/run-schemas";

export const overviewSchema = z.object({
  nextRun: runSchema.nullable(),
  hasPublishedUpcomingRun: z.boolean(),
  newMessageCount: z.number(),
  firstTimerCount: z.number(),
  latestSignUps: z.array(
    z.object({
      id: z.uuid(),
      fullName: z.string(),
      isFirstTime: z.boolean(),
      createdAt: z.string(),
    }),
  ),
  activeHeroSlideCount: z.number(),
});

export const overviewResponseSchema = z.object({ overview: overviewSchema });

export type Overview = z.infer<typeof overviewSchema>;
