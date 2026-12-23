import { z } from "zod";

import { getTodayInJakarta } from "@/lib/format-run-date";

import type { RunRequestBody } from "./weekly-runs-api";
import type { Run } from "./run-schemas";

const MAX_OPTIONS = 10;
const MAX_OPTION_LENGTH = 30;

const uploadedImageSchema = z.object({ mediaAssetId: z.string(), publicUrl: z.string() });

export type UploadedImage = z.infer<typeof uploadedImageSchema>;

/** "5K, 8K,10K" becomes ["5K", "8K", "10K"]. Empty pieces are dropped. */
export function parseOptionList(rawText: string): string[] {
  return rawText
    .split(",")
    .map((option) => option.trim())
    .filter((option) => option !== "");
}

function isWebAddress(text: string): boolean {
  try {
    const { protocol } = new URL(text);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/** Optional. When it is filled in it must be a web address that starts with http:// or https://. */
const optionalWebAddressSchema = z
  .string()
  .trim()
  .refine((text) => text === "" || isWebAddress(text), {
    message: "Enter a web address that starts with https://.",
  })
  .refine((text) => text.length <= 500, {
    message: "The address can have at most 500 characters.",
  });

function optionListSchema(whatTheyAre: string) {
  return z
    .string()
    .refine((rawText) => parseOptionList(rawText).length <= MAX_OPTIONS, {
      message: `Add at most ${MAX_OPTIONS} ${whatTheyAre}.`,
    })
    .refine(
      (rawText) => parseOptionList(rawText).every((option) => option.length <= MAX_OPTION_LENGTH),
      { message: `Each option can have at most ${MAX_OPTION_LENGTH} characters.` },
    )
    .refine(
      (rawText) => {
        const options = parseOptionList(rawText).map((option) => option.toLowerCase());
        return new Set(options).size === options.length;
      },
      { message: "Remove the options that appear twice." },
    );
}

function isRealDate(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`));
}

/** New runs cannot be planned in the past. Old runs can still be edited. */
export function buildRunFormSchema({ allowPastDate }: { allowPastDate: boolean }) {
  return z.object({
    title: z
      .string()
      .trim()
      .min(1, "Enter a title for the run.")
      .max(120, "The title can have at most 120 characters."),
    kind: z.enum(["weekly", "special"]),
    runDate: z
      .string()
      .min(1, "Choose the date of the run.")
      .refine(isRealDate, { message: "Choose a real date." })
      .refine((runDate) => allowPastDate || runDate >= getTodayInJakarta(), {
        message: "The date cannot be in the past.",
      }),
    kumpulTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose the time everyone gathers, for example 06:00."),
    meetingPointName: z
      .string()
      .trim()
      .min(1, "Enter where everyone meets.")
      .max(120, "The name can have at most 120 characters."),
    meetingPointUrl: optionalWebAddressSchema,
    routeUrl: optionalWebAddressSchema,
    distanceOptions: optionListSchema("distances"),
    paceGroups: optionListSchema("pace groups"),
    capacity: z
      .string()
      .trim()
      .refine(
        (text) => text === "" || (/^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= 5000),
        { message: "Enter a whole number from 1 to 5000, or leave it empty for no limit." },
      ),
    registrationOpen: z.boolean(),
    description: z.string().trim().max(2000, "The description can have at most 2000 characters."),
    banner: uploadedImageSchema.nullable(),
    meetingMap: uploadedImageSchema.nullable(),
    routeMap: uploadedImageSchema.nullable(),
  });
}

export type RunFormValues = z.infer<ReturnType<typeof buildRunFormSchema>>;

export const EMPTY_RUN_FORM_VALUES: RunFormValues = {
  title: "",
  kind: "weekly",
  runDate: "",
  kumpulTime: "",
  meetingPointName: "",
  meetingPointUrl: "",
  routeUrl: "",
  distanceOptions: "",
  paceGroups: "",
  capacity: "",
  registrationOpen: true,
  description: "",
  banner: null,
  meetingMap: null,
  routeMap: null,
};

function toUploadedImage(media: Run["banner"]): UploadedImage | null {
  return media ? { mediaAssetId: media.mediaAssetId, publicUrl: media.publicUrl } : null;
}

export function toRunFormValues(run: Run): RunFormValues {
  return {
    title: run.title,
    kind: run.kind,
    runDate: run.runDate,
    kumpulTime: run.kumpulTime,
    meetingPointName: run.meetingPointName,
    meetingPointUrl: run.meetingPointUrl ?? "",
    routeUrl: run.routeUrl ?? "",
    distanceOptions: run.distanceOptions.join(", "),
    paceGroups: run.paceGroups.join(", "),
    capacity: run.capacity === null ? "" : String(run.capacity),
    registrationOpen: run.registrationOpen,
    description: run.description ?? "",
    banner: toUploadedImage(run.banner),
    meetingMap: toUploadedImage(run.meetingMap),
    routeMap: toUploadedImage(run.routeMap),
  };
}

/** Turns the form (all text) into what the backend expects: numbers, lists and nulls. */
export function toRunRequestBody(values: RunFormValues): RunRequestBody {
  return {
    title: values.title.trim(),
    kind: values.kind,
    runDate: values.runDate,
    kumpulTime: values.kumpulTime,
    distanceOptions: parseOptionList(values.distanceOptions),
    paceGroups: parseOptionList(values.paceGroups),
    capacity: values.capacity.trim() === "" ? null : Number(values.capacity),
    registrationOpen: values.registrationOpen,
    meetingPointName: values.meetingPointName.trim(),
    meetingPointUrl: values.meetingPointUrl.trim() || null,
    routeUrl: values.routeUrl.trim() || null,
    bannerMediaId: values.banner?.mediaAssetId ?? null,
    meetingMapMediaId: values.meetingMap?.mediaAssetId ?? null,
    routeMapMediaId: values.routeMap?.mediaAssetId ?? null,
    description: values.description.trim() || null,
  };
}
