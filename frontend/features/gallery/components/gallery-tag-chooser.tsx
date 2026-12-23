"use client";

import { ChoiceChips } from "@/components/ui/choice-chips";
import { TextField } from "@/components/ui/text-field";

import { SUGGESTED_GALLERY_TAGS } from "../api/gallery-schemas";

export const MAX_TAG_LENGTH = 30;

interface GalleryTagChooserProps {
  existingTags: string[];
  value: string;
  onValueChange: (tag: string) => void;
  errorMessage?: string | undefined;
}

/** Choose one of the tags in use (or a suggested one), or type a new tag. */
export function GalleryTagChooser({
  existingTags,
  value,
  onValueChange,
  errorMessage,
}: GalleryTagChooserProps) {
  const knownTags = [...new Set([...existingTags, ...SUGGESTED_GALLERY_TAGS])];
  const isNewTag = value !== "" && !knownTags.includes(value);

  return (
    <div className="flex flex-col gap-3">
      <ChoiceChips
        label="Tag"
        options={knownTags.map((tag) => ({ value: tag, label: tag }))}
        value={isNewTag ? "" : value}
        onValueChange={onValueChange}
      />
      <TextField
        label="Or type a new tag"
        maxLength={MAX_TAG_LENGTH}
        autoComplete="off"
        placeholder="Charity Run"
        value={isNewTag ? value : ""}
        onChange={(event) => onValueChange(event.target.value)}
        errorMessage={errorMessage}
      />
    </div>
  );
}
