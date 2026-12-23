"use client";

import { X } from "lucide-react";

interface SelectedFilterChip {
  /** Names the filter, such as "tag". */
  id: string;
  /** What the chip says, such as "Tag: Shoot". */
  label: string;
  /** Shown dimmed, because its removal or change waits for the Apply button. */
  isChangePending?: boolean;
  onRemove: () => void;
}

/** The filters that are chosen, each with a button to remove it. Shows nothing when none is chosen. */
export function SelectedFilterChips({ chips }: { chips: ReadonlyArray<SelectedFilterChip> }) {
  if (chips.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Selected filters" className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li
          key={chip.id}
          className={`flex items-center gap-1 rounded-full bg-soft-surface py-1 pr-1 pl-3 text-sm font-semibold ${
            chip.isChangePending ? "text-muted-foreground line-through" : ""
          }`}
        >
          {chip.label}
          <button
            type="button"
            aria-label={`Remove filter ${chip.label}`}
            onClick={chip.onRemove}
            className="flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-border hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}
