import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { getCurrentUser, logOut } from "@/features/authentication/api/authentication-api";
import { listContactMessages } from "@/features/contact-messages/api/contact-message-api";

import { DashboardShell } from "./dashboard-shell";

const replaceMock = jest.fn();
let pathname = "/admin";
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => pathname,
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("@/features/authentication/api/authentication-api");
jest.mock("@/features/contact-messages/api/contact-message-api");

let newMessageCount = 0;

function renderShell() {
  jest.mocked(getCurrentUser).mockResolvedValue({
    id: "0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11",
    email: "admin@example.test",
    displayName: "Dina",
    phoneNumber: null,
    role: "admin",
    mustChangePassword: false,
  });
  jest.mocked(listContactMessages).mockResolvedValue({
    messages: [],
    page: 1,
    pageSize: 1,
    totalCount: 0,
    newCount: newMessageCount,
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DashboardShell>
        <p>Screen content</p>
      </DashboardShell>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  pathname = "/admin";
  newMessageCount = 0;
});

describe("DashboardShell", () => {
  it("shows the screen and the signed-in person", async () => {
    renderShell();

    expect(screen.getByText("Screen content")).toBeInTheDocument();
    expect(await screen.findByText("Dina")).toBeInTheDocument();
  });

  it("links to every screen and marks the one that is open", () => {
    pathname = "/admin/users";
    renderShell();

    expect(screen.getByRole("link", { name: "User management" })).toHaveAttribute(
      "href",
      "/admin/users",
    );
    expect(screen.getByRole("link", { name: "User management" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });

  it("links to the weekly runs and marks them on every run screen", () => {
    pathname = "/admin/runs/abc";
    renderShell();

    expect(screen.getByRole("link", { name: "Weekly runs" })).toHaveAttribute(
      "href",
      "/admin/runs",
    );
    expect(screen.getByRole("link", { name: "Weekly runs" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("marks the dashboard only on its own address", () => {
    renderShell();

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "User management" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("signs out and goes to the log-in page", async () => {
    jest.mocked(logOut).mockResolvedValue();
    renderShell();

    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/log-in"));
    expect(toast.info).toHaveBeenCalled();
  });

  it("tells the person when signing out fails", async () => {
    jest.mocked(logOut).mockRejectedValue(new Error("offline"));
    renderShell();

    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("links to the new screens", () => {
    renderShell();

    expect(screen.getByRole("link", { name: "Gallery" })).toHaveAttribute("href", "/admin/gallery");
    expect(screen.getByRole("link", { name: "Messages" })).toHaveAttribute(
      "href",
      "/admin/messages",
    );
    expect(screen.getByRole("link", { name: "Hero slides" })).toHaveAttribute(
      "href",
      "/admin/hero-slides",
    );
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "href",
      "/admin/settings",
    );
  });

  it("shows how many messages are new, and caps big numbers", async () => {
    newMessageCount = 120;
    renderShell();

    expect(await screen.findByLabelText("120 new")).toHaveTextContent("99+");
  });

  it("shows the exact number of new messages", async () => {
    newMessageCount = 4;
    renderShell();

    expect(await screen.findByLabelText("4 new")).toHaveTextContent("4");
  });

  it("opens the More menu on a phone and goes to a screen from it", async () => {
    pathname = "/admin/settings";
    renderShell();

    await userEvent.click(screen.getByRole("button", { name: "More" }));
    const moreNavigation = within(screen.getByRole("dialog")).getByRole("navigation", {
      name: "More screens",
    });
    expect(within(moreNavigation).getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await userEvent.click(within(moreNavigation).getByRole("link", { name: "Hero slides" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("signs out from the More menu", async () => {
    jest.mocked(logOut).mockResolvedValue();
    renderShell();

    await userEvent.click(screen.getByRole("button", { name: "More" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Sign out" }),
    );

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/log-in"));
  });

  it("has a theme button in the sidebar and in the More menu", async () => {
    renderShell();

    expect(screen.getByRole("button", { name: /^Theme: System/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    expect(
      within(screen.getByRole("dialog")).getByRole("button", { name: /^Theme: System/ }),
    ).toBeInTheDocument();
  });
});
