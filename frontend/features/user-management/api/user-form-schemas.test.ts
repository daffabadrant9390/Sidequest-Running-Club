import {
  createUserFormSchema,
  resetPasswordFormSchema,
  temporaryPasswordSchema,
} from "./user-form-schemas";

const validPerson = {
  displayName: "Rina Putri",
  email: "rina@example.test",
  phoneNumber: "+628123456789",
  role: "member" as const,
  temporaryPassword: "Lari-pagi-2026",
};

function firstMessageFor(field: string, input: Record<string, unknown>): string | undefined {
  const result = createUserFormSchema.safeParse({ ...validPerson, ...input });
  return result.success ? undefined : result.error.issues.find((i) => i.path[0] === field)?.message;
}

describe("create user form schema", () => {
  it("accepts a complete person", () => {
    expect(createUserFormSchema.safeParse(validPerson).success).toBe(true);
  });

  it("accepts names with accents, apostrophes, dots and hyphens", () => {
    for (const displayName of ["Siti Nur-Aini", "D'Angelo Jr.", "José Muñoz"]) {
      expect(firstMessageFor("displayName", { displayName })).toBeUndefined();
    }
  });

  it("rejects an empty, a too short and a made up name", () => {
    expect(firstMessageFor("displayName", { displayName: "   " })).toBe("Enter the person's name.");
    expect(firstMessageFor("displayName", { displayName: "A" })).toBe(
      "The name needs at least 2 characters.",
    );
    expect(firstMessageFor("displayName", { displayName: "12345" })).toMatch(/letters only/);
    expect(firstMessageFor("displayName", { displayName: "Rina<script>" })).toMatch(/letters only/);
    expect(firstMessageFor("displayName", { displayName: "R".repeat(101) })).toMatch(/at most 100/);
  });

  it("rejects an empty and a malformed email", () => {
    expect(firstMessageFor("email", { email: "" })).toBe("Enter the email address.");
    for (const email of ["rina", "rina@", "rina@example", "@example.test", "ri na@example.test"]) {
      expect(firstMessageFor("email", { email })).toMatch(/valid email/);
    }
    expect(firstMessageFor("email", { email: `${"a".repeat(200)}@example.test` })).toMatch(
      /at most 200/,
    );
  });

  it("does not need a phone number but checks one that is given", () => {
    expect(firstMessageFor("phoneNumber", { phoneNumber: undefined })).toBeUndefined();
    expect(firstMessageFor("phoneNumber", { phoneNumber: "" })).toBeUndefined();
    expect(firstMessageFor("phoneNumber", { phoneNumber: "+62812" })).toMatch(/valid phone number/);
  });

  it("only accepts the two roles", () => {
    expect(firstMessageFor("role", { role: "owner" })).toBeDefined();
  });
});

describe("temporary password schema", () => {
  it("accepts a strong password", () => {
    expect(temporaryPasswordSchema.safeParse("Lari-pagi-2026").success).toBe(true);
  });

  it.each([
    ["", "Enter a temporary password."],
    ["Short1", "Use at least 12 characters."],
    ["x".repeat(201) + "1", "Use at most 200 characters."],
    ["has a space 1234", "Do not use spaces."],
    ["123456789012", "Include at least one letter."],
    ["abcdefghijkl", "Include at least one number."],
  ])("rejects %j", (password, message) => {
    const result = temporaryPasswordSchema.safeParse(password);

    expect(result.success ? undefined : result.error.issues[0]?.message).toBe(message);
  });

  it("is used by the reset form", () => {
    expect(resetPasswordFormSchema.safeParse({ temporaryPassword: "short" }).success).toBe(false);
  });
});
