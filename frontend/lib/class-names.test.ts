import { joinClassNames } from "./class-names";

describe("joinClassNames", () => {
  it("joins names and skips empty values", () => {
    expect(joinClassNames("a", false, undefined, "b")).toBe("a b");
  });

  it("lets the last Tailwind class win", () => {
    expect(joinClassNames("p-2", "p-4")).toBe("p-4");
  });
});
