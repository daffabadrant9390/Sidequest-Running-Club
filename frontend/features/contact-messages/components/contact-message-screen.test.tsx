import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { chooseListOption } from "@/components/ui/test-support/choose-form-options";
import { ApiError } from "@/lib/api/api-error";

import { listContactMessages, updateContactMessageStatus } from "../api/contact-message-api";
import { buildContactMessage } from "../test-support/build-contact-message";
import { ContactMessageScreen } from "./contact-message-screen";

const pushMock = jest.fn();
const replaceMock = jest.fn();
let currentQuery = "";
jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/messages",
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/contact-message-api", () => ({
  ...jest.requireActual("../api/contact-message-api"),
  listContactMessages: jest.fn(),
  updateContactMessageStatus: jest.fn(),
}));

const listMock = jest.mocked(listContactMessages);
const updateMock = jest.mocked(updateContactMessageStatus);

function buildList(messages = [buildContactMessage()], newCount = 1) {
  return { messages, page: 1, pageSize: 20, totalCount: messages.length, newCount };
}

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ContactMessageScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  currentQuery = "";
  listMock.mockResolvedValue(buildList());
});

describe("ContactMessageScreen", () => {
  it("shows the messages with the number of new ones", async () => {
    renderScreen();

    expect(await screen.findByText("Can I join the next run?")).toBeInTheDocument();
    expect(screen.getByText("1 new")).toBeInTheDocument();
    expect(screen.getByText("Join the club")).toBeInTheDocument();
  });

  it("marks a message as read and refreshes", async () => {
    updateMock.mockResolvedValue(buildContactMessage({ status: "read" }));
    renderScreen();

    await userEvent.click(
      await screen.findByRole("button", { name: /Mark message from Rani as read/ }),
    );

    await waitFor(() => expect(updateMock).toHaveBeenCalledWith(expect.any(String), "read"));
    expect(toast.success).toHaveBeenCalledWith("Marked as read.");
    await waitFor(() => expect(listMock.mock.calls.length).toBeGreaterThan(1));
  });

  it("archives a message", async () => {
    updateMock.mockResolvedValue(buildContactMessage());
    listMock.mockResolvedValue(buildList([buildContactMessage({ status: "read" })], 0));
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: /Archive message from Rani/ }));

    await waitFor(() => expect(updateMock).toHaveBeenCalledWith(expect.any(String), "archived"));
    expect(toast.success).toHaveBeenCalledWith("Archived the message.");
  });

  it("restores an archived message", async () => {
    updateMock.mockResolvedValue(buildContactMessage());
    listMock.mockResolvedValue(buildList([buildContactMessage({ status: "archived" })], 0));
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: /Restore message from Rani/ }));

    await waitFor(() => expect(updateMock).toHaveBeenCalledWith(expect.any(String), "read"));
  });

  it("tells the admin when changing the status fails", async () => {
    updateMock.mockRejectedValueOnce(new ApiError(404, "MESSAGE_NOT_FOUND", "Gone."));
    updateMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: /Archive message from Rani/ }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Gone."));
    await userEvent.click(await screen.findByRole("button", { name: /Archive message from Rani/ }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("filters by status once the admin applies it", async () => {
    renderScreen();
    await screen.findByText("Can I join the next run?");

    await chooseListOption(screen.getByLabelText("Status"), "Archived");

    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Status: Archived")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/messages?status=archived");
  });

  it("asks the server for the status in the address", async () => {
    currentQuery = "status=archived&page=2";
    listMock.mockResolvedValue({ ...buildList(), totalCount: 45 });
    renderScreen();

    await screen.findByText("Can I join the next run?");
    expect(listMock).toHaveBeenLastCalledWith({ status: "archived", page: 2 });
  });

  it("ignores a status in the address that does not exist", async () => {
    currentQuery = "status=nonsense";
    renderScreen();

    await screen.findByText("Can I join the next run?");
    expect(listMock).toHaveBeenLastCalledWith({ status: "all", page: 1 });
  });

  it("steps back when the page in the address no longer exists", async () => {
    currentQuery = "page=3";
    renderScreen();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/messages"));
  });
  it("explains an empty inbox and an empty filter", async () => {
    listMock.mockResolvedValue(buildList([], 0));
    renderScreen();

    expect(await screen.findByText(/No messages yet/)).toBeInTheDocument();
  });

  it("says so when no message has the chosen status", async () => {
    currentQuery = "status=read";
    listMock.mockResolvedValue(buildList([], 0));
    renderScreen();

    expect(await screen.findByText("No messages with this status.")).toBeInTheDocument();
  });
  it("offers a reply link that fits what the sender typed", async () => {
    listMock.mockResolvedValue(
      buildList([
        buildContactMessage({ id: "6f1d2c3b-4a5e-4b7c-8d9e-0a1b2c3d4e01" }),
        buildContactMessage({
          id: "6f1d2c3b-4a5e-4b7c-8d9e-0a1b2c3d4e02",
          name: "Budi",
          contact: "0812-3456-7890",
        }),
        buildContactMessage({
          id: "6f1d2c3b-4a5e-4b7c-8d9e-0a1b2c3d4e03",
          name: "Sari",
          contact: "@sari",
        }),
      ]),
    );
    renderScreen();

    expect(await screen.findByRole("link", { name: "Reply by email" })).toHaveAttribute(
      "href",
      "mailto:rani@example.test",
    );
    expect(screen.getByRole("link", { name: "Reply on WhatsApp" })).toHaveAttribute(
      "href",
      "https://wa.me/6281234567890",
    );
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("offers to try again when loading fails", async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("Down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Can I join the next run?")).toBeInTheDocument();
  });

  it("uses a general message when the load error is unknown", async () => {
    listMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the messages.");
  });
});
