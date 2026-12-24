import { requestJson, requestNoContent } from "@/lib/api/request-json";

import {
  createDistanceOption,
  createPaceOption,
  deleteDistanceOption,
  deletePaceOption,
  listDistanceOptions,
  listPaceOptions,
  updateDistanceOption,
  updatePaceOption,
} from "./run-option-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const requestNoContentMock = jest.mocked(requestNoContent);
const distance = { id: "d1", amount: 15, unit: "k", label: "15K" };
const pace = { id: "p1", name: "Easy" };

beforeEach(() => jest.resetAllMocks());

describe("run option API", () => {
  it("lists distances and pace groups", async () => {
    requestJsonMock.mockResolvedValueOnce({ options: [distance] });
    await expect(listDistanceOptions()).resolves.toEqual([distance]);
    requestJsonMock.mockResolvedValueOnce({ options: [pace] });
    await expect(listPaceOptions()).resolves.toEqual([pace]);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/run-options/pace-groups" }),
    );
  });

  it("adds, changes and removes a distance", async () => {
    requestJsonMock.mockResolvedValue({ option: distance });
    await expect(createDistanceOption({ amount: 15, unit: "k" })).resolves.toEqual(distance);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/run-options/distances", method: "POST" }),
    );
    await updateDistanceOption("d1", { amount: 800, unit: "meter" });
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        path: "/api/run-options/distances/d1",
        method: "PUT",
        body: { amount: 800, unit: "meter" },
      }),
    );
    await deleteDistanceOption("d1");
    expect(requestNoContentMock).toHaveBeenCalledWith({
      path: "/api/run-options/distances/d1",
      method: "DELETE",
    });
  });

  it("adds, changes and removes a pace group", async () => {
    requestJsonMock.mockResolvedValue({ option: pace });
    await expect(createPaceOption({ name: "Easy" })).resolves.toEqual(pace);
    await expect(updatePaceOption("p1", { name: "Fast" })).resolves.toEqual(pace);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        path: "/api/run-options/pace-groups/p1",
        method: "PUT",
        body: { name: "Fast" },
      }),
    );
    await deletePaceOption("p1");
    expect(requestNoContentMock).toHaveBeenCalledWith({
      path: "/api/run-options/pace-groups/p1",
      method: "DELETE",
    });
  });
});
