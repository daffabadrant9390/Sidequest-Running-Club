import { requestJson } from "@/lib/api/request-json";

import { overviewResponseSchema, type Overview } from "./overview-schemas";

export async function getOverview(): Promise<Overview> {
  const { overview } = await requestJson({
    path: "/api/overview",
    responseSchema: overviewResponseSchema,
  });
  return overview;
}
