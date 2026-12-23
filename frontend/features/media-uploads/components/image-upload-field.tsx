"use client";

import { ImagePlus } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { ApiError } from "@/lib/api/api-error";

import { ALLOWED_IMAGE_CONTENT_TYPES, validateImageFile } from "../api/image-upload-rules";
import { uploadImage, type ImagePurpose } from "../api/media-upload-api";

export interface UploadedImageValue {
  mediaAssetId: string;
  publicUrl: string;
}

interface ImageUploadFieldProps {
  label: string;
  purpose: ImagePurpose;
  /**
   * The date the run is held (YYYY-MM-DD). Images are saved in a folder named after it, so the
   * field cannot be used until the date is known.
   */
  runDate: string;
  value: UploadedImageValue | null;
  onChange: (value: UploadedImageValue | null) => void;
  /** Tells the form that an upload is running, so it can wait before saving. */
  onBusyChange?: (isBusy: boolean) => void;
  hint?: string;
}

/** Chooses an image, checks it, uploads it and shows a preview. Remove clears the choice. */
export function ImageUploadField({
  label,
  purpose,
  runDate,
  value,
  onChange,
  onBusyChange,
  hint,
}: ImageUploadFieldProps) {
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

    const problem = validateImageFile(chosenFile);
    if (problem) {
      setErrorMessage(problem);
      toast.error(problem);
      return;
    }

    setErrorMessage(null);
    setIsUploading(true);
    onBusyChange?.(true);
    try {
      onChange(await uploadImage({ purpose, file: chosenFile, runDate }));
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

  const isWaitingForRunDate = runDate === "";
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint || isWaitingForRunDate ? hintId : null, errorMessage ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold">{label}</p>
      {value ? (
        <ImageWithPlaceholder
          src={value.publicUrl}
          alt={`Preview of ${label}`}
          width={640}
          height={360}
          iconClassName="size-12"
          showMessage
          className="aspect-video w-full max-w-md rounded-(--radius-input) border border-border object-cover"
        />
      ) : null}
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_CONTENT_TYPES.join(",")}
        aria-label={`${label} file`}
        aria-describedby={describedBy || undefined}
        className="sr-only"
        tabIndex={-1}
        onChange={handleFileChosen}
        disabled={isUploading || isWaitingForRunDate}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="small"
          disabled={isUploading || isWaitingForRunDate}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" className="size-4" />
          {isUploading ? "Uploading…" : value ? "Replace image" : "Choose image"}
        </Button>
        {value ? (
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
      {isWaitingForRunDate ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          Choose the date of the run first. Its images are saved in a folder named after that date.
        </p>
      ) : hint ? (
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
