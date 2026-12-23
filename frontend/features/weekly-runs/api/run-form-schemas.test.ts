import { getTodayInJakarta } from "@/lib/format-run-date";

import {
  buildRunFormSchema,
  EMPTY_RUN_FORM_VALUES,
  parseOptionList,
  toRunFormValues,
  toRunRequestBody,
  type RunFormValues,
} from "./run-form-schemas";
import { buildRun } from "../test-support/build-run";

const validValues: RunFormValues = {
  ...EMPTY_RUN_FORM_VALUES,
  title: "Sunday Long Run",
  runDate: "2099-01-04",
  kumpulTime: "06:00",
  meetingPointName: "GBK Gate 5",
};

function messageFor(
  field: keyof RunFormValues,
  changes: Partial<RunFormValues>,
  allowPastDate = false,
): string | undefined {
  const result = buildRunFormSchema({ allowPastDate }).safeParse({ ...validValues, ...changes });
  return result.success ? undefined : result.error.issues.find((i) => i.path[0] === field)?.message;
}

describe("parseOptionList", () => {
  it("splits on commas, trims and drops empty pieces", () => {
    expect(parseOptionList(" 5K, 8K ,,10K ,")).toEqual(["5K", "8K", "10K"]);
    expect(parseOptionList("")).toEqual([]);
  });
});

describe("run form schema", () => {
  it("accepts a minimal run", () => {
    expect(buildRunFormSchema({ allowPastDate: false }).safeParse(validValues).success).toBe(true);
  });

  it("needs a title, a meeting point, a date and a time", () => {
    expect(messageFor("title", { title: "  " })).toBe("Enter a title for the run.");
    expect(messageFor("title", { title: "x".repeat(121) })).toMatch(/at most 120/);
    expect(messageFor("meetingPointName", { meetingPointName: "" })).toBe(
      "Enter where everyone meets.",
    );
    expect(messageFor("runDate", { runDate: "" })).toBe("Choose the date of the run.");
    expect(messageFor("runDate", { runDate: "2026-02-31x" })).toBe("Choose a real date.");
    expect(messageFor("kumpulTime", { kumpulTime: "" })).toMatch(/Choose the time/);
    expect(messageFor("kumpulTime", { kumpulTime: "25:00" })).toMatch(/Choose the time/);
  });

  it("does not allow a past date for a new run but allows it when editing", () => {
    expect(messageFor("runDate", { runDate: "2000-01-01" })).toBe(
      "The date cannot be in the past.",
    );
    expect(messageFor("runDate", { runDate: "2000-01-01" }, true)).toBeUndefined();
    expect(messageFor("runDate", { runDate: getTodayInJakarta() })).toBeUndefined();
  });

  it("accepts only web addresses for the links", () => {
    for (const field of ["meetingPointUrl", "routeUrl"] as const) {
      expect(messageFor(field, { [field]: "https://maps.example.test/x" })).toBeUndefined();
      expect(messageFor(field, { [field]: "" })).toBeUndefined();
      expect(messageFor(field, { [field]: "javascript:alert(1)" })).toMatch(/web address/);
      expect(messageFor(field, { [field]: "not a link" })).toMatch(/web address/);
      expect(messageFor(field, { [field]: `https://e.test/${"a".repeat(500)}` })).toMatch(
        /at most 500/,
      );
    }
  });

  it("checks the lists of distances and pace groups", () => {
    expect(messageFor("distanceOptions", { distanceOptions: "5K, 8K, 10K" })).toBeUndefined();
    expect(messageFor("distanceOptions", { distanceOptions: "1,2,3,4,5,6,7,8,9,10,11" })).toMatch(
      /at most 10 distances/,
    );
    expect(messageFor("paceGroups", { paceGroups: `Easy, ${"x".repeat(31)}` })).toMatch(
      /at most 30 characters/,
    );
    expect(messageFor("paceGroups", { paceGroups: "Easy, easy" })).toMatch(/appear twice/);
  });

  it("checks the capacity", () => {
    expect(messageFor("capacity", { capacity: "" })).toBeUndefined();
    expect(messageFor("capacity", { capacity: "30" })).toBeUndefined();
    for (const capacity of ["0", "5001", "-3", "2.5", "abc"]) {
      expect(messageFor("capacity", { capacity })).toMatch(/whole number from 1 to 5000/);
    }
  });

  it("limits the description", () => {
    expect(messageFor("description", { description: "x".repeat(2001) })).toMatch(/at most 2000/);
  });
});

describe("converting between the form and the backend", () => {
  it("turns the form into a request body with lists, numbers and nulls", () => {
    expect(
      toRunRequestBody({
        ...validValues,
        title: "  Sunday Long Run ",
        distanceOptions: "5K, 10K",
        paceGroups: "",
        capacity: "30",
        meetingPointUrl: " https://maps.example.test/x ",
        description: "  ",
        banner: { mediaAssetId: "banner-id", publicUrl: "https://media.example.test/b.webp" },
      }),
    ).toEqual({
      title: "Sunday Long Run",
      kind: "weekly",
      runDate: "2099-01-04",
      kumpulTime: "06:00",
      distanceOptions: ["5K", "10K"],
      paceGroups: [],
      capacity: 30,
      registrationOpen: true,
      meetingPointName: "GBK Gate 5",
      meetingPointUrl: "https://maps.example.test/x",
      routeUrl: null,
      bannerMediaId: "banner-id",
      meetingMapMediaId: null,
      routeMapMediaId: null,
      description: null,
    });
  });

  it("sends no capacity when the field is empty", () => {
    expect(toRunRequestBody(validValues).capacity).toBeNull();
  });

  it("fills the form from a run", () => {
    const values = toRunFormValues(
      buildRun({ capacity: null, description: null, meetingPointUrl: null }),
    );

    expect(values).toMatchObject({
      title: "Sunday Long Run",
      runDate: "2026-12-27",
      kumpulTime: "06:00",
      distanceOptions: "5K, 10K",
      paceGroups: "Easy, Moderate",
      capacity: "",
      description: "",
      meetingPointUrl: "",
      banner: { mediaAssetId: "a1b2c3d4-0000-4000-8000-000000000001" },
      meetingMap: null,
    });
  });

  it("keeps a run unchanged when it goes through the form and back", () => {
    const run = buildRun();
    const body = toRunRequestBody(toRunFormValues(run));

    expect(body).toMatchObject({
      title: run.title,
      distanceOptions: run.distanceOptions,
      paceGroups: run.paceGroups,
      capacity: run.capacity,
      bannerMediaId: run.banner?.mediaAssetId,
    });
  });
});
