"use client";

import { ImagePlus } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { ApiError } from "@/lib/api/api-error";

import { uploadMedia } from "../api/media-upload-api";
import {
  buildAcceptedContentTypes,
  checkMediaFile,
  isVideoPurpose,
  type AcceptedMediaPurposes,
} from "../api/media-upload-rules";

export interface UploadedMediaValue {
  mediaAssetId: string;
  publicUrl: string;
  /** Whether the chosen file is a video, so the preview can play it. */
  isVideo: boolean;
}

interface MediaUploadFieldProps {
  label: string;
  accepted: AcceptedMediaPurposes;
  value: UploadedMediaValue | null;
  onChange: (value: UploadedMediaValue | null) => void;
  onBusyChange?: (isBusy: boolean) => void;
  hint?: string;
  /** Drawn on top of the preview, for example the focus point of a hero slide. */
  previewOverlay?: ReactNode;
  /** Which shape the preview has, for example "aspect-video" or "aspect-[4/5]". */
  previewAspectClassName?: string;
  isRemovable?: boolean;
}

/** Chooses a picture (or a video), checks it, uploads it and shows a preview. */
export function MediaUploadField({
  label,
  accepted,
  value,
  onChange,
  onBusyChange,
  hint,
  previewOverlay,
  previewAspectClassName = "aspect-video",
  isRemovable = true,
}: MediaUploadFieldProps) {
  const fieldId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChosen = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosenFile = event.target.files?.[0];
    event.target.value = "";
    if (!chosenFile) {
      return;
    }

    const fileCheck = checkMediaFile(chosenFile, accepted);
    if (!fileCheck.isUsable) {
      setErrorMessage(fileCheck.problem);
      toast.error(fileCheck.problem);
      return;
    }

    setErrorMessage(null);
    setIsUploading(true);
    onBusyChange?.(true);
    try {
      const uploadedMedia = await uploadMedia({ purpose: fileCheck.purpose, file: chosenFile });
      onChange({ ...uploadedMedia, isVideo: isVideoPurpose(fileCheck.purpose) });
      toast.success(`${label} uploaded.`);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "The upload failed. Please try again.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsUploading(false);
      onBusyChange?.(false);
    }
  };

  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint ? hintId : null, errorMessage ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold">{label}</p>
      {value ? (
        <div
          className={`relative w-full max-w-md overflow-hidden rounded-(--radius-input) border border-border ${previewAspectClassName}`}
        >
          {value.isVideo ? (
            <video
              src={value.publicUrl}
              aria-label={`Preview of ${label}`}
              muted
              loop
              playsInline
              autoPlay
              className="size-full object-cover"
            />
          ) : (
            <ImageWithPlaceholder
              src={value.publicUrl}
              alt={`Preview of ${label}`}
              width={640}
              height={360}
              iconClassName="size-12"
              showMessage
              className="size-full object-cover"
            />
          )}
          {previewOverlay}
        </div>
      ) : null}
      <input
        ref={fileInputRef}
        type="file"
        accept={buildAcceptedContentTypes(accepted).join(",")}
        aria-label={`${label} file`}
        aria-describedby={describedBy || undefined}
        className="sr-only"
        tabIndex={-1}
        onChange={handleFileChosen}
        disabled={isUploading}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="small"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" className="size-4" />
          {isUploading ? "Uploading…" : value ? "Replace file" : "Choose file"}
        </Button>
        {value && isRemovable ? (
          <Button
            variant="ghost"
            size="small"
            disabled={isUploading}
            aria-label={`Remove ${label}`}
            onClick={() => onChange(null)}
          >
            Remove
          </Button>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-accent">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
