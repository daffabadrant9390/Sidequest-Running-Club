import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { requestJson } from "@/lib/api/request-json";

import { getNextPublishedRun, submitRegistration } from "./public-weekly-run-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);

beforeEach(() => {
  jest.resetAllMocks();
});

describe("public weekly run api", () => {
  it("gets the next published run", async () => {
    const run = buildRun();
    requestJsonMock.mockResolvedValue({ run });

    await expect(getNextPublishedRun()).resolves.toEqual(run);
    expect(requestJsonMock.mock.calls[0]?.[0].path).toBe("/api/public/weekly-run");
  });

  it("returns null when no run is published", async () => {
    requestJsonMock.mockResolvedValue({ run: null });

    await expect(getNextPublishedRun()).resolves.toBeNull();
  });

  it("posts a registration to the run", async () => {
    const receipt = {
      registration: {
        id: "3c2b1a90-7d4e-4f6a-8b1c-2d3e4f5a6b7c",
        fullName: "Budi",
        distance: "5K",
        paceGroup: "Easy",
      },
      wasAlreadyRegistered: false,
    };
    requestJsonMock.mockResolvedValue(receipt);
    const payload = {
      fullName: "Budi",
      email: "budi@example.test",
      whatsappNumber: "+628123456789",
      instagramHandle: null,
      distance: "5K",
      paceGroup: "Easy",
      isFirstTime: true,
      note: null,
    };

    await expect(submitRegistration("run-id", payload)).resolves.toEqual(receipt);
    expect(requestJsonMock.mock.calls[0]?.[0]).toMatchObject({
      path: "/api/public/runs/run-id/registrations",
      method: "POST",
      body: payload,
    });
  });
});
