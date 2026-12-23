import { requestJson, requestNoContent } from "@/lib/api/request-json";

import { buildLegalPage, buildLegalSection } from "../test-support/build-legal-page";
import {
  createLegalSection,
  deleteLegalSection,
  getLegalPage,
  reorderLegalSections,
  saveLegalPageDetails,
  updateLegalSection,
} from "./legal-page-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const requestNoContentMock = jest.mocked(requestNoContent);
const section = buildLegalSection();

beforeEach(() => jest.resetAllMocks());

describe("legal page API", () => {
  it("loads a page with its sections", async () => {
    requestJsonMock.mockResolvedValue(buildLegalPage());
    await expect(getLegalPage("privacy-policy")).resolves.toEqual(buildLegalPage());
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/legal-pages/privacy-policy" }),
    );
  });

  it("saves the details", async () => {
    requestJsonMock.mockResolvedValue({ page: buildLegalPage().page });
    const body = { title: "Privacy Policy", description: null, published: true };
    await expect(saveLegalPageDetails("terms-and-conditions", body)).resolves.toEqual(
      buildLegalPage().page,
    );
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        path: "/api/legal-pages/terms-and-conditions",
        method: "PUT",
        body,
      }),
    );
  });

  it("creates, changes and deletes a section", async () => {
    requestJsonMock.mockResolvedValue({ section });
    await expect(
      createLegalSection("privacy-policy", { title: "A", bodyHtml: "<p>a</p>" }),
    ).resolves.toEqual(section);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/legal-pages/privacy-policy/sections", method: "POST" }),
    );
    await expect(updateLegalSection("privacy-policy", "id-1", { title: "B" })).resolves.toEqual(
      section,
    );
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        path: "/api/legal-pages/privacy-policy/sections/id-1",
        method: "PATCH",
      }),
    );
    await deleteLegalSection("privacy-policy", "id-1");
    expect(requestNoContentMock).toHaveBeenLastCalledWith({
      path: "/api/legal-pages/privacy-policy/sections/id-1",
      method: "DELETE",
    });
  });

  it("saves the order", async () => {
    requestJsonMock.mockResolvedValue({ sections: [section] });
    await expect(reorderLegalSections("privacy-policy", ["id-1"])).resolves.toEqual([section]);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        path: "/api/legal-pages/privacy-policy/sections/order",
        method: "PUT",
        body: { sectionIds: ["id-1"] },
      }),
    );
  });
});
