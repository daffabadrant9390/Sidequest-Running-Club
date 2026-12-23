import { requestJson } from "@/lib/api/request-json";

import { buildRun } from "../test-support/build-run";
import { toRunRequestBody, EMPTY_RUN_FORM_VALUES } from "./run-form-schemas";
import {
  createRun,
  getRun,
  listRuns,
  runAction,
  RUNS_PAGE_SIZE,
  updateRun,
} from "./weekly-runs-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const run = buildRun();
const body = toRunRequestBody({ ...EMPTY_RUN_FORM_VALUES, title: "A" });

beforeEach(() => {
  jest.resetAllMocks();
});

describe("weekly runs api", () => {
  it("lists runs with only the filters that are set", async () => {
    requestJsonMock.mockResolvedValue({ runs: [], page: 1, pageSize: 20, totalCount: 0 });

    await listRuns({ timeframe: "upcoming", status: "draft", page: 2 });
    await listRuns({ timeframe: "all", status: "all", page: 1 });

    const [first, second] = requestJsonMock.mock.calls.map(([options]) => options.path);
    expect(first).toBe(
      `/api/runs?page=2&pageSize=${RUNS_PAGE_SIZE}&timeframe=upcoming&status=draft`,
    );
    expect(second).toBe(`/api/runs?page=1&pageSize=${RUNS_PAGE_SIZE}`);
  });

  it("gets one run", async () => {
    requestJsonMock.mockResolvedValue({ run });

    await expect(getRun(run.id)).resolves.toEqual(run);
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/api/runs/${run.id}` }),
    );
  });

  it("creates and updates a run", async () => {
    requestJsonMock.mockResolvedValue({ run });

    await createRun(body);
    await updateRun(run.id, body);

    expect(requestJsonMock.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ path: "/api/runs", method: "POST", body }),
    );
    expect(requestJsonMock.mock.calls[1]?.[0]).toEqual(
      expect.objectContaining({ path: `/api/runs/${run.id}`, method: "PATCH", body }),
    );
  });

  it.each(["publish", "unpublish", "archive", "duplicate"] as const)("%s a run", async (action) => {
    requestJsonMock.mockResolvedValue({ run });

    await expect(runAction(run.id, action)).resolves.toEqual(run);
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/api/runs/${run.id}/${action}`, method: "POST" }),
    );
  });
});
