import { generateTemporaryPassword } from "./generate-temporary-password";

describe("generateTemporaryPassword", () => {
  it("makes a 16 character password with a letter and a digit and no look-alike characters", () => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const password = generateTemporaryPassword();

      expect(password).toHaveLength(16);
      expect(password).toMatch(/[A-Za-z]/);
      expect(password).toMatch(/\d/);
      expect(password).not.toMatch(/[0OIl1]/);
    }
  });

  it("makes a different password every time", () => {
    expect(generateTemporaryPassword()).not.toBe(generateTemporaryPassword());
  });
});
