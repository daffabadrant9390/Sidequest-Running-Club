import {
  createRegistrationFormSchema,
  isIndonesianMobileNumber,
  toRegistrationPayload,
} from "./registration-form-schema";

const schema = createRegistrationFormSchema({ asksForDistance: true, asksForPaceGroup: true });
const validAnswers = {
  fullName: "Budi Santoso",
  whatsappNumber: "08123456789",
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

describe("isIndonesianMobileNumber", () => {
  it.each(["08123456789", "+628123456789", "628123456789", "0812-3456-7890", "(0812) 3456 789"])(
    "accepts %s",
    (number) => expect(isIndonesianMobileNumber(number)).toBe(true),
  );

  it.each(["", "12345", "0212345678", "+14155550123", "0812abc4567", "081234"])(
    "refuses %s",
    (number) => expect(isIndonesianMobileNumber(number)).toBe(false),
  );
});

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

  it("asks for an Indonesian WhatsApp number", () => {
    expect(messagesFor({ whatsappNumber: "" })).toContain("Enter your WhatsApp number.");
    expect(messagesFor({ whatsappNumber: "12345" })).toContain(
      "Use an Indonesian mobile number, for example 08123456789 or +628123456789.",
    );
  });

  it("lets Instagram stay empty but checks a handle that is typed", () => {
    expect(messagesFor({ instagramHandle: "@sidequest.runners" })).toEqual([]);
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
        instagramHandle: "@budi.runs",
        note: "",
        firstTime: "no",
      }),
    ).toEqual({
      fullName: "Budi Santoso",
      whatsappNumber: "08123456789",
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
