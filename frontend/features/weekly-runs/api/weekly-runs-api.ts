import { requestJson } from "@/lib/api/request-json";

import {
  runListResponseSchema,
  runResponseSchema,
  type Run,
  type RunKind,
  type RunList,
  type RunStatus,
} from "./run-schemas";

export const RUNS_PAGE_SIZE = 20;

export interface RunListFilter {
  timeframe: "upcoming" | "past" | "all";
  status: RunStatus | "all";
  page: number;
}

/** Everything the backend needs to create or change a run. */
export interface RunRequestBody {
  title: string;
  kind: RunKind;
  runDate: string;
  kumpulTime: string;
  distanceOptions: string[];
  paceGroups: string[];
  capacity: number | null;
  registrationOpen: boolean;
  meetingPointName: string;
  meetingPointUrl: string | null;
  routeUrl: string | null;
  bannerMediaId: string | null;
  meetingMapMediaId: string | null;
  routeMapMediaId: string | null;
  description: string | null;
}

export async function listRuns(filter: RunListFilter): Promise<RunList> {
  const queryParameters = new URLSearchParams({
    page: String(filter.page),
    pageSize: String(RUNS_PAGE_SIZE),
  });
  if (filter.timeframe !== "all") {
    queryParameters.set("timeframe", filter.timeframe);
  }
  if (filter.status !== "all") {
    queryParameters.set("status", filter.status);
  }
  return requestJson({
    path: `/api/runs?${queryParameters.toString()}`,
    responseSchema: runListResponseSchema,
  });
}

export async function getRun(runId: string): Promise<Run> {
  const { run } = await requestJson({
    path: `/api/runs/${runId}`,
    responseSchema: runResponseSchema,
  });
  return run;
}

export async function createRun(body: RunRequestBody): Promise<Run> {
  const { run } = await requestJson({
    path: "/api/runs",
    method: "POST",
    body,
    responseSchema: runResponseSchema,
  });
  return run;
}

export async function updateRun(runId: string, body: RunRequestBody): Promise<Run> {
  const { run } = await requestJson({
    path: `/api/runs/${runId}`,
    method: "PATCH",
    body,
    responseSchema: runResponseSchema,
  });
  return run;
}

type RunAction = "publish" | "unpublish" | "archive" | "duplicate";

export async function runAction(runId: string, action: RunAction): Promise<Run> {
  const { run } = await requestJson({
    path: `/api/runs/${runId}/${action}`,
    method: "POST",
    responseSchema: runResponseSchema,
  });
  return run;
}
