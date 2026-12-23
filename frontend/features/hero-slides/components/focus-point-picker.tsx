"use client";

import { joinClassNames } from "@/lib/class-names";

const STEPS = [0, 50, 100] as const;
const ROW_NAMES = ["top", "middle", "bottom"] as const;
const COLUMN_NAMES = ["left", "centre", "right"] as const;

function describePosition(rowIndex: number, columnIndex: number): string {
  if (rowIndex === 1 && columnIndex === 1) {
    return "centre";
  }
  return `${ROW_NAMES[rowIndex]} ${COLUMN_NAMES[columnIndex]}`;
}

interface FocusPointPickerProps {
  focusX: number;
  focusY: number;
  onChange: (focus: { focusX: number; focusY: number }) => void;
}

/** A 3 by 3 grid. The chosen square is the part of the picture that stays visible when cropped. */
export function FocusPointPicker({ focusX, focusY, onChange }: FocusPointPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <p id="focus-point-label" className="text-sm font-semibold">
        Focus point
      </p>
      <div
        role="radiogroup"
        aria-labelledby="focus-point-label"
        className="grid w-36 grid-cols-3 gap-1.5"
      >
        {STEPS.map((rowStep, rowIndex) =>
          STEPS.map((columnStep, columnIndex) => {
            const isChosen = focusX === columnStep && focusY === rowStep;
            const positionName = describePosition(rowIndex, columnIndex);
            return (
              <button
                key={`${rowStep}-${columnStep}`}
                type="button"
                role="radio"
                aria-checked={isChosen}
                aria-label={`Focus ${positionName}`}
                onClick={() => onChange({ focusX: columnStep, focusY: rowStep })}
                className={joinClassNames(
                  "aspect-square cursor-pointer rounded-md border transition-colors",
                  isChosen
                    ? "border-accent bg-accent"
                    : "border-border bg-soft-surface hover:border-foreground",
                )}
              />
            );
          }),
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Pick the part of the picture that must stay in view on narrow screens.
      </p>
    </div>
  );
}
