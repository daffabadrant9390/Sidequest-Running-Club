import { requestFile, requestJson, requestNoContent } from "@/lib/api/request-json";

import {
  registrationListResponseSchema,
  registrationResponseSchema,
  type Registration,
  type RegistrationList,
  type RegistrationStatus,
} from "./registration-schemas";

export const REGISTRATIONS_PAGE_SIZE = 50;

export interface RegistrationListFilter {
  search: string;
  runnerType: "all" | "first-timers" | "returning";
  page: number;
}

export async function listRegistrations(
  runId: string,
  filter: RegistrationListFilter,
): Promise<RegistrationList> {
  const queryParameters = new URLSearchParams({
    page: String(filter.page),
    pageSize: String(REGISTRATIONS_PAGE_SIZE),
  });
  const trimmedSearch = filter.search.trim();
  if (trimmedSearch) {
    queryParameters.set("search", trimmedSearch);
  }
  if (filter.runnerType !== "all") {
    queryParameters.set("runnerType", filter.runnerType);
  }
  return requestJson({
    path: `/api/runs/${runId}/registrations?${queryParameters.toString()}`,
    responseSchema: registrationListResponseSchema,
  });
}

export async function updateRegistrationStatus(
  runId: string,
  registrationId: string,
  status: RegistrationStatus,
): Promise<Registration> {
  const { registration } = await requestJson({
    path: `/api/runs/${runId}/registrations/${registrationId}`,
    method: "PATCH",
    body: { status },
    responseSchema: registrationResponseSchema,
  });
  return registration;
}

export async function deleteRegistration(runId: string, registrationId: string): Promise<void> {
  await requestNoContent({
    path: `/api/runs/${runId}/registrations/${registrationId}`,
    method: "DELETE",
  });
}

/** The CSV of everyone who registered for the run, with the file name the server suggests. */
export async function fetchRegistrationsCsv(
  runId: string,
): Promise<{ fileBlob: Blob; fileName: string }> {
  const { fileBlob, fileName } = await requestFile({
    path: `/api/runs/${runId}/registrations/export`,
  });
  return { fileBlob, fileName: fileName ?? `registrations-${runId}.csv` };
}
