import { isValidRevalidateSecret } from "./is-valid-revalidate-secret";

describe("isValidRevalidateSecret", () => {
  it("accepts the matching secret", () => {
    expect(isValidRevalidateSecret("the-secret", "the-secret")).toBe(true);
  });

  it("refuses a wrong, shorter or missing secret", () => {
    expect(isValidRevalidateSecret("the-wrong-one", "the-secret")).toBe(false);
    expect(isValidRevalidateSecret("the", "the-secret")).toBe(false);
    expect(isValidRevalidateSecret(null, "the-secret")).toBe(false);
  });

  it("refuses everything when this site has no secret", () => {
    expect(isValidRevalidateSecret("anything", undefined)).toBe(false);
    expect(isValidRevalidateSecret("", "")).toBe(false);
  });
});
