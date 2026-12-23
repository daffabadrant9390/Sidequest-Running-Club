import { changePasswordFormSchema, logInFormSchema } from "./authentication-form-schemas";

describe("logInFormSchema", () => {
  it("accepts an email and a password", () => {
    expect(logInFormSchema.safeParse({ email: " a@b.test ", password: "x" }).success).toBe(true);
  });

  it("asks for both fields", () => {
    const result = logInFormSchema.safeParse({ email: "", password: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a bad email", () => {
    expect(logInFormSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
  });
});

describe("changePasswordFormSchema", () => {
  const valid = {
    currentPassword: "old-password-1",
    newPassword: "a-brand-new-password",
    confirmNewPassword: "a-brand-new-password",
  };

  it("accepts matching long passwords", () => {
    expect(changePasswordFormSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a short password", () => {
    const result = changePasswordFormSchema.safeParse({
      ...valid,
      newPassword: "short",
      confirmNewPassword: "short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects passwords that do not match", () => {
    const result = changePasswordFormSchema.safeParse({
      ...valid,
      confirmNewPassword: "different-password",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a new password equal to the current one", () => {
    const result = changePasswordFormSchema.safeParse({
      currentPassword: "same-password-123",
      newPassword: "same-password-123",
      confirmNewPassword: "same-password-123",
    });
    expect(result.success).toBe(false);
  });
});
