import { isValidRevalidationSecret } from "./is-valid-revalidation-secret";

describe("isValidRevalidationSecret", () => {
  it("accepts the matching secret", () => {
    expect(isValidRevalidationSecret("the-secret", "the-secret")).toBe(true);
  });

  it("refuses a wrong, shorter or missing secret", () => {
    expect(isValidRevalidationSecret("the-wrong-one", "the-secret")).toBe(false);
    expect(isValidRevalidationSecret("the", "the-secret")).toBe(false);
    expect(isValidRevalidationSecret(null, "the-secret")).toBe(false);
  });

  it("refuses everything when this site has no secret", () => {
    expect(isValidRevalidationSecret("anything", undefined)).toBe(false);
    expect(isValidRevalidationSecret("", "")).toBe(false);
  });
});
