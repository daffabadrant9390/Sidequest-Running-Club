import { render, screen } from "@testing-library/react";

import { getPublicSettings } from "@/features/public-site/api/public-site-api";

import { SiteShell } from "./site-shell";

jest.mock("@/features/public-site/api/public-site-api", () => ({ getPublicSettings: jest.fn() }));
jest.mock("next/navigation", () => ({ usePathname: () => "/" }));

const settingsMock = jest.mocked(getPublicSettings);

describe("SiteShell", () => {
  it("frames the page with a skip link, header, content and a footer made from the settings", async () => {
    settingsMock.mockResolvedValue({
      contactEmail: null,
      whatsappNumber: null,
      whatsappChannelUrl: "https://whatsapp.example.test/channel",
      instagramHandle: "sidequest_jkt",
      threadsHandle: null,
      stravaClubUrl: null,
      footerLine: null,
    });

    render(await SiteShell({ children: <p>Page content</p> }));

    expect(screen.getByRole("link", { name: "Skip to the content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByRole("main")).toHaveTextContent("Page content");
    expect(screen.getByRole("link", { name: "WhatsApp channel" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sidequest_jkt/ })).toBeInTheDocument();
  });

  it("still works when the settings cannot be loaded", async () => {
    settingsMock.mockResolvedValue(null);

    render(await SiteShell({ children: <p>Page content</p> }));

    expect(screen.getByRole("link", { name: /Instagram @sidequestrunners/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "WhatsApp channel" })).not.toBeInTheDocument();
  });
});
