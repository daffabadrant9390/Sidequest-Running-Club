import {
  siteSettingsFormSchema,
  toSiteSettingsFormValues,
  toSiteSettingsRequestBody,
} from "./site-settings-form-schemas";

const EMPTY_VALUES = {
  contactEmail: "",
  whatsappNumber: "",
  whatsappChannelUrl: "",
  instagramHandle: "",
  threadsHandle: "",
  stravaClubUrl: "",
  footerLine: "",
};

describe("site settings form", () => {
  it("accepts an empty form and a filled one", () => {
    expect(siteSettingsFormSchema.safeParse(EMPTY_VALUES).success).toBe(true);
    expect(
      siteSettingsFormSchema.safeParse({
        contactEmail: "hello@sidequest.id",
        whatsappNumber: "0812-3456-7890",
        whatsappChannelUrl: "https://whatsapp.com/channel/abc",
        instagramHandle: "@sidequestrunners",
        threadsHandle: "sidequest.runners",
        stravaClubUrl: "https://strava.com/clubs/1",
        footerLine: "No pace. No pressure.",
      }).success,
    ).toBe(true);
  });

  it.each([
    ["contactEmail", "nope"],
    ["whatsappNumber", "12345"],
    ["whatsappChannelUrl", "javascript:alert(1)"],
    ["instagramHandle", "has spaces"],
    ["threadsHandle", "a/b"],
    ["stravaClubUrl", "strava.com"],
    ["footerLine", "x".repeat(201)],
  ])("rejects a wrong %s", (fieldName, wrongValue) => {
    const result = siteSettingsFormSchema.safeParse({ ...EMPTY_VALUES, [fieldName]: wrongValue });
    expect(result.success).toBe(false);
  });

  it("rejects a web address that is too long", () => {
    const longAddress = `https://example.test/${"a".repeat(500)}`;
    expect(
      siteSettingsFormSchema.safeParse({ ...EMPTY_VALUES, stravaClubUrl: longAddress }).success,
    ).toBe(false);
  });

  it("turns settings into form values and back, with empty fields as null", () => {
    expect(
      toSiteSettingsFormValues({
        contactEmail: "a@b.test",
        whatsappNumber: null,
        whatsappChannelUrl: null,
        instagramHandle: null,
        threadsHandle: null,
        stravaClubUrl: null,
        footerLine: null,
      }),
    ).toEqual({ ...EMPTY_VALUES, contactEmail: "a@b.test" });
    expect(toSiteSettingsRequestBody({ ...EMPTY_VALUES, footerLine: " Hello " })).toEqual({
      contactEmail: null,
      whatsappNumber: null,
      whatsappChannelUrl: null,
      instagramHandle: null,
      threadsHandle: null,
      stravaClubUrl: null,
      footerLine: "Hello",
    });
  });
});
