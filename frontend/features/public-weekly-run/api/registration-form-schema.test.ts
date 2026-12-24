import { createRegistrationFormSchema, toRegistrationPayload } from "./registration-form-schema";

const schema = createRegistrationFormSchema({ asksForDistance: true, asksForPaceGroup: true });
const validAnswers = {
  fullName: "Budi Santoso",
  email: "budi@example.test",
  whatsappNumber: "+628123456789",
  instagramHandle: "",
  distance: "5K",
  paceGroup: "Easy",
  firstTime: "yes",
  note: "",
} as const;

function messagesFor(answers: Record<string, unknown>) {
  const result = schema.safeParse({ ...validAnswers, ...answers });
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("registration form schema", () => {
  it("accepts a complete answer", () => {
    expect(messagesFor({})).toEqual([]);
  });

  it("asks for a name of the right length", () => {
    expect(messagesFor({ fullName: "" })).toContain("Enter your name.");
    expect(messagesFor({ fullName: "A" })).toContain("Your name needs at least 2 characters.");
    expect(messagesFor({ fullName: "A".repeat(101) })).toContain(
      "Your name can have at most 100 characters.",
    );
  });

  it("asks for a valid email", () => {
    expect(messagesFor({ email: "" })).toContain("Enter your email.");
    expect(messagesFor({ email: "budi" })).toContain(
      "Enter a valid email, for example name@example.com.",
    );
    expect(messagesFor({ email: "b".repeat(250) + "@example.test" })).toContain(
      "Your email can have at most 254 characters.",
    );
  });

  it("asks for a WhatsApp number that is valid for its country", () => {
    expect(messagesFor({ whatsappNumber: "" })).toContain("Enter your WhatsApp number.");
    expect(messagesFor({ whatsappNumber: "+62123" })).toContain(
      "Enter a valid WhatsApp number for the country you chose.",
    );
    expect(messagesFor({ whatsappNumber: "+6591234567" })).toEqual([]);
    expect(messagesFor({ whatsappNumber: "+14155552671" })).toEqual([]);
  });

  it("lets Instagram stay empty but checks a handle that is typed", () => {
    expect(messagesFor({ instagramHandle: "sidequest.runners" })).toEqual([]);
    expect(messagesFor({ instagramHandle: "not a handle!" })).toHaveLength(1);
  });

  it("asks for a distance and a pace group only when the run offers them", () => {
    expect(messagesFor({ distance: "", paceGroup: "" })).toEqual([
      "Choose a distance.",
      "Choose a pace group.",
    ]);
    const withoutChoices = createRegistrationFormSchema({
      asksForDistance: false,
      asksForPaceGroup: false,
    });
    expect(withoutChoices.safeParse({ ...validAnswers, distance: "", paceGroup: "" }).success).toBe(
      true,
    );
  });

  it("asks whether it is the first time, and limits the note", () => {
    expect(messagesFor({ firstTime: undefined })).toContain("Tell us if this is your first time.");
    expect(messagesFor({ note: "x".repeat(501) })).toContain(
      "The note can have at most 500 characters.",
    );
  });
});

describe("toRegistrationPayload", () => {
  it("turns empty answers into null and drops the @ sign", () => {
    expect(
      toRegistrationPayload({
        ...validAnswers,
        fullName: "  Budi Santoso ",
        email: " Budi@Example.Test ",
        instagramHandle: "@budi.runs",
        note: "",
        firstTime: "no",
      }),
    ).toEqual({
      fullName: "Budi Santoso",
      email: "budi@example.test",
      whatsappNumber: "+628123456789",
      instagramHandle: "budi.runs",
      distance: "5K",
      paceGroup: "Easy",
      isFirstTime: false,
      note: null,
    });
  });

  it("keeps a note and sends null for choices the run did not offer", () => {
    expect(
      toRegistrationPayload({
        ...validAnswers,
        distance: "",
        paceGroup: "",
        note: " Bringing a friend ",
      }),
    ).toMatchObject({
      distance: null,
      paceGroup: null,
      note: "Bringing a friend",
      isFirstTime: true,
    });
  });
});
