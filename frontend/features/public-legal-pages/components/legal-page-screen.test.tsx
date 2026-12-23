import { render, screen } from "@testing-library/react";

import { buildLegalPage } from "@/features/legal-pages/test-support/build-legal-page";
import { getPublicLegalPage } from "@/features/public-site/api/public-site-api";

import { LegalPageScreen } from "./legal-page-screen";

jest.mock("@/features/public-site/api/public-site-api", () => ({ getPublicLegalPage: jest.fn() }));

describe("LegalPageScreen", () => {
  it("shows the page when it is published", async () => {
    jest.mocked(getPublicLegalPage).mockResolvedValue(buildLegalPage());
    render(await LegalPageScreen({ kind: "privacy-policy" }));
    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeInTheDocument();
    expect(getPublicLegalPage).toHaveBeenCalledWith("privacy-policy");
  });

  it("shows the notice when there is nothing to show", async () => {
    jest.mocked(getPublicLegalPage).mockResolvedValue(null);
    render(await LegalPageScreen({ kind: "terms-and-conditions" }));
    expect(screen.getByText("Under maintenance")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Terms and Conditions" }),
    ).toBeInTheDocument();
  });
});
