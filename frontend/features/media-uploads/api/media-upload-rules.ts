import type { MediaPurpose } from "./media-upload-api";

const MEGABYTE = 1024 * 1024;

const IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_CONTENT_TYPES = ["video/mp4", "video/quicktime"];

/** The same limits the backend enforces for hero and gallery files (see the PRD). */
export const MEDIA_FILE_RULES = {
  "hero-slide-image": { maxSizeInMegabytes: 15, contentTypes: IMAGE_CONTENT_TYPES },
  "hero-slide-video": { maxSizeInMegabytes: 50, contentTypes: VIDEO_CONTENT_TYPES },
  "gallery-photo": { maxSizeInMegabytes: 15, contentTypes: IMAGE_CONTENT_TYPES },
  "gallery-video": { maxSizeInMegabytes: 100, contentTypes: VIDEO_CONTENT_TYPES },
} as const;

type FlexibleMediaPurpose = keyof typeof MEDIA_FILE_RULES;

/** Which purposes a field accepts: a picture one and, when videos are allowed, a video one. */
export interface AcceptedMediaPurposes {
  imagePurpose: Extract<MediaPurpose, FlexibleMediaPurpose>;
  videoPurpose?: Extract<MediaPurpose, FlexibleMediaPurpose>;
}

export function buildAcceptedContentTypes(accepted: AcceptedMediaPurposes): string[] {
  return [
    ...MEDIA_FILE_RULES[accepted.imagePurpose].contentTypes,
    ...(accepted.videoPurpose ? MEDIA_FILE_RULES[accepted.videoPurpose].contentTypes : []),
  ];
}

export type MediaFileCheck =
  { isUsable: true; purpose: FlexibleMediaPurpose } | { isUsable: false; problem: string };

/** Chooses the upload purpose from the file type and checks the type and size limits. */
export function checkMediaFile(file: File, accepted: AcceptedMediaPurposes): MediaFileCheck {
  const purpose = [accepted.imagePurpose, accepted.videoPurpose].find(
    (candidate): candidate is FlexibleMediaPurpose =>
      candidate !== undefined &&
      (MEDIA_FILE_RULES[candidate].contentTypes as readonly string[]).includes(file.type),
  );
  if (!purpose) {
    return {
      isUsable: false,
      problem: accepted.videoPurpose
        ? "Use a JPG, PNG or WebP picture, or an MP4 or MOV video."
        : "Use a JPG, PNG or WebP picture.",
    };
  }
  if (file.size === 0) {
    return { isUsable: false, problem: "This file is empty. Choose another one." };
  }
  const { maxSizeInMegabytes } = MEDIA_FILE_RULES[purpose];
  if (file.size > maxSizeInMegabytes * MEGABYTE) {
    return {
      isUsable: false,
      problem: `The file is larger than ${maxSizeInMegabytes} MB. Choose a smaller one.`,
    };
  }
  return { isUsable: true, purpose };
}

export function isVideoPurpose(purpose: MediaPurpose): boolean {
  return purpose === "hero-slide-video" || purpose === "gallery-video";
}
