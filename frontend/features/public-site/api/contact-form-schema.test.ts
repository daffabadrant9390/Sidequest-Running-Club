import { contactFormSchema } from "./contact-form-schema";

const VALID = {
  name: "Rani",
  contact: "08123456789",
  topic: "join-the-club",
  message: "Can I join the next run?",
};

describe("contactFormSchema", () => {
  it("accepts a complete message", () => {
    expect(contactFormSchema.safeParse(VALID).success).toBe(true);
  });

  it.each([
    ["name", { name: "R" }, "Please enter your name."],
    [
      "contact",
      { contact: "08" },
      "Tell us how to reach you, such as a WhatsApp number or an email.",
    ],
    ["topic", { topic: "" }, "Choose what this is about."],
    ["topic", { topic: "nonsense" }, "Choose what this is about."],
    ["message", { message: "Hi" }, "Write at least a few words."],
  ])("explains a bad %s", (field, change, message) => {
    const result = contactFormSchema.safeParse({ ...VALID, ...change });

    expect(result.success).toBe(false);
    expect(result.error?.issues.find((issue) => issue.path[0] === field)?.message).toBe(message);
  });
});
