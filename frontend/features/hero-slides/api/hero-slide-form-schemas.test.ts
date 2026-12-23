import { buildHeroSlide } from "../test-support/build-hero-slide";
import {
  EMPTY_HERO_SLIDE_FORM_VALUES,
  heroSlideFormSchema,
  snapToFocusStep,
  toHeroSlideFormValues,
  toHeroSlideRequestBody,
  type HeroSlideFormValues,
} from "./hero-slide-form-schemas";

const MEDIA = { mediaAssetId: "m1", publicUrl: "https://x.test/a.webp", isVideo: false };
const VALID: HeroSlideFormValues = {
  ...EMPTY_HERO_SLIDE_FORM_VALUES,
  headline: "Run with us",
  altText: "Runners",
  desktopMedia: MEDIA,
};

function messagesFor(values: HeroSlideFormValues): string[] {
  const result = heroSlideFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("hero slide form", () => {
  it("accepts a slide with a headline, alt text and desktop media", () => {
    expect(messagesFor(VALID)).toEqual([]);
    expect(
      messagesFor({ ...VALID, buttonLabel: "Join", buttonUrl: "https://example.test" }),
    ).toEqual([]);
    expect(messagesFor({ ...VALID, buttonLabel: "Join", buttonUrl: "/weekly-run" })).toEqual([]);
  });

  it("asks for the required fields", () => {
    expect(messagesFor(EMPTY_HERO_SLIDE_FORM_VALUES)).toEqual(
      expect.arrayContaining([
        "Enter a headline.",
        "Describe the picture for people who cannot see it.",
        "Choose the picture or video for desktop.",
      ]),
    );
  });

  it("wants the button text and address together", () => {
    expect(messagesFor({ ...VALID, buttonLabel: "Join" })).toContain(
      "Add where the button goes, or remove its label.",
    );
    expect(messagesFor({ ...VALID, buttonUrl: "/weekly-run" })).toContain(
      "Add the text of the button, or remove its address.",
    );
  });

  it("refuses a button address that is not a web address or a page", () => {
    expect(
      messagesFor({ ...VALID, buttonLabel: "Join", buttonUrl: "javascript:alert(1)" }),
    ).toEqual([expect.stringContaining("Use a web address")]);
  });

  it("snaps a focus value to the nearest step of the grid", () => {
    expect([0, 20, 30, 70, 80, 100].map(snapToFocusStep)).toEqual([0, 0, 50, 50, 100, 100]);
  });

  it("turns a slide into form values and back into a request", () => {
    const slide = buildHeroSlide({
      subtitle: null,
      buttonLabel: null,
      buttonUrl: null,
      focusX: 20,
      mobileMedia: { id: "mob", mediaKind: "image", publicUrl: "https://x.test/m.webp" },
      desktopMedia: { id: "vid", mediaKind: "video", publicUrl: "https://x.test/v.mp4" },
    });

    const formValues = toHeroSlideFormValues(slide);
    expect(formValues).toMatchObject({
      subtitle: "",
      focusX: 0,
      desktopMedia: { mediaAssetId: "vid", isVideo: true },
      mobileMedia: { mediaAssetId: "mob", isVideo: false },
    });
    expect(toHeroSlideRequestBody(formValues)).toEqual({
      headline: "Run with us",
      subtitle: null,
      buttonLabel: null,
      buttonUrl: null,
      desktopMediaId: "vid",
      mobileMediaId: "mob",
      altText: "Runners at sunrise",
      focusX: 0,
      focusY: 50,
      active: true,
    });
  });

  it("treats media without an address as missing", () => {
    const formValues = toHeroSlideFormValues(
      buildHeroSlide({
        desktopMedia: { id: "x", mediaKind: "image", publicUrl: null },
        mobileMedia: null,
      }),
    );
    expect(formValues.desktopMedia).toBeNull();
    expect(toHeroSlideRequestBody(formValues).desktopMediaId).toBe("");
  });
});
