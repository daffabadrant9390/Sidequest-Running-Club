import { requestJson } from "@/lib/api/request-json";

import { listContactMessages, updateContactMessageStatus } from "./contact-message-api";
import { getTopicLabel } from "./contact-message-schemas";
import { buildContactMessage } from "../test-support/build-contact-message";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);

beforeEach(() => jest.resetAllMocks());

describe("contact message API", () => {
  it("lists every message when no status is chosen", async () => {
    requestJsonMock.mockResolvedValue({ messages: [] });

    await listContactMessages({ status: "all", page: 2 });

    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/api/messages?page=2&pageSize=20" }),
    );
  });

  it("filters by status and page size", async () => {
    requestJsonMock.mockResolvedValue({ messages: [] });

    await listContactMessages({ status: "new", page: 1, pageSize: 1 });

    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/api/messages?page=1&pageSize=1&status=new" }),
    );
  });

  it("changes the status of one message", async () => {
    const message = buildContactMessage({ status: "read" });
    requestJsonMock.mockResolvedValue({ message });

    await expect(updateContactMessageStatus(message.id, "read")).resolves.toEqual(message);
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ method: "PATCH", body: { status: "read" } }),
    );
  });

  it("names the topics and falls back to the raw value", () => {
    expect(getTopicLabel("join-the-club")).toBe("Join the club");
    expect(getTopicLabel("something-else")).toBe("something-else");
  });
});
