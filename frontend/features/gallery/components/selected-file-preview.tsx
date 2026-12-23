"use client";

import { Film } from "lucide-react";
import { useEffect, useState } from "react";

import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";

interface SelectedFilePreviewProps {
  file: File;
}

const PREVIEW_SIZE_CLASSES = "size-14 shrink-0 rounded-(--radius-input) object-cover";

/** A small preview of a file chosen on this computer, made before anything is uploaded. */
export function SelectedFilePreview({ file }: SelectedFilePreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const createdUrl = URL.createObjectURL(file);
    void Promise.resolve().then(() => {
      if (isCurrent) {
        setPreviewUrl(createdUrl);
      }
    });
    return () => {
      isCurrent = false;
      URL.revokeObjectURL(createdUrl);
    };
  }, [file]);

  if (previewUrl === null) {
    return <div aria-hidden="true" className={`skeleton ${PREVIEW_SIZE_CLASSES}`} />;
  }

  if (file.type.startsWith("video/")) {
    return (
      <video
        aria-hidden="true"
        src={`${previewUrl}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        className={PREVIEW_SIZE_CLASSES}
      />
    );
  }

  if (file.type.startsWith("image/")) {
    return (
      <ImageWithPlaceholder
        src={previewUrl}
        alt=""
        width={56}
        height={56}
        className={PREVIEW_SIZE_CLASSES}
        iconClassName="size-5"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center bg-border/60 text-muted-foreground ${PREVIEW_SIZE_CLASSES}`}
    >
      <Film className="size-5" />
    </div>
  );
}
