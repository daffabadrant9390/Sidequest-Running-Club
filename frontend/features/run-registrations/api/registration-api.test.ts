import { requestFile, requestJson, requestNoContent } from "@/lib/api/request-json";

import { buildRegistration } from "../test-support/build-registration";
import {
  deleteRegistration,
  fetchRegistrationsCsv,
  listRegistrations,
  REGISTRATIONS_PAGE_SIZE,
  updateRegistrationStatus,
} from "./registration-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const requestNoContentMock = jest.mocked(requestNoContent);
const requestFileMock = jest.mocked(requestFile);
const registration = buildRegistration();

beforeEach(() => {
  jest.resetAllMocks();
});

describe("registration api", () => {
  it("lists registrations with only the filters that are set", async () => {
    requestJsonMock.mockResolvedValue({ registrations: [], page: 1, pageSize: 50, totalCount: 0 });

    await listRegistrations("run-1", { search: " budi ", runnerType: "first-timers", page: 2 });
    await listRegistrations("run-1", { search: "", runnerType: "all", page: 1 });

    const [first, second] = requestJsonMock.mock.calls.map(([options]) => options.path);
    expect(first).toBe(
      `/api/runs/run-1/registrations?page=2&pageSize=${REGISTRATIONS_PAGE_SIZE}&search=budi&runnerType=first-timers`,
    );
    expect(second).toBe(`/api/runs/run-1/registrations?page=1&pageSize=${REGISTRATIONS_PAGE_SIZE}`);
  });

  it("changes the status of a registration", async () => {
    requestJsonMock.mockResolvedValue({ registration });

    await expect(updateRegistrationStatus("run-1", registration.id, "cancelled")).resolves.toEqual(
      registration,
    );
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        path: `/api/runs/run-1/registrations/${registration.id}`,
        method: "PATCH",
        body: { status: "cancelled" },
      }),
    );
  });

  it("deletes a registration", async () => {
    requestNoContentMock.mockResolvedValue();

    await deleteRegistration("run-1", registration.id);

    expect(requestNoContentMock).toHaveBeenCalledWith({
      path: `/api/runs/run-1/registrations/${registration.id}`,
      method: "DELETE",
    });
  });

  it("fetches the CSV with the name from the server, or a fallback name", async () => {
    const fileBlob = new Blob(["a,b"]);
    requestFileMock
      .mockResolvedValueOnce({ fileBlob, fileName: "run.csv" })
      .mockResolvedValueOnce({ fileBlob, fileName: null });

    await expect(fetchRegistrationsCsv("run-1")).resolves.toEqual({
      fileBlob,
      fileName: "run.csv",
    });
    await expect(fetchRegistrationsCsv("run-1")).resolves.toEqual({
      fileBlob,
      fileName: "registrations-run-1.csv",
    });
    expect(requestFileMock).toHaveBeenCalledWith({ path: "/api/runs/run-1/registrations/export" });
  });
});
