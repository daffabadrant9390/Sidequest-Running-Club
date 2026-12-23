"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { uploadMedia } from "@/features/media-uploads/api/media-upload-api";
import {
  buildAcceptedContentTypes,
  checkMediaFile,
} from "@/features/media-uploads/api/media-upload-rules";
import { ApiError } from "@/lib/api/api-error";

import { createGalleryItem } from "../api/gallery-api";
import { MAX_FILES_PER_UPLOAD } from "../api/gallery-schemas";
import { GALLERY_QUERY_KEY } from "../hooks/use-gallery";
import { GalleryTagChooser } from "./gallery-tag-chooser";
import { SelectedFilePreview } from "./selected-file-preview";

const ACCEPTED_PURPOSES = {
  imagePurpose: "gallery-photo",
  videoPurpose: "gallery-video",
} as const;

type UploadStatus = "waiting" | "uploading" | "done" | "failed";

interface UploadEntry {
  entryId: number;
  file: File;
  status: UploadStatus;
  problem: string | null;
  /** The file can never be uploaded (wrong type or too large), so it is not retried. */
  isRejected: boolean;
}

const STATUS_LABELS: Record<UploadStatus, string> = {
  waiting: "Waiting",
  uploading: "Uploading…",
  done: "Done",
  failed: "Failed",
};

function isUploadable(entry: UploadEntry): boolean {
  return entry.status === "waiting" || (entry.status === "failed" && !entry.isRejected);
}

interface GalleryUploadDialogProps {
  existingTags: string[];
  onClose: () => void;
}

/** Uploads up to 20 photos and videos one after another, each with its own progress and retry. */
export function GalleryUploadDialog({ existingTags, onClose }: GalleryUploadDialogProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nextEntryId = useRef(0);
  const isCancelRequested = useRef(false);
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const [tag, setTag] = useState("");
  const [tagError, setTagError] = useState<string | undefined>(undefined);
  const [isRunning, setIsRunning] = useState(false);

  const updateEntry = (entryId: number, changes: Partial<UploadEntry>) =>
    setEntries((currentEntries) =>
      currentEntries.map((entry) => (entry.entryId === entryId ? { ...entry, ...changes } : entry)),
    );

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const chosenFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    const room = MAX_FILES_PER_UPLOAD - entries.length;
    if (chosenFiles.length > room) {
      toast.error(`You can upload up to ${MAX_FILES_PER_UPLOAD} files at a time.`);
    }
    const newEntries = chosenFiles.slice(0, Math.max(room, 0)).map((file): UploadEntry => {
      const fileCheck = checkMediaFile(file, ACCEPTED_PURPOSES);
      nextEntryId.current += 1;
      return {
        entryId: nextEntryId.current,
        file,
        status: fileCheck.isUsable ? "waiting" : "failed",
        problem: fileCheck.isUsable ? null : fileCheck.problem,
        isRejected: !fileCheck.isUsable,
      };
    });
    setEntries((currentEntries) => [...currentEntries, ...newEntries]);
  };

  const uploadEntry = async (entry: UploadEntry, chosenTag: string): Promise<boolean> => {
    const fileCheck = checkMediaFile(entry.file, ACCEPTED_PURPOSES);
    if (!fileCheck.isUsable) {
      return false;
    }
    updateEntry(entry.entryId, { status: "uploading", problem: null });
    try {
      const { mediaAssetId } = await uploadMedia({ purpose: fileCheck.purpose, file: entry.file });
      await createGalleryItem({ mediaId: mediaAssetId, tag: chosenTag });
      updateEntry(entry.entryId, { status: "done" });
      return true;
    } catch (error) {
      updateEntry(entry.entryId, {
        status: "failed",
        problem: error instanceof ApiError ? error.message : "The upload failed. Please try again.",
      });
      return false;
    }
  };

  const startUpload = async () => {
    const chosenTag = tag.trim();
    if (chosenTag === "") {
      setTagError("Choose a tag or type a new one.");
      return;
    }
    setTagError(undefined);
    const entriesToUpload = entries.filter(isUploadable);
    setIsRunning(true);
    isCancelRequested.current = false;
    let uploadedCount = 0;
    let failedCount = 0;
    for (const entry of entriesToUpload) {
      if (isCancelRequested.current) {
        break;
      }
      if (await uploadEntry(entry, chosenTag)) {
        uploadedCount += 1;
      } else {
        failedCount += 1;
      }
    }
    setIsRunning(false);
    await queryClient.invalidateQueries({ queryKey: GALLERY_QUERY_KEY });
    if (uploadedCount > 0) {
      toast.success(
        uploadedCount === 1
          ? "Added 1 file to the gallery."
          : `Added ${uploadedCount} files to the gallery.`,
      );
    }
    if (failedCount > 0 && !isCancelRequested.current) {
      toast.error(`${failedCount} ${failedCount === 1 ? "file" : "files"} could not be uploaded.`);
    }
  };

  const removeEntry = (entryId: number) =>
    setEntries((currentEntries) => currentEntries.filter((entry) => entry.entryId !== entryId));

  const hasWork = entries.some(isUploadable);
  const hasRetryableFailure = entries.some(
    (entry) => entry.status === "failed" && !entry.isRejected,
  );
  const doneCount = entries.filter((entry) => entry.status === "done").length;

  return (
    <Dialog
      title="Upload to gallery"
      description={`Up to ${MAX_FILES_PER_UPLOAD} photos (15 MB each) and videos (100 MB each) at a time.`}
      onClose={() => {
        isCancelRequested.current = true;
        onClose();
      }}
    >
      <div className="mt-4 flex flex-col gap-4">
        <GalleryTagChooser
          existingTags={existingTags}
          value={tag}
          onValueChange={setTag}
          errorMessage={tagError}
        />

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={buildAcceptedContentTypes(ACCEPTED_PURPOSES).join(",")}
          aria-label="Files to upload"
          className="sr-only"
          tabIndex={-1}
          onChange={addFiles}
          disabled={isRunning}
        />
        <div>
          <Button
            variant="secondary"
            size="small"
            disabled={isRunning || entries.length >= MAX_FILES_PER_UPLOAD}
            onClick={() => fileInputRef.current?.click()}
          >
            Choose files
          </Button>
        </div>

        {entries.length > 0 ? (
          <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto" aria-label="Chosen files">
            {entries.map((entry) => (
              <li
                key={entry.entryId}
                className="flex items-center justify-between gap-2 rounded-(--radius-input) border border-border px-3 py-2 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <SelectedFilePreview file={entry.file} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{entry.file.name}</p>
                    <p
                      className={
                        entry.status === "failed" ? "text-accent" : "text-muted-foreground"
                      }
                    >
                      {entry.problem ?? STATUS_LABELS[entry.status]}
                    </p>
                  </div>
                </div>
                {entry.status !== "uploading" && entry.status !== "done" && !isRunning ? (
                  <Button
                    variant="ghost"
                    size="small"
                    aria-label={`Remove ${entry.file.name}`}
                    onClick={() => removeEntry(entry.entryId)}
                  >
                    Remove
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2">
          {isRunning ? (
            <Button
              variant="ghost"
              onClick={() => {
                isCancelRequested.current = true;
              }}
            >
              Stop after this file
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>
              {doneCount > 0 && !hasWork ? "Done" : "Cancel"}
            </Button>
          )}
          <Button disabled={isRunning || !hasWork} onClick={() => void startUpload()}>
            {isRunning ? "Uploading…" : hasRetryableFailure ? "Retry failed" : "Upload"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
