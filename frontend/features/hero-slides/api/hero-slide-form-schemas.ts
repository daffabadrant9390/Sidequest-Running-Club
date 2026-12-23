import { z } from "zod";

import type { UploadedMediaValue } from "@/features/media-uploads/components/media-upload-field";

import type { HeroSlideRequestBody } from "./hero-slide-api";
import type { HeroSlide } from "./hero-slide-schemas";

function isWebAddress(text: string): boolean {
  try {
    const { protocol } = new URL(text);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

const mediaValueSchema = z.object({
  mediaAssetId: z.string(),
  publicUrl: z.string(),
  isVideo: z.boolean(),
});

export const heroSlideFormSchema = z
  .object({
    headline: z.string().trim().min(1, "Enter a headline.").max(80, "Use at most 80 characters."),
    subtitle: z.string().trim().max(200, "Use at most 200 characters."),
    buttonLabel: z.string().trim().max(30, "Use at most 30 characters."),
    buttonUrl: z
      .string()
      .trim()
      .max(500, "The address is too long.")
      .refine((text) => text === "" || text.startsWith("/") || isWebAddress(text), {
        message: "Use a web address that starts with https://, or a page such as /weekly-run.",
      }),
    altText: z
      .string()
      .trim()
      .min(1, "Describe the picture for people who cannot see it.")
      .max(200, "Use at most 200 characters."),
    focusX: z.number().min(0).max(100),
    focusY: z.number().min(0).max(100),
    active: z.boolean(),
    desktopMedia: mediaValueSchema.nullable(),
    mobileMedia: mediaValueSchema.nullable(),
  })
  .superRefine((values, context) => {
    if (!values.desktopMedia) {
      context.addIssue({
        code: "custom",
        path: ["desktopMedia"],
        message: "Choose the picture or video for desktop.",
      });
    }
    if (values.buttonLabel !== "" && values.buttonUrl === "") {
      context.addIssue({
        code: "custom",
        path: ["buttonUrl"],
        message: "Add where the button goes, or remove its label.",
      });
    }
    if (values.buttonUrl !== "" && values.buttonLabel === "") {
      context.addIssue({
        code: "custom",
        path: ["buttonLabel"],
        message: "Add the text of the button, or remove its address.",
      });
    }
  });

export type HeroSlideFormValues = z.infer<typeof heroSlideFormSchema>;

export const EMPTY_HERO_SLIDE_FORM_VALUES: HeroSlideFormValues = {
  headline: "",
  subtitle: "",
  buttonLabel: "",
  buttonUrl: "",
  altText: "",
  focusX: 50,
  focusY: 50,
  active: true,
  desktopMedia: null,
  mobileMedia: null,
};

/** The focus point grid has three steps in each direction: 0, 50 and 100 percent. */
export function snapToFocusStep(percent: number): 0 | 50 | 100 {
  if (percent < 25) {
    return 0;
  }
  return percent > 75 ? 100 : 50;
}

function toMediaValue(media: HeroSlide["desktopMedia"]): UploadedMediaValue | null {
  if (!media?.publicUrl) {
    return null;
  }
  return {
    mediaAssetId: media.id,
    publicUrl: media.publicUrl,
    isVideo: media.mediaKind === "video",
  };
}

export function toHeroSlideFormValues(slide: HeroSlide): HeroSlideFormValues {
  return {
    headline: slide.headline,
    subtitle: slide.subtitle ?? "",
    buttonLabel: slide.buttonLabel ?? "",
    buttonUrl: slide.buttonUrl ?? "",
    altText: slide.altText,
    focusX: snapToFocusStep(slide.focusX),
    focusY: snapToFocusStep(slide.focusY),
    active: slide.active,
    desktopMedia: toMediaValue(slide.desktopMedia),
    mobileMedia: toMediaValue(slide.mobileMedia),
  };
}

/** Call only with values that passed the schema, so the desktop media is there. */
export function toHeroSlideRequestBody(values: HeroSlideFormValues): HeroSlideRequestBody {
  const emptyToNull = (text: string) => (text === "" ? null : text);
  return {
    headline: values.headline,
    subtitle: emptyToNull(values.subtitle),
    buttonLabel: emptyToNull(values.buttonLabel),
    buttonUrl: emptyToNull(values.buttonUrl),
    desktopMediaId: values.desktopMedia?.mediaAssetId ?? "",
    mobileMediaId: values.mobileMedia?.mediaAssetId ?? null,
    altText: values.altText,
    focusX: values.focusX,
    focusY: values.focusY,
    active: values.active,
  };
}
