import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface RunOptionListProps {
  /** What the list holds, for screen readers, such as "Distances". */
  label: string;
  items: ReadonlyArray<{ id: string; label: string }>;
  busyItemId?: string | null;
  onEdit: (itemId: string) => void;
  onDelete: (itemId: string) => void;
}

/** The options that already exist, each with an edit and a delete button. */
export function RunOptionList({
  label,
  items,
  busyItemId = null,
  onEdit,
  onDelete,
}: RunOptionListProps) {
  return (
    <ul
      aria-label={label}
      className="flex flex-col divide-y divide-border rounded-(--radius-input) border border-border"
    >
      {items.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2">
          <span className="font-medium break-words">{item.label}</span>
          <span className="flex shrink-0 gap-1">
            <Button
              variant="ghost"
              size="small"
              aria-label={`Edit ${item.label}`}
              disabled={busyItemId === item.id}
              onClick={() => onEdit(item.id)}
            >
              <Pencil aria-hidden="true" className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="small"
              aria-label={`Delete ${item.label}`}
              disabled={busyItemId === item.id}
              onClick={() => onDelete(item.id)}
            >
              <Trash2 aria-hidden="true" className="size-4 text-accent" />
            </Button>
          </span>
        </li>
      ))}
    </ul>
  );
}
