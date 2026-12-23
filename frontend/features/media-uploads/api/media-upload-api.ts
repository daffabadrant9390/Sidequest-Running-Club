import { z } from "zod";

import { ApiError } from "@/lib/api/api-error";
import { requestJson } from "@/lib/api/request-json";

export type ImagePurpose = "weekly-run-banner" | "weekly-run-map";

/** Every kind of file the dashboard can upload. The backend decides the folder from this. */
export type MediaPurpose =
  ImagePurpose | "hero-slide-image" | "hero-slide-video" | "gallery-photo" | "gallery-video";

const mediaAssetSchema = z.object({
  id: z.string(),
  status: z.string(),
  publicUrl: z.string().nullable(),
});

const createUploadResponseSchema = z.object({
  mediaAsset: mediaAssetSchema,
  upload: z.object({
    url: z.string(),
    method: z.literal("PUT"),
    headers: z.record(z.string(), z.string()),
    expiresInSeconds: z.number(),
  }),
});

const completeUploadResponseSchema = z.object({ mediaAsset: mediaAssetSchema });

export interface UploadedMedia {
  mediaAssetId: string;
  publicUrl: string;
}

/**
 * Uploads an image or a video in three steps: ask the backend for a one-time upload address, send the file
 * straight to Cloudflare R2 with it, then tell the backend the file arrived. The backend then
 * makes the optimised copy that visitors load.
 */
export async function uploadMedia(input: {
  purpose: MediaPurpose;
  file: File;
  /** The date the run is held (YYYY-MM-DD). Only run images need it: they go in that date's folder. */
  runDate?: string;
}): Promise<UploadedMedia> {
  const { file, purpose, runDate } = input;
  const { mediaAsset, upload } = await requestJson({
    path: "/api/media-assets/uploads",
    method: "POST",
    body: {
      purpose,
      originalFileName: file.name,
      contentType: file.type,
      sizeInBytes: file.size,
      ...(runDate ? { runDate } : {}),
    },
    responseSchema: createUploadResponseSchema,
  });

  let storageResponse: Response;
  try {
    storageResponse = await fetch(upload.url, {
      method: upload.method,
      headers: upload.headers,
      body: file,
    });
  } catch {
    throw new ApiError(
      0,
      "UPLOAD_FAILED",
      "The image could not be sent. Check your connection and try again.",
    );
  }
  if (!storageResponse.ok) {
    throw new ApiError(
      storageResponse.status,
      "UPLOAD_FAILED",
      "The storage did not accept the image. Please try again.",
    );
  }

  const { mediaAsset: readyMediaAsset } = await requestJson({
    path: `/api/media-assets/${mediaAsset.id}/complete-upload`,
    method: "POST",
    responseSchema: completeUploadResponseSchema,
  });
  if (!readyMediaAsset.publicUrl) {
    throw new ApiError(500, "UPLOAD_NOT_READY", "The file is not ready yet. Please try again.");
  }
  return { mediaAssetId: readyMediaAsset.id, publicUrl: readyMediaAsset.publicUrl };
}

/** Uploads a run banner or map. The image is saved in the folder of the run date. */
export async function uploadImage(input: {
  purpose: ImagePurpose;
  file: File;
  runDate: string;
}): Promise<UploadedMedia> {
  return uploadMedia(input);
}
