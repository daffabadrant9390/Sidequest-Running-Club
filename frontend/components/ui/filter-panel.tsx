"use client";

import { ChevronDown, ListFilter } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { joinClassNames } from "@/lib/class-names";

interface FilterPanelProps {
  /** How many filters are narrowing the list right now. Shown next to the title. */
  appliedFilterCount: number;
  /** True when the inputs hold choices that are not applied to the list yet. */
  hasPendingChanges: boolean;
  /** Called when the admin presses "Apply filters" or Enter inside an input. */
  onApply: () => void;
  /** Puts every input back to "All". The list only changes after "Apply filters". */
  onClear: () => void;
  /** The filter inputs, such as ComboboxField. */
  children: ReactNode;
  title?: string;
  defaultOpen?: boolean;
}

/**
 * A box for the filters of a list. The header is always visible; the inputs slide open and closed
 * smoothly. While it is closed the inputs cannot be reached with the keyboard either.
 */
export function FilterPanel({
  appliedFilterCount,
  hasPendingChanges,
  onApply,
  onClear,
  children,
  title = "Filters",
  defaultOpen = true,
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section aria-label={title} className="rounded-(--radius-card) border border-border bg-card">
      <div className="flex items-center justify-between gap-2 px-2 py-1">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setIsOpen((wasOpen) => !wasOpen)}
          className="flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-(--radius-input) px-2 text-left font-semibold hover:bg-soft-surface"
        >
          <ListFilter aria-hidden="true" className="size-5 text-muted-foreground" />
          {title}
          {appliedFilterCount > 0 ? (
            <Badge tone="accent">{appliedFilterCount} applied</Badge>
          ) : null}
          <ChevronDown
            aria-hidden="true"
            className={joinClassNames(
              "ml-auto size-5 text-muted-foreground transition-transform duration-200",
              isOpen ? "rotate-180" : "",
            )}
          />
        </button>
      </div>
      <div
        id={contentId}
        // The row grows from 0fr to 1fr, which animates the height without knowing it.
        className={joinClassNames(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
        inert={!isOpen}
      >
        <div className="overflow-hidden">
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              onApply();
            }}
            className="flex flex-col gap-4 px-4 pt-2 pb-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">{children}</div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {hasPendingChanges ? (
                <span role="status" className="mr-auto text-sm text-muted-foreground">
                  Not applied yet
                </span>
              ) : null}
              <Button variant="ghost" onClick={onClear}>
                Clear
              </Button>
              <Button type="submit">Apply filters</Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
