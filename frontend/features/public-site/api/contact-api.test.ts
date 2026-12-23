import { requestJson } from "@/lib/api/request-json";

import { submitContactMessage } from "./contact-api";

jest.mock("@/lib/api/request-json", () => ({ requestJson: jest.fn() }));

it("posts the message to the public messages endpoint", async () => {
  jest.mocked(requestJson).mockResolvedValue({ received: true });
  const values = { name: "Rani", contact: "08123456789", topic: "other", message: "Hello there" };

  await submitContactMessage(values);

  expect(requestJson).toHaveBeenCalledWith(
    expect.objectContaining({ path: "/api/public/messages", method: "POST", body: values }),
  );
});
