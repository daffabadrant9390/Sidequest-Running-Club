import { requestJson } from "@/lib/api/request-json";
import type { Run } from "@/features/weekly-runs/api/run-schemas";

import {
  nextPublishedRunResponseSchema,
  registrationReceiptResponseSchema,
  type RegistrationPayload,
  type RegistrationReceipt,
} from "./public-weekly-run-schemas";

/** The run the public Weekly Run page shows, or null when no run is published. */
export async function getNextPublishedRun(): Promise<Run | null> {
  const { run } = await requestJson({
    path: "/api/public/weekly-run",
    responseSchema: nextPublishedRunResponseSchema,
  });
  return run;
}

export async function submitRegistration(
  runId: string,
  payload: RegistrationPayload,
): Promise<RegistrationReceipt> {
  return requestJson({
    path: `/api/public/runs/${runId}/registrations`,
    method: "POST",
    body: payload,
    responseSchema: registrationReceiptResponseSchema,
  });
}
