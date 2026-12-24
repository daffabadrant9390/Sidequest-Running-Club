import { requestJson, requestNoContent } from "@/lib/api/request-json";

import {
  distanceOptionListResponseSchema,
  distanceOptionResponseSchema,
  paceOptionListResponseSchema,
  paceOptionResponseSchema,
  type DistanceOption,
  type DistanceUnit,
  type PaceOption,
} from "./run-option-schemas";

export interface DistanceOptionRequestBody {
  amount: number;
  unit: DistanceUnit;
}

export async function listDistanceOptions(): Promise<DistanceOption[]> {
  const { options } = await requestJson({
    path: "/api/run-options/distances",
    responseSchema: distanceOptionListResponseSchema,
  });
  return options;
}

export async function createDistanceOption(
  body: DistanceOptionRequestBody,
): Promise<DistanceOption> {
  const { option } = await requestJson({
    path: "/api/run-options/distances",
    method: "POST",
    body,
    responseSchema: distanceOptionResponseSchema,
  });
  return option;
}

export async function updateDistanceOption(
  optionId: string,
  body: DistanceOptionRequestBody,
): Promise<DistanceOption> {
  const { option } = await requestJson({
    path: `/api/run-options/distances/${optionId}`,
    method: "PUT",
    body,
    responseSchema: distanceOptionResponseSchema,
  });
  return option;
}

export async function deleteDistanceOption(optionId: string): Promise<void> {
  await requestNoContent({ path: `/api/run-options/distances/${optionId}`, method: "DELETE" });
}

export async function listPaceOptions(): Promise<PaceOption[]> {
  const { options } = await requestJson({
    path: "/api/run-options/pace-groups",
    responseSchema: paceOptionListResponseSchema,
  });
  return options;
}

export async function createPaceOption(body: { name: string }): Promise<PaceOption> {
  const { option } = await requestJson({
    path: "/api/run-options/pace-groups",
    method: "POST",
    body,
    responseSchema: paceOptionResponseSchema,
  });
  return option;
}

export async function updatePaceOption(
  optionId: string,
  body: { name: string },
): Promise<PaceOption> {
  const { option } = await requestJson({
    path: `/api/run-options/pace-groups/${optionId}`,
    method: "PUT",
    body,
    responseSchema: paceOptionResponseSchema,
  });
  return option;
}

export async function deletePaceOption(optionId: string): Promise<void> {
  await requestNoContent({ path: `/api/run-options/pace-groups/${optionId}`, method: "DELETE" });
}
