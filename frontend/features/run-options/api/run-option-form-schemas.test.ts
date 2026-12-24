import {
  distanceOptionFormSchema,
  paceOptionFormSchema,
  parseDistanceAmount,
  toDistanceFormValues,
} from "./run-option-form-schemas";

function distanceMessage(amount: string): string | undefined {
  const result = distanceOptionFormSchema.safeParse({ amount, unit: "k" });
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe("distance form", () => {
  it("reads a comma as the decimal sign", () => {
    expect(parseDistanceAmount(" 2,5 ")).toBe(2.5);
    expect(parseDistanceAmount("15")).toBe(15);
  });

  it("accepts whole numbers and up to two decimals", () => {
    for (const amount of ["15", "2.5", "2,5", "0.75", "1000"]) {
      expect(distanceMessage(amount)).toBeUndefined();
    }
  });

  it("explains what is wrong", () => {
    expect(distanceMessage("")).toMatch(/Enter the distance/);
    expect(distanceMessage("abc")).toMatch(/at most two decimals/);
    expect(distanceMessage("1.234")).toMatch(/at most two decimals/);
    expect(distanceMessage("0")).toMatch(/more than 0/);
    expect(distanceMessage("1001")).toMatch(/at most 1000/);
  });

  it("fills the form from an existing option", () => {
    expect(toDistanceFormValues({ id: "d1", amount: 2.5, unit: "meter", label: "2.5m" })).toEqual({
      amount: "2.5",
      unit: "meter",
    });
  });
});

describe("pace group form", () => {
  it("needs a name of at most 30 characters", () => {
    expect(paceOptionFormSchema.safeParse({ name: "Easy" }).success).toBe(true);
    expect(paceOptionFormSchema.safeParse({ name: "  " }).success).toBe(false);
    expect(paceOptionFormSchema.safeParse({ name: "x".repeat(31) }).success).toBe(false);
  });
});
